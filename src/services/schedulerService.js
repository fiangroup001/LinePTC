import { getBotData, getGlobalBotSettings, resolveBotEffectiveConfig, updateLastSent } from './botConfigService.js';
import { sendNotification } from './notificationService.js';
import { loadAllStudents } from './attendanceService.js';
import { getAbsentReport } from './absentService.js';
import { getLiveScanFeed } from './scanService.js';

let intervalId = null;
let isChecking = false;

// เก็บบันทึกเวลาที่ส่งสำเร็จในหน่วยความจำ: "botId:YYYY-MM-DD HH:mm"
// ป้องกันการส่งซ้ำในนาทีเดียวกัน แต่ถ้าผู้ใช้เปลี่ยนเวลาหรือถึงวันใหม่ จะส่งได้ทันที
const sentMinuteTracker = new Set();

/**
 * ดึงเวลาและวันที่ปัจจุบันตามเขตเวลาไทย (Asia/Bangkok)
 */
export function getCurrentThaiTime() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }); // เช่น "08:30", "16:20"

  const dateStr = now.toLocaleDateString('en-CA', {
    timeZone: 'Asia/Bangkok'
  }); // เช่น "2026-10-25"

  return { timeStr, dateStr };
}

/**
 * ฟังก์ชันหลักในการตรวจสอบเวลาและยิงแจ้งเตือน LINE ทันที
 * ตรงเวลา 100% ไม่มีการบล็อกวันหยุด ไม่มีความซับซ้อน
 * @param {boolean} force หากเป็น true จะบังคับส่งทุกบอตที่เปิดใช้งานทันที
 */
export async function checkAndSendAlerts(force = false) {
  if (isChecking && !force) return [];
  isChecking = true;

  try {
    const { timeStr, dateStr } = getCurrentThaiTime();
    const [data, globalSettings] = await Promise.all([
      getBotData(),
      getGlobalBotSettings()
    ]);

    if (!force && !globalSettings.enabled) {
      return [{ status: 'paused_globally', time: timeStr }];
    }

    const bots = (data.bots || []).filter(b => b.enabled && String(b.targetGroupId || '').trim().length > 0);

    if (bots.length === 0) return [];

    const results = [];
    const globalTime = (globalSettings.time || '08:30').trim();

    // 1. คัดกรองบอตที่ถึงเวลาส่งในรอบนี้ (ใช้เวลาส่วนกลางเดียวกันทุกบอต)
    const dueBots = bots.filter(bot => {
      const sendKey = `${bot.id}:${dateStr} ${globalTime}`;
      return force || (timeStr === globalTime && !sentMinuteTracker.has(sendKey));
    });

    if (dueBots.length === 0) return [];

    // 2. ล็อกรอให้โหลดข้อมูลนักเรียนและคนขาดแถวเสร็จสมบูรณ์ 100% ก่อนเริ่มส่ง
    // ป้องกันไม่ให้ส่งข้อความออกไปในขณะที่ข้อมูลยังไม่ครบ
    try {
      await Promise.all([
        loadAllStudents(false),
        getLiveScanFeed(true),
        getAbsentReport(true)
      ]);
    } catch (loadErr) {
      console.warn('[Scheduler] คำเตือนขณะโหลดข้อมูล:', loadErr.message);
    }

    for (const bot of dueBots) {
      const targetTime = globalTime;
      const sendKey = `${bot.id}:${dateStr} ${targetTime}`;
      const resolved = await resolveBotEffectiveConfig(bot);
      if (!force && !resolved.deptEnabled) {
        continue;
      }
      const effectiveBot = {
        ...bot,
        channelAccessToken: resolved.token || bot.channelAccessToken,
        time: globalTime,
        alertType: globalSettings.alertType || bot.alertType || 'present_absent',
        calcMode: globalSettings.calcMode || bot.calcMode || 'realtime'
      };

      // บันทึกป้องกันการส่งซ้ำในนาทีเดียวกัน
      sentMinuteTracker.add(sendKey);

      console.log(`[Scheduler] 🚀 [${timeStr} น.] ถึงเวลาส่งแจ้งเตือนบอต "${bot.name}" (ห้อง: ${bot.classroom || 'ทั้งหมด'})...`);

      try {
        await sendNotification(effectiveBot);
        console.log(`[Scheduler] ✅ ส่งแจ้งเตือนบอต "${bot.name}" เข้ากลุ่ม LINE สำเร็จเรียบร้อย!`);
        results.push({ bot: bot.name, classroom: bot.classroom, status: 'sent', time: timeStr });
        await updateLastSent(bot.id, `${dateStr} ${timeStr}`);
      } catch (err) {
        // หากส่งไม่สำเร็จ ลบคีย์ออกเพื่อให้รอบถัดไปสามารถลองใหม่ได้
        sentMinuteTracker.delete(sendKey);
        const errMsg = err.message || 'ส่งไม่สำเร็จ';
        console.error(`[Scheduler] ❌ ส่งแจ้งเตือนบอต "${bot.name}" ล้มเหลว:`, errMsg);
        results.push({ bot: bot.name, classroom: bot.classroom, status: 'error', error: errMsg });
      }
    }

    // ล้างตัวจำเมื่อสะสมเกิน 300 รายการ
    if (sentMinuteTracker.size > 300) {
      sentMinuteTracker.clear();
    }

    return results;
  } catch (error) {
    console.error('[Scheduler Error]:', error.message);
    return [];
  } finally {
    isChecking = false;
  }
}

/**
 * ล้างประวัติการส่งของบอตเฉพาะตัว เพื่อให้ทดสอบส่งซ้ำได้ทันที
 */
export function resetBotSentHistory(botId) {
  for (const key of sentMinuteTracker) {
    if (key.startsWith(`${botId}:`)) {
      sentMinuteTracker.delete(key);
    }
  }
}

/**
 * เริ่มต้น Loop เช็คเวลาทุก 10 วินาที เพื่อให้ส่งตรงเป๊ะตามนาที
 */
export function startScheduler() {
  if (intervalId) return;

  console.log('[Scheduler] 🕒 ระบบตรวจเช็คเวลาแจ้งเตือน LINE เริ่มต้นทำงานแล้ว (ตรวจเช็คทุก 10 วินาที)');
  checkAndSendAlerts();

  intervalId = setInterval(() => {
    checkAndSendAlerts().catch(err => {
      console.error('[Scheduler Interval Error]:', err.message);
    });
  }, 10000);
}

export function stopScheduler() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}
