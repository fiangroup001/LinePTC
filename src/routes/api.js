import crypto from 'crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  getOverviewStats,
  computeOverviewFromStudents,
  searchStudents,
  getStudentById,
  loadAllStudents,
  getAllClassroomsList
} from '../services/attendanceService.js';
import { getAbsentReport } from '../services/absentService.js';
import {
  getBotData,
  getBotById,
  getDepartmentBots,
  saveDepartmentBotConfig,
  getGlobalBotSettings,
  saveGlobalBotSettings,
  createTeacherBindCode,
  upsertBot,
  deleteBot,
  toggleBot,
  bulkUpdateBots,
  bulkDeleteBots
} from '../services/botConfigService.js';
import {
  getAllHolidays,
  checkIsHoliday,
  addHoliday,
  deleteHoliday,
  resetToOfficialHolidays
} from '../services/holidayService.js';
import { testSendBot, getBotQuota, getTokenQuota } from '../services/notificationService.js';
import { checkAndSendAlerts } from '../services/schedulerService.js';
import { getLiveScanFeed } from '../services/scanService.js';
import {
  getPublicSupabaseConfig,
  isSupabaseConfigured,
  createAnonSupabaseClient
} from '../services/supabaseClient.js';
import {
  getTeacherProfileByAuthUser,
  getWhitelistEntry,
  markTeacherRegistered,
  setMyClassrooms,
  listAllTeacherAccounts,
  addTeacherWhitelist,
  updateTeacherAccount,
  deleteTeacherAccount,
  isClassroomAllowedForProfile,
  filterRecordsByProfileClassrooms
} from '../services/userProfileService.js';
import {
  requireAuth,
  requireAdmin,
  requireOnboarded,
  verifySupabaseToken,
  setSessionCookie,
  clearSessionCookie,
  extractTokenFromRequest,
  invalidateAuthCache
} from '../middleware/auth.js';

const router = express.Router();

const authSessionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts, please try again later.' }
});

const strictActionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests for this action, please slow down.' }
});

function sanitizeErrorMessage(err, fallbackMessage) {
  const msg = typeof err?.message === 'string' ? err.message : '';
  if (!msg) return fallbackMessage;
  if (/https?:\/\/|docs\.google\.com|GOOGLE_SHEET_|SUPABASE_|CRON_SECRET|LINE_CHANNEL_/i.test(msg)) {
    return fallbackMessage;
  }
  return msg;
}

function timingSafeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * กรองข้อมูลที่เป็นความลับ (Channel Access Token) ก่อนส่งให้ Frontend
 */
export function sanitizeBotForClient(bot, includeToken = false) {
  if (!bot) return null;
  const token = bot.channelAccessToken || '';
  return {
    ...bot,
    channelAccessToken: includeToken ? token : '',
    hasCustomToken: Boolean(token)
  };
}

function sanitizeScanRecord(record) {
  if (!record || typeof record !== 'object') return record;
  const { teacherId, ...rest } = record;
  return rest;
}

function sanitizeTeacherStat(stat) {
  if (!stat || typeof stat !== 'object') return stat;
  const { teacherId, ...rest } = stat;
  return rest;
}

// ============================================================================
// Public Endpoints (Exempt from requireAuth)
// ============================================================================

router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

/**
 * ดึงการตั้งค่าสาธารณะสำหรับ Frontend (Supabase URL + Anon/Publishable Key เท่านั้น)
 */
router.get('/config', (req, res) => {
  res.json(getPublicSupabaseConfig());
});

/**
 * แลก Supabase access_token เป็น HttpOnly Session Cookie (lt_session)
 */
router.post('/auth/session', authSessionLimiter, async (req, res) => {
  if (!isSupabaseConfigured()) {
    return res.status(503).json({
      success: false,
      message: 'Authentication service is not configured'
    });
  }

  const accessToken = typeof req.body?.access_token === 'string' ? req.body.access_token.trim() : '';
  if (!accessToken) {
    return res.status(400).json({
      success: false,
      message: 'Missing access_token'
    });
  }

  const result = await verifySupabaseToken(accessToken);
  if (!result.configured) {
    return res.status(503).json({
      success: false,
      message: 'Authentication service is not configured'
    });
  }
  if (!result.user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token'
    });
  }

  const profile = await getTeacherProfileByAuthUser(result.user);
  if (!profile) {
    return res.status(403).json({
      success: false,
      message: 'บัญชีนี้ยังไม่ได้รับสิทธิ์เข้าใช้งาน กรุณาติดต่อผู้ดูแลระบบ'
    });
  }
  if (profile.status === 'suspended') {
    clearSessionCookie(req, res);
    return res.status(403).json({
      success: false,
      message: 'บัญชีนี้ถูกระงับการใช้งานชั่วคราว'
    });
  }
  if (profile.status === 'pending') {
    clearSessionCookie(req, res);
    return res.status(403).json({
      success: false,
      message: 'บัญชีนี้ยังรอการลงทะเบียน กรุณากดแท็บ "ลงทะเบียนอาจารย์" เพื่อยืนยัน OTP ใหม่'
    });
  }

  setSessionCookie(req, res, accessToken);
  return res.json({
    success: true,
    user: {
      id: result.user.id,
      email: result.user.email || ''
    },
    profile
  });
});

