import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Papa from 'papaparse';
import { loadAllStudents } from './attendanceService.js';
import { getLiveScanFeed } from './scanService.js';
import { fetchGoogleSheetCsv } from './sheetFetch.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../../');

let absentCache = {
  date: '',
  totalAbsent: 0,
  students: [],
  byClassroom: {},
  lastUpdated: null
};

const norm = (str) => (str || '').replace(/[().\s-]/g, '').toLowerCase();

/**
 * โหลดเนื้อหาไฟล์รายชื่อคนไม่มาเข้าแถว (จาก Google Sheets หรือ Local File)
 */
async function getAbsentCsvText() {
  const remoteUrl = process.env.GOOGLE_SHEET_ABSENT_URL;
  if (remoteUrl) {
    const csvText = await fetchGoogleSheetCsv(remoteUrl, {
      timeoutMs: 12000,
      minLength: 50,
      serviceLabel: 'AbsentService',
      retries: 1
    });
    if (csvText) {
      return csvText;
    }
  }

  const localPath = path.join(PROJECT_ROOT, 'FileCSV/Back-end system/แสดงชื่อไม่มาเข้าแถว.csv');
  if (fs.existsSync(localPath)) {
    return fs.readFileSync(localPath, 'utf8');
  }
  return '';
}

/**
 * ดึงรายชื่อนักเรียนที่ไม่มาเข้าแถววันนี้
 * ปรับปรุงใหม่: ใช้ข้อมูลสแกนสดจาก ScanService (สแกนจริงหน้าเสาธง) เป็น Ground Truth
 * ใครไม่สแกนวันนี้ = ขาดแถววันนี้อย่างแท้จริง
 */
