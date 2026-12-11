import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Papa from 'papaparse';
import dotenv from 'dotenv';
import { fetchGoogleSheetCsv } from './sheetFetch.js';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../../');

// ข้อมูล Cache ในหน่วยความจำ
let cache = {
  students: [],
  lastUpdated: null
};

/**
 * อ่านและแปลงไฟล์ CSV ของแต่ละระดับชั้น (ปวช.1, ปวช.2, ปวช.3)
 */
function parseGradeCsvContent(csvContent, gradeLevel) {
  const rows = Papa.parse(csvContent, { skipEmptyLines: false }).data;
  let currentGroup = '';
  const students = [];

  for (const row of rows) {
    if (!row || row.length === 0) continue;
    const col0 = (row[0] || '').toString().trim();
    const col1 = (row[1] || '').toString().trim();
    const col2 = (row[2] || '').toString().trim();

    // บรรทัดระบุกลุ่มเรียน เช่น "กลุ่มเรียน ,,ชคธ.1/1,,4,คน,4"
    if (col0.includes('กลุ่มเรียน')) {
      if (col2 && col2.length > 0) {
        currentGroup = col2;
      }
      continue;
    }

    // บรรทัดข้อมูลนักเรียน (รหัสประจำตัวเป็นตัวเลข 8-13 หลัก)
    if (/^\d{8,13}$/.test(col0)) {
      const studentId = col0;
      const rawName = col1;

      // แยกชื่อห้องจากท้ายชื่อนักเรียน หรือจาก currentGroup
      let classroom = '';
      const parts = rawName.split(/\s+/);
      const lastPart = parts[parts.length - 1];
      if (/[ก-๙A-Za-z]+\.\d+\/\d+/.test(lastPart)) {
        classroom = lastPart.replace(/[()]/g, '').trim();
      } else if (currentGroup) {
        classroom = currentGroup.replace(/[()]/g, '').trim();
      }

      let cleanName = rawName;
      if (classroom && cleanName.endsWith(lastPart)) {
        cleanName = cleanName.slice(0, -lastPart.length).trim();
      } else if (classroom && cleanName.endsWith(classroom)) {
        cleanName = cleanName.slice(0, -classroom.length).trim();
      }

      const totalActivities = parseInt(row[2], 10) || 0;
      const attended = parseInt(row[3], 10) || 0;
      const absent = parseInt(row[4], 10) || 0;
      let percentage = parseFloat(row[5]);
      if (isNaN(percentage)) {
        percentage = totalActivities > 0 ? Math.round((attended / totalActivities) * 100) : 0;
      } else {
        // ปัดเศษทศนิยมให้เรียบร้อย 1 ตำแหน่ง ป้องกันทศนิยมยาวเกินไป (เช่น 52.63157... -> 52.6)
        percentage = Math.round(percentage * 10) / 10;
      }

      // สถานะความเสี่ยง (ผ่านเกณฑ์ >= 80%, เสี่ยง 60-79%, วิกฤต < 60%)
      let status = 'good'; // ดี/ผ่านเกณฑ์
      if (percentage < 60) {
        status = 'danger'; // ต่ำกว่าเกณฑ์มาก
      } else if (percentage < 80) {
        status = 'warning'; // เสี่ยง
      }

      students.push({
        studentId,
        name: cleanName.replace(/\s+/g, ' '),
        rawName,
        classroom: classroom || 'ไม่ระบุ',
        gradeLevel,
        totalActivities,
        attended,
        absent,
        percentage,
        status
      });
    }
  }

  return students;
}

/**
 * ดึงเนื้อหา CSV (จาก Google Sheets URL ถ้ามี หรืออ่านจาก Local File)
 */
async function getCsvText(localRelativePath, envUrlKey) {
  const remoteUrl = process.env[envUrlKey];
  if (remoteUrl) {
    const csvText = await fetchGoogleSheetCsv(remoteUrl, {
      timeoutMs: 12000,
      minLength: 50,
      serviceLabel: 'AttendanceService',
      retries: 1
    });
    if (csvText) {
      return csvText;
    }
  }

  if (localRelativePath && localRelativePath.trim().length > 0) {
    const localPath = path.join(PROJECT_ROOT, localRelativePath);
    if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
      return fs.readFileSync(localPath, 'utf8');
    }
  }
  return '';
}

/**
 * โหลดข้อมูลนักเรียนทั้งหมดของ ปวช.1 - ปวช.3 และ ปวส.1 - ปวส.2
 */