/**
 * ลงทะเบียนบัญชีอาจารย์ใหม่ (ตรวจสอบ Whitelist ก่อนส่ง OTP ทางอีเมล)
 */
router.post('/auth/register', authSessionLimiter, async (req, res) => {
  if (!isSupabaseConfigured()) {
    return res.status(503).json({ success: false, message: 'ระบบยืนยันตัวตนยังไม่พร้อมใช้งาน' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const confirmPassword = String(req.body?.confirmPassword || '');
  const fullName = String(req.body?.fullName || '').trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'กรุณากรอกอีเมลให้ถูกต้อง' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน' });
  }

  try {
    const whitelist = await getWhitelistEntry(email);
    if (!whitelist) {
      return res.status(403).json({
        success: false,
        message: 'ไม่พบอีเมลนี้ในรายชื่ออาจารย์ที่ได้รับอนุญาต กรุณาติดต่อผู้ดูแลระบบ'
      });
    }
    if (whitelist.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'อีเมลนี้ถูกระงับสิทธิ์การใช้งาน' });
    }
    if (whitelist.userId && whitelist.status === 'active') {
      return res.status(409).json({
        success: false,
        message: 'อีเมลนี้ลงทะเบียนเรียบร้อยแล้ว กรุณากลับไปหน้าเข้าสู่ระบบ'
      });
    }

    const anonClient = createAnonSupabaseClient();
    if (!anonClient) {
      return res.status(503).json({ success: false, message: 'ระบบยืนยันตัวตนยังไม่พร้อมใช้งาน' });
    }

    const { data, error } = await anonClient.auth.signUp({
      email,
      password,
      options: {
        data: fullName ? { full_name: fullName } : undefined
      }
    });

    if (error) {
      if (/already registered/i.test(error.message)) {
        const resendRes = await anonClient.auth.resend({ type: 'signup', email });
        if (resendRes.error) {
          return res.status(400).json({
            success: false,
            message: 'ไม่สามารถส่งรหัส OTP ได้ (อาจส่งถี่เกินไป กรุณารอสักครู่)'
          });
        }
        return res.json({
          success: true,
          otpRequired: true,
          expiresInSeconds: 300,
          message: 'ส่งรหัส OTP ใหม่ไปยังอีเมลของคุณแล้ว (มีอายุ 5 นาที)'
        });
      }
      return res.status(400).json({
        success: false,
        message: sanitizeErrorMessage(error, 'ไม่สามารถลงทะเบียนได้')
      });
    }

    // Supabase returns empty identities if unconfirmed user already existed
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      const resendRes = await anonClient.auth.resend({ type: 'signup', email });
      if (resendRes.error) {
        return res.status(400).json({
          success: false,
          message: 'บัญชีนี้อาจลงทะเบียนแล้ว หรือส่งรหัส OTP ถี่เกินไป กรุณาลองเข้าสู่ระบบหรือรอสักครู่'
        });
      }
    }

    if (data?.session?.access_token) {
      await markTeacherRegistered(email, data.user?.id, fullName);
      setSessionCookie(req, res, data.session.access_token);
      return res.json({
        success: true,
        otpRequired: false,
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token || ''
        },
        message: 'ลงทะเบียนสำเร็จ'
      });
    }

    return res.json({
      success: true,
      otpRequired: true,
      expiresInSeconds: 300,
      message: 'ส่งรหัส OTP ไปยังอีเมลของคุณแล้ว กรุณากรอกภายใน 5 นาที'
    });
  } catch (error) {
    console.error('[API /auth/register] Error:', error.message);
    return res.status(500).json({
      success: false,
      message: sanitizeErrorMessage(error, 'เกิดข้อผิดพลาดในการลงทะเบียน')
    });
  }
});

/**
 * ยืนยันรหัส OTP ทางอีเมลหลังลงทะเบียน (อายุ 5 นาทีตามการตั้งค่า Supabase)
 */
router.post('/auth/verify-otp', authSessionLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const token = String(req.body?.token || '').trim();
  const fullName = String(req.body?.fullName || '').trim();

  if (!email || !/^\d{6,8}$/.test(token)) {
    return res.status(400).json({ success: false, message: 'กรุณากรอกรหัส OTP 6 หลักให้ถูกต้อง' });
  }

  try {
    const whitelist = await getWhitelistEntry(email);
    if (!whitelist || whitelist.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'อีเมลนี้ไม่ได้รับอนุญาตให้ใช้งาน' });
    }

    const anonClient = createAnonSupabaseClient();
    if (!anonClient) {
      return res.status(503).json({ success: false, message: 'ระบบยืนยันตัวตนยังไม่พร้อมใช้งาน' });
    }

    const { data, error } = await anonClient.auth.verifyOtp({
      email,
      token,
      type: 'signup'
    });

    if (error || !data?.session?.access_token) {
      return res.status(400).json({
        success: false,
        message: 'รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว (เกิน 5 นาที) กรุณาขอรหัสใหม่'
      });
    }

    const updatedProfile = await markTeacherRegistered(email, data.user?.id, fullName);
    setSessionCookie(req, res, data.session.access_token);

    return res.json({
      success: true,
      message: 'ยืนยันตัวตนสำเร็จ',
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token || ''
      },
      profile: updatedProfile
    });
  } catch (error) {
    console.error('[API /auth/verify-otp] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถยืนยันรหัส OTP ได้' });
  }
});

