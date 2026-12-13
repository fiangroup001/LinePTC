import { supabase, isSupabaseConfigured } from '../services/supabaseClient.js';
import { getTeacherProfileByAuthUser } from '../services/userProfileService.js';

export const SESSION_COOKIE_NAME = 'lt_session';
const SESSION_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const AUTH_CACHE_TTL_MS = 30 * 1000;
const tokenUserCache = new Map();
const profileEmailCache = new Map();

export function invalidateAuthCache(email = '', token = '') {
  if (token) tokenUserCache.delete(token);
  if (email) profileEmailCache.delete(String(email).trim().toLowerCase());
}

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

  const cached = tokenUserCache.get(token);
  if (cached && cached.expiresAt > Date.now()) {
    return { configured: true, user: cached.user, error: null };
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      tokenUserCache.delete(token);
      return { configured: true, user: null, error: 'Invalid or expired session' };
    }
    if (tokenUserCache.size > 500) tokenUserCache.clear();
    tokenUserCache.set(token, { user: data.user, expiresAt: Date.now() + AUTH_CACHE_TTL_MS });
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
      user: null,
      profile: null
    };
  }
  const result = await verifySupabaseToken(token);
  if (!result.user) {
    return {
      authenticated: false,
      configured: result.configured,
      user: null,
      profile: null
    };
  }
  const profile = await getTeacherProfileByAuthUser(result.user);
  const isActive = Boolean(profile && profile.status !== 'suspended' && profile.status !== 'pending');
  return {
    authenticated: isActive,
    configured: result.configured,
    user: isActive ? result.user : null,
    profile: isActive ? profile : null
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

  const emailKey = String(result.user.email || '').trim().toLowerCase();
  const cachedProfile = emailKey ? profileEmailCache.get(emailKey) : null;
  let profile = (cachedProfile && cachedProfile.expiresAt > Date.now()) ? cachedProfile.profile : null;
  if (!profile) {
    profile = await getTeacherProfileByAuthUser(result.user);
    if (profile && emailKey) {
      if (profileEmailCache.size > 500) profileEmailCache.clear();
      profileEmailCache.set(emailKey, { profile, expiresAt: Date.now() + AUTH_CACHE_TTL_MS });
    }
  }
  if (!profile) {
    return res.status(403).json({
      success: false,
      message: 'บัญชีนี้ยังไม่ได้รับสิทธิ์เข้าใช้งาน กรุณาติดต่อผู้ดูแลระบบ'
    });
  }
  if (profile.status === 'suspended') {
    clearSessionCookie(req, res);
    return res.status(403).json({
      success: false,
      code: 'ACCOUNT_SUSPENDED',
      message: 'บัญชีนี้ถูกระงับการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ'
    });
  }
  if (profile.status === 'pending') {
    clearSessionCookie(req, res);
    return res.status(403).json({
      success: false,
      code: 'ACCOUNT_PENDING',
      message: 'บัญชีนี้ถูกตั้งค่าให้รอลงทะเบียนใหม่ กรุณาลงทะเบียนและยืนยัน OTP อีกครั้ง'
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
