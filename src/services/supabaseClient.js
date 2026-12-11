import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseBackendKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  ''
).trim();

function isSecretSupabaseKey(key) {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (!trimmed) return false;

  if (trimmed.toLowerCase().startsWith('sb_secret_')) {
    return true;
  }

  if (
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    trimmed === process.env.SUPABASE_SERVICE_ROLE_KEY.trim()
  ) {
    return true;
  }

  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson);
      if (payload && payload.role === 'service_role') {
        return true;
      }
    } catch {
      // Ignore malformed JWT payloads; treat as non-JWT key
    }
  }

  return trimmed.toLowerCase().includes('service_role');
}

export function getPublicSupabaseConfig() {
  const candidateKey = (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || '').trim();
  const safeKey = isSecretSupabaseKey(candidateKey) ? '' : candidateKey;
  return {
    supabaseUrl,
    supabaseKey: safeKey
  };
}

export const isSupabaseConfigured = () => {
  return Boolean(
    supabaseUrl &&
    supabaseBackendKey &&
    supabaseUrl.startsWith('https://') &&
    supabaseBackendKey.length > 20
  );
};

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseBackendKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

/**
 * Create a stateless anon client for user auth / OTP flows
 */
export function createAnonSupabaseClient() {
  const { supabaseUrl: url, supabaseKey } = getPublicSupabaseConfig();
  if (!url || !supabaseKey) return null;
  return createClient(url, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}
