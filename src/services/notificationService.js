import { messagingApi } from '@line/bot-sdk';
import axios from 'axios';
import { getBotData, getBotById, getGlobalBotSettings, resolveBotEffectiveConfig, updateLastSent } from './botConfigService.js';
import { getAbsentReport } from './absentService.js';
import { loadAllStudents } from './attendanceService.js';
import { getLiveScanFeed } from './scanService.js';

/**
 * สร้างหัวตารางสำหรับแสดงรายชื่อนักเรียน (แบบมาตรฐาน: รวม เข้า ขาด %)
 */
function createTableHeader() {
  return {
    type: 'box',
    layout: 'horizontal',
    backgroundColor: '#F1F5F9',
    paddingTop: '5px',
    paddingBottom: '5px',
    paddingStart: '4px',
    paddingEnd: '4px',
    cornerRadius: 'md',
    margin: 'xs',
    contents: [
      { type: 'text', text: 'ลำดับ / ชื่อ - สกุล', size: 'xxs', weight: 'bold', color: '#475569', flex: 10 },
      { type: 'text', text: 'รวม', size: 'xxs', weight: 'bold', color: '#475569', align: 'center', flex: 2 },
      { type: 'text', text: 'เข้า', size: 'xxs', weight: 'bold', color: '#16A34A', align: 'center', flex: 2 },
      { type: 'text', text: 'ขาด', size: 'xxs', weight: 'bold', color: '#DC2626', align: 'center', flex: 2 },
      { type: 'text', text: '%', size: 'xxs', weight: 'bold', color: '#475569', align: 'end', flex: 4 }
    ]
  };
}

/**
 * สร้างหัวตารางสำหรับโหมดเน้นเฉพาะประจำวัน (Daily Focus)
 */
function createDailyFocusHeader() {
  return {
    type: 'box',
    layout: 'horizontal',
    backgroundColor: '#F1F5F9',
    paddingTop: '5px',
    paddingBottom: '5px',
    paddingStart: '6px',
    paddingEnd: '6px',
    cornerRadius: 'md',
    margin: 'xs',
    contents: [
      { type: 'text', text: 'ลำดับ / ชื่อ - สกุล', size: 'xxs', weight: 'bold', color: '#475569', flex: 8 },
      { type: 'text', text: 'สถานะเช้านี้', size: 'xxs', weight: 'bold', color: '#475569', align: 'end', flex: 4 }
    ]
  };
}

/**
 * แถวข้อมูลนักเรียนสำหรับโหมดเน้นเฉพาะประจำวัน (Daily Focus)
 */
function createDailyFocusRow(s, idx, isPresent, isDangerOnly = false) {
  const bgColor = idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
  let statusText = isPresent ? '✅ มาเข้าแถว' : '🚫 ขาดแถว';
  let statusColor = isPresent ? '#16A34A' : '#DC2626';

  if (isDangerOnly) {
    statusText = `⚠️ ตกเกณฑ์ (${s.percentage}%)`;
    statusColor = '#D97706';
  }

  return {
    type: 'box',
    layout: 'horizontal',
    backgroundColor: bgColor,
    paddingTop: '4px',
    paddingBottom: '4px',
    paddingStart: '6px',
    paddingEnd: '6px',
    cornerRadius: 'xs',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: `${idx + 1}. ${s.name}`,
        size: 'xxs',
        color: '#1E293B',
        weight: 'bold',
        flex: 8,
        wrap: false
      },
      {
        type: 'text',
        text: statusText,
        size: 'xxs',
        color: statusColor,
        weight: 'bold',
        align: 'end',
        flex: 4
      }
    ]
  };
}

/**
 * สร้างแถวข้อมูลนักเรียน 1 คน (ชื่อ-สกุล อยู่ในบรรทัดเดียว ไม่ขึ้นบรรทัดใหม่)
 */