export async function getAbsentReport(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && absentCache.students.length > 0 && absentCache.lastUpdated && now - absentCache.lastUpdated < 10000) {
    return absentCache;
  }

  try {
    const [allStudents, liveScanData] = await Promise.all([
      loadAllStudents(false),
      getLiveScanFeed(forceRefresh)
    ]);

    // หากมียอดสแกนสดในวันนี้ ให้อ้างอิงผลสแกนสดจริงเป็นหลัก
    if (liveScanData && liveScanData.scans && liveScanData.scans.length > 0) {
      const scannedSet = new Set(liveScanData.scans.map(s => norm(s.studentName)));
      const absentStudents = [];
      const byClassroom = {};

      for (const s of allStudents) {
        const sNorm = norm(s.name);
        const isScanned = scannedSet.has(sNorm) || liveScanData.scans.some(scan => {
          const scanNorm = norm(scan.studentName);
          return scanNorm.includes(sNorm) || sNorm.includes(scanNorm) || (s.studentId && s.studentId !== '-' && s.studentId === scan.studentId);
        });

        if (!isScanned) {
          const item = {
            rawName: s.rawName || s.name,
            name: s.name,
            classroom: s.classroom,
            studentId: s.studentId,
            gradeLevel: s.gradeLevel,
            attended: s.attended !== undefined ? s.attended : 0,
            absent: s.absent !== undefined ? s.absent : 0,
            percentage: s.percentage !== undefined ? s.percentage : 0,
            status: s.status || 'danger'
          };
          absentStudents.push(item);
          if (!byClassroom[s.classroom]) {
            byClassroom[s.classroom] = [];
          }
          byClassroom[s.classroom].push(item);
        }
      }

      absentCache = {
        date: liveScanData.date || 'วันนี้',
        totalAbsent: absentStudents.length,
        students: absentStudents,
        byClassroom,
        lastUpdated: now
      };

      console.log(`[AbsentService] 🟢 คำนวณรายชื่อคนขาดแถว (${absentCache.date}) สำเร็จ รวม ${absentStudents.length} คน จาก ${Object.keys(byClassroom).length} ห้อง (อ้างอิงจากยอดสแกนจริง ${liveScanData.totalScanned} คน)`);
      return absentCache;
    }

    // กรณีไม่มีข้อมูลสแกนสด ให้ใช้วิธีเดิมอ่านจากชีตแสดงชื่อไม่มาเข้าแถว
    const csvContent = await getAbsentCsvText();
    if (!csvContent) {
      return absentCache;
    }

    const rows = Papa.parse(csvContent, { skipEmptyLines: false }).data;

    // 1. ค้นหาวันที่จาก 6 แถวแรก
    let reportDate = '';
    for (let i = 0; i < Math.min(6, rows.length); i++) {
      const lineStr = (rows[i] || []).join(' ');
      const match = lineStr.match(/(\d{1,2}\s+[ก-๙]+\s+\d{4})/);
      if (match) {
        reportDate = match[1];
        break;
      }
    }

    // 2. ค้นหาแถวที่เป็นหัวตารางห้อง
    let headerRowIndex = -1;
    for (let r = 0; r < Math.min(8, rows.length); r++) {
      const row = rows[r] || [];
      if (row.some(cell => (cell || '').includes('นักเรียนไม่มาเข้าแถว'))) {
        headerRowIndex = r;
        break;
      }
    }

    if (headerRowIndex === -1) {
      console.warn('[AbsentService] ไม่พบแถวหัวตารางห้องเรียน');
      return absentCache;
    }

    const headerRow = rows[headerRowIndex];
    const classColumns = [];

    headerRow.forEach((col, idx) => {
      const text = (col || '').toString().trim();
      if (text.includes('นักเรียนไม่มาเข้าแถว')) {
        const match = text.match(/นักเรียนไม่มาเข้าแถว\s*([^\s,]+(?:\s*\([^\)]+\))?)/);
        const rawClassName = match ? match[1].trim() : text.replace(/.*นักเรียนไม่มาเข้าแถว\s*/, '').trim();
        const className = rawClassName.replace(/^[(\s]+|[)\s]+$/g, '').trim();
        classColumns.push({ colIndex: idx, className });
      }
    });

    const absentStudents = [];
    const byClassroom = {};

    for (let r = headerRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.length === 0) continue;

      for (const colInfo of classColumns) {
        const cell = (row[colInfo.colIndex] || '').toString().trim();
        if (!cell || cell === '-' || /^\d+$/.test(cell)) {
          continue;
        }

        let cleanName = cell;
        if (cleanName.endsWith(colInfo.className)) {
          cleanName = cleanName.slice(0, -colInfo.className.length).trim();
        }

        const matched = allStudents.find(s => s.name === cleanName.replace(/\s+/g, ' ') || cell.includes(s.name));

        const item = {
          rawName: cell,
          name: cleanName.replace(/\s+/g, ' '),
          classroom: colInfo.className,
          studentId: matched ? matched.studentId : null,
          gradeLevel: matched ? matched.gradeLevel : (colInfo.className.includes('.') ? `ปวช.${colInfo.className.split('.')[1][0]}` : 'ไม่ระบุ'),
          attended: matched ? matched.attended : 0,
          absent: matched ? matched.absent : 0,
          percentage: matched ? matched.percentage : 0,
          status: matched ? matched.status : 'danger'
        };

        absentStudents.push(item);

        if (!byClassroom[colInfo.className]) {
          byClassroom[colInfo.className] = [];
        }
        byClassroom[colInfo.className].push(item);
      }
    }

    absentCache = {
      date: reportDate || liveScanData.date || 'ล่าสุด',
      totalAbsent: absentStudents.length,
      students: absentStudents,
      byClassroom,
      lastUpdated: now
    };

    console.log(`[AbsentService] โหลดรายชื่อคนขาดแถว (${absentCache.date}) สำเร็จ รวม ${absentStudents.length} คน จาก ${Object.keys(byClassroom).length} ห้อง`);
    return absentCache;
  } catch (error) {
    console.error('[AbsentService] เกิดข้อผิดพลาด:', error);
    return absentCache;
  }
}
