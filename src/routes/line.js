import express from 'express';
import { messagingApi, middleware } from '@line/bot-sdk';
import {
  getStudentById,
  searchStudents,
  getOverviewStats
} from '../services/attendanceService.js';
import { getAbsentReport } from '../services/absentService.js';
import {
  createStudentCard,
  createOverviewCard,
  createHelpCard
} from '../templates/flexCards.js';
import {
  recordKnownGroup,
  getBotData,
  getGlobalBotSettings,
  upsertBot,
  consumeTeacherBindCode
} from '../services/botConfigService.js';
import { createClassroomAlertMessage } from '../services/notificationService.js';
import { normalizeClassroomName } from '../services/userProfileService.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function getLineCredentials() {
  return {
    channelAccessToken: (process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim(),
    channelSecret: (process.env.LINE_CHANNEL_SECRET || '').trim()
  };
}

export function isLineConfigured() {
  const { channelAccessToken, channelSecret } = getLineCredentials();
  return Boolean(channelAccessToken && channelSecret);
}

const getLineClient = () => {
  const { channelAccessToken } = getLineCredentials();
  if (channelAccessToken && channelAccessToken.length > 20) {
    return new messagingApi.MessagingApiClient({ channelAccessToken });
  }
  return null;
};

/**
 * ฟังก์ชันจัดการแต่ละ Event ที่ LINE ส่งเข้ามา
 */