function createStudentRow(s, idx) {
  const numPct = typeof s.percentage === 'number' ? s.percentage : parseFloat(s.percentage) || 0;
  const isGood = numPct >= 80;
  const isWarning = numPct >= 60 && numPct < 80;
  // สีตัวเลขเปอร์เซ็นต์: เขียวผ่าน เหลืองเสี่ยง แดงตก
  const pctColor = isGood ? '#16A34A' : isWarning ? '#D97706' : '#DC2626';
  const bgColor = idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';

  // ปัดเศษทศนิยมให้กระชับ ไม่ให้ตัวเลขล้นตัดคำใน LINE (เช่น 47.4% หรือ 100%)
  const cleanPct = numPct % 1 === 0 ? `${Math.round(numPct)}%` : `${(Math.round(numPct * 10) / 10).toFixed(1)}%`;

  return {
    type: 'box',
    layout: 'horizontal',
    backgroundColor: bgColor,
    paddingTop: '4px',
    paddingBottom: '4px',
    paddingStart: '4px',
    paddingEnd: '4px',
    cornerRadius: 'xs',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: `${idx + 1}. ${s.name}`,
        size: 'xxs',
        color: '#1E293B',
        weight: 'bold',
        flex: 10,
        wrap: false
      },
      {
        type: 'text',
        text: `${s.totalActivities || 0}`,
        size: 'xxs',
        color: '#64748B',
        align: 'center',
        flex: 2
      },
      {
        type: 'text',
        text: `${s.attended || 0}`,
        size: 'xxs',
        color: '#16A34A',
        weight: 'bold',
        align: 'center',
        flex: 2
      },
      {
        type: 'text',
        text: `${s.absent || 0}`,
        size: 'xxs',
        color: '#DC2626',
        weight: 'bold',
        align: 'center',
        flex: 2
      },
      {
        type: 'text',
        text: cleanPct,
        size: 'xxs',
        color: pctColor,
        weight: 'bold',
        align: 'end',
        flex: 4
      }
    ]
  };
}

/**
 * ตรวจสอบและรับประกัน 100% ว่าข้อมูลโหลดเสร็จสมบูรณ์ก่อนสร้างข้อความ
 * ป้องกันไม่ให้ระบบส่งข้อความออกไปหากข้อมูลยังโหลดไม่เสร็จ หรือข้อมูลไม่ครบ
 */
async function ensureDataReady() {
  let [allStudents, absentReport, liveScanData] = await Promise.all([
    loadAllStudents(false),
    getAbsentReport(false),
    getLiveScanFeed(false)
  ]);

  // ถ้าข้อมูลยังไม่มี หรือยังว่างเปล่า ให้โหลดข้อมูลสดทันที
  if (!allStudents || allStudents.length === 0 || !liveScanData || !liveScanData.scans || liveScanData.scans.length === 0) {
    console.log('[NotificationService] ⏳ ข้อมูลยังไม่พร้อม กำลังโหลดข้อมูลสดจาก Google Sheets...');
    await Promise.all([
      loadAllStudents(true),
      getAbsentReport(true),
      getLiveScanFeed(true)
    ]);
    [allStudents, absentReport, liveScanData] = await Promise.all([
      loadAllStudents(false),
      getAbsentReport(false),
      getLiveScanFeed(false)
    ]);
  }

  // ป้องกันการส่งข้อมูลไม่สมบูรณ์:
  // ข้อมูลนักเรียนทั้งวิทยาลัยต้องมีมากกว่า 50 คน (ปกติมี 1,361 คน)
  if (!allStudents || allStudents.length < 50) {
    throw new Error('ข้อมูลนักเรียนยังโหลดไม่สมบูรณ์ ระบบยกเลิกการส่งชั่วคราวเพื่อป้องกันส่งข้อมูลไม่ครบ');
  }

  return { allStudents, absentReport, liveScanData };
}

/**
 * สร้าง Flex Message รายงานสำหรับส่งเข้ากลุ่มตามห้องเรียน
 */
