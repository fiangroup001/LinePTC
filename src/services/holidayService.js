import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabase, isSupabaseConfigured } from './supabaseClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUNDLED_DATA_FILE = path.resolve(__dirname, '../../data/holidays.json');
const TMP_DATA_FILE = path.join('/tmp', 'holidays.json');
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_FILE = IS_VERCEL ? TMP_DATA_FILE : BUNDLED_DATA_FILE;

function assertValidDateString(dateStr) {
  if (typeof dateStr !== 'string') {
    throw new Error('รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)');
  }
  const clean = dateStr.trim();
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    throw new Error('รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() + 1 !== month ||
    d.getUTCDate() !== day
  ) {
    throw new Error('วันที่ไม่อยู่ในปฏิทินจริง');
  }
  return clean;
}

/**
 * วันหยุดราชการและวันหยุดนักขัตฤกษ์มาตรฐานของไทย
 */
export const DEFAULT_OFFICIAL_HOLIDAYS = [
  // ปี 2026
  { date: '2026-01-01', name: 'วันขึ้นปีใหม่', type: 'official' },
  { date: '2026-01-02', name: 'วันหยุดพิเศษปีใหม่', type: 'official' },
  { date: '2026-03-03', name: 'วันมาฆบูชา', type: 'official' },
  { date: '2026-04-06', name: 'วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกฯ และวันที่ระลึกมหาจักรีบรมราชวงศ์', type: 'official' },
  { date: '2026-04-13', name: 'วันสงกรานต์', type: 'official' },
  { date: '2026-04-14', name: 'วันสงกรานต์', type: 'official' },
  { date: '2026-04-15', name: 'วันสงกรานต์', type: 'official' },
  { date: '2026-05-01', name: 'วันแรงงานแห่งชาติ', type: 'official' },
  { date: '2026-05-04', name: 'วันฉัตรมงคล', type: 'official' },
  { date: '2026-05-31', name: 'วันวิสาขบูชา', type: 'official' },
  { date: '2026-06-01', name: 'วันหยุดชดเชยวันวิสาขบูชา', type: 'official' },
  { date: '2026-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', type: 'official' },
  { date: '2026-07-28', name: 'วันเฉลิมพระชนมพรรษาพระบาทสมเด็จพระวชิรเกล้าเจ้าอยู่หัว (ร.10)', type: 'official' },
  { date: '2026-07-29', name: 'วันอาสาฬหบูชา', type: 'official' },
  { date: '2026-07-30', name: 'วันเข้าพรรษา', type: 'official' },
  { date: '2026-08-12', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระบรมราชชนนีพันปีหลวง / วันแม่แห่งชาติ', type: 'official' },
  { date: '2026-10-13', name: 'วันนวมินทรมหาราช (วันคล้ายวันสวรรคต ร.9)', type: 'official' },
  { date: '2026-10-23', name: 'วันปิยมหาราช', type: 'official' },
  { date: '2026-12-05', name: 'วันคล้ายวันพระบรมราชสมภพ ร.9 / วันพ่อแห่งชาติ', type: 'official' },
  { date: '2026-12-10', name: 'วันรัฐธรรมนูญ', type: 'official' },
  { date: '2026-12-31', name: 'วันสิ้นปี', type: 'official' },

  // ปี 2027
  { date: '2027-01-01', name: 'วันขึ้นปีใหม่', type: 'official' },
  { date: '2027-02-21', name: 'วันมาฆบูชา', type: 'official' },
  { date: '2027-04-06', name: 'วันจักรี', type: 'official' },
  { date: '2027-04-13', name: 'วันสงกรานต์', type: 'official' },
  { date: '2027-04-14', name: 'วันสงกรานต์', type: 'official' },
  { date: '2027-04-15', name: 'วันสงกรานต์', type: 'official' },
  { date: '2027-05-01', name: 'วันแรงงานแห่งชาติ', type: 'official' },
  { date: '2027-05-04', name: 'วันฉัตรมงคล', type: 'official' },
  { date: '2027-05-20', name: 'วันวิสาขบูชา', type: 'official' },
  { date: '2027-06-03', name: 'วันเฉลิมพระชนมพรรษาสมเด็จพระนางเจ้าฯ พระบรมราชินี', type: 'official' },
  { date: '2027-07-18', name: 'วันอาสาฬหบูชา', type: 'official' },
  { date: '2027-07-28', name: 'วันเฉลิมพระชนมพรรษา ร.10', type: 'official' },
  { date: '2027-08-12', name: 'วันแม่แห่งชาติ', type: 'official' },
  { date: '2027-10-13', name: 'วันนวมินทรมหาราช', type: 'official' },
  { date: '2027-10-23', name: 'วันปิยมหาราช', type: 'official' },
  { date: '2027-12-05', name: 'วันพ่อแห่งชาติ', type: 'official' },
  { date: '2027-12-10', name: 'วันรัฐธรรมนูญ', type: 'official' },
  { date: '2027-12-31', name: 'วันสิ้นปี', type: 'official' }
];

let holidaysCache = null;

/**
 * อ่านวันหยุดจาก Local JSON
 */
function readLocalHolidays() {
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
        writeLocalHolidays(DEFAULT_OFFICIAL_HOLIDAYS);
        return DEFAULT_OFFICIAL_HOLIDAYS;
      }
    }
    const content = fs.readFileSync(targetPath, 'utf8');
    const parsed = JSON.parse(content || '[]');
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_OFFICIAL_HOLIDAYS;
  } catch (err) {
    console.error('[HolidayService] เกิดข้อผิดพลาดในการอ่านไฟล์ JSON วันหยุด:', err.message);
    return DEFAULT_OFFICIAL_HOLIDAYS;
  }
}

