import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';

import apiRouter from './routes/api.js';
import lineRouter from './routes/line.js';
import { verifyRequestSession } from './middleware/auth.js';
import { loadAllStudents } from './services/attendanceService.js';
import { getAbsentReport } from './services/absentService.js';
import { startScheduler } from './services/schedulerService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../');
const DIST_PUBLIC_DIR = path.join(PROJECT_ROOT, 'dist', 'public');
const CWD_DIST_PUBLIC_DIR = path.join(process.cwd(), 'dist', 'public');
const RAW_CLIENT_DIR = path.join(PROJECT_ROOT, 'client');

function getPublicDir() {
  if (fs.existsSync(DIST_PUBLIC_DIR)) return DIST_PUBLIC_DIR;
  if (fs.existsSync(CWD_DIST_PUBLIC_DIR)) return CWD_DIST_PUBLIC_DIR;
  return RAW_CLIENT_DIR;
}

function getAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGIN || '';
  return raw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

function getSupabaseOrigin() {
  const url = (process.env.SUPABASE_URL || '').trim();
  if (!url) return '';
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);
app.disable('x-powered-by');

const supabaseOrigin = getSupabaseOrigin();
const connectSrcList = ["'self'", 'https://*.supabase.co', 'wss://*.supabase.co'];
if (supabaseOrigin && !connectSrcList.includes(supabaseOrigin)) {
  connectSrcList.push(supabaseOrigin);
}

app.use(helmet({
  xFrameOptions: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        'https://cdn.tailwindcss.com',
        'https://cdn.jsdelivr.net',
        'https://unpkg.com'
      ],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: connectSrcList,
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: null
    }
  }
}));

app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

const allowedOrigins = getAllowedOrigins();
app.use(cors(
  allowedOrigins.length > 0
    ? {
        origin(origin, callback) {
          if (!origin) return callback(null, false);
          return callback(null, allowedOrigins.includes(origin));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
      }
    : {
        origin: false
      }
));

// Parse JSON ยกเว้น /line/webhook เพื่อให้ LINE SDK ตรวจสอบ Signature จาก Raw Body ได้อย่างถูกต้อง
const jsonParser = express.json({ limit: '100kb' });
app.use((req, res, next) => {
  if (req.path === '/line/webhook' || req.path === '/line/webhook/') {
    return next();
  }
  return jsonParser(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many API requests, please try again shortly.' }
});

// เส้นทาง API และ LINE Bot
app.use('/api', apiLimiter, apiRouter);
app.use('/line', lineRouter);

// Gate protected HTML & dashboard JS before static middleware so unauthenticated visitors never receive dashboard source
const PROTECTED_HTML_MAP = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/proposal.html', 'proposal.html']
]);

const PROTECTED_JS_SET = new Set([
  '/app.js',
  '/app.min.js',
  '/proposal.js',
  '/proposal.min.js'
]);

app.use(async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  const cleanPath = (req.path || '/').replace(/\/+$/, '') || '/';
  const lowerPath = cleanPath.toLowerCase();

  if (lowerPath === '/login.html') {
    return next();
  }

  const isHtmlRequest = lowerPath === '/' || lowerPath.endsWith('.html');
  const isProtectedJs = PROTECTED_JS_SET.has(lowerPath);

  if (!isHtmlRequest && !isProtectedJs) {
    return next();
  }

  const session = await verifyRequestSession(req);
  if (!session.authenticated) {
    if (isProtectedJs) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    res.clearCookie('lt_session', { path: '/' });
    return res.redirect(302, '/login.html');
  }

  res.setHeader('Cache-Control', 'no-store');
  const publicDir = getPublicDir();
  const mappedFile = PROTECTED_HTML_MAP.get(lowerPath);
  if (mappedFile) {
    return res.sendFile(path.join(publicDir, mappedFile));
  }

  return next();
});

// ให้บริการไฟล์ Static (จาก dist/public ถ้ามี build แล้ว หรือ public)
app.use((req, res, next) => {
  express.static(getPublicDir())(req, res, next);
});

// Global JSON Error Handler (ป้องกัน stack trace รั่วไหล)
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ success: false, message: 'Invalid JSON request body' });
  }

  if (err?.name === 'SignatureValidationFailed') {
    return res.status(401).json({ success: false, message: 'Invalid LINE webhook signature' });
  }

  if (err?.name === 'JSONParseError') {
    return res.status(400).json({ success: false, message: 'Invalid LINE webhook payload' });
  }

  console.error('[Server Error]:', err?.message || 'Unknown error');
  return res.status(err?.status || 500).json({
    success: false,
    message: 'Internal server error'
  });
});

// เริ่มต้นเซิร์ฟเวอร์ และโหลดข้อมูลล่วงหน้า (กรณีรันแบบ Local / Dedicated Server)
if (!process.env.VERCEL && !process.env.DISABLE_AUTO_LISTEN) {
  app.listen(PORT, async () => {
    console.log(`=======================================================`);
    console.log(`🚀 Attendance Tracking Server กำลังทำงานที่พอร์ต : ${PORT}`);
    console.log(`🌐 เข้าชม Dashboard ได้ที่: http://localhost:${PORT}`);
    console.log(`🤖 LINE Webhook URL: http://localhost:${PORT}/line/webhook`);
    console.log(`=======================================================`);

    try {
      console.log('[System] กำลังโหลดข้อมูลเบื้องต้น...');
      await loadAllStudents();
      await getAbsentReport();
      startScheduler();
      console.log('[System] ระบบพร้อมทำงาน 100%!');
    } catch (err) {
      console.error('[System] ข้อผิดพลาดขณะเตรียมข้อมูล:', err.message);
    }
  });
}

export default app;