/**
 * ส่งรหัส OTP ยืนยันการสมัครใหม่อีกครั้ง
 */
router.post('/auth/resend-otp', authSessionLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'กรุณากรอกอีเมลให้ถูกต้อง' });
  }

  try {
    const whitelist = await getWhitelistEntry(email);
    if (!whitelist || whitelist.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'อีเมลนี้ไม่ได้รับอนุญาตให้ลงทะเบียน' });
    }
    if (whitelist.userId && whitelist.status === 'active') {
      return res.status(409).json({ success: false, message: 'อีเมลนี้ยืนยันตัวตนแล้ว' });
    }

    const anonClient = createAnonSupabaseClient();
    if (!anonClient) {
      return res.status(503).json({ success: false, message: 'ระบบยืนยันตัวตนยังไม่พร้อมใช้งาน' });
    }

    const { error } = await anonClient.auth.resend({ type: 'signup', email });
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'ไม่สามารถส่งรหัส OTP ใหม่ได้ กรุณารอสักครู่แล้วลองอีกครั้ง'
      });
    }

    return res.json({
      success: true,
      expiresInSeconds: 300,
      message: 'ส่งรหัส OTP ใหม่ไปยังอีเมลของคุณแล้ว (มีอายุ 5 นาที)'
    });
  } catch (error) {
    console.error('[API /auth/resend-otp] Error:', error.message);
    return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการส่งรหัส OTP' });
  }
});

/**
 * ล้าง HttpOnly Session Cookie
 */
router.post('/auth/logout', (req, res) => {
  const token = extractTokenFromRequest(req);
  if (token) invalidateAuthCache('', token);
  clearSessionCookie(req, res);
  res.json({ success: true });
});

/**
 * Cron trigger สำหรับ Vercel Cron หรือ External Scheduler
 * บังคับตรวจ Authorization: Bearer <CRON_SECRET> แบบ timing-safe เสมอ (Fail Closed)
 */
router.get('/cron', async (req, res) => {
  try {
    const cronSecret = (process.env.CRON_SECRET || '').trim();
    if (!cronSecret) {
      return res.status(503).json({
        success: false,
        message: 'Cron endpoint is not configured'
      });
    }

    const authHeader = typeof req.headers['authorization'] === 'string' ? req.headers['authorization'].trim() : '';
    const expectedHeader = `Bearer ${cronSecret}`;
    if (!timingSafeCompare(authHeader, expectedHeader)) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const force = req.query.force === 'true' || req.query.force === '1';
    const results = await checkAndSendAlerts(force);
    return res.json({
      success: true,
      timestamp: new Date().toISOString(),
      force,
      results
    });
  } catch (error) {
    console.error('[API /cron] Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'เกิดข้อผิดพลาดในการรัน Cron'
    });
  }
});

// ============================================================================
// Protected Endpoints (Require Valid Supabase JWT via Bearer or lt_session)
// ============================================================================
router.use(requireAuth);

/**
 * ดึงข้อมูลโปรไฟล์และสิทธิ์ของบัญชีที่กำลังเข้าสู่ระบบ
 */
router.get('/me', (req, res) => {
  return res.json({
    success: true,
    data: req.profile
  });
});

/**
 * ดึงรายชื่อห้องเรียนทั้งหมดสำหรับหน้าเลือกห้องที่ปรึกษา (Onboarding)
 */
router.get('/me/classroom-options', async (req, res) => {
  try {
    const list = await getAllClassroomsList();
    return res.json({ success: true, data: list });
  } catch (error) {
    console.error('[API /me/classroom-options] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถโหลดรายชื่อห้องเรียนได้' });
  }
});

/**
 * บันทึกห้องที่ปรึกษาของบัญชีครูใหม่ (เลือกได้ครั้งเดียว ล็อกหลังจากยืนยัน)
 */
router.post('/me/classrooms', async (req, res) => {
  try {
    const classrooms = req.body?.classrooms;
    const updated = await setMyClassrooms(req.profile, classrooms);
    invalidateAuthCache(req.profile.email, req.authToken);
    return res.json({
      success: true,
      message: 'บันทึกห้องที่ปรึกษาเรียบร้อยแล้ว',
      data: updated
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถบันทึกห้องที่ปรึกษาได้')
    });
  }
});

/**
 * สถิติภาพรวม (Admin เห็นทั้งหมด / Teacher เห็นเฉพาะห้องที่ปรึกษา)
 */