async function handleEvent(event) {
  if (event?.source?.groupId) {
    await recordKnownGroup(event.source.groupId);
  }

  if (event.type !== 'message' || event.message?.type !== 'text') {
    return Promise.resolve(null);
  }

  const userText = event.message.text.trim();
  const replyToken = event.replyToken;
  const client = getLineClient();

  if (!client) {
    return Promise.resolve(null);
  }

  try {
    // ตรวจสอบคำสั่งผูกบัญชีครูด้วย One-Time Bind Code (เช่น "ผูกบัญชี 482910" หรือ "482910")
    const bindCodeMatch = userText.match(/^(?:ผูกบัญชี|bind)\s*(\d{6})$/i) || userText.match(/^(\d{6})$/);
    if (bindCodeMatch) {
      const code = bindCodeMatch[1];
      const targetId = (event.source && (event.source.userId || event.source.groupId)) || '';
      if (!targetId) {
        return client.replyMessage({
          replyToken,
          messages: [{ type: 'text', text: 'ไม่สามารถอ่านรหัส LINE ของคุณได้ กรุณาลองใหม่อีกครั้ง' }]
        });
      }

      const bindInfo = await consumeTeacherBindCode(code);
      if (!bindInfo) {
        return client.replyMessage({
          replyToken,
          messages: [
            {
              type: 'text',
              text: 'รหัสผูกบัญชีไม่ถูกต้อง หรือถูกใช้งานไปแล้ว กรุณากดขอรหัสใหม่จากหน้าเว็บในบัญชีอาจารย์ครับ'
            }
          ]
        });
      }
      if (bindInfo.expired) {
        return client.replyMessage({
          replyToken,
          messages: [
            {
              type: 'text',
              text: 'รหัสผูกบัญชีหมดอายุแล้ว (เกิน 10 นาที) กรุณากดขอรหัสใหม่จากหน้าเว็บในบัญชีอาจารย์ครับ'
            }
          ]
        });
      }

      const classrooms = Array.isArray(bindInfo.classrooms) ? bindInfo.classrooms : [];
      if (classrooms.length === 0) {
        return client.replyMessage({
          replyToken,
          messages: [{ type: 'text', text: 'ไม่พบห้องที่ปรึกษาในบัญชีของคุณ กรุณาเลือกห้องในหน้าเว็บก่อนครับ' }]
        });
      }

      const allowedSet = new Set(classrooms.map(normalizeClassroomName));
      const [botData, globalSettings] = await Promise.all([getBotData(), getGlobalBotSettings()]);
      const matchedBots = (botData.bots || []).filter(b => allowedSet.has(normalizeClassroomName(b.classroom)));

      if (matchedBots.length === 0) {
        return client.replyMessage({
          replyToken,
          messages: [
            {
              type: 'text',
              text: `ยังไม่มีบอตของห้อง ${classrooms.join(', ')} ในระบบ กรุณาแจ้งผู้ดูแลระบบ (Admin) ให้สร้างบอตประจำห้องก่อนครับ`
            }
          ]
        });
      }

      for (const b of matchedBots) {
        await upsertBot({ ...b, targetGroupId: targetId, enabled: true });
      }

      const boundRooms = matchedBots.map(b => b.classroom).join(', ');
      return client.replyMessage({
        replyToken,
        messages: [
          {
            type: 'text',
            text: `เชื่อมต่อ LINE ส่วนตัวสำเร็จ!\nห้องที่ปรึกษา: ${boundRooms}\nระบบจะส่งรายงานเข้าแถวอัตโนมัติเวลา ${globalSettings.time || '08:30'} น. ทุกวันทำการครับ`
          }
        ]
      });
    }

    // ตรวจสอบคำสั่งถาม User ID / Group ID ใน LINE
    if (/^(group\s*id|user\s*id|ไอดีกลุ่ม|ไอดีของฉัน|รหัสกลุ่ม|id\s*กลุ่ม|กลุ่ม\s*id|ไอดี)$/i.test(userText)) {
      if (event.source && event.source.userId) {
        return client.replyMessage({
          replyToken,
          messages: [
            {
              type: 'text',
              text: `LINE User ID ของคุณคือ:\n${event.source.userId}\n\n(แนะนำให้กดปุ่ม "เชื่อมต่อ LINE ส่วนตัว" ในหน้าเว็บเพื่อรับรหัส 6 หลักสำหรับผูกอัตโนมัติอย่างปลอดภัย)`
            }
          ]
        });
      }
      if (event.source && event.source.groupId) {
        return client.replyMessage({
          replyToken,
          messages: [
            {
              type: 'text',
              text: `Group ID ของกลุ่มนี้คือ:\n${event.source.groupId}`
            }
          ]
        });
      }
    }

    // หากครูผูก LINE ส่วนตัวแล้ว สามารถพิมพ์ "สรุปวันนี้" เพื่อดู Flex Card ห้องตัวเองได้ฟรี (Reply Message)
    const senderUserId = event.source?.userId || '';
    if (senderUserId && /^(สรุปวันนี้|เช็กแถว|เช็คแถว|รายงานวันนี้)$/i.test(userText)) {
      const [botData, globalSettings] = await Promise.all([getBotData(), getGlobalBotSettings()]);
      const teacherBots = (botData.bots || []).filter(b => b.targetGroupId === senderUserId);
      if (teacherBots.length > 0) {
        const flex = await createClassroomAlertMessage({
          ...teacherBots[0],
          alertType: globalSettings.alertType || teacherBots[0].alertType || 'present_absent',
          calcMode: globalSettings.calcMode || teacherBots[0].calcMode || 'realtime'
        });
        return client.replyMessage({
          replyToken,
          messages: [flex]
        });
      }
    }

    // จำกัดการค้นหาข้อมูลนักเรียน (PII) เฉพาะในกลุ่ม LINE ที่ได้รับอนุญาต เว้นแต่เปิดใช้งาน DM queries
    const isGroupChat = Boolean(event.source && event.source.groupId);
    const allowDmQueries = process.env.ALLOW_LINE_DM_QUERIES === 'true';
    if (!isGroupChat && !allowDmQueries) {
      return client.replyMessage({
        replyToken,
        messages: [
          {
            type: 'text',
            text: '🔒 เพื่อความปลอดภัยของข้อมูลนักเรียน กรุณาใช้งานคำสั่งตรวจสอบข้อมูลภายในกลุ่ม LINE ของห้องเรียน หรือเข้าสู่ระบบผ่าน Web Dashboard ครับ'
          }
        ]
      });
    }

    // 1. ตรวจสอบถ้าผู้ใช้ส่งรหัสนักเรียน (ตัวเลข 8-13 หลัก)
    if (/^\d{8,13}$/.test(userText)) {
      const student = await getStudentById(userText);
      if (student) {
        const flex = createStudentCard(student);
        return client.replyMessage({
          replyToken,
          messages: [flex]
        });
      }
      return client.replyMessage({
        replyToken,
        messages: [
          {
            type: 'text',
            text: `❌ ไม่พบข้อมูลนักเรียนรหัส "${userText}" ในระบบครับ\nกรุณาตรวจสอบรหัสอีกครั้ง`
          }
        ]
      });
    }

    // 2. คำสั่ง "สถิติ" หรือ "ภาพรวม"
    if (userText === 'สถิติ' || userText === 'ภาพรวม' || userText.toLowerCase() === 'stats') {
      const overview = await getOverviewStats();
      const flex = createOverviewCard(overview);
      return client.replyMessage({
        replyToken,
        messages: [flex]
      });
    }

    // 3. คำสั่ง "คนขาด" หรือ "ขาดแถว"
    if (userText.includes('ขาด') || userText.includes('ไม่มา')) {
      const report = await getAbsentReport();
      const sampleNames = report.students.slice(0, 10).map((s, idx) => `${idx + 1}. ${s.name} (${s.classroom})`).join('\n');
      return client.replyMessage({
        replyToken,
        messages: [
          {
            type: 'text',
            text: `📋 สรุปรายงานคนไม่มาเข้าแถว\n📅 ประจำวันที่: ${report.date}\n👥 ไม่มาเข้าแถวรวม: ${report.totalAbsent} คน\n\nตัวอย่างรายชื่อ:\n${sampleNames}\n\n💡 ดูรายชื่อทั้งหมดแบบละเอียดได้ที่ Web Dashboard ครับ`
          }
        ]
      });
    }

    // 4. ลองค้นหาด้วยชื่อนักเรียน
    if (userText.length >= 3) {
      const matchedStudents = await searchStudents(userText);
      if (matchedStudents.length === 1) {
        const flex = createStudentCard(matchedStudents[0]);
        return client.replyMessage({
          replyToken,
          messages: [flex]
        });
      } else if (matchedStudents.length > 1 && matchedStudents.length <= 5) {
        const listText = matchedStudents
          .map(s => `• รหัส ${s.studentId}: ${s.name} (${s.classroom}) เข้า ${s.percentage}%`)
          .join('\n');
        return client.replyMessage({
          replyToken,
          messages: [
            {
              type: 'text',
              text: `🔍 พบข้อมูลนักเรียน ${matchedStudents.length} คน:\n${listText}\n\n👉 สามารถพิมพ์รหัสประจำตัวเพื่อดูรายละเอียดได้ครับ`
            }
          ]
        });
      } else if (matchedStudents.length > 5) {
        return client.replyMessage({
          replyToken,
          messages: [
            {
              type: 'text',
              text: `🔍 พบข้อมูลที่ตรงกับ "${userText}" ถึง ${matchedStudents.length} คน กรุณาระบุชื่อ-นามสกุลให้เจาะจงขึ้น หรือพิมพ์รหัสประจำตัว 11 หลักครับ`
            }
          ]
        });
      }
    }

    // 5. หากไม่ตรงเงื่อนไขใด ให้ส่งการ์ดวิธีใช้งาน
    const helpCard = createHelpCard();
    return client.replyMessage({
      replyToken,
      messages: [helpCard]
    });
  } catch (err) {
    console.error('[LINE Bot] Error handling event:', err.message);
    return Promise.resolve(null);
  }
}

