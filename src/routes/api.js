import crypto from 'crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  getOverviewStats,
  searchStudents,
  getStudentById,
  loadAllStudents,
  getAllClassroomsList
} from '../services/attendanceService.js';
import { getAbsentReport } from '../services/absentService.js';
import {
  getBotData,
  getBotById,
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
import { testSendBot, getBotQuota } from '../services/notificationService.js';
import { checkAndSendAlerts } from '../services/schedulerService.js';
import { getLiveScanFeed } from '../services/scanService.js';
import { getPublicSupabaseConfig, isSupabaseConfigured } from '../services/supabaseClient.js';
import {
  requireAuth,
  verifySupabaseToken,
  setSessionCookie,
  clearSessionCookie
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
export function sanitizeBotForClient(bot) {
  if (!bot) return null;
  const token = bot.channelAccessToken || '';
  return {
    ...bot,
    channelAccessToken: '',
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

  setSessionCookie(req, res, accessToken);
  return res.json({
    success: true,
    user: {
      id: result.user.id,
      email: result.user.email || ''
    }
  });
});

/**
 * ล้าง HttpOnly Session Cookie
 */
router.post('/auth/logout', (req, res) => {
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
 * สถิติภาพรวม
 */
router.get('/overview', async (req, res) => {
  try {
    const stats = await getOverviewStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('[API /overview] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดสถิติภาพรวมได้' });
  }
});

/**
 * ค้นหาและกรองรายชื่อนักเรียน
 */
router.get('/students', async (req, res) => {
  try {
    const { search = '', grade = '', class: classroom = '', status = '', page = 1, limit = 50 } = req.query;

    let students = await searchStudents(search, grade, classroom);

    if (status) {
      students = students.filter(s => s.status === status);
    }

    const total = students.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(200, parseInt(limit, 10) || 50));
    const startIndex = (pageNum - 1) * limitNum;
    const paginated = students.slice(startIndex, startIndex + limitNum);

    res.json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      data: paginated
    });
  } catch (error) {
    console.error('[API /students] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดข้อมูลนักเรียนได้' });
  }
});

/**
 * ดึงข้อมูลนักเรียนรายบุคคลตามรหัสนักเรียน
 */
router.get('/students/:id', async (req, res) => {
  try {
    const student = await getStudentById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'ไม่พบข้อมูลนักเรียนรหัสนี้' });
    }
    return res.json({ success: true, data: student });
  } catch (error) {
    console.error('[API /students/:id] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถดึงข้อมูลนักเรียนได้' });
  }
});

/**
 * ดึงรายชื่อคนไม่มาเข้าแถวประจำวัน
 */
router.get('/absent', async (req, res) => {
  try {
    const { class: classroom, search = '' } = req.query;
    const report = await getAbsentReport();

    let students = report.students || [];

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

    res.json({
      success: true,
      date: report.date,
      totalAbsent: report.totalAbsent,
      filteredCount: students.length,
      classrooms: Object.keys(report.byClassroom || {}),
      data: students
    });
  } catch (error) {
    console.error('[API /absent] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดรายชื่อคนขาดแถวได้' });
  }
});

/**
 * รีเฟรชข้อมูล (บังคับโหลดใหม่จากแหล่งข้อมูล)
 */