router.get('/overview', requireOnboarded, async (req, res) => {
  try {
    if (req.profile.role === 'admin') {
      const stats = await getOverviewStats();
      return res.json({ success: true, data: stats });
    }
    const allStudents = await loadAllStudents();
    const scopedStudents = filterRecordsByProfileClassrooms(allStudents, req.profile);
    const stats = computeOverviewFromStudents(scopedStudents);
    return res.json({ success: true, data: stats });
  } catch (error) {
    console.error('[API /overview] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถโหลดสถิติภาพรวมได้' });
  }
});

/**
 * ค้นหาและกรองรายชื่อนักเรียน (Scoped ตามสิทธิ์ห้องเรียน)
 */
router.get('/students', requireOnboarded, async (req, res) => {
  try {
    const { search = '', grade = '', class: classroom = '', status = '', page = 1, limit = 50 } = req.query;

    let students = await searchStudents(search, grade, classroom);
    students = filterRecordsByProfileClassrooms(students, req.profile);

    if (status) {
      students = students.filter(s => s.status === status);
    }

    const total = students.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(200, parseInt(limit, 10) || 50));
    const startIndex = (pageNum - 1) * limitNum;
    const paginated = students.slice(startIndex, startIndex + limitNum);

    return res.json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      data: paginated
    });
  } catch (error) {
    console.error('[API /students] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถโหลดข้อมูลนักเรียนได้' });
  }
});

/**
 * ดึงข้อมูลนักเรียนรายบุคคลตามรหัสนักเรียน (Scoped ตามสิทธิ์ห้องเรียน)
 */
router.get('/students/:id', requireOnboarded, async (req, res) => {
  try {
    const student = await getStudentById(req.params.id);
    if (!student || !isClassroomAllowedForProfile(student.classroom, req.profile)) {
      return res.status(404).json({ success: false, message: 'ไม่พบข้อมูลนักเรียนรหัสนี้' });
    }
    return res.json({ success: true, data: student });
  } catch (error) {
    console.error('[API /students/:id] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถดึงข้อมูลนักเรียนได้' });
  }
});

/**
 * ดึงรายชื่อคนไม่มาเข้าแถวประจำวัน (Scoped ตามสิทธิ์ห้องเรียน)
 */
router.get('/absent', requireOnboarded, async (req, res) => {
  try {
    const { class: classroom, search = '' } = req.query;
    const report = await getAbsentReport();

    let students = filterRecordsByProfileClassrooms(report.students || [], req.profile);
    const scopedTotalAbsent = students.length;
    const scopedClassrooms = [...new Set(students.map(s => s.classroom).filter(Boolean))].sort();

    if (classroom) {
      students = students.filter(s => s.classroom === classroom);
    }

    if (search) {
      const q = search.trim().toLowerCase();
      students = students.filter(s =>
        (s.studentId && s.studentId.includes(q)) ||
        s.name.toLowerCase().includes(q) ||
        s.classroom.toLowerCase().includes(q)
      );
    }

    return res.json({
      success: true,
      date: report.date,
      totalAbsent: req.profile.role === 'admin' ? report.totalAbsent : scopedTotalAbsent,
      filteredCount: students.length,
      classrooms: req.profile.role === 'admin' ? Object.keys(report.byClassroom || {}) : scopedClassrooms,
      data: students
    });
  } catch (error) {
    console.error('[API /absent] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถโหลดรายชื่อคนขาดแถวได้' });
  }
});

/**
 * รีเฟรชข้อมูล (บังคับโหลดใหม่จากแหล่งข้อมูล - เฉพาะ Admin)
 */
router.post('/refresh', requireAdmin, strictActionLimiter, async (req, res) => {
  try {
    await Promise.all([
      loadAllStudents(true),
      getAbsentReport(true),
      getLiveScanFeed(true)
    ]);
    res.json({ success: true, message: 'รีเฟรชข้อมูลล่าสุดสำเร็จ' });
  } catch (error) {
    console.error('[API /refresh] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถรีเฟรชข้อมูลได้' });
  }
});

/**
 * ดึงรายการสแกนเข้าแถวสดแบบเรียลไทม์ (Live Scan Feed - Scoped ตามสิทธิ์ห้องเรียน)
 */