/**
 * Webhook Endpoint สำหรับรับข้อความจาก LINE
 */
router.post('/webhook', (req, res, next) => {
  if (!isLineConfigured()) {
    return res.status(503).json({
      success: false,
      message: 'LINE webhook is not configured'
    });
  }
  return middleware(getLineCredentials())(req, res, next);
}, async (req, res) => {
  try {
    const events = req.body?.events;
    if (!events || !Array.isArray(events)) {
      return res.status(200).send('OK');
    }
    await Promise.all(events.map(handleEvent));
    return res.status(200).send('OK');
  } catch (error) {
    console.error('[LINE Bot Webhook Error]:', error.message);
    return res.status(500).end();
  }
});

/**
 * Endpoint ทดสอบจำลองส่งข้อความเข้าบอต (เฉพาะผู้ที่ล็อกอินแล้ว และปิดใน Production เว้นแต่เปิดสิทธิ์ไว้)
 */
router.post('/simulate', requireAuth, async (req, res) => {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_LINE_SIMULATE !== 'true') {
    return res.status(403).json({
      success: false,
      message: 'Simulation endpoint is disabled in production'
    });
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    return res.status(400).json({ success: false, error: 'Missing text in request body' });
  }

  // จำลอง flow เหมือนคุยกับบอต
  if (/^\d{8,13}$/.test(text)) {
    const student = await getStudentById(text);
    if (student) {
      return res.json({
        type: 'flex',
        card: createStudentCard(student)
      });
    }
    return res.json({ type: 'text', message: `❌ ไม่พบข้อมูลนักเรียนรหัส ${text}` });
  }

  if (text === 'สถิติ' || text === 'ภาพรวม') {
    const overview = await getOverviewStats();
    return res.json({ type: 'flex', card: createOverviewCard(overview) });
  }

  const searchResults = await searchStudents(text);
  if (searchResults.length === 1) {
    return res.json({
      type: 'flex',
      card: createStudentCard(searchResults[0])
    });
  }

  return res.json({
    type: 'help',
    card: createHelpCard(),
    searchResultsCount: searchResults.length
  });
});

export default router;