/**
 * บันทึกลง Local JSON
 */
function writeLocalHolidays(holidays) {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(holidays, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[HolidayService] เกิดข้อผิดพลาดในการเขียนไฟล์ JSON วันหยุด:', err.message);
    if (DATA_FILE !== TMP_DATA_FILE) {
      try {
        const tmpDir = path.dirname(TMP_DATA_FILE);
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
        fs.writeFileSync(TMP_DATA_FILE, JSON.stringify(holidays, null, 2), 'utf8');
        return true;
      } catch (tmpErr) {
        console.error('[HolidayService] บันทึก /tmp ล้มเหลว:', tmpErr.message);
      }
    }
    return false;
  }
}

/**
 * โหลดรายการวันหยุดทั้งหมด (จาก Supabase หรือ Local Fallback)
 */
export async function getAllHolidays(forceRefresh = false) {
  if (!forceRefresh && holidaysCache && holidaysCache.length > 0) {
    return holidaysCache;
  }

  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase
        .from('bot_configs')
        .select('*')
        .eq('id', '__system_holidays__')
        .single();

      if (!error && data && data.channel_access_token) {
        try {
          const parsed = JSON.parse(data.channel_access_token);
          if (Array.isArray(parsed) && parsed.length > 0) {
            holidaysCache = parsed;
            writeLocalHolidays(parsed);
            return parsed;
          }
        } catch (parseErr) {
          console.warn('[HolidayService] Parse Supabase holidays error:', parseErr.message);
        }
      } else {
        // หากยังไม่มีใน Supabase ให้สร้างแถวเริ่มต้นด้วย DEFAULT_OFFICIAL_HOLIDAYS
        const initial = readLocalHolidays();
        await saveHolidaysToSupabase(initial);
        holidaysCache = initial;
        return initial;
      }
    } catch (err) {
      console.warn('[HolidayService] Supabase load error, fallback to local:', err.message);
    }
  }

  holidaysCache = readLocalHolidays();
  return holidaysCache;
}

/**
 * บันทึกลง Supabase
 */
async function saveHolidaysToSupabase(holidays) {
  if (isSupabaseConfigured() && supabase) {
    try {
      await supabase.from('bot_configs').upsert({
        id: '__system_holidays__',
        name: 'System Holidays Config',
        channel_access_token: JSON.stringify(holidays),
        target_group_id: '__system__',
        classroom: '__system__',
        time: '00:00',
        alert_type: '__system__',
        enabled: true,
        updated_at: new Date().toISOString()
      });
    } catch (err) {
      console.error('[HolidayService] Supabase save holidays error:', err.message);
    }
  }
}

/**
 * ตรวจสอบว่าวันที่ระบุ (YYYY-MM-DD) เป็นวันหยุดหรือไม่
 * รองรับทั้งวันหยุดราชการ วันหยุดพิเศษ และวันหยุดเสาร์-อาทิตย์ (ยกเว้นกรณีถูกลบ/ปลดล็อกเป็น working_day)
 * @returns {Promise<{ isHoliday: boolean, name: string, type: string }>}
 */
export async function checkIsHoliday(dateStr) {
  const cleanDate = assertValidDateString(dateStr);
  const holidays = await getAllHolidays();
  const found = holidays.find(h => h.date === cleanDate);

  // 1. ตรวจสอบจากฐานข้อมูล
  if (found) {
    if (found.type === 'working_day') {
      // ผู้ใช้กดลบวันหยุดเสาร์-อาทิตย์นี้ออก ให้เป็นวันทำการปกติ
      return { isHoliday: false, name: found.name, type: 'working_day' };
    }
    return { isHoliday: true, name: found.name, type: found.type || 'custom' };
  }

  // 2. ตรวจสอบวันเสาร์หรือวันอาทิตย์ (ถ้าไม่ได้ถูกบันทึกเป็น working_day ถือเป็นวันหยุดเสาร์-อาทิตย์)
  const [year, month, day] = cleanDate.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  const dayOfWeek = d.getDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return {
      isHoliday: true,
      name: dayOfWeek === 0 ? 'วันหยุดสุดสัปดาห์ (วันอาทิตย์)' : 'วันหยุดสุดสัปดาห์ (วันเสาร์)',
      type: 'weekend'
    };
  }

  return { isHoliday: false, name: '', type: '' };
}