router.get('/scans/live', requireOnboarded, async (req, res) => {
  try {
    const { search = '', class: classroom = '', teacher = '', limit = 100 } = req.query;
    const feed = await getLiveScanFeed(false);

    let filtered = filterRecordsByProfileClassrooms(feed.scans || [], req.profile);
    const scopedTotalScanned = filtered.length;

    if (classroom) {
      filtered = filtered.filter(s => s.classroom === classroom);
    }

    if (teacher) {
      filtered = filtered.filter(s => s.teacherName && s.teacherName.includes(teacher));
    }

    if (search) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(s =>
        (s.studentName && s.studentName.toLowerCase().includes(q)) ||
        (s.studentId && s.studentId.includes(q)) ||
        (s.classroom && s.classroom.toLowerCase().includes(q)) ||
        (s.teacherName && s.teacherName.toLowerCase().includes(q))
      );
    }

    const limitNum = Math.max(1, Math.min(500, parseInt(limit, 10) || 100));
    const items = filtered.slice(0, limitNum).map(sanitizeScanRecord);
    const safeTeacherStats = req.profile.role === 'admin'
      ? (feed.teacherStats || []).map(sanitizeTeacherStat)
      : [];

    const scopedClassroomStats = {};
    if (req.profile.role === 'admin') {
      Object.assign(scopedClassroomStats, feed.classroomStats || {});
    } else {
      for (const [room, count] of Object.entries(feed.classroomStats || {})) {
        if (isClassroomAllowedForProfile(room, req.profile)) {
          scopedClassroomStats[room] = count;
        }
      }
    }

    const latestScoped = filtered[0] || null;

    return res.json({
      success: true,
      date: feed.date,
      totalScanned: req.profile.role === 'admin' ? feed.totalScanned : scopedTotalScanned,
      filteredCount: filtered.length,
      latestTime: req.profile.role === 'admin' ? feed.latestTime : (latestScoped?.time || ''),
      latestStudent: req.profile.role === 'admin' ? feed.latestStudent : (latestScoped?.studentName || ''),
      teacherStats: safeTeacherStats,
      classroomStats: scopedClassroomStats,
      data: items
    });
  } catch (error) {
    console.error('[API /scans/live] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถโหลดรายการสแกนสดได้' });
  }
});

/**
 * บังคับรีเฟรชข้อมูลการสแกนสด (เฉพาะ Admin)
 */
router.post('/scans/refresh', requireAdmin, strictActionLimiter, async (req, res) => {
  try {
    const feed = await getLiveScanFeed(true);
    res.json({
      success: true,
      message: 'รีเฟรชรายการสแกนสดสำเร็จ',
      totalScanned: feed.totalScanned,
      latestTime: feed.latestTime
    });
  } catch (error) {
    console.error('[API /scans/refresh] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถรีเฟรชรายการสแกนสดได้' });
  }
});

/**
 * ดึงรายชื่อกลุ่มเรียน/ห้องเรียน (Admin ได้ทั้งหมด / Teacher ได้เฉพาะห้องที่ปรึกษา)
 */
router.get('/classrooms', requireOnboarded, async (req, res) => {
  try {
    if (req.profile.role === 'admin') {
      const list = await getAllClassroomsList();
      return res.json({ success: true, data: list });
    }
    return res.json({ success: true, data: req.profile.assignedClassrooms || [] });
  } catch (error) {
    console.error('[API /classrooms] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถโหลดรายชื่อห้องเรียนได้' });
  }
});

async function assertBotIdsAllowed(botIds, profile) {
  if (profile.role === 'admin') return;
  const data = await getBotData();
  const botMap = new Map((data.bots || []).map(b => [b.id, b]));
  for (const id of botIds) {
    const bot = botMap.get(id);
    if (!bot || !isClassroomAllowedForProfile(bot.classroom, profile)) {
      const err = new Error('คุณไม่มีสิทธิ์จัดการบอตของห้องอื่น');
      err.status = 403;
      throw err;
    }
  }
}

async function assertBotAccess(botId, profile) {
  const bot = await getBotById(botId);
  if (!bot) return null;
  if (!isClassroomAllowedForProfile(bot.classroom, profile)) {
    const err = new Error('คุณไม่มีสิทธิ์เข้าถึงบอตของห้องอื่น');
    err.status = 403;
    throw err;
  }
  return bot;
}

/**
 * ดึงการตั้งค่าเวลาและรูปแบบส่งแจ้งเตือนส่วนกลาง
 */
router.get('/bots/settings', requireOnboarded, async (req, res) => {
  try {
    const settings = await getGlobalBotSettings();
    return res.json({ success: true, data: settings });
  } catch (error) {
    console.error('[API GET /bots/settings] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถโหลดการตั้งค่าส่วนกลางได้' });
  }
});

/**
 * บันทึกการตั้งค่าเวลาและรูปแบบส่งแจ้งเตือนส่วนกลาง (เฉพาะ Admin)
 */
router.put('/bots/settings', requireAdmin, async (req, res) => {
  try {
    const saved = await saveGlobalBotSettings(req.body || {});
    return res.json({
      success: true,
      message: `บันทึกการตั้งค่าส่วนกลางเรียบร้อยแล้ว (ส่งเวลา ${saved.time} น.)`,
      data: saved
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถบันทึกการตั้งค่าส่วนกลางได้')
    });
  }
});

/**
 * สร้างรหัสผูกบัญชี LINE ส่วนตัวแบบใช้ครั้งเดียว (One-Time Bind Code 6 หลัก)
 */
router.post('/bots/bind-code', requireOnboarded, strictActionLimiter, async (req, res) => {
  try {
    const classrooms = req.profile.role === 'admin' && req.body?.classroom
      ? [String(req.body.classroom).trim()]
      : (req.profile.assignedClassrooms || []);

    if (classrooms.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'ไม่พบห้องที่ปรึกษาในบัญชีของคุณ'
      });
    }

    const bind = await createTeacherBindCode({
      email: req.profile.email,
      classrooms
    });

    const botBasicId = (process.env.LINE_BOT_BASIC_ID || '').trim().replace(/^@/, '');
    const botAddUrl = botBasicId ? `https://line.me/R/ti/p/@${botBasicId}` : '';

    return res.json({
      success: true,
      data: {
        ...bind,
        classrooms,
        commandText: `ผูกบัญชี ${bind.code}`,
        botAddUrl
      }
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถสร้างรหัสผูกบัญชี LINE ได้')
    });
  }
});