export async function createClassroomAlertMessage(botConfig) {
  let { classroom, alertType = 'present_absent', calcMode = 'realtime' } = botConfig;
  if (alertType && alertType.includes('|')) {
    const parts = alertType.split('|');
    alertType = parts[0] || 'present_absent';
    if (!botConfig.calcMode || botConfig.calcMode === 'realtime') {
      calcMode = parts[1] || 'realtime';
    }
  }
  const { allStudents, absentReport, liveScanData } = await ensureDataReady();

  const targetRoom = (classroom || '').trim();
  const isAll = !targetRoom || targetRoom === 'ทั้งหมด';

  // Normalize room name เพื่อเปรียบเทียบห้องเรียนได้แม่นยำ 100% แม้รูปแบบจุดหรือวงเล็บต่างกัน
  const norm = (str) => (str || '').replace(/[().\s-]/g, '').toLowerCase();
  const targetNorm = norm(targetRoom);

  // นักเรียนทั้งหมดในห้องนี้
  const roomStudents = isAll
    ? allStudents
    : allStudents.filter(s => {
        const sNorm = norm(s.classroom);
        return sNorm === targetNorm || s.classroom === targetRoom;
      });

  // ใช้ Live Scan Feed เป็นแหล่งข้อมูลความจริงของคนที่มาเข้าแถววันนี้อย่างแท้จริง
  const scannedNormSet = new Set((liveScanData.scans || []).map(scan => norm(scan.studentName)));

  const absentList = [];
  const presentList = [];

  for (const s of roomStudents) {
    const sNorm = norm(s.name);
    // ตรวจสอบว่ามีชื่อสแกนสดวันนี้หรือไม่ (ตรงชื่อ หรือมีชื่อส่วนหนึ่ง หรือตรงรหัสนักเรียน)
    const isScanned = scannedNormSet.has(sNorm) || (liveScanData.scans || []).some(scan => {
      const scanNorm = norm(scan.studentName);
      return scanNorm.includes(sNorm) || sNorm.includes(scanNorm) || (s.studentId && s.studentId !== '-' && s.studentId === scan.studentId);
    });

    if (isScanned) {
      presentList.push(s);
    } else {
      absentList.push(s);
    }
  }

  // ปรับปรุงข้อมูลนักเรียนตามรูปแบบ calcMode:
  // 1. 'realtime' = บวกผลของวันนี้ (+1) เข้ากับยอดสะสมทันที
  // 2. 'daily_focus' = ใช้รายชื่อเดิม เน้นสถานะวันนี้ ไม่เน้นตัวเลขสะสม
  // 3. 'official_note' = ใช้ตัวเลขจากชีตอาจารย์เป๊ะๆ + เพิ่มหมายเหตุ
  let displayPresentList = [];
  let displayAbsentList = [];
  let displayDangerList = [];

  if (calcMode === 'realtime') {
    displayPresentList = presentList.map(s => {
      const baseTotal = parseInt(s.totalActivities, 10) || 0;
      const baseAttended = parseInt(s.attended, 10) || 0;
      const baseAbsent = parseInt(s.absent, 10) || 0;
      const totalActivities = baseTotal + 1;
      const attended = baseAttended + 1;
      const absent = baseAbsent;
      const percentage = totalActivities > 0 ? Math.round((attended / totalActivities) * 100) : 0;
      const status = percentage >= 80 ? 'good' : (percentage >= 60 ? 'warning' : 'danger');
      return { ...s, totalActivities, attended, absent, percentage, status, isPresent: true };
    });

    displayAbsentList = absentList.map(s => {
      const baseTotal = parseInt(s.totalActivities, 10) || 0;
      const baseAttended = parseInt(s.attended, 10) || 0;
      const baseAbsent = parseInt(s.absent, 10) || 0;
      const totalActivities = baseTotal + 1;
      const attended = baseAttended;
      const absent = baseAbsent + 1;
      const percentage = totalActivities > 0 ? Math.round((attended / totalActivities) * 100) : 0;
      const status = percentage >= 80 ? 'good' : (percentage >= 60 ? 'warning' : 'danger');
      return { ...s, totalActivities, attended, absent, percentage, status, isPresent: false };
    });

    const allCalculated = [...displayPresentList, ...displayAbsentList];
    displayDangerList = allCalculated.filter(s => s.percentage < 80);
  } else {
    displayPresentList = presentList.map(s => ({ ...s, isPresent: true }));
    displayAbsentList = absentList.map(s => ({ ...s, isPresent: false }));
    displayDangerList = roomStudents.filter(s => s.percentage < 80).map(s => ({ ...s }));
  }

  // คำนวณสรุปสถิติประจำวัน
  const totalInRoom = roomStudents.length > 0 ? roomStudents.length : (displayPresentList.length + displayAbsentList.length);
  const presentCount = displayPresentList.length;
  const absentCount = displayAbsentList.length;
  const presentPct = totalInRoom > 0 ? Math.round((presentCount / totalInRoom) * 100) : (absentCount === 0 ? 100 : 0);

  // กำหนดหัวข้อตามห้อง
  const roomTitle = !isAll ? `ห้อง ${targetRoom}` : 'ภาพรวมทั้งวิทยาลัย';

  const contents = [];

  // Header หัวข้อข้อความ
  contents.push({
    type: 'text',
    text: `📢 แจ้งเตือน กิจกรรมเข้าแถว: ${roomTitle}`,
    weight: 'bold',
    size: 'md',
    color: '#1E40AF',
    wrap: true
  });

  contents.push({
    type: 'text',
    text: `📅 ประจำวันที่: ${liveScanData.date || absentReport.date || 'วันนี้'}`,
    size: 'xs',
    color: '#6B7280',
    margin: 'xs'
  });

  // ป้ายแสดงรูปแบบรายงาน
  let modeBadgeText = '⚡ สถิติสะสมคำนวณเรียลไทม์ (รวมรอบเช้า)';
  let modeBadgeColor = '#1D4ED8';
  let modeBadgeBg = '#EFF6FF';
  let footerNote = 'ระบบติดตามการเข้าแถวอัตโนมัติ (คำนวณสะสมเรียลไทม์)';

  if (calcMode === 'daily_focus') {
    modeBadgeText = '📋 รายงานเฉพาะผลประจำวัน';
    modeBadgeColor = '#0F766E';
    modeBadgeBg = '#F0FDFA';
    footerNote = 'ระบบติดตามการเข้าแถวอัตโนมัติ (รายงานเฉพาะประจำวัน)';
  } else if (calcMode === 'official_note') {
    modeBadgeText = '📊 สถิติตามรอบสรุปของอาจารย์';
    modeBadgeColor = '#B45309';
    modeBadgeBg = '#FFFBEB';
    footerNote = 'ระบบติดตามการเข้าแถวอัตโนมัติ (สถิติสะสมอ้างอิงตามชีตอาจารย์)';
  }

  contents.push({
    type: 'box',
    layout: 'horizontal',
    margin: 'xs',
    contents: [
      {
        type: 'box',
        layout: 'horizontal',
        backgroundColor: modeBadgeBg,
        cornerRadius: 'sm',
        paddingTop: '2px',
        paddingBottom: '2px',
        paddingStart: '6px',
        paddingEnd: '6px',
        contents: [
          { type: 'text', text: modeBadgeText, size: 'xxs', color: modeBadgeColor, weight: 'bold' }
        ]
      }
    ]
  });

  // กล่องสรุปสถิติ 4 ช่อง (ทั้งหมด, มาเข้าแถว, ขาดแถว, ร้อยละ)
  contents.push({
    type: 'box',
    layout: 'horizontal',
    margin: 'sm',
    spacing: 'sm',
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#F1F5F9',
        cornerRadius: 'md',
        paddingAll: '6px',
        alignItems: 'center',
        flex: 1,
        contents: [
          { type: 'text', text: 'ทั้งหมด', size: 'xxs', color: '#64748B' },
          { type: 'text', text: `${totalInRoom}`, size: 'sm', weight: 'bold', color: '#1E293B' }
        ]
      },
      {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#F0FDF4',
        cornerRadius: 'md',
        paddingAll: '6px',
        alignItems: 'center',
        flex: 1,
        contents: [
          { type: 'text', text: 'มาเข้าแถว', size: 'xxs', color: '#15803D' },
          { type: 'text', text: `${presentCount}`, size: 'sm', weight: 'bold', color: '#16A34A' }
        ]
      },
      {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FEF2F2',
        cornerRadius: 'md',
        paddingAll: '6px',
        alignItems: 'center',
        flex: 1,
        contents: [
          { type: 'text', text: 'ขาดแถว', size: 'xxs', color: '#B91C1C' },
          { type: 'text', text: `${absentCount}`, size: 'sm', weight: 'bold', color: '#DC2626' }
        ]
      },
      {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#EFF6FF',
        cornerRadius: 'md',
        paddingAll: '6px',
        alignItems: 'center',
        flex: 1,
        contents: [
          { type: 'text', text: 'ร้อยละ', size: 'xxs', color: '#1D4ED8' },
          { type: 'text', text: `${presentPct}%`, size: 'sm', weight: 'bold', color: '#2563EB' }
        ]
      }
    ]
  });

  // กล่องแจ้งเตือนพิเศษสำหรับแบบที่ 3 (official_note)
  if (calcMode === 'official_note') {
    contents.push({
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#FEF9C3',
      cornerRadius: 'md',
      paddingAll: '8px',
      margin: 'sm',
      contents: [
        {
          type: 'text',
          text: 'ℹ️ หมายเหตุ: สถิติสะสม (รวม/เข้า/ขาด) อ้างอิงตามรอบสรุปของอาจารย์ (ยังไม่รวมกิจกรรมรอบเช้าวันนี้)',
          size: 'xxs',
          color: '#854D0E',
          wrap: true
        }
      ]
    });
  }

  contents.push({ type: 'separator', margin: 'md' });

  // แมปตัวเลือกเรื่องที่ต้องการแจ้งเตือน
  const shouldShowPresent = alertType === 'present_absent' || alertType === 'all' || alertType === 'present_only';
  const shouldShowAbsent = alertType === 'present_absent' || alertType === 'absent_danger' || alertType === 'all' || alertType === 'absent_only' || alertType === 'absent' || alertType === 'both';
  const shouldShowDanger = alertType === 'absent_danger' || alertType === 'all' || alertType === 'danger_only' || alertType === 'danger' || alertType === 'both';

  const isDailyFocus = calcMode === 'daily_focus';
  let hasPreviousSection = false;

  // 1. หมวด: คนที่มาเข้าแถววันนี้
  if (shouldShowPresent) {
    contents.push({
      type: 'text',
      text: `✅ มาเข้าแถววันนี้ (${displayPresentList.length} คน):`,
      weight: 'bold',
      size: 'sm',
      color: '#16A34A',
      margin: 'md'
    });

    if (displayPresentList.length === 0) {
      contents.push({
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FEF2F2',
        cornerRadius: 'md',
        paddingAll: '8px',
        margin: 'xs',
        contents: [
          { type: 'text', text: 'ไม่มีนักเรียนมาเข้าแถววันนี้', size: 'xs', color: '#DC2626', align: 'center' }
        ]
      });
    } else {
      contents.push(isDailyFocus ? createDailyFocusHeader() : createTableHeader());
      const presentBox = {
        type: 'box',
        layout: 'vertical',
        spacing: 'none',
        contents: displayPresentList.slice(0, 30).map((s, idx) => 
          isDailyFocus ? createDailyFocusRow(s, idx, true) : createStudentRow(s, idx)
        )
      };
      if (displayPresentList.length > 30) {
        presentBox.contents.push({
          type: 'text',
          text: `... และอีก ${displayPresentList.length - 30} คน`,
          size: 'xxs',
          color: '#9CA3AF',
          margin: 'xs'
        });
      }
      contents.push(presentBox);
    }
    hasPreviousSection = true;
  }

  // 2. หมวด: คนที่ไม่มาเข้าแถววันนี้
  if (shouldShowAbsent) {
    if (hasPreviousSection) contents.push({ type: 'separator', margin: 'md' });

    contents.push({
      type: 'text',
      text: `🚫 ไม่มาเข้าแถววันนี้ (${displayAbsentList.length} คน):`,
      weight: 'bold',
      size: 'sm',
      color: '#DC2626',
      margin: 'md'
    });

    if (displayAbsentList.length === 0) {
      contents.push({
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#ECFDF5',
        cornerRadius: 'md',
        paddingAll: '8px',
        margin: 'xs',
        contents: [
          { type: 'text', text: '🎉 วันนี้ทุกคนมาเข้าแถวครบ 100%!', size: 'xs', color: '#16A34A', weight: 'bold', align: 'center' }
        ]
      });
    } else {
      contents.push(isDailyFocus ? createDailyFocusHeader() : createTableHeader());
      const absentBox = {
        type: 'box',
        layout: 'vertical',
        spacing: 'none',
        contents: displayAbsentList.slice(0, 30).map((s, idx) => 
          isDailyFocus ? createDailyFocusRow(s, idx, false) : createStudentRow(s, idx)
        )
      };
      if (displayAbsentList.length > 30) {
        absentBox.contents.push({
          type: 'text',
          text: `... และอีก ${displayAbsentList.length - 30} คน`,
          size: 'xxs',
          color: '#9CA3AF',
          margin: 'xs'
        });
      }
      contents.push(absentBox);
    }
    hasPreviousSection = true;
  }

  // 3. หมวด: นักเรียนที่ตกเกณฑ์สะสม (<80%)
  if (shouldShowDanger) {
    if (hasPreviousSection) contents.push({ type: 'separator', margin: 'md' });

    contents.push({
      type: 'text',
      text: `⚠️ นักเรียนที่ตกเกณฑ์สะสม (<80%) (${displayDangerList.length} คน):`,
      weight: 'bold',
      size: 'sm',
      color: '#D97706',
      margin: 'md'
    });

    if (displayDangerList.length === 0) {
      contents.push({
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#ECFDF5',
        cornerRadius: 'md',
        paddingAll: '8px',
        margin: 'xs',
        contents: [
          { type: 'text', text: '👏 ยอดเยี่ยม! ไม่มีนักเรียนตกเกณฑ์ในห้องนี้', size: 'xs', color: '#16A34A', align: 'center' }
        ]
      });
    } else {
      contents.push(isDailyFocus ? createDailyFocusHeader() : createTableHeader());
      const dangerBox = {
        type: 'box',
        layout: 'vertical',
        spacing: 'none',
        contents: displayDangerList.slice(0, 30).map((s, idx) => 
          isDailyFocus ? createDailyFocusRow(s, idx, s.isPresent, true) : createStudentRow(s, idx)
        )
      };
      if (displayDangerList.length > 30) {
        dangerBox.contents.push({
          type: 'text',
          text: `... และอีก ${displayDangerList.length - 30} คน`,
          size: 'xxs',
          color: '#9CA3AF',
          margin: 'xs'
        });
      }
      contents.push(dangerBox);
    }
  }

  // สร้างข้อความสรุปสำหรับปุ่ม "แชร์เข้ากลุ่มนักเรียน" (LINE URL Scheme - 0 โควต้าบอต)
  const appUrl = (process.env.APP_URL || 'https://line-track-ptc.vercel.app').trim().replace(/\/+$/, '');
  const reportDate = liveScanData.date || absentReport.date || 'วันนี้';
  const shareHeader =
    `📢 รายงานกิจกรรมเข้าแถว: ${roomTitle}\n` +
    `📅 ประจำวันที่: ${reportDate}\n` +
    `👥 ทั้งหมด ${totalInRoom} คน | ✅ มา ${presentCount} คน | ❌ ขาด ${absentCount} คน (${presentPct}%)\n`;
  const shareFooter = `\n🌐 ตรวจสอบสถิติสด LineTrack PTC:\n${appUrl}`;

  const buildShareUri = (maxAbsentNames) => {
    let text = shareHeader;
    if (displayAbsentList && displayAbsentList.length > 0) {
      if (maxAbsentNames > 0) {
        text += `\n❌ รายชื่อไม่มาเข้าแถววันนี้ (${displayAbsentList.length} คน):\n`;
        displayAbsentList.slice(0, maxAbsentNames).forEach((s, idx) => {
          text += `${idx + 1}. ${s.name}\n`;
        });
        if (displayAbsentList.length > maxAbsentNames) {
          text += `...และอีก ${displayAbsentList.length - maxAbsentNames} คน\n`;
        }
      } else {
        text += `\n❌ ไม่มาเข้าแถววันนี้: ${displayAbsentList.length} คน\n`;
      }
    } else {
      text += `\n👏 ยอดเยี่ยมมาก! วันนี้มาเข้าแถวครบ 100%\n`;
    }
    text += shareFooter;
    return { text, uri: `https://line.me/R/share?text=${encodeURIComponent(text)}` };
  };

  let countLimit = Math.min(20, displayAbsentList ? displayAbsentList.length : 0);
  let built = buildShareUri(countLimit);
  while (built.uri.length > 1000 && countLimit > 0) {
    countLimit -= 1;
    built = buildShareUri(countLimit);
  }
  while (built.uri.length > 1000 && built.text.length > 10) {
    built.text = built.text.slice(0, built.text.length - 5);
    built.uri = `https://line.me/R/share?text=${encodeURIComponent(built.text)}`;
  }
  const shareUri = built.uri;

  return {
    type: 'flex',
    altText: `แจ้งเตือน กิจกรรมเข้าแถว: ${roomTitle}`,
    contents: {
      type: 'bubble',
      size: 'mega',
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '14px',
        contents
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        paddingAll: '12px',
        backgroundColor: '#F8FAFC',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#06C755',
            height: 'sm',
            action: {
              type: 'uri',
              label: '📤 แชร์รายงานเข้ากลุ่มนักเรียน',
              uri: shareUri
            }
          },
          {
            type: 'button',
            style: 'secondary',
            height: 'sm',
            action: {
              type: 'uri',
              label: '🌐 เปิดดูสถิติสด LineTrack PTC',
              uri: appUrl
            }
          },
          {
            type: 'text',
            text: footerNote,
            size: 'xxs',
            color: '#94A3B8',
            align: 'center',
            margin: 'xs'
          }
        ]
      }
    }
  };
}

