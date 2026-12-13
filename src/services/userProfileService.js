import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import { getAllClassroomsList } from './attendanceService.js';

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizeClassroomName(room) {
  return String(room || '').replace(/[().\s-]/g, '').toLowerCase();
}

function getBootstrapAdminEmails() {
  return new Set(
    String(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map(normalizeEmail)
      .filter(Boolean)
  );
}

function mapRowToProfile(row) {
  if (!row) return null;
  const assignedClassrooms = Array.isArray(row.assigned_classrooms)
    ? row.assigned_classrooms.map(c => String(c || '').trim()).filter(Boolean)
    : [];
  const role = row.role === 'admin' ? 'admin' : 'teacher';
  const status = row.status || 'pending';
  return {
    email: normalizeEmail(row.email),
    userId: row.user_id || null,
    fullName: row.full_name || '',
    role,
    assignedClassrooms,
    status,
    needsClassroomSelection: role === 'teacher' && assignedClassrooms.length === 0,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null
  };
}

/**
 * Load or auto-bootstrap teacher/admin profile for an authenticated Supabase user
 */
export async function getTeacherProfileByAuthUser(authUser) {
  const email = normalizeEmail(authUser?.email);
  const userId = authUser?.id || null;
  if (!email) {
    return null;
  }

  const adminSet = getBootstrapAdminEmails();
  const isEnvAdmin = adminSet.has(email);

  if (!isSupabaseConfigured() || !supabase) {
    return {
      email,
      userId,
      fullName: '',
      role: isEnvAdmin ? 'admin' : 'teacher',
      assignedClassrooms: [],
      status: 'active',
      needsClassroomSelection: !isEnvAdmin
    };
  }

  try {
    const { data: existingRow, error } = await supabase
      .from('teacher_accounts')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (error) {
      console.error('[UserProfileService] Query teacher_accounts error:', error.message);
      if (isEnvAdmin) {
        return {
          email,
          userId,
          fullName: '',
          role: 'admin',
          assignedClassrooms: [],
          status: 'active',
          needsClassroomSelection: false
        };
      }
      throw new Error('ไม่สามารถตรวจสอบสิทธิ์ผู้ใช้งานได้');
    }

    if (existingRow) {
      const updates = {};
      if (userId && !existingRow.user_id && existingRow.status === 'active') {
        updates.user_id = userId;
      }
      if (isEnvAdmin && existingRow.role !== 'admin') {
        updates.role = 'admin';
      }

      if (Object.keys(updates).length > 0) {
        updates.updated_at = new Date().toISOString();
        const { data: updated } = await supabase
          .from('teacher_accounts')
          .update(updates)
          .eq('email', email)
          .select('*')
          .maybeSingle();
        if (updated) return mapRowToProfile(updated);
      }

      return mapRowToProfile(existingRow);
    }

    // Bootstrap first admin if teacher_accounts has no admins yet, or if listed in ADMIN_EMAILS
    const { count, error: countErr } = await supabase
      .from('teacher_accounts')
      .select('email', { count: 'exact', head: true })
      .eq('role', 'admin');

    const shouldBootstrapAdmin = isEnvAdmin || (!countErr && (count || 0) === 0);
    if (shouldBootstrapAdmin) {
      const now = new Date().toISOString();
      const { data: inserted, error: insertErr } = await supabase
        .from('teacher_accounts')
        .upsert({
          email,
          user_id: userId,
          full_name: authUser?.user_metadata?.full_name || 'ผู้ดูแลระบบ',
          role: 'admin',
          assigned_classrooms: [],
          status: 'active',
          updated_at: now
        })
        .select('*')
        .maybeSingle();

      if (!insertErr && inserted) {
        return mapRowToProfile(inserted);
      }
      return {
        email,
        userId,
        fullName: 'ผู้ดูแลระบบ',
        role: 'admin',
        assignedClassrooms: [],
        status: 'active',
        needsClassroomSelection: false
      };
    }

    return null;
  } catch (err) {
    console.error('[UserProfileService] getTeacherProfileByAuthUser error:', err.message);
    if (isEnvAdmin) {
      return {
        email,
        userId,
        fullName: '',
        role: 'admin',
        assignedClassrooms: [],
        status: 'active',
        needsClassroomSelection: false
      };
    }
    return null;
  }
}

export async function getWhitelistEntry(email) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !isSupabaseConfigured() || !supabase) return null;

  const { data, error } = await supabase
    .from('teacher_accounts')
    .select('*')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (error) {
    console.error('[UserProfileService] getWhitelistEntry error:', error.message);
    throw new Error('ไม่สามารถตรวจสอบรายชื่ออีเมลในระบบได้');
  }
  return mapRowToProfile(data);
}

