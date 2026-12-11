import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Papa from 'papaparse';
import { loadAllStudents } from './attendanceService.js';
import { fetchGoogleSheetCsv } from './sheetFetch.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../../');

let scanCache = {
  date: '',
  totalScanned: 0,
  latestTime: '',
  scans: [],
  teacherStats: [],
  classroomStats: {},
  lastUpdated: null
};

const THAI_MONTHS = [
  '', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

export function formatThaiDate(d, m, y) {
  const thaiYear = y > 2500 ? y : y + 543;
  return `${d} ${THAI_MONTHS[m] || ''} ${thaiYear}`;
}

/**
 * แปลง Excel serial number เป็นวันที่และเวลา
 */
function excelDateToDate(serial) {
  const utc_days = Math.floor(serial - 25569);
  const date_info = new Date(utc_days * 86400 * 1000);
  const fractional_day = serial - Math.floor(serial) + 0.0000001;
  let total_seconds = Math.floor(86400 * fractional_day);
  const seconds = total_seconds % 60;
  total_seconds = Math.floor(total_seconds / 60);
  const minutes = total_seconds % 60;
  const hours = Math.floor(total_seconds / 60);
  const d = date_info.getUTCDate();
  const m = date_info.getUTCMonth() + 1;
  const y = date_info.getUTCFullYear();
  return {
    dateStr: `${d}/${m}/${y}`,
    paddedDateStr: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`,
    timeStr: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    serialDay: Math.floor(serial),
    d, m, y
  };
}

/**
 * แปลงค่าเวลาทั้งแบบ Excel Serial (เช่น 46322.33256) และแบบ String (เช่น 27/10/2026,7:58:55)
 */
function parseScanTimestamp(val) {
  if (!val) return { time: '--:--:--', date: '', sortKey: 0, d: 0, m: 0, y: 0 };
  const rawStr = val.toString().trim();

  // แบบ Excel Serial Number
  const num = parseFloat(rawStr);
  if (!isNaN(num) && num > 40000 && num < 60000) {
    const conv = excelDateToDate(num);
    const sortKey = Math.round(num * 100000);
    return {
      time: conv.timeStr,
      date: conv.paddedDateStr,
      serialDay: conv.serialDay,
      d: conv.d,
      m: conv.m,
      y: conv.y,
      sortKey
    };
  }

  // แบบ String วันที่,เวลา เช่น "27/10/2026,7:58:55"
  if (rawStr.includes(',')) {
    const parts = rawStr.split(',');
    const dStr = parts[0].trim();
    const t = parts[1] ? parts[1].trim() : '';
    const tParts = t.split(':');
    const h = parseInt(tParts[0] || '0', 10);
    const m = parseInt(tParts[1] || '0', 10);
    const s = parseInt(tParts[2] || '0', 10);
    const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

    let day = 0, mon = 0, yr = 0;
    const dSub = dStr.split(/[\/\-]/);
    if (dSub.length >= 3) {
      day = parseInt(dSub[0], 10);
      mon = parseInt(dSub[1], 10);
      yr = parseInt(dSub[2], 10);
      if (yr > 2500) yr -= 543;
    }

    const paddedDate = (day && mon && yr) 
      ? `${String(day).padStart(2, '0')}/${String(mon).padStart(2, '0')}/${yr}`
      : dStr;

    // คำนวณ sortKey ตามวันและเวลา
    const daySerial = (day && mon && yr) 
      ? Math.floor((Date.UTC(yr, mon - 1, day) - Date.UTC(1899, 11, 30)) / 86400000) 
      : 46000;
    const sortKey = (daySerial * 100000) + Math.round(((h * 3600) + (m * 60) + s) / 86400 * 100000);

    return {
      time: timeStr,
      date: paddedDate,
      serialDay: daySerial,
      d: day,
      m: mon,
      y: yr,
      sortKey
    };
  }

  return { time: rawStr, date: '', sortKey: 0, d: 0, m: 0, y: 0 };
}

/**
 * ดึงข้อมูลรายชื่อครูและรหัส UID ผู้สแกน
 */
async function loadTeacherMap() {
  const teacherUrl = process.env.GOOGLE_SHEET_TEACHER_URL;
  let csvText = '';

  if (teacherUrl) {
    csvText = await fetchGoogleSheetCsv(teacherUrl, {
      timeoutMs: 12000,
      minLength: 30,
      serviceLabel: 'ScanService',
      retries: 1
    });
  }

  if (!csvText) {
    const localPath = path.join(PROJECT_ROOT, 'FileCSV/Back-end system/UserIDScanDaily.csv');
    if (fs.existsSync(localPath)) {
      csvText = fs.readFileSync(localPath, 'utf8');
    }
  }

  const teacherMap = {};
  if (csvText) {
    const parsed = Papa.parse(csvText, { skipEmptyLines: true }).data;
    for (const r of parsed) {
      if (!r || r.length < 2) continue;
      const uid = (r[0] || '').toString().trim();
      // คอลัมน์ชื่อครู (รองรับทั้งไฟล์ออนไลน์และออฟไลน์)
      let name = (r[2] || r[1] || '').toString().trim();
      if (name === '#' || name.includes('TeacherName') || /^\d+$/.test(name)) {
        name = (r[2] || r[3] || '').toString().trim();
      }
      if (uid && uid.length >= 8 && name && !name.includes('TeacherName')) {
        teacherMap[uid] = name;
      }
    }
  }

  return teacherMap;
}

/**
 * ดึงข้อมูลดิบการสแกนสดจาก Google Sheets หรือ Local File
 */
async function getScanCsvText() {
  const scanUrl = process.env.GOOGLE_SHEET_SCAN_URL;
  if (scanUrl) {
    const csvText = await fetchGoogleSheetCsv(scanUrl, {
      timeoutMs: 12000,
      minLength: 50,
      serviceLabel: 'ScanService',
      retries: 1
    });
    if (csvText) {
      return csvText;
    }
  }

  const localPath = path.join(PROJECT_ROOT, 'FileCSV/Back-end system/Data.csv');
  if (fs.existsSync(localPath)) {
    return fs.readFileSync(localPath, 'utf8');
  }
  return '';
}

/**
 * ดึงรายการสแกนทั้งหมดแบบเรียลไทม์ พร้อมข้อมูลครูผู้สแกนและเวลานาทีต่อนาที
 */
export async function getLiveScanFeed(forceRefresh = false) {
  const now = Date.now();
  // แคชสั้นๆ 5 วินาที เพื่อตอบสนองความเรียลไทม์ และลดภาระ Google Sheets
  if (!forceRefresh && scanCache.scans.length > 0 && scanCache.lastUpdated && now - scanCache.lastUpdated < 5000) {
    return scanCache;
  }

  try {
    const [csvText, teacherMap, allStudents] = await Promise.all([
      getScanCsvText(),
      loadTeacherMap(),
      loadAllStudents(false)
    ]);

    if (!csvText) {
      return scanCache;
    }

    const rows = Papa.parse(csvText, { skipEmptyLines: true }).data;
    if (!rows || rows.length === 0) return scanCache;

    const studentMapByName = new Map();
    for (const s of allStudents) {
      studentMapByName.set(s.name.replace(/\s+/g, ' '), s);
    }

    const parsedRecords = [];
    const teacherScanCount = {};
    const classroomScanCount = {};

    // ฟังก์ชันย่อยสำหรับสร้าง Scan Record
    const addRecord = (timeRaw, nameClassRaw, teacherUidRaw, index) => {
      if (!nameClassRaw || nameClassRaw.length < 3) return;

      const tObj = parseScanTimestamp(timeRaw);
      const parts = nameClassRaw.split(',');
      const rawName = (parts[0] || '').trim();
      const rawSurname = (parts[1] || '').trim();
      const rawClass = (parts[2] || '').trim().replace(/[()]/g, '');
      const fullName = `${rawName} ${rawSurname}`.trim().replace(/\s+/g, ' ');
      const uid = (teacherUidRaw || '').trim();
      const teacherName = teacherMap[uid] || (uid ? 'ครูผู้ดูแล' : 'ครูเวรประจำวัน');

      // ค้นหารหัสนักเรียนและระดับชั้น
      const matched = studentMapByName.get(fullName) || allStudents.find(s => s.name.includes(fullName) || fullName.includes(s.name));

      const record = {
        id: `scan_${index}_${Date.now()}`,
        time: tObj.time,
        date: tObj.date || 'วันนี้',
        sortKey: tObj.sortKey || index,
        rawTime: timeRaw,
        studentName: fullName,
        classroom: rawClass || (matched ? matched.classroom : 'ไม่ระบุ'),
        studentId: matched ? matched.studentId : '-',
        gradeLevel: matched ? matched.gradeLevel : (rawClass.includes('.') ? `ปวช.${rawClass.split('.')[1][0]}` : 'ไม่ระบุ'),
        teacherName,
        status: 'success'
      };

      parsedRecords.push(record);

      // รวมสถิติตามครู
      if (!teacherScanCount[teacherName]) {
        teacherScanCount[teacherName] = { teacherName, count: 0 };
      }
      teacherScanCount[teacherName].count++;

      // รวมสถิติตามห้อง
      const cRoom = record.classroom || 'ไม่ระบุ';
      classroomScanCount[cRoom] = (classroomScanCount[cRoom] || 0) + 1;
    };

    let recordIndex = 0;

    // 1. ตรวจสอบแถวที่ 0 กรณีมีการรวมข้อมูลแบบ Batch คั่นด้วยช่องว่าง
    if (rows[0] && rows[0][0] && rows[0][0].includes(' ')) {
      const dates = rows[0][0].replace('วันที่เข้าร่วมกิจกรรม', '').trim().split(/\s+/);
      const names = rows[0][1] ? rows[0][1].replace('ชื่อ สกุล', '').trim().split(/\s+(?=นาย|นางสาว|เด็กชาย|เด็กหญิง)/) : [];
      const uids = rows[0][2] ? rows[0][2].replace('UserIDผู้สแกน', '').trim().split(/\s+/) : [];

      for (let i = 0; i < names.length; i++) {
        if (!names[i]) continue;
        addRecord(dates[i], names[i], uids[i], recordIndex++);
      }
    }

    // 2. อ่านแถวตั้งแต่แถวที่ 1 ถึงแถวสุดท้าย
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || !row[1]) continue;
      addRecord(row[0], row[1], row[2], recordIndex++);
    }

    // 3. หาวันที่ปัจจุบัน (ตามเวลาประเทศไทย Asia/Bangkok)
    const nowObj = new Date();
    const bkkDate = new Date(nowObj.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
    const todayD = bkkDate.getDate();
    const todayM = bkkDate.getMonth() + 1;
    const todayY = bkkDate.getFullYear();
    const todayPadded = `${String(todayD).padStart(2, '0')}/${String(todayM).padStart(2, '0')}/${todayY}`;

    // ตรวจสอบว่ามียอดสแกนของวันนี้หรือไม่
    const todayRecords = parsedRecords.filter(r => r.date === todayPadded || r.date.includes(todayPadded));

    let activeRecords = [];
    let activeThaiDate = '';
    let activeDateStr = '';

    if (todayRecords.length > 0) {
      activeRecords = todayRecords;
      activeDateStr = todayPadded;
      activeThaiDate = formatThaiDate(todayD, todayM, todayY);
    } else if (parsedRecords.length > 0) {
      // หากวันนี้ยังไม่มีคนสแกน (เช่น เช้าตรู่ก่อนเริ่มสแกน) ให้ใช้วันที่ล่าสุดที่มีข้อมูลในชีต
      const sortedBySort = [...parsedRecords].sort((a, b) => (b.sortKey || 0) - (a.sortKey || 0));
      const latestItem = sortedBySort[0];
      activeDateStr = latestItem.date;
      const dParts = (activeDateStr || '').split(/[\/\-]/);
      if (dParts.length >= 3) {
        activeThaiDate = formatThaiDate(parseInt(dParts[0], 10), parseInt(dParts[1], 10), parseInt(dParts[2], 10));
      } else {
        activeThaiDate = formatThaiDate(todayD, todayM, todayY);
      }
      activeRecords = parsedRecords.filter(r => r.date === activeDateStr);
    } else {
      activeThaiDate = formatThaiDate(todayD, todayM, todayY);
      activeDateStr = todayPadded;
      activeRecords = [];
    }

    // เรียงลำดับจากล่าสุดไปเก่าสุด (Newest Scan First) เพื่อให้ความรู้สึกมีคนสแกนเด้งขึ้นมาใหม่ล่าสุดเสมอ
    activeRecords.sort((a, b) => (b.sortKey || 0) - (a.sortKey || 0));

    // คำนวณสถิติครูและห้องเฉพาะวันที่ที่แสดงผล
    const activeTeacherCount = {};
    const activeClassCount = {};
    for (const r of activeRecords) {
      if (!activeTeacherCount[r.teacherName]) {
        activeTeacherCount[r.teacherName] = { teacherName: r.teacherName, count: 0 };
      }
      activeTeacherCount[r.teacherName].count++;

      const cRoom = r.classroom || 'ไม่ระบุ';
      activeClassCount[cRoom] = (activeClassCount[cRoom] || 0) + 1;
    }

    const latestScan = activeRecords.length > 0 ? activeRecords[0] : null;

    scanCache = {
      date: activeThaiDate,
      dateStr: activeDateStr,
      totalScanned: activeRecords.length,
      latestTime: latestScan ? latestScan.time : '--:--:--',
      latestStudent: latestScan ? `${latestScan.studentName} (${latestScan.classroom})` : '-',
      scans: activeRecords,
      allScans: parsedRecords, // เก็บประวัติสแกนทั้งหมดไว้ในกรณีต้องการอ้างอิง
      teacherStats: Object.values(activeTeacherCount).sort((a, b) => b.count - a.count),
      classroomStats: activeClassCount,
      lastUpdated: now
    };

    console.log(`[ScanService] 🟢 โหลดข้อมูลสแกนสด (${scanCache.date}) สำเร็จ รวม ${activeRecords.length} รายการ สแกนล่าสุดเมื่อ ${scanCache.latestTime} น.`);
    return scanCache;
  } catch (error) {
    console.error('[ScanService] เกิดข้อผิดพลาดในการโหลดข้อมูลสแกนสด:', error.message);
    return scanCache;
  }
}