/**
 * ดึงรายการบอตและการตั้งค่าแจ้งเตือน (Scoped ตามสิทธิ์ห้องเรียน)
 */
router.get('/bots', requireOnboarded, async (req, res) => {
  try {
    const isAdmin = req.profile?.role === 'admin';
    const [data, globalSettings, departmentBots] = await Promise.all([
      getBotData(),
      getGlobalBotSettings(),
      isAdmin ? getDepartmentBots() : Promise.resolve([])
    ]);
    const scopedBots = filterRecordsByProfileClassrooms(data.bots || [], req.profile);
    const sanitizedBots = scopedBots.map(b => sanitizeBotForClient(b, isAdmin));
    res.json({
      success: true,
      data: {
        globalSettings,
        departmentBots,
        knownGroups: isAdmin ? (data.knownGroups || []) : [],
        bots: sanitizedBots
      }
    });
  } catch (error) {
    console.error('[API /bots] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดข้อมูลบอตได้' });
  }
});

/**
 * อัปเดต Token / สถานะเปิด-ปิด ของบอตแผนก 1 ใน 13 ตัว (เฉพาะ Admin)
 */
router.put('/bots/departments/:deptId', requireAdmin, async (req, res) => {
  try {
    const saved = await saveDepartmentBotConfig(req.params.deptId, req.body || {});
    return res.json({
      success: true,
      message: `บันทึกบอตแผนก ${saved.name} เรียบร้อยแล้ว`,
      data: saved
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถบันทึกบอตแผนกได้')
    });
  }
});

/**
 * เช็กโควตาของบอตแผนก 1 ใน 13 ตัว (เฉพาะ Admin)
 */
router.get('/bots/departments/:deptId/quota', requireAdmin, async (req, res) => {
  try {
    const depts = await getDepartmentBots();
    const dept = depts.find(d => d.id === req.params.deptId);
    if (!dept) return res.status(404).json({ success: false, message: 'ไม่พบบอตแผนกที่ระบุ' });
    const quota = await getTokenQuota(dept.channelAccessToken);
    return res.json({ success: true, data: quota });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถตรวจสอบโควตาบอตแผนกได้')
    });
  }
});

/**
 * อัปเดตการตั้งค่าบอตพร้อมกันหลายตัว (Bulk Update) - ต้องลงทะเบียนก่อน /bots/:id
 */
const handleBulkUpdate = async (req, res) => {
  try {
    const { botIds, updates } = req.body || {};
    if (!botIds || !Array.isArray(botIds) || botIds.length === 0) {
      return res.status(400).json({ success: false, message: 'กรุณาเลือกบอตอย่างน้อย 1 ตัว' });
    }
    await assertBotIdsAllowed(botIds, req.profile);
    if (updates?.classroom && !isClassroomAllowedForProfile(updates.classroom, req.profile)) {
      return res.status(403).json({ success: false, message: 'คุณไม่มีสิทธิ์เปลี่ยนห้องของบอตเป็นห้องอื่น' });
    }
    const updated = await bulkUpdateBots(botIds, updates || {});
    return res.json({
      success: true,
      message: `อัปเดตบอตจำนวน ${updated.length} ตัวสำเร็จ`,
      data: updated.map(sanitizeBotForClient)
    });
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถอัปเดตบอตแบบกลุ่มได้')
    });
  }
};

router.post('/bots/bulk', requireAdmin, handleBulkUpdate);
router.put('/bots/bulk', requireAdmin, handleBulkUpdate);

/**
 * ลบบอตหลายตัวพร้อมกัน (Bulk Delete) - เฉพาะ Admin
 */
router.delete('/bots/bulk', requireAdmin, async (req, res) => {
  try {
    const { botIds } = req.body || {};
    if (!botIds || !Array.isArray(botIds) || botIds.length === 0) {
      return res.status(400).json({ success: false, message: 'กรุณาเลือกบอตที่ต้องการลบ' });
    }
    await assertBotIdsAllowed(botIds, req.profile);
    const result = await bulkDeleteBots(botIds);
    return res.json({
      success: true,
      message: `ลบบอตสำเร็จ ${result.count} ตัว`,
      data: result
    });
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถลบบอตแบบกลุ่มได้')
    });
  }
});

/**
 * ตรวจสอบและยิงข้อความตามเวลาปัจจุบันทันที (เฉพาะ Admin)
 */
router.post('/bots/check-now', requireAdmin, strictActionLimiter, async (req, res) => {
  try {
    const results = await checkAndSendAlerts(true);
    res.json({
      success: true,
      message: results.length > 0
        ? `ระบบส่งแจ้งเตือนสำเร็จ ${results.filter(r => r.status === 'sent').length} บอต`
        : 'ไม่มีบอตที่เปิดใช้งานอยู่ หรือไม่มีบอตที่พร้อมส่ง',
      results
    });
  } catch (error) {
    console.error('[API /bots/check-now] Error:', error.message);
    res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการส่งแจ้งเตือน' });
  }
});