export async function loadAllStudents(forceRefresh = false) {
  const now = Date.now();
  // แคชไว้ 5 นาทีถ้าไม่บังคับ refresh
  if (!forceRefresh && cache.students.length > 0 && cache.lastUpdated && now - cache.lastUpdated < 300000) {
    return cache.students;
  }

  try {
    const [csvM1, csvM2, csvM3, csvD1, csvD2] = await Promise.all([
      getCsvText('FileCSV/Queueing statistics/Vocational Certificate/M.1.csv', 'GOOGLE_SHEET_M1_URL'),
      getCsvText('FileCSV/Queueing statistics/Vocational Certificate/M.2.csv', 'GOOGLE_SHEET_M2_URL'),
      getCsvText('FileCSV/Queueing statistics/Vocational Certificate/M.3.csv', 'GOOGLE_SHEET_M3_URL'),
      getCsvText('FileCSV/Queueing statistics/Vocational Diploma/D.1.csv', 'GOOGLE_SHEET_D1_URL'),
      getCsvText('FileCSV/Queueing statistics/Vocational Diploma/D.2.csv', 'GOOGLE_SHEET_D2_URL'),
    ]);

    const listM1 = parseGradeCsvContent(csvM1, 'ปวช.1');
    const listM2 = parseGradeCsvContent(csvM2, 'ปวช.2');
    const listM3 = parseGradeCsvContent(csvM3, 'ปวช.3');
    const listD1 = parseGradeCsvContent(csvD1, 'ปวส.1');
    const listD2 = parseGradeCsvContent(csvD2, 'ปวส.2');

    const keepGrade = (fresh, gradeLabel) => {
      if (fresh.length > 0) return fresh;
      const prev = (cache.students || []).filter(s => s.gradeLevel === gradeLabel);
      return prev.length > 0 ? prev : fresh;
    };

    const nextStudents = [
      ...keepGrade(listM1, 'ปวช.1'),
      ...keepGrade(listM2, 'ปวช.2'),
      ...keepGrade(listM3, 'ปวช.3'),
      ...keepGrade(listD1, 'ปวส.1'),
      ...keepGrade(listD2, 'ปวส.2')
    ];
    if (nextStudents.length === 0 && cache.students.length > 0) {
      console.warn('[AttendanceService] Parsed 0 students; preserving existing cache');
      return cache.students;
    }

    cache.students = nextStudents;
    cache.lastUpdated = now;

    console.log(`[AttendanceService] โหลดข้อมูลนักเรียนสำเร็จ รวม ${cache.students.length} คน (ปวช.1: ${listM1.length}, ปวช.2: ${listM2.length}, ปวช.3: ${listM3.length}, ปวส.1: ${listD1.length}, ปวส.2: ${listD2.length})`);
    return cache.students;
  } catch (error) {
    console.error('[AttendanceService] เกิดข้อผิดพลาดในการโหลดข้อมูล:', error.message);
    return cache.students;
  }
}

/**
 * ค้นหานักเรียนตามรหัสประจำตัว (ตรงตัว)
 */
export async function getStudentById(studentId) {
  const students = await loadAllStudents();
  const idStr = (studentId || '').toString().trim();
  return students.find(s => s.studentId === idStr) || null;
}

/**
 * ค้นหานักเรียนด้วยคำค้นหา (รหัส หรือ ชื่อ)
 */
export async function searchStudents(query = '', grade = '', classroom = '') {
  const students = await loadAllStudents();
  const q = query.trim().toLowerCase();

  return students.filter(s => {
    if (grade && s.gradeLevel !== grade) return false;
    if (classroom && s.classroom !== classroom) return false;
    if (!q) return true;

    return (
      s.studentId.includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.classroom.toLowerCase().includes(q)
    );
  });
}

/**
 * สรุปภาพรวมสถิติจากรายการนักเรียนที่กำหนด
 */