export async function markTeacherRegistered(email, userId, fullName = '') {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !isSupabaseConfigured() || !supabase) return null;

  const updatePayload = {
    user_id: userId || null,
    status: 'active',
    updated_at: new Date().toISOString()
  };
  if (fullName && fullName.trim()) {
    updatePayload.full_name = fullName.trim();
  }

  const { data, error } = await supabase
    .from('teacher_accounts')
    .update(updatePayload)
    .eq('email', cleanEmail)
    .select('*')
    .maybeSingle();

  if (error) {
    console.error('[UserProfileService] markTeacherRegistered error:', error.message);
    return null;
  }
  return mapRowToProfile(data);
}

async function buildValidClassroomMap() {
  const validRooms = await getAllClassroomsList();
  const map = new Map();
  for (const r of validRooms || []) {
    const name = typeof r === 'string' ? r.trim() : String(r?.classroom || '').trim();
    if (!name) continue;
    const norm = normalizeClassroomName(name);
    if (norm && !map.has(norm)) {
      map.set(norm, name);
    }
  }
  return map;
}

export async function setMyClassrooms(profile, rawClassrooms) {
  if (!profile || profile.role !== 'teacher') {
    throw new Error('บัญชีนี้ไม่จำเป็นต้องเลือกห้องที่ปรึกษา');
  }
  if (profile.assignedClassrooms && profile.assignedClassrooms.length > 0) {
    throw new Error('บัญชีนี้ได้เลือกห้องที่ปรึกษาแล้ว หากต้องการเปลี่ยนกรุณาติดต่อผู้ดูแลระบบ');
  }

  const inputList = Array.isArray(rawClassrooms) ? rawClassrooms : [rawClassrooms];
  const validNormMap = await buildValidClassroomMap();

  const selected = [];
  const seen = new Set();
  for (const item of inputList) {
    const norm = normalizeClassroomName(item);
    if (!norm || !validNormMap.has(norm)) continue;
    const canonical = validNormMap.get(norm);
    if (!seen.has(canonical)) {
      seen.add(canonical);
      selected.push(canonical);
    }
  }

  if (selected.length === 0) {
    throw new Error('กรุณาเลือกห้องที่ปรึกษาที่ถูกต้องอย่างน้อย 1 ห้อง');
  }

  const { data, error } = await supabase
    .from('teacher_accounts')
    .update({
      assigned_classrooms: selected,
      status: 'active',
      updated_at: new Date().toISOString()
    })
    .eq('email', profile.email)
    .select('*')
    .maybeSingle();

  if (error) {
    console.error('[UserProfileService] setMyClassrooms error:', error.message);
    throw new Error('ไม่สามารถบันทึกห้องที่ปรึกษาได้');
  }

  return mapRowToProfile(data);
}

export async function listAllTeacherAccounts() {
  if (!isSupabaseConfigured() || !supabase) return [];
  const { data, error } = await supabase
    .from('teacher_accounts')
    .select('*')
    .order('role', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[UserProfileService] listAllTeacherAccounts error:', error.message);
    throw new Error('ไม่สามารถโหลดรายชื่อผู้ใช้งานได้');
  }
  return (data || []).map(mapRowToProfile);
}

