import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import { resetBotSentHistory } from './schedulerService.js';
import {
  DEPARTMENT_BOT_GROUPS,
  findDepartmentBotForClassroom,
  getDepartmentBotDefinition
} from '../config/departmentBots.js';

const GLOBAL_SCHEDULE_ID = '__system_global_schedule';
const DEPT_BOT_PREFIX = '__system_dept_';
const BIND_CODE_PREFIX = '__system_bind_';
const DEFAULT_GLOBAL_SETTINGS = {
  enabled: true,
  time: '08:30',
  alertType: 'present_absent',
  calcMode: 'realtime'
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BUNDLED_DATA_FILE = path.resolve(__dirname, '../../data/botConfigs.json');
const TMP_DATA_FILE = path.join('/tmp', 'botConfigs.json');
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_FILE = IS_VERCEL ? TMP_DATA_FILE : BUNDLED_DATA_FILE;

function isReservedSystemId(id) {
  return typeof id === 'string' && id.trim().startsWith('__system_');
}

function assertMutableBotId(id) {
  if (!id || typeof id !== 'string' || !id.trim()) {
    throw new Error('Invalid bot ID');
  }
  const clean = id.trim();
  if (isReservedSystemId(clean)) {
    throw new Error('Cannot modify or delete system-reserved IDs');
  }
  return clean;
}

// In-memory cache for fast local access
let cache = {
  bots: [],
  knownGroups: []
};

/**
 * โหลดข้อมูลเริ่มต้นจากไฟล์ JSON ในเครื่อง (เร็วที่สุด 0ms)
 * รองรับทั้ง Local Environment และ Vercel Serverless Function (/tmp writable)
 */
function readLocalFile() {
  try {
    let targetPath = DATA_FILE;
    if (IS_VERCEL && !fs.existsSync(TMP_DATA_FILE) && fs.existsSync(BUNDLED_DATA_FILE)) {
      try {
        fs.copyFileSync(BUNDLED_DATA_FILE, TMP_DATA_FILE);
      } catch {
        targetPath = BUNDLED_DATA_FILE;
      }
    }

    if (!fs.existsSync(targetPath)) {
      if (fs.existsSync(BUNDLED_DATA_FILE)) {
        targetPath = BUNDLED_DATA_FILE;
      } else {
        const initial = { bots: [], knownGroups: [] };
        try {
          const dir = path.dirname(targetPath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(targetPath, JSON.stringify(initial, null, 2), 'utf8');
        } catch {}
        return initial;
      }
    }

    const content = fs.readFileSync(targetPath, 'utf8');
    const parsed = JSON.parse(content || '{"bots":[],"knownGroups":[]}');
    if (!parsed.bots) parsed.bots = [];
    if (!parsed.knownGroups) parsed.knownGroups = [];
    return parsed;
  } catch (err) {
    console.error('[BotConfigService] อ่านไฟล์ JSON ล้มเหลว:', err.message);
    return { bots: [], knownGroups: [] };
  }
}

/**
 * บันทึกลงไฟล์ JSON ในเครื่อง พร้อม Fallback กรณี Read-Only File System
 */
function writeLocalFile(data) {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[BotConfigService] บันทึกไฟล์ JSON หลักล้มเหลว:', err.message);
    if (DATA_FILE !== TMP_DATA_FILE) {
      try {
        const tmpDir = path.dirname(TMP_DATA_FILE);
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
        fs.writeFileSync(TMP_DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
        return true;
      } catch (tmpErr) {
        console.error('[BotConfigService] บันทึกไฟล์ /tmp ล้มเหลว:', tmpErr.message);
      }
    }
    return false;
  }
}

/**
 * แปลง row จาก Supabase bot_configs มาเป็น Bot Model
 */
function mapFromSupabase(row) {
  let alertType = row.alert_type || 'present_absent';
  let calcMode = 'realtime';

  if (alertType.includes('|')) {
    const parts = alertType.split('|');
    alertType = parts[0] || 'present_absent';
    calcMode = parts[1] || 'realtime';
  } else if (row.calc_mode) {
    calcMode = row.calc_mode;
  }

  return {
    id: row.id,
    name: row.name || 'บอตแจ้งเตือน',
    channelAccessToken: row.channel_access_token || '',
    targetGroupId: row.target_group_id || '',
    classroom: row.classroom || 'ทั้งหมด',
    time: row.time || '08:30',
    alertType,
    calcMode,
    enabled: row.enabled !== false,
    lastSentDate: row.last_sent_date || '',
    updatedAt: row.updated_at || row.created_at || new Date().toISOString()
  };
}

/**
 * ดึงข้อมูลการตั้งค่าบอตทั้งหมด
 * อ่านจาก Local File เสมอเพื่อความเร็ว และดึง Supabase อัปเดตควบคู่
 */
export async function getBotData() {
  const local = readLocalFile();

  if (isSupabaseConfigured() && supabase) {
    try {
      // ใช้ Timeout 5 วินาที เพื่อไม่ให้เซิร์ฟเวอร์ค้างกรณีเน็ตช้าหรือ Supabase ล่ม
      const fetchPromise = Promise.all([
        supabase.from('bot_configs').select('*').order('created_at', { ascending: true }),
        supabase.from('known_groups').select('*').order('last_seen', { ascending: false })
      ]);
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000));

      const [botsRes, groupsRes] = await Promise.race([fetchPromise, timeoutPromise]);

      if (botsRes?.error) {
        console.error('[BotConfigService] Supabase select error:', botsRes.error.message);
      }

      if (botsRes && !botsRes.error && Array.isArray(botsRes.data)) {
        const bots = botsRes.data
          .filter(row => !row.id.startsWith('__system_'))
          .map(mapFromSupabase);
        const knownGroups = (groupsRes?.data || []).map(g => ({
          groupId: g.group_id,
          groupName: g.group_name || `กลุ่ม (${g.group_id.substring(0, 8)}...)`,
          lastSeen: g.last_seen
        }));

        cache = { bots, knownGroups };
        writeLocalFile(cache);
        return cache;
      }
    } catch {
      // Supabase timeout or unreachable -> ใช้ Local File ทันที
    }
  }

  cache = local;
  return cache;
}