export function computeOverviewFromStudents(students) {
  if (!students || students.length === 0) {
    return {
      totalStudents: 0,
      avgPercentage: 0,
      goodCount: 0,
      warningCount: 0,
      dangerCount: 0,
      classrooms: [],
      byGrade: {},
      lastUpdated: cache.lastUpdated
    };
  }

  let totalPercentage = 0;
  let goodCount = 0;
  let warningCount = 0;
  let dangerCount = 0;

  const classroomMap = {};
  const gradeMap = {
    'ปวช.1': { count: 0, totalPct: 0, good: 0, warning: 0, danger: 0 },
    'ปวช.2': { count: 0, totalPct: 0, good: 0, warning: 0, danger: 0 },
    'ปวช.3': { count: 0, totalPct: 0, good: 0, warning: 0, danger: 0 },
    'ปวส.1': { count: 0, totalPct: 0, good: 0, warning: 0, danger: 0 },
    'ปวส.2': { count: 0, totalPct: 0, good: 0, warning: 0, danger: 0 }
  };

  for (const s of students) {
    totalPercentage += s.percentage;
    if (s.status === 'good') goodCount++;
    else if (s.status === 'warning') warningCount++;
    else if (s.status === 'danger') dangerCount++;

    // สถิติแยกตามห้อง
    if (!classroomMap[s.classroom]) {
      classroomMap[s.classroom] = {
        classroom: s.classroom,
        gradeLevel: s.gradeLevel,
        totalStudents: 0,
        totalPercentage: 0,
        good: 0,
        warning: 0,
        danger: 0
      };
    }
    classroomMap[s.classroom].totalStudents++;
    classroomMap[s.classroom].totalPercentage += s.percentage;
    classroomMap[s.classroom][s.status]++;

    // สถิติแยกตามระดับชั้น
    if (gradeMap[s.gradeLevel]) {
      gradeMap[s.gradeLevel].count++;
      gradeMap[s.gradeLevel].totalPct += s.percentage;
      gradeMap[s.gradeLevel][s.status]++;
    }
  }

  const classrooms = Object.values(classroomMap).map(c => ({
    ...c,
    avgPercentage: Math.round(c.totalPercentage / c.totalStudents)
  })).sort((a, b) => b.avgPercentage - a.avgPercentage);

  const byGrade = {};
  for (const [grade, data] of Object.entries(gradeMap)) {
    byGrade[grade] = {
      count: data.count,
      avgPercentage: data.count > 0 ? Math.round(data.totalPct / data.count) : 0,
      good: data.good,
      warning: data.warning,
      danger: data.danger
    };
  }

  return {
    totalStudents: students.length,
    avgPercentage: Math.round(totalPercentage / students.length),
    goodCount,
    warningCount,
    dangerCount,
    classrooms,
    byGrade,
    lastUpdated: cache.lastUpdated
  };
}

/**
 * สรุปภาพรวมสถิติ (Overview Statistics)
 */
export async function getOverviewStats() {
  const students = await loadAllStudents();
  return computeOverviewFromStudents(students);
}

/**
 * ดึงรายชื่อกลุ่มเรียน/ห้องเรียนทั้งหมดแบบครบถ้วน 100% จากทั้งสถิติและชีตคนขาด
 */
export async function getAllClassroomsList() {
  const students = await loadAllStudents();
  const roomSet = new Map();

  for (const s of students) {
    const cleanRoom = (s.classroom || '').replace(/^[(\s]+|[)\s]+$/g, '').trim();
    if (cleanRoom && cleanRoom !== 'ไม่ระบุ' && !roomSet.has(cleanRoom)) {
      roomSet.set(cleanRoom, {
        classroom: cleanRoom,
        gradeLevel: s.gradeLevel
      });
    }
  }

  try {
    const { getAbsentReport } = await import('./absentService.js');
    const absent = await getAbsentReport();
    if (absent && absent.byClassroom) {
      for (const rawRoom of Object.keys(absent.byClassroom)) {
        const room = rawRoom.replace(/^[(\s]+|[)\s]+$/g, '').trim();
        if (room && room !== 'ไม่ระบุ' && !roomSet.has(room)) {
          let grade = 'ทั่วไป';
          if (room.includes('.1') || room.includes('1/')) grade = 'ปวช.1';
          else if (room.includes('.2') || room.includes('2/')) grade = 'ปวช.2';
          else if (room.includes('.3') || room.includes('3/')) grade = 'ปวช.3';
          else if (room.startsWith('ส') || room.startsWith('ท')) grade = 'ปวส.';
          roomSet.set(room, { classroom: room, gradeLevel: grade });
        }
      }
    }
  } catch (err) {
    console.error('Error in getAllClassroomsList:', err);
  }

  return Array.from(roomSet.values()).sort((a, b) => a.classroom.localeCompare(b.classroom, 'th'));
}