/**
 * เพิ่มหรืออัปเดตวันหยุด
 */
export async function addHoliday({ date, name, type = 'custom' }) {
  if (!date || !name) throw new Error('กรุณาระบุวันที่และชื่อวันหยุด');
  const cleanDate = assertValidDateString(date);
  const cleanName = String(name).trim().slice(0, 120);
  if (!cleanName) throw new Error('กรุณาระบุชื่อวันหยุด');
  const allowedTypes = new Set(['official', 'custom', 'working_day']);
  const safeType = allowedTypes.has(type) ? type : 'custom';

  const holidays = await getAllHolidays();
  const existingIndex = holidays.findIndex(h => h.date === cleanDate);

  if (existingIndex >= 0) {
    holidays[existingIndex] = { date: cleanDate, name: cleanName, type: safeType };
  } else {
    holidays.push({ date: cleanDate, name: cleanName, type: safeType });
  }

  // เรียงลำดับตามวันที่
  holidays.sort((a, b) => a.date.localeCompare(b.date));

  holidaysCache = holidays;
  writeLocalHolidays(holidays);
  await saveHolidaysToSupabase(holidays);

  return { success: true, holiday: { date: cleanDate, name: cleanName, type: safeType } };
}

/**
 * ลบวันหยุดตามวันที่ (YYYY-MM-DD)
 * รองรับการลบวันหยุดเสาร์-อาทิตย์ (จะบันทึกเป็น working_day เพื่อให้บอตสามารถส่งข้อความได้)
 */
export async function deleteHoliday(dateStr) {
  if (!dateStr) throw new Error('กรุณาระบุวันที่ที่ต้องการลบ');
  const cleanDate = assertValidDateString(dateStr);

  let holidays = await getAllHolidays();
  const [year, month, day] = cleanDate.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  const dayOfWeek = d.getDay();
  const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

  const existingIndex = holidays.findIndex(h => h.date === cleanDate);

  let action = 'deleted';
  let message = 'ลบวันหยุดเรียบร้อยแล้ว';

  if (isWeekend) {
    if (existingIndex >= 0 && holidays[existingIndex].type === 'working_day') {
      // หากเคยปลดล็อกเป็น working_day อยู่แล้ว การลบซ้ำคือการคืนค่ากลับเป็นวันหยุดเสาร์-อาทิตย์ตามเดิม
      holidays.splice(existingIndex, 1);
      action = 'reverted_to_weekend';
      message = 'คืนค่ากลับเป็นวันหยุดเสาร์-อาทิตย์เรียบร้อยแล้ว';
    } else {
      // ลบสถานะวันหยุดของวันเสาร์-อาทิตย์นี้ออก โดยกำหนดให้เป็นวันทำการปกติ (working_day)
      const record = {
        date: cleanDate,
        name: `วันเปิดทำการปกติ (${dayOfWeek === 0 ? 'วันอาทิตย์' : 'วันเสาร์'})`,
        type: 'working_day'
      };
      if (existingIndex >= 0) {
        holidays[existingIndex] = record;
      } else {
        holidays.push(record);
      }
      action = 'unlocked_to_working_day';
      message = 'ลบวันหยุดเสาร์-อาทิตย์เรียบร้อยแล้ว (เปิดเป็นวันทำการปกติ บอตจะส่งข้อความ)';
    }
  } else {
    // วันธรรมดา: ลบวันหยุดออกจากรายการ
    holidays = holidays.filter(h => h.date !== cleanDate);
  }

  holidays.sort((a, b) => a.date.localeCompare(b.date));
  holidaysCache = holidays;
  writeLocalHolidays(holidays);
  await saveHolidaysToSupabase(holidays);

  return { success: true, deletedDate: cleanDate, isWeekend, action, message };
}

/**
 * รีเซ็ตวันหยุดกลับเป็นค่าเริ่มต้นวันหยุดราชการ
 */
export async function resetToOfficialHolidays() {
  holidaysCache = [...DEFAULT_OFFICIAL_HOLIDAYS];
  writeLocalHolidays(holidaysCache);
  await saveHolidaysToSupabase(holidaysCache);
  return holidaysCache;
}