/**
 * ดึงข้อมูลบอตรายตัวตาม ID
 */
export async function getBotById(id) {
  const data = await getBotData();
  return data.bots.find(b => b.id === id) || null;
}

/**
 * Execute a Supabase mutation with timeout and explicit error checking
 */
async function runSupabaseMutation(sbPromise, actionLabel, timeoutMs = 8000) {
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Supabase request timed out')), timeoutMs)
  );
  const res = await Promise.race([sbPromise, timeoutPromise]);
  if (res && res.error) {
    console.error(`[BotConfigService] Supabase ${actionLabel} error:`, res.error.message, res.error.code || '');
    throw new Error('บันทึกข้อมูลลงฐานข้อมูลไม่สำเร็จ (กรุณาตรวจสอบสิทธิ์ฐานข้อมูล หรือ RLS Policy)');
  }
  return res;
}

/**
 * บันทึกหรืออัปเดตบอต (เพิ่มใหม่ / แก้ไข)
 */
export async function upsertBot(botInput) {
  const localData = readLocalFile();
  if (!localData.bots) localData.bots = [];

  const nowStr = new Date().toISOString();
  const rawId = botInput.id !== undefined && botInput.id !== null ? String(botInput.id).trim() : '';
  if (rawId && isReservedSystemId(rawId)) {
    throw new Error('Cannot create or update system-reserved IDs');
  }
  const id = rawId || `bot_${Date.now()}`;
  
  // ค้นหา bot เดิมจากทั้ง cache และ localData เพื่อความแน่นอน ป้องกันข้อมูล Token สูญหาย
  let existing = (cache.bots || []).find(b => b.id === id) || localData.bots.find(b => b.id === id);
  if (!existing && rawId && isSupabaseConfigured() && supabase) {
    try {
      const sbRes = await supabase.from('bot_configs').select('*').eq('id', id).maybeSingle();
      if (sbRes.data) existing = mapFromSupabase(sbRes.data);
    } catch {}
  }

  // ตรวจสอบ Token: หากไม่ได้ระบุ หรือเป็นค่าที่ถูก Mask ไว้ (เช่น มี ... หรือ ***) ให้ใช้ Token เดิมที่ปลอดภัย
  let finalToken = (botInput.channelAccessToken || '').trim();
  if (!finalToken || finalToken.includes('...') || finalToken === '***' || /^\*+$/.test(finalToken)) {
    finalToken = existing?.channelAccessToken || '';
  }

  const cleanBot = {
    id,
    name: (botInput.name || existing?.name || 'บอตแจ้งเตือน').trim(),
    channelAccessToken: finalToken,
    targetGroupId: (botInput.targetGroupId || existing?.targetGroupId || '').trim(),
    classroom: (botInput.classroom || existing?.classroom || 'ทั้งหมด').trim(),
    time: (botInput.time || existing?.time || '08:30').trim(),
    alertType: botInput.alertType || existing?.alertType || 'present_absent',
    calcMode: botInput.calcMode || existing?.calcMode || 'realtime',
    enabled: botInput.enabled !== undefined ? botInput.enabled : (existing ? existing.enabled : true),
    lastSentDate: existing ? existing.lastSentDate || '' : '',
    updatedAt: nowStr
  };

  const idx = localData.bots.findIndex(b => b.id === id);
  if (idx >= 0) {
    localData.bots[idx] = cleanBot;
  } else {
    localData.bots.push(cleanBot);
  }

  // อัปเดต In-memory cache ทันที (0ms)
  if (!cache.bots) cache.bots = [];
  const cIdx = cache.bots.findIndex(b => b.id === id);
  if (cIdx >= 0) {
    cache.bots[cIdx] = cleanBot;
  } else {
    cache.bots.push(cleanBot);
  }

  // บันทึกลง Local File ทันที
  writeLocalFile(localData);

  // รีเซ็ตประวัติการส่ง เพื่อให้สามารถทดสอบส่งเวลาใหม่ได้ทันที
  try {
    resetBotSentHistory(id);
  } catch {
    // Ignore
  }

  // ซิงค์ไปยัง Supabase ทันที พร้อมตรวจสอบ error จริง
  if (isSupabaseConfigured() && supabase) {
    const compoundAlertType = `${cleanBot.alertType}|${cleanBot.calcMode || 'realtime'}`;
    await runSupabaseMutation(
      supabase.from('bot_configs').upsert({
        id: cleanBot.id,
        name: cleanBot.name,
        channel_access_token: cleanBot.channelAccessToken,
        target_group_id: cleanBot.targetGroupId,
        classroom: cleanBot.classroom,
        time: cleanBot.time,
        alert_type: compoundAlertType,
        enabled: cleanBot.enabled,
        updated_at: nowStr
      }),
      'upsert'
    );
  }

  return cleanBot;
}

