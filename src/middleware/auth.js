import { supabase, isSupabaseConfigured } from '../services/supabaseClient.js';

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

  req.user = result.user;
  req.authToken = token;
  return next();
}