export async function addTeacherWhitelist({ emails, role = 'teacher', fullName = '' }) {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('ระบบฐานข้อมูลไม่พร้อมใช้งาน');
  }

  const rawList = Array.isArray(emails)
    ? emails
    : String(emails || '').split(/[\s,;]+/);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const cleanEmails = [...new Set(rawList.map(normalizeEmail).filter(e => emailRegex.test(e)))];

  if (cleanEmails.length === 0) {
    throw new Error('กรุณาระบุอีเมลที่ถูกต้องอย่างน้อย 1 รายการ');
  }

  const safeRole = role === 'admin' ? 'admin' : 'teacher';
  const now = new Date().toISOString();

  // Preserve existing users' status/classrooms if already registered
  const { data: existingRows } = await supabase
    .from('teacher_accounts')
    .select('*')
    .in('email', cleanEmails);

  const existingMap = new Map((existingRows || []).map(r => [normalizeEmail(r.email), r]));

  const rowsToUpsert = cleanEmails.map(email => {
    const prev = existingMap.get(email);
    if (prev) {
      return {
        email,
        user_id: prev.user_id || null,
        full_name: fullName.trim() || prev.full_name || '',
        role: safeRole,
        assigned_classrooms: Array.isArray(prev.assigned_classrooms) ? prev.assigned_classrooms : [],
        status: prev.status || 'pending',
        updated_at: now
      };
    }
    return {
      email,
      user_id: null,
      full_name: cleanEmails.length === 1 ? fullName.trim() : '',
      role: safeRole,
      assigned_classrooms: [],
      status: 'pending',
      created_at: now,
      updated_at: now
    };
  });

  const { data, error } = await supabase
    .from('teacher_accounts')
    .upsert(rowsToUpsert)
    .select('*');

  if (error) {
    console.error('[UserProfileService] addTeacherWhitelist error:', error.message);
    throw new Error('ไม่สามารถเพิ่มรายชื่ออีเมลได้');
  }

  return (data || []).map(mapRowToProfile);
}