/**
 * ส่งข้อความเข้ากลุ่ม LINE ตามบอตที่กำหนด
 */
export async function sendNotification(botConfig) {
  const token = (botConfig.channelAccessToken || process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();
  const groupId = (botConfig.targetGroupId || '').trim();

  if (!token) {
    throw new Error('ยังไม่ได้ระบุ Channel Access Token ของบอตนี้');
  }
  if (!groupId) {
    throw new Error('ยังไม่ได้ระบุ Group ID ของกลุ่ม LINE ปลายทาง');
  }

  const client = new messagingApi.MessagingApiClient({ channelAccessToken: token });
  const flexMessage = await createClassroomAlertMessage(botConfig);

  try {
    const result = await client.pushMessage({
      to: groupId,
      messages: [flexMessage]
    });
    return result;
  } catch (err) {
    const detail = err.originalError?.response?.data?.message 
      || err.response?.data?.message 
      || err.message;
    console.error(`[NotificationService] ❌ LINE Push Error (${groupId}):`, detail);
    throw new Error(`LINE API: ${detail}`);
  }
}

/**
 * ฟังก์ชันทดสอบยิงแจ้งเตือนทันที
 */
export async function testSendBot(botId) {
  const [bot, globalSettings] = await Promise.all([
    getBotById(botId),
    getGlobalBotSettings()
  ]);
  if (!bot) {
    throw new Error('ไม่พบบอต ID นี้ในระบบ');
  }

  const resolved = await resolveBotEffectiveConfig(bot);
  const effectiveBot = {
    ...bot,
    channelAccessToken: resolved.token || bot.channelAccessToken,
    time: globalSettings.time || bot.time || '08:30',
    alertType: globalSettings.alertType || bot.alertType || 'present_absent',
    calcMode: globalSettings.calcMode || bot.calcMode || 'realtime'
  };

  await sendNotification(effectiveBot);
  const roomName = bot.classroom && bot.classroom !== 'ทั้งหมด' ? `ห้อง ${bot.classroom}` : 'ภาพรวมทั้งวิทยาลัย';
  return { success: true, message: `ส่งข้อความแจ้งเตือน (${roomName}) เข้า LINE เรียบร้อยแล้ว!` };
}

export async function getTokenQuota(token) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) throw new Error('ยังไม่ได้ระบุ Channel Access Token');
  try {
    const [quotaRes, consRes] = await Promise.all([
      axios.get('https://api.line.me/v2/bot/message/quota', {
        headers: { Authorization: `Bearer ${cleanToken}` }
      }),
      axios.get('https://api.line.me/v2/bot/message/quota/consumption', {
        headers: { Authorization: `Bearer ${cleanToken}` }
      })
    ]);

    const limit = quotaRes.data.value || 300;
    const used = consRes.data.totalUsage || 0;
    const remaining = Math.max(0, limit - used);

    return {
      type: quotaRes.data.type,
      limit,
      used,
      remaining
    };
  } catch (err) {
    console.error('[NotificationService] Quota check error:', err.message);
    throw new Error('ไม่สามารถตรวจสอบโควตาจาก LINE API ได้ (Token อาจไม่ถูกต้อง)');
  }
}