/**
 * ลบบอต
 */
export async function deleteBot(id) {
  const cleanId = assertMutableBotId(id);
  const localData = readLocalFile();
  if (!localData.bots) localData.bots = [];

  // นำออกจาก localData และ cache ทันที
  localData.bots = localData.bots.filter(b => b.id !== cleanId);
  writeLocalFile(localData);

  if (cache && Array.isArray(cache.bots)) {
    cache.bots = cache.bots.filter(b => b.id !== cleanId);
  }

  // รอให้ Supabase ทำการลบจริง เพื่อป้องกันการดึง bot เก่ากลับมาฟื้นคืนชีพ
  if (isSupabaseConfigured() && supabase) {
    await runSupabaseMutation(
      supabase.from('bot_configs').delete().eq('id', cleanId),
      'delete'
    );
  }

  try {
    resetBotSentHistory(cleanId);
  } catch {
    // Ignore
  }

  return true;
}

/**
 * สลับสถานะเปิด / ปิด การทำงานของบอต
 */
export async function toggleBot(id) {
  const cleanId = assertMutableBotId(id);
  const bot = await getBotById(cleanId);
  if (!bot) throw new Error('ไม่พบบอตที่ระบุ');

  bot.enabled = !bot.enabled;
  return await upsertBot(bot);
}

/**
 * อัปเดตเวลาที่ส่งล่าสุด
 */
export async function updateLastSent(id, dateStr) {
  const localData = readLocalFile();
  const bot = localData.bots.find(b => b.id === id);
  if (bot) {
    bot.lastSentDate = dateStr;
    writeLocalFile(localData);
  }

  if (isSupabaseConfigured() && supabase) {
    Promise.resolve(supabase.from('bot_configs').update({
      last_sent_date: dateStr,
      updated_at: new Date().toISOString()
    }).eq('id', id)).then(({ error }) => {
      if (error) console.warn('[BotConfigService] updateLastSent warning:', error.message);
    }).catch((err) => {
      console.warn('[BotConfigService] updateLastSent error:', err?.message || err);
    });
  }
}