export async function updateTeacherAccount(targetEmail, { newEmail, newPassword, role, assignedClassrooms, status, fullName }) {
  const cleanEmail = normalizeEmail(targetEmail);
  if (!cleanEmail) throw new Error('ไม่พบอีเมลที่ระบุ');

  const { data: existing, error: findErr } = await supabase
    .from('teacher_accounts')
    .select('*')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (findErr) {
    console.error('[UserProfileService] findTeacherAccount error:', findErr.message);
    throw new Error('ไม่สามารถตรวจสอบข้อมูลผู้ใช้งานได้');
  }
  if (!existing) {
    throw new Error('ไม่พบบัญชีผู้ใช้งานนี้');
  }

  const updates = { updated_at: new Date().toISOString() };

  const cleanNewEmail = typeof newEmail === 'string' && newEmail.trim()
    ? normalizeEmail(newEmail)
    : cleanEmail;

  if (cleanNewEmail !== cleanEmail) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanNewEmail)) {
      throw new Error('รูปแบบอีเมลใหม่ไม่ถูกต้อง');
    }
    const { data: conflict } = await supabase
      .from('teacher_accounts')
      .select('email')
      .eq('email', cleanNewEmail)
      .maybeSingle();
    if (conflict) {
      throw new Error('อีเมลใหม่นี้มีอยู่ในระบบแล้ว');
    }
    updates.email = cleanNewEmail;
  }

  const cleanPassword = typeof newPassword === 'string' ? newPassword : '';
  if (cleanPassword.length > 0 && cleanPassword.length < 6) {
    throw new Error('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
  }

  if (existing.user_id && supabase?.auth?.admin?.updateUserById) {
    const authUpdates = {};
    if (cleanNewEmail !== cleanEmail) {
      authUpdates.email = cleanNewEmail;
      authUpdates.email_confirm = true;
    }
    if (cleanPassword) {
      authUpdates.password = cleanPassword;
    }
    if (Object.keys(authUpdates).length > 0) {
      const { error: authErr } = await supabase.auth.admin.updateUserById(existing.user_id, authUpdates);
      if (authErr) {
        console.error('[UserProfileService] updateUserById error:', authErr.message);
        throw new Error(`ไม่สามารถอัปเดตข้อมูลเข้าสู่ระบบได้: ${authErr.message}`);
      }
    }
  } else if (cleanPassword) {
    throw new Error('บัญชีนี้ยังไม่ได้ลงทะเบียนรหัสผ่านในระบบ กรุณาให้ผู้ใช้ลงทะเบียนผ่าน OTP ก่อน');
  }

  if (role === 'admin' || role === 'teacher') {
    updates.role = role;
  }
  if (status === 'pending' || status === 'active' || status === 'suspended') {
    updates.status = status;
    if (status === 'pending') {
      updates.user_id = null;
      if (existing.user_id && supabase?.auth?.admin?.deleteUser) {
        await supabase.auth.admin.deleteUser(existing.user_id).catch(() => {});
      }
    }
  }
  if (typeof fullName === 'string') {
    updates.full_name = fullName.trim();
  }
  if (Array.isArray(assignedClassrooms)) {
    const validNormMap = await buildValidClassroomMap();
    const cleaned = [];
    const seen = new Set();
    for (const item of assignedClassrooms) {
      const canonical = validNormMap.get(normalizeClassroomName(item));
      if (canonical && !seen.has(canonical)) {
        seen.add(canonical);
        cleaned.push(canonical);
      }
    }
    updates.assigned_classrooms = cleaned;
  }

  const { data, error } = await supabase
    .from('teacher_accounts')
    .update(updates)
    .eq('email', cleanEmail)
    .select('*')
    .maybeSingle();

  if (error) {
    console.error('[UserProfileService] updateTeacherAccount error:', error.message);
    throw new Error('ไม่สามารถอัปเดตข้อมูลผู้ใช้งานได้');
  }
  if (!data) {
    throw new Error('ไม่พบบัญชีผู้ใช้งานนี้');
  }
  return mapRowToProfile(data);
}

export async function deleteTeacherAccount(targetEmail, actorEmail) {
  const cleanTarget = normalizeEmail(targetEmail);
  const cleanActor = normalizeEmail(actorEmail);
  if (!cleanTarget) throw new Error('ไม่พบอีเมลที่ระบุ');
  if (cleanTarget === cleanActor) {
    throw new Error('ไม่สามารถลบบัญชีผู้ดูแลระบบของตัวเองได้');
  }

  const { data: existing } = await supabase
    .from('teacher_accounts')
    .select('user_id')
    .eq('email', cleanTarget)
    .maybeSingle();

  const { error } = await supabase
    .from('teacher_accounts')
    .delete()
    .eq('email', cleanTarget);

  if (error) {
    console.error('[UserProfileService] deleteTeacherAccount error:', error.message);
    throw new Error('ไม่สามารถลบผู้ใช้งานได้');
  }

  if (existing?.user_id && supabase?.auth?.admin?.deleteUser) {
    await supabase.auth.admin.deleteUser(existing.user_id).catch(() => {});
  }

  return true;
}

export function isClassroomAllowedForProfile(classroom, profile) {
  if (!profile) return false;
  if (profile.role === 'admin') return true;
  const targetNorm = normalizeClassroomName(classroom);
  if (!targetNorm || targetNorm === 'ทั้งหมด') return false;
  return (profile.assignedClassrooms || []).some(r => normalizeClassroomName(r) === targetNorm);
}

export function filterRecordsByProfileClassrooms(records, profile, getRoom = r => r.classroom) {
  if (!profile) return [];
  if (profile.role === 'admin') return records;
  const allowedSet = new Set((profile.assignedClassrooms || []).map(normalizeClassroomName));
  if (allowedSet.size === 0) return [];
  return (records || []).filter(item => allowedSet.has(normalizeClassroomName(getRoom(item))));
}
