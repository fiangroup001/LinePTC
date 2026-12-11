import axios from 'axios';

const MAX_SHEET_BYTES = 10 * 1024 * 1024;
const ALLOWED_INITIAL_HOST = 'docs.google.com';

function isAllowedRedirectHost(hostname) {
  return (
    hostname === 'docs.google.com' ||
    hostname === 'googleusercontent.com' ||
    hostname.endsWith('.googleusercontent.com')
  );
}

export function isValidGoogleSheetUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && parsed.hostname === ALLOWED_INITIAL_HOST;
  } catch {
    return false;
  }
}

function isHtmlPayload(contentType, text) {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/xhtml')) {
    return true;
  }
  const head = String(text || '').trimStart().slice(0, 64).toLowerCase();
  return (
    head.startsWith('<!doctype html') ||
    head.startsWith('<html') ||
    head.startsWith('<head') ||
    head.startsWith('<script') ||
    head.startsWith('<body')
  );
}

/**
 * Fetch CSV text safely from an allowlisted Google Sheets HTTPS URL.
 * Returns empty string on invalid URL, network error, redirect violation, or HTML response.
 */
export async function fetchGoogleSheetCsv(rawUrl, { timeoutMs = 12000, minLength = 50, serviceLabel = 'SheetFetch', retries = 1 } = {}) {
  if (!isValidGoogleSheetUrl(rawUrl)) {
    return '';
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await axios.get(rawUrl.trim(), {
        timeout: timeoutMs,
        maxRedirects: 2,
        maxContentLength: MAX_SHEET_BYTES,
        maxBodyLength: MAX_SHEET_BYTES,
        responseType: 'text',
        beforeRedirect(options) {
          const proto = String(options.protocol || '').toLowerCase();
          const host = String(options.hostname || options.host || '').split(':')[0].toLowerCase();
          if (proto !== 'https:' || !isAllowedRedirectHost(host)) {
            throw new Error('Blocked unsafe redirect target');
          }
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/csv,text/plain,*/*'
        }
      });

      const text = typeof res.data === 'string' ? res.data : String(res.data || '');
      if (text.length <= minLength) {
        return '';
      }

      if (isHtmlPayload(res.headers?.['content-type'], text)) {
        console.warn(`[${serviceLabel}] Rejected HTML response from remote sheet source`);
        return '';
      }

      return text;
    } catch {
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 350));
        continue;
      }
      console.warn(`[${serviceLabel}] Remote sheet fetch failed after ${attempt + 1} attempt(s)`);
      return '';
    }
  }
  return '';
}