router.post('/refresh', strictActionLimiter, async (req, res) => {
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
 * ดึงรายการสแกนเข้าแถวสดแบบเรียลไทม์ (Live Scan Feed)
 * (ตัด teacherId/UID ของครูออกจาก response)
 */
router.get('/scans/live', async (req, res) => {
  try {
    const { search = '', class: classroom = '', teacher = '', limit = 100 } = req.query;
    const feed = await getLiveScanFeed(false);

    let filtered = feed.scans || [];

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
    const safeTeacherStats = (feed.teacherStats || []).map(sanitizeTeacherStat);

    res.json({
      success: true,
      date: feed.date,
      totalScanned: feed.totalScanned,
      filteredCount: filtered.length,
      latestTime: feed.latestTime,
      latestStudent: feed.latestStudent,
      teacherStats: safeTeacherStats,
      classroomStats: feed.classroomStats,
      data: items
    });
  } catch (error) {
    console.error('[API /scans/live] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดรายการสแกนสดได้' });
  }
});

/**
 * บังคับรีเฟรชข้อมูลการสแกนสด
 */
router.post('/scans/refresh', strictActionLimiter, async (req, res) => {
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
 * ดึงรายชื่อกลุ่มเรียน/ห้องเรียนทั้งหมด
 */
router.get('/classrooms', async (req, res) => {
  try {
    const list = await getAllClassroomsList();
    res.json({ success: true, data: list });
  } catch (error) {
    console.error('[API /classrooms] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดรายชื่อห้องเรียนได้' });
  }
});

/**
 * ดึงรายการบอตและการตั้งค่าแจ้งเตือนทั้งหมด
 */
router.get('/bots', async (req, res) => {
  try {
    const data = await getBotData();
    const sanitizedBots = (data.bots || []).map(sanitizeBotForClient);
    res.json({ success: true, data: { ...data, bots: sanitizedBots } });
  } catch (error) {
    console.error('[API /bots] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลดข้อมูลบอตได้' });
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
    const updated = await bulkUpdateBots(botIds, updates || {});
    return res.json({
      success: true,
      message: `อัปเดตบอตจำนวน ${updated.length} ตัวสำเร็จ`,
      data: updated.map(sanitizeBotForClient)
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถอัปเดตบอตแบบกลุ่มได้')
    });
  }
};

router.post('/bots/bulk', handleBulkUpdate);
router.put('/bots/bulk', handleBulkUpdate);

/**
 * ลบบอตหลายตัวพร้อมกัน (Bulk Delete) - ต้องลงทะเบียนก่อน /bots/:id
 */
router.delete('/bots/bulk', async (req, res) => {
  try {
    const { botIds } = req.body || {};
    if (!botIds || !Array.isArray(botIds) || botIds.length === 0) {
      return res.status(400).json({ success: false, message: 'กรุณาเลือกบอตที่ต้องการลบ' });
    }
    const result = await bulkDeleteBots(botIds);
    return res.json({
      success: true,
      message: `ลบบอตสำเร็จ ${result.count} ตัว`,
      data: result
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถลบบอตแบบกลุ่มได้')
    });
  }
});

/**
 * ตรวจสอบและยิงข้อความตามเวลาปัจจุบันทันที - ต้องลงทะเบียนก่อน /bots/:id
 */
router.post('/bots/check-now', strictActionLimiter, async (req, res) => {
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
router.get('/bots/:id', async (req, res) => {
  try {
    const bot = await getBotById(req.params.id);
    if (!bot) return res.status(404).json({ success: false, message: 'ไม่พบบอต' });
    return res.json({ success: true, data: sanitizeBotForClient(bot) });
  } catch (error) {
    console.error('[API /bots/:id] Error:', error.message);
    return res.status(500).json({ success: false, message: 'ไม่สามารถดึงข้อมูลบอตได้' });
  }
});

/**
 * ตรวจสอบโควตาข้อความ LINE ของบอต
 */
router.get('/bots/:id/quota', async (req, res) => {
  try {
    const info = await getBotQuota(req.params.id);
    res.json({ success: true, data: info });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถตรวจสอบโควตาบอตได้')
    });
  }
});

/**
 * เพิ่มหรืออัปเดตการตั้งค่าบอต
 */
router.post('/bots', async (req, res) => {
  try {
    const bot = req.body || {};
    if (!bot.name || !bot.targetGroupId) {
      return res.status(400).json({ success: false, message: 'กรุณากรอกชื่อบอตและ Group ID ให้ครบถ้วน' });
    }
    const saved = await upsertBot(bot);
    return res.json({ success: true, data: sanitizeBotForClient(saved) });
  } catch (error) {
    const msg = sanitizeErrorMessage(error, 'ไม่สามารถบันทึกการตั้งค่าบอตได้');
    const statusCode = /system-reserved|Invalid bot ID/i.test(msg) ? 400 : 500;
    return res.status(statusCode).json({ success: false, message: msg });
  }
});

/**
 * ลบบอต
 */
router.delete('/bots/:id', async (req, res) => {
  try {
    const ok = await deleteBot(req.params.id);
    return res.json({ success: ok, message: ok ? 'ลบบอตสำเร็จ' : 'ไม่พบบอตที่ต้องการลบ' });
  } catch (error) {
    const msg = sanitizeErrorMessage(error, 'ไม่สามารถลบบอตได้');
    const statusCode = /system-reserved|Invalid bot ID/i.test(msg) ? 400 : 500;
    return res.status(statusCode).json({ success: false, message: msg });
  }
});

/**
 * สลับสถานะ เปิด/ปิด บอต
 */
router.post('/bots/:id/toggle', async (req, res) => {
  try {
    const bot = await toggleBot(req.params.id);
    if (!bot) return res.status(404).json({ success: false, message: 'ไม่พบบอต' });
    return res.json({ success: true, data: sanitizeBotForClient(bot) });
  } catch (error) {
    const msg = sanitizeErrorMessage(error, 'ไม่สามารถสลับสถานะบอตได้');
    const statusCode = /system-reserved|Invalid bot ID|ไม่พบบอต/i.test(msg) ? 400 : 500;
    return res.status(statusCode).json({ success: false, message: msg });
  }
});

/**
 * ทดสอบส่งข้อความแจ้งเตือนเข้ากลุ่ม LINE ทันที
 */
router.post('/bots/:id/test', strictActionLimiter, async (req, res) => {
  try {
    const result = await testSendBot(req.params.id);
    res.json({ success: true, message: result.message });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: sanitizeErrorMessage(error, 'ไม่สามารถส่งข้อความทดสอบได้')
    });
  }
});

/**
 * ดึงรายการวันหยุดทั้งหมด และตรวจสอบสถานะวันหยุดของวันนี้
 */
router.get('/holidays', async (req, res) => {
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
 * เพิ่มหรืออัปเดตวันหยุด
 */
router.post('/holidays', async (req, res) => {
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
 * รีเซ็ตวันหยุดเป็นวันหยุดราชการมาตรฐาน
 */
router.post('/holidays/reset', async (req, res) => {
  try {
    const holidays = await resetToOfficialHolidays();
    res.json({ success: true, message: 'รีเซ็ตวันหยุดราชการมาตรฐานเรียบร้อยแล้ว', data: holidays });
  } catch (error) {
    console.error('[API /holidays/reset] Error:', error.message);
    res.status(500).json({ success: false, message: 'ไม่สามารถรีเซ็ตวันหยุดได้' });
  }
});

/**
 * ลบวันหยุดตามวันที่ (YYYY-MM-DD)
 */
router.delete('/holidays/:date', async (req, res) => {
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

export default router;