/**
 * ดึงข้อมูลบอตรายตัวตาม ID
 */
router.get('/bots/:id', requireOnboarded, async (req, res) => {
  try {
    const bot = await assertBotAccess(req.params.id, req.profile);
    if (!bot) return res.status(404).json({ success: false, message: 'ไม่พบบอต' });
    return res.json({ success: true, data: sanitizeBotForClient(bot) });
  } catch (error) {
    if (error.status === 403) {
      return res.status(403).json({ success: false, message: error.message });
    }
    console.error('[API /bots/:id] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถดึงข้อมูลบอตได้' });
  }
});

/**
 * ตรวจสอบโควตาข้อความ LINE ของบอต
 */
router.get('/bots/:id/quota', requireOnboarded, async (req, res) => {
  try {
    const bot = await assertBotAccess(req.params.id, req.profile);
    if (!bot) return res.status(404).json({ success: false, message: 'ไม่พบบอต' });
    const info = await getBotQuota(req.params.id);
    return res.json({ success: true, data: info });
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถตรวจสอบโควตาบอตได้')
    });
  }
});

/**
 * เพิ่มหรืออัปเดตการตั้งค่าบอต (เฉพาะ Admin จัดการ Token และห้อง)
 */
router.post('/bots', requireAdmin, async (req, res) => {
  try {
    const bot = { ...(req.body || {}) };
    if (!bot.name) {
      return res.status(400).json({ success: false, message: 'กรุณากรอกชื่อบอตให้ครบถ้วน' });
    }
    let existingBot = null;
    if (bot.id) {
      existingBot = await assertBotAccess(bot.id, req.profile);
    }
    const hasExistingToken = Boolean(existingBot && existingBot.channelAccessToken);
    if (!String(bot.channelAccessToken || '').trim() && !hasExistingToken) {
      return res.status(400).json({ success: false, message: 'กรุณากรอก Channel Access Token' });
    }
    if (req.profile.role !== 'admin') {
      const requestedRoom = (bot.classroom || '').trim();
      const targetRoom = requestedRoom || req.profile.assignedClassrooms[0];
      if (!isClassroomAllowedForProfile(targetRoom, req.profile)) {
        return res.status(403).json({
          success: false,
          message: 'คุณไม่มีสิทธิ์สร้างหรือแก้ไขบอตของห้องอื่น'
        });
      }
      bot.classroom = targetRoom;
      // เวลาและรูปแบบการแจ้งเตือนกำหนดโดยแอดมินเท่านั้น
      if (existingBot) {
        bot.time = existingBot.time || '08:30';
        bot.alertType = existingBot.alertType || 'present_absent';
        bot.calcMode = existingBot.calcMode || 'realtime';
        bot.enabled = existingBot.enabled;
      } else {
        bot.time = '08:30';
        bot.alertType = 'present_absent';
        bot.calcMode = 'realtime';
        bot.enabled = true;
      }
    }
    const saved = await upsertBot(bot);
    return res.json({ success: true, data: sanitizeBotForClient(saved, req.profile?.role === 'admin') });
  } catch (error) {
    const msg = sanitizeErrorMessage(error, 'ไม่สามารถบันทึกการตั้งค่าบอตได้');
    const statusCode = error.status || (/system-reserved|Invalid bot ID/i.test(msg) ? 400 : 500);
    return res.status(statusCode).json({ success: false, message: msg });
  }
});

/**
 * ลบบอต (เฉพาะ Admin)
 */
router.delete('/bots/:id', requireAdmin, async (req, res) => {
  try {
    const bot = await assertBotAccess(req.params.id, req.profile);
    if (!bot) return res.status(404).json({ success: false, message: 'ไม่พบบอตที่ต้องการลบ' });
    const ok = await deleteBot(req.params.id);
    return res.json({ success: ok, message: ok ? 'ลบบอตสำเร็จ' : 'ไม่พบบอตที่ต้องการลบ' });
  } catch (error) {
    const msg = sanitizeErrorMessage(error, 'ไม่สามารถลบบอตได้');
    const statusCode = error.status || (/system-reserved|Invalid bot ID/i.test(msg) ? 400 : 500);
    return res.status(statusCode).json({ success: false, message: msg });
  }
});

/**
 * สลับสถานะ เปิด/ปิด บอต (Scoped ตามสิทธิ์ห้องเรียน)
 */
router.post('/bots/:id/toggle', requireOnboarded, async (req, res) => {
  try {
    const existing = await assertBotAccess(req.params.id, req.profile);
    if (!existing) return res.status(404).json({ success: false, message: 'ไม่พบบอต' });
    const bot = await toggleBot(req.params.id);
    if (!bot) return res.status(404).json({ success: false, message: 'ไม่พบบอต' });
    return res.json({ success: true, data: sanitizeBotForClient(bot) });
  } catch (error) {
    const msg = sanitizeErrorMessage(error, 'ไม่สามารถสลับสถานะบอตได้');
    const statusCode = error.status || (/system-reserved|Invalid bot ID|ไม่พบบอต/i.test(msg) ? 400 : 500);
    return res.status(statusCode).json({ success: false, message: msg });
  }
});

