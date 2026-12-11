import { supabase, isSupabaseConfigured } from '../services/supabaseClient.js';
import { getTeacherProfileByAuthUser } from '../services/userProfileService.js';

export const SESSION_COOKIE_NAME = 'lt_session';
const SESSION_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  for (const pair of cookieHeader.split(';')) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex).trim();
    const rawVal = pair.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function isSecureRequest(req) {
  const forwardedProto = (req.headers['x-forwarded-proto'] || '')
    .toString()
    .split(',')[0]
    .trim()
    .toLowerCase();
  return Boolean(process.env.VERCEL || req.secure || forwardedProto === 'https');
}

export function setSessionCookie(req, res, accessToken) {
  res.cookie(SESSION_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecureRequest(req),
    maxAge: SESSION_COOKIE_MAX_AGE_MS
  });
}

export function clearSessionCookie(req, res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecureRequest(req)
  });
}

export function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }

  return '';
}

export async function verifySupabaseToken(token) {
  if (!isSupabaseConfigured() || !supabase) {
    return { configured: false, user: null, error: 'Authentication service is not configured' };
  }
  if (!token) {
    return { configured: true, user: null, error: 'Missing authentication token' };
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return { configured: true, user: null, error: 'Invalid or expired session' };
    }
    return { configured: true, user: data.user, error: null };
  } catch {
    return { configured: true, user: null, error: 'Token verification failed' };
  }
}

export async function verifyRequestSession(req) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return {
      authenticated: false,
      configured: isSupabaseConfigured() && Boolean(supabase),
      user: null
    };
  }
  const result = await verifySupabaseToken(token);
  return {
    authenticated: Boolean(result.user),
    configured: result.configured,
    user: result.user
  };
}

export async function requireAuth(req, res, next) {
  if (!isSupabaseConfigured() || !supabase) {
    return res.status(503).json({
      success: false,
      message: 'Authentication service is not configured'
    });
  }

  const token = extractTokenFromRequest(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized'
    });
  }

  const result = await verifySupabaseToken(token);
  if (!result.configured) {
    return res.status(503).json({
      success: false,
      message: 'Authentication service is not configured'
    });
  }
  if (!result.user) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized'
    });
  }

  const profile = await getTeacherProfileByAuthUser(result.user);
  if (!profile) {
    return res.status(403).json({
      success: false,
      message: 'บัญชีนี้ยังไม่ได้รับสิทธิ์เข้าใช้งาน กรุณาติดต่อผู้ดูแลระบบ'
    });
  }
  if (profile.status === 'suspended') {
    return res.status(403).json({
      success: false,
      message: 'บัญชีนี้ถูกระงับการใช้งานชั่วคราว'
    });
  }

  req.user = result.user;
  req.profile = profile;
  req.authToken = token;
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.profile || req.profile.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น'
    });
  }
  return next();
}

export function requireOnboarded(req, res, next) {
  if (!req.profile) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  if (req.profile.role === 'teacher' && (!req.profile.assignedClassrooms || req.profile.assignedClassrooms.length === 0)) {
    return res.status(403).json({
      success: false,
      code: 'ONBOARDING_REQUIRED',
      message: 'กรุณาเลือกห้องที่ปรึกษาก่อนเข้าใช้งาน'
    });
  }
  return next();
}