/**
 * บันทึก Group ID ที่บอตเคยได้รับข้อความ
 */
export async function recordKnownGroup(groupId, groupName = '') {
  if (!groupId) return;
  const nowStr = new Date().toISOString();

  const data = readLocalFile();
  if (!data.knownGroups) data.knownGroups = [];

  const existing = data.knownGroups.find(g => g.groupId === groupId);
  if (existing) {
    existing.lastSeen = nowStr;
    if (groupName) existing.groupName = groupName;
  } else {
    data.knownGroups.push({
      groupId,
      groupName: groupName || `กลุ่ม (${groupId.substring(0, 8)}...)`,
      lastSeen: nowStr
    });
  }
  writeLocalFile(data);

  if (isSupabaseConfigured() && supabase) {
    Promise.resolve(supabase.from('known_groups').upsert({
      group_id: groupId,
      group_name: groupName || `กลุ่ม (${groupId.substring(0, 8)}...)`,
      last_seen: nowStr
    })).then(({ error }) => {
      if (error) console.warn('[BotConfigService] recordKnownGroup warning:', error.message);
    }).catch((err) => {
      console.warn('[BotConfigService] recordKnownGroup error:', err?.message || err);
    });
  }
}

/**
 * อัปเดตการตั้งค่าบอตหลายตัวพร้อมกัน (Bulk Update)
 * ทำงานแบบ High-Speed Batch ในรอบเดียว
 */
export async function bulkUpdateBots(botIds, updates = {}) {
  if (!Array.isArray(botIds) || botIds.length === 0) {
    throw new Error('กรุณาเลือกบอตที่ต้องการตั้งค่าอย่างน้อย 1 ตัว');
  }
  const cleanIds = botIds.map(assertMutableBotId);

  const localData = readLocalFile();
  if (!localData.bots) localData.bots = [];

  const nowStr = new Date().toISOString();
  const updatedBots = [];
  const sbRows = [];

  for (const id of cleanIds) {
    let idx = localData.bots.findIndex(b => b.id === id);
    let existing = idx >= 0 ? localData.bots[idx] : (cache.bots || []).find(b => b.id === id);
    if (!existing) continue;

    const modified = {
      ...existing,
      time: updates.time || existing.time || '08:30',
      enabled: updates.enabled !== undefined ? updates.enabled : existing.enabled,
      alertType: updates.alertType || existing.alertType || 'present_absent',
      calcMode: updates.calcMode || existing.calcMode || 'realtime',
      updatedAt: nowStr
    };

    if (idx >= 0) {
      localData.bots[idx] = modified;
    } else {
      localData.bots.push(modified);
    }
    updatedBots.push(modified);

    sbRows.push({
      id: modified.id,
      name: modified.name,
      channel_access_token: modified.channelAccessToken,
      target_group_id: modified.targetGroupId,
      classroom: modified.classroom,
      time: modified.time,
      alert_type: `${modified.alertType}|${modified.calcMode || 'realtime'}`,
      enabled: modified.enabled,
      updated_at: nowStr
    });

    try { resetBotSentHistory(id); } catch {}
  }

  // อัปเดต Cache และ Local File
  writeLocalFile(localData);
  cache = localData;

  // Batch Upsert ไปยัง Supabase ในรอบเดียว
  if (isSupabaseConfigured() && supabase && sbRows.length > 0) {
    await runSupabaseMutation(
      supabase.from('bot_configs').upsert(sbRows),
      'bulk upsert'
    );
  }

  return updatedBots;
}

/**
 * ลบบอตหลายตัวพร้อมกัน (Bulk Delete)
 * ทำงานแบบ High-Speed Batch ในรอบเดียว
 */