/**
 * ดึงโควตาข้อความของบอตจาก LINE Messaging API
 */
export async function getBotQuota(botId) {
  const data = await getBotData();
  const bot = data.bots.find(b => b.id === botId);
  if (!bot) throw new Error('ไม่พบบอตที่ระบุ');

  const token = (bot.channelAccessToken || process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();
  if (!token) throw new Error('บอตนี้ยังไม่ได้ระบุ Channel Access Token');

  try {
    const headers = { Authorization: `Bearer ${token}` };

    const [quotaRes, consumeRes] = await Promise.all([
      axios.get('https://api.line.me/v2/bot/message/quota', { headers, timeout: 8000 }),
      axios.get('https://api.line.me/v2/bot/message/quota/consumption', { headers, timeout: 8000 })
    ]);

    const quotaData = quotaRes.data;
    const consumeData = consumeRes.data;

    const isUnlimited = quotaData.type === 'none';
    const totalLimit = isUnlimited ? 'ไม่จำกัด' : (quotaData.value || 0);
    const used = consumeData.totalUsage || 0;
    const remaining = isUnlimited ? 'ไม่จำกัด' : Math.max(0, (quotaData.value || 0) - used);

    return {
      success: true,
      botName: bot.name,
      type: quotaData.type,
      totalLimit,
      used,
      remaining,
      percentUsed: !isUnlimited && quotaData.value > 0 ? Math.round((used / quotaData.value) * 100) : 0
    };
  } catch (err) {
    if (err.response && err.response.status === 401) {
      throw new Error('Token ไม่ถูกต้อง หรือยังไม่ได้กำหนดสิทธิ์ใน LINE Developers (401)');
    }
    throw new Error(err.response?.data?.message || err.message);
  }
}
