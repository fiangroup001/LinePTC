import { initDevToolsGuard } from './js/devtools-guard.js';

initDevToolsGuard();

// Supabase Authentication Helper for Teachers
let supabaseClient = null;
let supabaseInitPromise = null;

/**
 * เริ่มต้นการเชื่อมต่อ Supabase Client บนเบราว์เซอร์ (Fail-closed)
 */
async function initSupabaseAuth() {
  if (supabaseClient) return supabaseClient;
  if (supabaseInitPromise) return supabaseInitPromise;

  supabaseInitPromise = (async () => {
    try {
      const res = await fetch('/api/config', { credentials: 'same-origin' });
      if (!res.ok) return null;
      const config = await res.json();

      if (config && config.supabaseUrl && config.supabaseKey && window.supabase) {
        supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
        return supabaseClient;
      }
    } catch {
      return null;
    } finally {
      supabaseInitPromise = null;
    }
    return null;
  })();

  return supabaseInitPromise;
}

/**
 * ซิงค์เซสชันกับฝั่งเซิร์ฟเวอร์เพื่อให้ตั้งค่า HttpOnly Cookie (lt_session)
 */
async function syncServerSession(accessToken, force = false) {
  if (!accessToken) return false;
  try {
    if (!force) {
      const lastSynced = Number(sessionStorage.getItem('lt_synced_at') || 0);
      if (lastSynced && Date.now() - lastSynced < 60000) {
        return true;
      }
    }
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ access_token: accessToken })
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => ({}));
    const ok = Boolean(data && data.success !== false);
    if (ok) {
      sessionStorage.setItem('lt_synced_at', String(Date.now()));
    }
    return ok;
  } catch {
    return false;
  }
}

/**
 * ตรวจสอบสถานะการเข้าสู่ระบบ (Fail-Closed)
 * @param {boolean} requireAuth หาก true และยังไม่ล็อกอิน หรือระบบ Auth ล้มเหลว จะพาไปหน้า login.html ทันที
 */
async function checkAuth(requireAuth = true) {
  const currentPath = window.location.pathname;
  const isLoginPage = currentPath.endsWith('login.html') || currentPath.endsWith('/login');

  const sb = await initSupabaseAuth();
  if (!sb) {
    if (requireAuth && !isLoginPage) {
      window.location.href = '/login.html';
    }
    return null;
  }

  let session = null;
  try {
    const { data, error } = await sb.auth.getSession();
    if (!error && data && data.session) {
      session = data.session;
    }
  } catch {
    session = null;
  }

  if (!session || !session.access_token) {
    if (requireAuth && !isLoginPage) {
      window.location.href = '/login.html';
    }
    return null;
  }

  const synced = await syncServerSession(session.access_token);
  if (!synced) {
    await sb.auth.signOut().catch(() => {});
    if (requireAuth && !isLoginPage) {
      window.location.href = '/login.html';
    }
    return null;
  }

  if (isLoginPage) {
    window.location.href = '/';
    return session.user;
  }

  setupNavbarUser(session.user);
  return session.user;
}

/**
 * Fetch wrapper ที่แนบ Bearer token และ credentials: 'same-origin'
 * หากไม่ได้รับอนุญาต (401/403) จะรีไดเรกต์ไปหน้า login.html ทันที
 */
async function authFetch(url, options = {}) {
  const sb = await initSupabaseAuth();
  if (!sb) {
    window.location.href = '/login.html';
    throw new Error('ระบบยืนยันตัวตนไม่พร้อมใช้งาน');
  }

  const { data, error } = await sb.auth.getSession();
  const token = !error && data && data.session ? data.session.access_token : null;
  if (!token) {
    window.location.href = '/login.html';
    throw new Error('กรุณาเข้าสู่ระบบใหม่');
  }

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin'
  });

  if (res.status === 401 || res.status === 403) {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    await sb.auth.signOut().catch(() => {});
    window.location.href = '/login.html';
    throw new Error('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
  }

  return res;
}

/**
 * อัปเดตการแสดงผลใน Navbar และผูกปุ่มออกจากระบบ
 */
function setupNavbarUser(user) {
  const profileSection = document.getElementById('userProfileSection');
  const userEmailText = document.getElementById('userEmailText');
  const btnLogout = document.getElementById('btnLogout');
  const sidebarUserEmail = document.getElementById('sidebarUserEmail');
  const sidebarBtnLogout = document.getElementById('sidebarBtnLogout');

  if (profileSection && user) {
    profileSection.classList.remove('hidden');
    profileSection.classList.add('flex');
    if (userEmailText) {
      userEmailText.textContent = user.email || 'อาจารย์';
    }
  }

  if (sidebarUserEmail && user) {
    sidebarUserEmail.textContent = user.email || 'อาจารย์';
  }

  if (btnLogout) {
    btnLogout.onclick = logoutUser;
  }
  if (sidebarBtnLogout) {
    sidebarBtnLogout.onclick = logoutUser;
  }
}

/**
 * เข้าสู่ระบบด้วย Email & Password พร้อมตั้งค่า HttpOnly Session Cookie
 */
async function loginUser(email, password) {
  const sb = await initSupabaseAuth();
  if (!sb) throw new Error('ระบบฐานข้อมูลยังไม่ได้เปิดใช้งาน');

  const { data, error } = await sb.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;
  if (!data || !data.session || !data.session.access_token) {
    throw new Error('ไม่พบข้อมูลเซสชันจากการเข้าสู่ระบบ');
  }

  const synced = await syncServerSession(data.session.access_token, true);
  if (!synced) {
    await sb.auth.signOut().catch(() => {});
    throw new Error('ไม่สามารถสร้างเซสชันฝั่งเซิร์ฟเวอร์ได้');
  }

  return data;
}

/**
 * ออกจากระบบ (ล้าง HttpOnly cookie ฝั่งเซิร์ฟเวอร์ก่อน แล้วจึง signOut จาก Supabase)
 */
async function logoutUser() {
  try {
    sessionStorage.removeItem('lt_synced_at');
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin'
    });
  } catch {
    // ignore network failure on logout cookie clear
  }

  const sb = await initSupabaseAuth();
  if (sb) {
    await sb.auth.signOut().catch(() => {});
  }
  window.location.href = '/login.html';
}

async function setSupabaseClientSession(accessToken, refreshToken) {
  const sb = await initSupabaseAuth();
  if (!sb || !accessToken || !refreshToken) return false;
  try {
    await sb.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken
    });
    return true;
  } catch {
    return false;
  }
}

window.checkAuth = checkAuth;
window.authFetch = authFetch;
window.loginUser = loginUser;
window.logoutUser = logoutUser;
window.setSupabaseClientSession = setSupabaseClientSession;

// อุ่นเครื่องโหลดการตั้งค่า Supabase ล่วงหน้าทันทีเพื่อให้การกดล็อกอินเร็วขึ้น
initSupabaseAuth().catch(() => {});