export async function bulkDeleteBots(botIds) {
  if (!Array.isArray(botIds) || botIds.length === 0) {
    throw new Error('กรุณาเลือกบอตที่ต้องการลบ');
  }
  const cleanIds = botIds.map(assertMutableBotId);

  const localData = readLocalFile();
  if (!localData.bots) localData.bots = [];

  localData.bots = localData.bots.filter(b => !cleanIds.includes(b.id));
  writeLocalFile(localData);

  if (cache && Array.isArray(cache.bots)) {
    cache.bots = cache.bots.filter(b => !cleanIds.includes(b.id));
  }

  if (isSupabaseConfigured() && supabase) {
    await runSupabaseMutation(
      supabase.from('bot_configs').delete().in('id', cleanIds),
      'bulk delete'
    );
  }

  for (const id of cleanIds) {
    try { resetBotSentHistory(id); } catch {}
  }

  return { success: true, count: cleanIds.length };
}

/**
 * ดึงการตั้งค่าเวลาและรูปแบบส่งแจ้งเตือนส่วนกลาง (ใช้ร่วมกันทุกบอต)
 */
export async function getGlobalBotSettings() {
  const local = readLocalFile();
  let settings = { ...DEFAULT_GLOBAL_SETTINGS, ...(local.globalSettings || {}) };

  if (isSupabaseConfigured() && supabase) {
    try {
      const fetchPromise = supabase
        .from('bot_configs')
        .select('*')
        .eq('id', GLOBAL_SCHEDULE_ID)
        .maybeSingle();
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000));
      const res = await Promise.race([fetchPromise, timeoutPromise]);
      if (res?.data) {
        const mapped = mapFromSupabase(res.data);
        settings = {
          enabled: res.data.enabled !== false,
          time: mapped.time || '08:30',
          alertType: mapped.alertType || 'present_absent',
          calcMode: mapped.calcMode || 'realtime',
          updatedAt: mapped.updatedAt
        };
        local.globalSettings = settings;
        writeLocalFile(local);
      }
    } catch {
      // Fallback to local
    }
  }

  return settings;
}

/**
 * บันทึกการตั้งค่าเวลาและรูปแบบส่งแจ้งเตือนส่วนกลาง (Admin Only)
 */
export async function saveGlobalBotSettings(input = {}) {
  const current = await getGlobalBotSettings();
  const cleanTime = /^\d{2}:\d{2}$/.test(String(input.time || '').trim())
    ? String(input.time).trim()
    : (current.time || '08:30');

  const nextSettings = {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : current.enabled,
    time: cleanTime,
    alertType: String(input.alertType || current.alertType || 'present_absent').trim(),
    calcMode: String(input.calcMode || current.calcMode || 'realtime').trim(),
    updatedAt: new Date().toISOString()
  };

  const local = readLocalFile();
  local.globalSettings = nextSettings;
  writeLocalFile(local);

  if (isSupabaseConfigured() && supabase) {
    await runSupabaseMutation(
      supabase.from('bot_configs').upsert({
        id: GLOBAL_SCHEDULE_ID,
        name: 'Global Bot Schedule',
        channel_access_token: '',
        target_group_id: '',
        classroom: '__system__',
        time: nextSettings.time,
        alert_type: `${nextSettings.alertType}|${nextSettings.calcMode}`,
        enabled: nextSettings.enabled,
        updated_at: nextSettings.updatedAt
      }),
      'save global bot settings'
    );
  }

  return nextSettings;
}

/**
 * สร้างรหัสยืนยันแบบใช้ครั้งเดียว (One-Time Bind Code 6 หลัก) สำหรับให้ครูผูก LINE ส่วนตัว
 */
export async function createTeacherBindCode({ email, classrooms = [] }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) throw new Error('ไม่พบอีเมลผู้ใช้งาน');

  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const id = `${BIND_CODE_PREFIX}${code}`;
  const roomsJson = JSON.stringify(Array.isArray(classrooms) ? classrooms : []);

  const local = readLocalFile();
  if (!local.bindCodes || typeof local.bindCodes !== 'object') local.bindCodes = {};
  // ล้างรหัสที่หมดอายุแล้วใน local
  const nowMs = Date.now();
  for (const [k, v] of Object.entries(local.bindCodes)) {
    if (!v?.expiresAt || new Date(v.expiresAt).getTime() <= nowMs) {
      delete local.bindCodes[k];
    }
  }
  local.bindCodes[code] = { email: cleanEmail, classrooms, expiresAt };
  writeLocalFile(local);

  if (isSupabaseConfigured() && supabase) {
    await runSupabaseMutation(
      supabase.from('bot_configs').upsert({
        id,
        name: cleanEmail,
        channel_access_token: '',
        target_group_id: expiresAt,
        classroom: roomsJson,
        time: '08:30',
        alert_type: 'bind_code',
        enabled: true,
        updated_at: new Date().toISOString()
      }),
      'create bind code'
    );
  }

  return { code, expiresAt, expiresInMinutes: 10 };
}