/**
 * ทดสอบส่งข้อความแจ้งเตือนเข้ากลุ่ม LINE ทันที (Scoped ตามสิทธิ์ห้องเรียน)
 */
router.post('/bots/:id/test', requireOnboarded, strictActionLimiter, async (req, res) => {
  try {
    const bot = await assertBotAccess(req.params.id, req.profile);
    if (!bot) return res.status(404).json({ success: false, message: 'ไม่พบบอต' });
    const result = await testSendBot(req.params.id);
    return res.json({ success: true, message: result.message });
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถส่งข้อความทดสอบได้')
    });
  }
});

/**
 * ดึงรายการวันหยุดทั้งหมด และตรวจสอบสถานะวันหยุดของวันนี้ (เฉพาะ Admin)
 */
router.get('/holidays', requireAdmin, async (req, res) => {
  try {
    const holidays = await getAllHolidays();
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
    const todayStatus = await checkIsHoliday(todayStr);
    res.json({
      success: true,
      today: todayStr,
      isTodayHoliday: todayStatus.isHoliday,
      todayHolidayName: todayStatus.name,
      todayHolidayType: todayStatus.type,
      data: holidays
    });
  } catch (error) {
    console.error('[API /holidays] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดข้อมูลวันหยุดได้' });
  }
});

/**
 * เพิ่มหรืออัปเดตวันหยุด (เฉพาะ Admin)
 */
router.post('/holidays', requireAdmin, async (req, res) => {
  try {
    const { date, name, type } = req.body || {};
    if (!date || !name) {
      return res.status(400).json({ success: false, message: 'กรุณาระบุวันที่และชื่อวันหยุด' });
    }
    const result = await addHoliday({ date, name, type });
    return res.json({ success: true, message: 'บันทึกวันหยุดเรียบร้อยแล้ว', data: result.holiday });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถบันทึกวันหยุดได้')
    });
  }
});

/**
 * รีเซ็ตวันหยุดเป็นวันหยุดราชการมาตรฐาน (เฉพาะ Admin)
 */
router.post('/holidays/reset', requireAdmin, async (req, res) => {
  try {
    const holidays = await resetToOfficialHolidays();
    res.json({ success: true, message: 'รีเซ็ตวันหยุดราชการมาตรฐานเรียบร้อยแล้ว', data: holidays });
  } catch (error) {
    console.error('[API /holidays/reset] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถรีเซ็ตวันหยุดได้' });
  }
});

/**
 * ลบวันหยุดตามวันที่ (YYYY-MM-DD - เฉพาะ Admin)
 */
router.delete('/holidays/:date', requireAdmin, async (req, res) => {
  try {
    const { date } = req.params;
    const result = await deleteHoliday(date);
    res.json({ success: true, message: result.message || 'ลบวันหยุดเรียบร้อยแล้ว', data: result });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถลบวันหยุดได้')
    });
  }
});

// ============================================================================
// Admin User Management Routes (Whitelist & Classroom Role Assignment)
// ============================================================================

router.get('/admin/users', requireAdmin, async (req, res) => {
  try {
    const users = await listAllTeacherAccounts();
    return res.json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถโหลดรายชื่อผู้ใช้งานได้')
    });
  }
});

router.post('/admin/users', requireAdmin, async (req, res) => {
  try {
    const { emails, role = 'teacher', fullName = '' } = req.body || {};
    const added = await addTeacherWhitelist({ emails, role, fullName });
    return res.json({
      success: true,
      message: `เพิ่มอีเมลที่ได้รับอนุญาตสำเร็จ ${added.length} รายการ`,
      data: added
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถเพิ่มผู้ใช้งานได้')
    });
  }
});

router.put('/admin/users/:email', requireAdmin, async (req, res) => {
  try {
    const targetEmail = decodeURIComponent(req.params.email || '');
    const updated = await updateTeacherAccount(targetEmail, req.body || {});
    invalidateAuthCache(targetEmail);
    if (updated?.email && updated.email !== targetEmail.trim().toLowerCase()) {
      invalidateAuthCache(updated.email);
    }
    return res.json({
      success: true,
      message: 'อัปเดตข้อมูลผู้ใช้งานสำเร็จ',
      data: updated
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถอัปเดตข้อมูลผู้ใช้งานได้')
    });
  }
});

router.delete('/admin/users/:email', requireAdmin, async (req, res) => {
  try {
    const targetEmail = decodeURIComponent(req.params.email || '');
    await deleteTeacherAccount(targetEmail, req.profile.email);
    invalidateAuthCache(targetEmail);
    return res.json({ success: true, message: 'ลบบัญชีผู้ใช้งานสำเร็จ' });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถลบผู้ใช้งานได้')
    });
  }
});

export default router;