/**
 * ตรวจสอบและใช้รหัส One-Time Bind Code (ใช้ได้ครั้งเดียวภายใน 10 นาที)
 */
export async function consumeTeacherBindCode(rawCode) {
  const code = String(rawCode || '').trim();
  if (!/^\d{6}$/.test(code)) return null;

  const id = `${BIND_CODE_PREFIX}${code}`;
  let record = null;

  if (isSupabaseConfigured() && supabase) {
    try {
      const { data } = await supabase
        .from('bot_configs')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (data) {
        let classrooms = [];
        try { classrooms = JSON.parse(data.classroom || '[]'); } catch {}
        record = {
          email: data.name || '',
          classrooms: Array.isArray(classrooms) ? classrooms : [],
          expiresAt: data.target_group_id || ''
        };
        await supabase.from('bot_configs').delete().eq('id', id).catch(() => {});
      }
    } catch {}
  }

  const local = readLocalFile();
  if (!record && local.bindCodes && local.bindCodes[code]) {
    record = local.bindCodes[code];
  }
  if (local.bindCodes && local.bindCodes[code]) {
    delete local.bindCodes[code];
    writeLocalFile(local);
  }

  if (!record || !record.expiresAt) return null;
  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    return { expired: true };
  }

  return record;
}

function normRoomKey(room) {
  return String(room || '').replace(/[().\s-]/g, '').toLowerCase();
}

/**
 * ดึงรายการบอตแผนกทั้ง 13 ตัว (ล็อกรายชื่อห้องตามโครงสร้างวิทยาลัย)
 */
export async function getDepartmentBots() {
  const local = readLocalFile();
  const storedDeptMap = { ...(local.departmentBots || {}) };
  const botData = await getBotData();

  if (isSupabaseConfigured() && supabase) {
    try {
      const { data: rows } = await supabase
        .from('bot_configs')
        .select('*')
        .like('id', `${DEPT_BOT_PREFIX}%`);
      if (Array.isArray(rows)) {
        for (const r of rows) {
          const deptId = r.id.replace(DEPT_BOT_PREFIX, '');
          storedDeptMap[deptId] = {
            channelAccessToken: r.channel_access_token || '',
            enabled: r.enabled !== false,
            updatedAt: r.updated_at || ''
          };
        }
        local.departmentBots = storedDeptMap;
        writeLocalFile(local);
      }
    } catch {}
  }

  const roomBotMap = new Map();
  for (const b of (botData.bots || [])) {
    roomBotMap.set(normRoomKey(b.classroom), b);
  }

  return DEPARTMENT_BOT_GROUPS.map(def => {
    const stored = storedDeptMap[def.id] || {};
    const connectedRooms = [];
    for (const roomName of def.rooms) {
      const rb = roomBotMap.get(normRoomKey(roomName));
      if (rb && String(rb.targetGroupId || '').trim()) {
        connectedRooms.push({
          classroom: roomName,
          botId: rb.id,
          enabled: rb.enabled !== false,
          targetGroupId: rb.targetGroupId
        });
      }
    }

    return {
      ...def,
      channelAccessToken: stored.channelAccessToken || '',
      hasToken: Boolean(stored.channelAccessToken),
      enabled: stored.enabled !== undefined ? stored.enabled : true,
      connectedCount: connectedRooms.length,
      totalRooms: def.rooms.length,
      connectedRooms,
      updatedAt: stored.updatedAt || ''
    };
  });
}

/**
 * บันทึก Token / สถานะเปิด-ปิด ของบอตแผนก (1 ใน 13 ตัว) และอัปเดตไปยังห้องที่ผูกไว้
 */
export async function saveDepartmentBotConfig(deptId, { channelAccessToken, enabled }) {
  const def = getDepartmentBotDefinition(deptId);
  if (!def) throw new Error('ไม่พบบอตแผนกที่ระบุ');

  const local = readLocalFile();
  if (!local.departmentBots || typeof local.departmentBots !== 'object') {
    local.departmentBots = {};
  }
  const prev = local.departmentBots[deptId] || {};
  const nextToken = typeof channelAccessToken === 'string' && channelAccessToken.trim()
    ? channelAccessToken.trim()
    : (prev.channelAccessToken || '');
  const nextEnabled = enabled !== undefined ? Boolean(enabled) : (prev.enabled !== undefined ? prev.enabled : true);
  const nowStr = new Date().toISOString();

  local.departmentBots[deptId] = {
    channelAccessToken: nextToken,
    enabled: nextEnabled,
    updatedAt: nowStr
  };
  writeLocalFile(local);

  if (isSupabaseConfigured() && supabase) {
    await runSupabaseMutation(
      supabase.from('bot_configs').upsert({
        id: `${DEPT_BOT_PREFIX}${deptId}`,
        name: def.name,
        channel_access_token: nextToken,
        target_group_id: '',
        classroom: def.department,
        time: '08:30',
        alert_type: 'dept_bot',
        enabled: nextEnabled,
        updated_at: nowStr
      }),
      'save department bot'
    );
  }

  // ซิงค์ Token ใหม่ไปยังห้องที่ครูผูกไว้แล้วในแผนกนี้
  if (nextToken) {
    const botData = await getBotData();
    const roomKeys = new Set(def.rooms.map(normRoomKey));
    const affected = (botData.bots || []).filter(b => roomKeys.has(normRoomKey(b.classroom)));
    for (const b of affected) {
      await upsertBot({ ...b, channelAccessToken: nextToken });
    }
  }

  const allDepts = await getDepartmentBots();
  return allDepts.find(d => d.id === deptId);
}

/**
 * คืนค่า Token ที่มีผลจริงสำหรับบอตห้องเรียน (อ้างอิงจากบอตแผนก 13 ตัวเป็นหลัก)
 */
export async function resolveBotEffectiveConfig(bot) {
  const deptDef = findDepartmentBotForClassroom(bot.classroom);
  if (!deptDef) {
    return {
      token: (bot.channelAccessToken || process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim(),
      deptEnabled: true
    };
  }
  const depts = await getDepartmentBots();
  const dept = depts.find(d => d.id === deptDef.id);
  const token = (dept?.channelAccessToken || bot.channelAccessToken || process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();
  const deptEnabled = dept ? dept.enabled !== false : true;
  return { token, deptEnabled, dept };
}

/**
 * ผูกห้องที่ปรึกษาของครูเข้ากับ LINE ส่วนตัวอัตโนมัติ (สร้าง/อัปเดตบอตห้องโดยดึง Token จากบอตแผนก 13 ตัว)
 */
export async function bindTeacherClassroomsToLine({ classrooms = [], targetId }) {
  const cleanTarget = String(targetId || '').trim();
  if (!cleanTarget) throw new Error('ไม่พบรหัส LINE ปลายทาง');
  if (!Array.isArray(classrooms) || classrooms.length === 0) {
    throw new Error('ไม่พบห้องที่ปรึกษาในบัญชีของคุณ');
  }

  const [botData, deptBots] = await Promise.all([getBotData(), getDepartmentBots()]);
  const deptMap = new Map(deptBots.map(d => [d.id, d]));
  const boundRooms = [];

  for (const room of classrooms) {
    const cleanRoom = String(room || '').trim();
    if (!cleanRoom) continue;

    const deptDef = findDepartmentBotForClassroom(cleanRoom);
    const dept = deptDef ? deptMap.get(deptDef.id) : null;
    const existing = (botData.bots || []).find(b => normRoomKey(b.classroom) === normRoomKey(cleanRoom));
    const token = (dept?.channelAccessToken || existing?.channelAccessToken || process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();

    await upsertBot({
      id: existing?.id || `bot_room_${normRoomKey(cleanRoom)}`,
      name: existing?.name || `แจ้งเตือน ${cleanRoom}`,
      classroom: cleanRoom,
      channelAccessToken: token,
      targetGroupId: cleanTarget,
      time: existing?.time || '08:30',
      alertType: existing?.alertType || 'present_absent',
      calcMode: existing?.calcMode || 'realtime',
      enabled: true
    });
    boundRooms.push(cleanRoom);
  }

  return boundRooms;
}
