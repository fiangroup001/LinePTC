// Client-side Application Logic for Attendance Dashboard & Bot Manager

// รายชื่อกลุ่มเรียน/ห้องเรียนมาตรฐานทั้งหมด 112 ห้อง (โหลดทันที ไม่ต้องรอ API เพื่อไม่ให้ดรอปดาวน์ว่าง)
const DEFAULT_CLASSROOMS = [
  {"classroom":"ชก.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชก.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชก3/1","gradeLevel":"ปวช.3"},
  {"classroom":"ชคธ.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชคธ.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชคธ.3/1","gradeLevel":"ปวช.3"},
  {"classroom":"ชช.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชช.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชช.3/1","gradeLevel":"ปวช.3"},
  {"classroom":"ชทค.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชทค.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชทค.3/1","gradeLevel":"ปวช.3"},
  {"classroom":"ชฟ.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชฟ.1/2","gradeLevel":"ปวช.1"},{"classroom":"ชฟ.1/3","gradeLevel":"ปวช.1"},
  {"classroom":"ชฟ.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชฟ.2/2","gradeLevel":"ปวช.2"},{"classroom":"ชฟ.2/3","gradeLevel":"ปวช.2"},
  {"classroom":"ชฟ.3/1","gradeLevel":"ปวช.3"},{"classroom":"ชฟ.3/2","gradeLevel":"ปวช.3"},{"classroom":"ชฟ.3/3","gradeLevel":"ปวช.3"},
  {"classroom":"ชย.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชย.1/2","gradeLevel":"ปวช.1"},{"classroom":"ชย.1/3","gradeLevel":"ปวช.1"},
  {"classroom":"ชย.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชย.2/2","gradeLevel":"ปวช.2"},{"classroom":"ชย.2/3","gradeLevel":"ปวช.2"},{"classroom":"ชย.2/4","gradeLevel":"ปวช.2"},
  {"classroom":"ชย.3/1","gradeLevel":"ปวช.3"},{"classroom":"ชย.3/2","gradeLevel":"ปวช.3"},{"classroom":"ชย.3/3","gradeLevel":"ปวช.3"},
  {"classroom":"ชส.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชส.1/2","gradeLevel":"ปวช.1"},{"classroom":"ชส.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชส.2/2","gradeLevel":"ปวช.2"},
  {"classroom":"ชส.3/1","gradeLevel":"ปวช.3"},{"classroom":"ชส.3/2","gradeLevel":"ปวช.3"},{"classroom":"ชสร.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชสร.2/1","gradeLevel":"ปวช.2"},
  {"classroom":"ชสร.3/1","gradeLevel":"ปวช.3"},{"classroom":"ชอ.1/1","gradeLevel":"ปวช.1"},{"classroom":"ชอ.2/1","gradeLevel":"ปวช.2"},{"classroom":"ชอ.3/1","gradeLevel":"ปวช.3"},
  {"classroom":"ทธด.1/1","gradeLevel":"ปวส.1"},{"classroom":"ทธด.1/2","gradeLevel":"ปวส.1"},{"classroom":"ทธด.2/1","gradeLevel":"ปวส.2"},{"classroom":"ทธด.2/2 (ม.6)","gradeLevel":"ปวส.2"},
  {"classroom":"ทผ.1/1","gradeLevel":"ปวส.1"},{"classroom":"ทผ.1/2","gradeLevel":"ปวส.1"},{"classroom":"ทผ.2/1","gradeLevel":"ปวส.2"},{"classroom":"ทผ.2/2","gradeLevel":"ปวส.2"},
  {"classroom":"ทล.1/1","gradeLevel":"ปวส.1"},{"classroom":"ทล.1/2","gradeLevel":"ปวส.1"},{"classroom":"ทล.2/1","gradeLevel":"ปวส.2"},{"classroom":"ทล.2/2","gradeLevel":"ปวส.2"},
  {"classroom":"สทค.1/1","gradeLevel":"ปวส.1"},{"classroom":"สทค.1/2","gradeLevel":"ปวส.1"},{"classroom":"สทค.2/1","gradeLevel":"ปวส.2"},{"classroom":"สทค.2/2","gradeLevel":"ปวส.2"},
  {"classroom":"สธ.1/1","gradeLevel":"ปวส.1"},{"classroom":"สธ.1/2","gradeLevel":"ปวส.1"},{"classroom":"สธ.1/3","gradeLevel":"ปวส.1"},{"classroom":"สธ.1/4","gradeLevel":"ปวส.1"},{"classroom":"สธ.1/5","gradeLevel":"ปวส.1"},
  {"classroom":"สธ.2/1","gradeLevel":"ปวส.2"},{"classroom":"สธ.2/2","gradeLevel":"ปวส.2"},{"classroom":"สธ.2/3","gradeLevel":"ปวส.2"},{"classroom":"สธ.2/4","gradeLevel":"ปวส.2"},{"classroom":"สธ.2/5","gradeLevel":"ปวส.2"},
  {"classroom":"สฟ.1/1","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/2","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/3","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/4","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/5","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/6","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/7","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/8","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/9","gradeLevel":"ปวส.1"},{"classroom":"สฟ.1/10","gradeLevel":"ปวส.1"},
  {"classroom":"สฟ.2/1","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/2","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/3","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/4","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/5","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/6","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/7","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/8","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/9","gradeLevel":"ปวส.2"},{"classroom":"สฟ.2/10","gradeLevel":"ปวส.2"},
  {"classroom":"สย.1/1","gradeLevel":"ปวส.1"},{"classroom":"สย.1/2","gradeLevel":"ปวส.1"},{"classroom":"สย.1/3","gradeLevel":"ปวส.1"},{"classroom":"สย.1/4","gradeLevel":"ปวส.1"},{"classroom":"สย.1/5","gradeLevel":"ปวส.1"},
  {"classroom":"สย.2/1","gradeLevel":"ปวส.2"},{"classroom":"สย.2/2","gradeLevel":"ปวส.2"},{"classroom":"สย.2/3","gradeLevel":"ปวส.2"},{"classroom":"สย.2/4","gradeLevel":"ปวส.2"},{"classroom":"สย.2/5","gradeLevel":"ปวส.2"},
  {"classroom":"สร.1/1","gradeLevel":"ปวส.1"},{"classroom":"สร.1/2","gradeLevel":"ปวส.1"},{"classroom":"สร.2/1","gradeLevel":"ปวส.2"},{"classroom":"สร.2/2","gradeLevel":"ปวส.2"},
  {"classroom":"สส.2/2","gradeLevel":"ปวส.2"},
  {"classroom":"สอ.1/1","gradeLevel":"ปวส.1"},{"classroom":"สอ.1/2","gradeLevel":"ปวส.1"},{"classroom":"สอ.1/3","gradeLevel":"ปวส.1"},{"classroom":"สอ.2/1","gradeLevel":"ปวส.2"},{"classroom":"สอ.2/2","gradeLevel":"ปวส.2"},
  {"classroom":"สอพ.1/4","gradeLevel":"ปวส.1"},{"classroom":"สอพ.2/3","gradeLevel":"ปวส.2"},{"classroom":"สอพ.2/4","gradeLevel":"ปวส.2"}
];

let overviewData = null;
let allClassesList = [...DEFAULT_CLASSROOMS];
let currentPage = 1;
const pageSize = 30;
let gradeBarChartInstance = null;
let cachedBots = [];
let departmentBotsList = [];
let knownGroupsList = [];
let globalBotSettings = { enabled: true, time: '08:30', alertType: 'present_absent', calcMode: 'realtime' };
let selectedBotIds = new Set();
let currentUserProfile = null;
let adminUsersCache = [];

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clampPct(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.min(100, Math.max(0, num));
}

// รูปแบบการแจ้งเตือน SweetAlert2 กลางหน้าจอทั้งระบบ (ตามคำขอ)
const Toast = {
  fire: (opts = {}) => {
    return Swal.fire({
      position: 'center',
      icon: opts.icon || 'success',
      title: opts.title || '',
      text: opts.text || '',
      confirmButtonColor: '#4F46E5',
      confirmButtonText: 'ตกลง',
      timer: opts.timer || 2500,
      timerProgressBar: true,
      customClass: {
        popup: 'rounded-2xl shadow-2xl border border-slate-100',
        title: 'text-slate-800 font-bold text-lg',
        confirmButton: 'rounded-xl px-5 py-2.5 font-semibold text-sm'
      }
    });
  }
};

// เมื่อ DOM โหลดเสร็จ
document.addEventListener('DOMContentLoaded', async () => {
  // เริ่มต้นนาฬิกา Real-time ภาษาไทย
  initLiveClock();

  // ตรวจสอบสิทธิ์การเข้าสู่ระบบ (Fail-closed)
  if (typeof window.checkAuth === 'function') {
    const user = await window.checkAuth(true);
    if (!user) return;
  } else {
    window.location.href = '/login.html';
    return;
  }

  if (window.lucide) {
    lucide.createIcons();
  }

  // โหลดสิทธิ์และโปรไฟล์ผู้ใช้งาน (Admin หรือ ครูที่ปรึกษา)
  try {
    const meRes = await window.authFetch('/api/me');
    const meJson = await meRes.json();
    if (!meRes.ok || !meJson.success || !meJson.data) {
      throw new Error(meJson.message || 'ไม่สามารถตรวจสอบสิทธิ์ผู้ใช้งานได้');
    }
    currentUserProfile = meJson.data;
  } catch (err) {
    await Swal.fire({
      position: 'center',
      icon: 'error',
      title: 'ไม่สามารถเข้าใช้งานได้',
      text: err.message || 'บัญชีนี้ยังไม่ได้รับสิทธิ์เข้าใช้งาน กรุณาติดต่อผู้ดูแลระบบ',
      confirmButtonColor: '#2563eb'
    });
    if (typeof window.logoutUser === 'function') {
      await window.logoutUser();
    } else {
      window.location.href = '/login.html';
    }
    return;
  }

  if (currentUserProfile.needsClassroomSelection) {
    const completed = await runOnboardingFlow();
    if (!completed) return;
  }

  applyRoleUI(currentUserProfile);
  setupEventListeners();
  setupMobileDrawer();
  setupBotFilterControls();
  setupGlobalBotControls();
  setupDeptBotTokenModal();
  setupTeacherBindModal();
  setupTodayView();
  setupAdminUsersView();

  // เปิดแสดงโครงแดชบอร์ดหลังจากตรวจสอบสิทธิ์ + เลือกห้อง + จัดวางเมนูตามสิทธิ์เรียบร้อยแล้ว
  const appShell = document.getElementById('appShell');
  const mobileBottomDock = document.getElementById('mobileBottomDock');
  const authGateOverlay = document.getElementById('authGateOverlay');
  if (appShell) appShell.classList.remove('hidden');
  if (mobileBottomDock) mobileBottomDock.classList.remove('hidden');
  if (authGateOverlay) authGateOverlay.remove();

  renderInitialSkeletons();

  // เติมตัวเลือกห้องเรียนตามสิทธิ์
  populateModalClassrooms();
  populateAbsentClassFilter();
  updateClassFilterOptions();

  setupLiveScanControls();
  loadAllClassrooms();
  refreshVisibleReports();
  setInterval(refreshVisibleReports, 20000);
});

/**
 * นาฬิกาและวันที่ภาษาไทย Real-Time บน Navbar
 */
function initLiveClock() {
  const clockEl = document.getElementById('headerLiveClock');
  if (!clockEl) return;

  function updateClock() {
    const now = new Date();
    const thaiMonths = [
      'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
      'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
    ];
    const thaiDays = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
    const dName = thaiDays[now.getDay()];
    const d = now.getDate();
    const m = thaiMonths[now.getMonth()];
    const y = now.getFullYear() + 543;
    const timeStr = now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    clockEl.innerText = `${dName} ${d} ${m} ${y} • ${timeStr} น.`;
  }

  updateClock();
  setInterval(updateClock, 1000);
}

/**
 * ดึงรายชื่อกลุ่มเรียน/ห้องเรียนทั้งหมดแบบครบถ้วน 100%
 */
async function loadAllClassrooms() {
  try {
    const res = await window.authFetch('/api/classrooms');
    const result = await res.json();
    if (result.success && Array.isArray(result.data) && result.data.length > 0) {
      allClassesList = result.data.map(item => {
        if (typeof item === 'string') {
          const found = DEFAULT_CLASSROOMS.find(d => d.classroom === item);
          return found || { classroom: item, gradeLevel: '' };
        }
        return item;
      });
      populateModalClassrooms();
      populateAbsentClassFilter();
      updateClassFilterOptions();
    }
  } catch (err) {
    console.error('Error loading all classrooms:', err);
  }
}


/**
 * View Router Configuration & Instant SPA Switcher
 */
const VIEW_CONFIG = {
  dashboard: {
    sectionId: 'viewDashboard',
    title: 'สถิติการเข้าแถว',
    subtitle: 'ศูนย์วิเคราะห์ข้อมูล & ประมวลผลการเข้าแถวระดับวิทยาลัย'
  },
  live: {
    sectionId: 'viewLiveScans',
    title: 'การสแกนสด',
    subtitle: 'ติดตามการเข้าแถวหน้าเสาธง'
  },
  today: {
    sectionId: 'viewTeacherToday',
    title: 'เช็กแถววันนี้ (มา/ขาด)',
    subtitle: 'สรุปคนมาเข้าแถวสดและคนขาดแถวประจำวันของห้องที่ปรึกษา'
  },
  absent: {
    sectionId: 'viewAbsent',
    title: 'รายงานผู้ขาดแถววันนี้',
    subtitle: 'รายชื่อนักเรียนที่ไม่มาเข้าแถวแยกตามกลุ่มเรียนแบบ Real-time'
  },
  students: {
    sectionId: 'viewStudents',
    title: 'ทะเบียนนักศึกษา',
    subtitle: 'ประวัติการเข้าแถวสะสมรายบุคคล'
  },
  bots: {
    sectionId: 'viewBotConfig',
    title: 'จัดการบอต LINE',
    subtitle: 'ตั้งค่าระบบอัตโนมัติแจ้งยอดเข้าแถวไปยังกลุ่มไลน์ครูประจำชั้น'
  },
  'admin-users': {
    sectionId: 'viewAdminUsers',
    title: 'จัดการผู้ใช้งาน',
    subtitle: 'เพิ่มสิทธิ์อีเมลอาจารย์และกำหนดห้องที่ปรึกษา'
  }
};

let activeView = 'dashboard';
const pendingReports = new Set();

async function refreshReport(name, load) {
  if (pendingReports.has(name)) return;
  pendingReports.add(name);
  try {
    await load();
  } finally {
    pendingReports.delete(name);
  }
}

function refreshVisibleReports() {
  if (document.hidden) return;
  if (activeView === 'dashboard') {
    refreshReport('overview', loadOverview);
    if (currentUserProfile?.role === 'admin') refreshReport('peak', loadPeakHours);
  }
  if (activeView === 'today') refreshReport('today', loadTodayView);
  if (currentUserProfile?.role === 'admin' && ['dashboard', 'absent'].includes(activeView)) {
    refreshReport('absent', () => loadAbsentList(document.getElementById('absentClassFilter')?.value || ''));
  }
}

document.addEventListener('visibilitychange', () => {
  if (!currentUserProfile || document.hidden || document.getElementById('authGateOverlay')) return;
  if (activeView === 'live' && !isLiveFeedPaused) loadLiveScans(false);
  else refreshVisibleReports();
});

function switchView(viewName) {
  if (viewName === 'admin-users' && currentUserProfile?.role !== 'admin') {
    viewName = 'dashboard';
  }
  if (!VIEW_CONFIG[viewName]) viewName = 'dashboard';
  activeView = viewName;
  clearInterval(livePollingTimer);
  livePollingTimer = null;

  // 1. Update Sections Visibility
  Object.keys(VIEW_CONFIG).forEach(key => {
    const el = document.getElementById(VIEW_CONFIG[key].sectionId);
    if (el) {
      if (key === viewName) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }
  });

  // 2. Update Desktop Sidebar Items
  document.querySelectorAll('.sidebar-nav-item').forEach(btn => {
    if (btn.dataset.view === viewName) {
      btn.classList.add('sidebar-active', 'text-white');
      btn.classList.remove('text-slate-400');
    } else {
      btn.classList.remove('sidebar-active', 'text-white');
      btn.classList.add('text-slate-400');
    }
  });

  // 3. Update Mobile Nav Dock
  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    if (btn.dataset.view === viewName) {
      btn.classList.add('dock-active');
      btn.classList.remove('text-slate-400');
    } else {
      btn.classList.remove('dock-active');
      btn.classList.add('text-slate-400');
    }
  });

  // 4. Update Header Titles
  const titleEl = document.getElementById('topBarTitle');
  const subEl = document.getElementById('topBarSubtitle');
  if (titleEl) titleEl.innerText = VIEW_CONFIG[viewName].title;
  if (subEl) subEl.innerText = VIEW_CONFIG[viewName].subtitle;

  // 5. Trigger view specific loads
  if (viewName === 'live') {
    loadLiveScans(true);
    startLivePolling();
  } else if (viewName === 'bots') {
    loadBots();
  } else if (viewName === 'students') {
    loadStudents();
  } else if (viewName === 'admin-users') {
    loadAdminUsers();
  } else {
    refreshVisibleReports();
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
};

/**
 * Render Leaderboard Top 5 and Risk 5 Classrooms
 */
function renderLeaderboard(data) {
  const topContainer = document.getElementById('dashboardTopRooms');
  const riskContainer = document.getElementById('dashboardRiskRooms');
  if (!topContainer || !riskContainer || !data || !Array.isArray(data.classrooms)) return;

  const validClasses = data.classrooms.filter(c => c.totalStudents > 0);
  if (validClasses.length === 0) {
    topContainer.innerHTML = '<div class="text-center py-6 text-xs text-slate-400">ยังไม่มีข้อมูลสถิติ</div>';
    riskContainer.innerHTML = '<div class="text-center py-6 text-xs text-slate-400">ยังไม่มีข้อมูลสถิติ</div>';
    return;
  }

  // Sort descending by avgPercentage
  const sorted = [...validClasses].sort((a, b) => b.avgPercentage - a.avgPercentage);
  const top5 = sorted.slice(0, 5);
  // Sort ascending for risk
  const risk5 = [...sorted].reverse().slice(0, 5);

  topContainer.innerHTML = top5.map((c, idx) => {
    const pct = clampPct(c.avgPercentage);
    const totalStudents = Number(c.totalStudents) || 0;
    return `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 transition border border-slate-100">
      <div class="flex items-center space-x-3">
        <span class="w-6 h-6 rounded-lg ${idx === 0 ? 'bg-amber-100 text-amber-700 font-black' : idx === 1 ? 'bg-slate-200 text-slate-700 font-bold' : idx === 2 ? 'bg-amber-50 text-amber-800 font-bold' : 'bg-slate-100 text-slate-500 font-medium'} flex items-center justify-center text-xs">
          ${idx + 1}
        </span>
        <div>
          <div class="text-xs font-bold text-slate-800">ห้อง ${escapeHtml(c.classroom)}</div>
          <div class="text-[10px] text-slate-400">${escapeHtml(c.gradeLevel || 'ปวช.')} • ${totalStudents} คน</div>
        </div>
      </div>
      <div class="text-right">
        <span class="text-xs font-black text-emerald-600">${escapeHtml(c.avgPercentage)}%</span>
        <div class="w-16 h-1.5 bg-slate-200 rounded-full mt-1 overflow-hidden">
          <div class="h-full bg-emerald-500 rounded-full" style="width: ${pct}%"></div>
        </div>
      </div>
    </div>
  `;
  }).join('');

  riskContainer.innerHTML = risk5.map((c, idx) => {
    const pct = clampPct(c.avgPercentage);
    const totalStudents = Number(c.totalStudents) || 0;
    return `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 transition border border-slate-100">
      <div class="flex items-center space-x-3">
        <span class="w-6 h-6 rounded-lg bg-rose-50 text-rose-600 font-bold flex items-center justify-center text-xs">
          ${idx + 1}
        </span>
        <div>
          <div class="text-xs font-bold text-slate-800">ห้อง ${escapeHtml(c.classroom)}</div>
          <div class="text-[10px] text-slate-400">${escapeHtml(c.gradeLevel || 'ปวช.')} • ${totalStudents} คน</div>
        </div>
      </div>
      <div class="text-right">
        <span class="text-xs font-black text-rose-600">${escapeHtml(c.avgPercentage)}%</span>
        <div class="w-16 h-1.5 bg-slate-200 rounded-full mt-1 overflow-hidden">
          <div class="h-full bg-rose-500 rounded-full" style="width: ${pct}%"></div>
        </div>
      </div>
    </div>
  `;
  }).join('');
}

/**
 * Render Peak Scanning Hours Distribution
 */
async function loadPeakHours() {
  try {
    const response = await window.authFetch('/api/scans/live?limit=250');
    const result = await response.json();
    if (!result.success) throw new Error('Scan data unavailable');
    renderPeakHours(result.data);
  } catch {
    document.getElementById('dashboardPeakHours').textContent = 'ไม่สามารถโหลดช่วงเวลาสแกนได้';
  }
}

let peakSignature = '';
function renderPeakHours(scans) {
  const container = document.getElementById('dashboardPeakHours');
  if (!container) return;

  if (!Array.isArray(scans) || scans.length === 0) {
    peakSignature = '';
    container.innerHTML = '<div class="text-center py-6 text-xs text-slate-400">ยังไม่มีข้อมูลสแกนในวันนี้</div>';
    return;
  }

  const buckets = [
    { label: 'ก่อน 07:30 น.', min: '00:00', max: '07:29', count: 0, color: 'bg-blue-500' },
    { label: '07:30 - 07:45 น.', min: '07:30', max: '07:45', count: 0, color: 'bg-indigo-500' },
    { label: '07:45 - 08:00 น.', min: '07:46', max: '08:00', count: 0, color: 'bg-amber-500' },
    { label: 'หลัง 08:00 น.', min: '08:01', max: '23:59', count: 0, color: 'bg-rose-500' }
  ];

  scans.forEach(s => {
    const time = s.scanTime || s.time || (s.timestamp ? s.timestamp.split(' ')[1] : '');
    if (!time) return;
    const t = time.slice(0, 5);
    for (const b of buckets) {
      if (t >= b.min && t <= b.max) {
        b.count++;
        break;
      }
    }
  });

  const total = scans.length;
  const signature = [total, ...buckets.map(b => b.count)].join(',');
  if (signature === peakSignature && container.childElementCount === buckets.length) return;
  peakSignature = signature;
  container.innerHTML = buckets.map(b => {
    const pct = total > 0 ? Math.round((b.count / total) * 100) : 0;
    return `
      <div class="space-y-1">
        <div class="flex justify-between items-center text-xs">
          <span class="font-medium text-slate-700">${b.label}</span>
          <span class="font-bold text-slate-800 font-mono">${b.count.toLocaleString()} คน (${pct}%)</span>
        </div>
        <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div class="h-full ${b.color} rounded-full" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function setupEventListeners() {
  // Desktop sidebar navigation clicks
  document.querySelectorAll('.sidebar-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      if (view) switchView(view);
    });
  });

  // Mobile bottom dock navigation clicks
  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      if (view) switchView(view);
    });
  });

  // Delegated click handler for data-action buttons (CSP-safe)
  document.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    const botId = actionEl.dataset.botId;

    if (action === 'switch-view') {
      const view = actionEl.dataset.view;
      if (view) switchView(view);
    } else if (action === 'open-mobile-drawer') {
      openMobileDrawer();
    } else if (action === 'drawer-switch-view') {
      const view = actionEl.dataset.view;
      closeMobileDrawer();
      if (view) switchView(view);
    } else if (action === 'toggle-bot' && botId) {
      toggleBotStatus(botId);
    } else if (action === 'check-quota' && botId) {
      checkBotQuota(botId);
    } else if (action === 'test-bot' && botId) {
      testSendBotItem(botId);
    } else if (action === 'edit-bot' && botId) {
      openBotModal(botId);
    } else if (action === 'delete-bot' && botId) {
      deleteBotItem(botId);
    } else if (action === 'toggle-card-token' && botId) {
      toggleCardTokenVisibility(botId, actionEl);
    } else if (action === 'copy-card-token' && botId) {
      copyCardToken(botId);
    } else if (action === 'teacher-connect-line') {
      openTeacherBindModal();
    } else if (action === 'edit-dept-token' && actionEl.dataset.deptId) {
      openDeptTokenModal(actionEl.dataset.deptId);
    } else if (action === 'toggle-dept-bot' && actionEl.dataset.deptId) {
      toggleDepartmentBot(actionEl.dataset.deptId);
    } else if (action === 'quota-dept-bot' && actionEl.dataset.deptId) {
      checkDepartmentBotQuota(actionEl.dataset.deptId);
    }
  });

  // Delegated change handler for bot row selection checkboxes
  document.addEventListener('change', (e) => {
    const target = e.target;
    if (target && target.matches && target.matches('.bot-row-check[data-action="select-bot"]')) {
      const botId = target.dataset.botId;
      if (botId) toggleBotRowSelect(botId, target.checked);
    }
  });

  // ค้นหาและฟิลเตอร์นักเรียน
  const searchInput = document.getElementById('searchInput');
  const gradeFilter = document.getElementById('gradeFilter');
  const classFilter = document.getElementById('classFilter');
  const statusFilter = document.getElementById('statusFilter');

  let debounceTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentPage = 1;
      loadStudents();
    }, 150);
  });

  gradeFilter.addEventListener('change', () => {
    currentPage = 1;
    updateClassFilterOptions();
    loadStudents();
  });

  classFilter.addEventListener('change', () => {
    currentPage = 1;
    loadStudents();
  });

  statusFilter.addEventListener('change', () => {
    currentPage = 1;
    loadStudents();
  });

  document.getElementById('teacherRiskStudentsList').addEventListener('click', event => {
    const historyButton = event.target.closest('[data-student-history]');
    if (!historyButton) return;
    clearTimeout(debounceTimer);
    searchInput.value = historyButton.dataset.studentHistory;
    gradeFilter.value = '';
    statusFilter.value = '';
    classFilter.value = '';
    currentPage = 1;
    updateClassFilterOptions();
    syncRegistryChips();
    switchView('students');
    searchInput.focus({ preventScroll: true });
  });

  function syncRegistryChips() {
    document.querySelectorAll('.quick-chip').forEach(chip => {
      const danger = chip.dataset.filterType === 'status';
      const active = danger ? statusFilter.value === 'danger'
        : !statusFilter.value && (chip.dataset.val || '') === gradeFilter.value;
      chip.setAttribute('aria-pressed', String(active));
      chip.classList.toggle('bg-blue-600', active && !danger);
      chip.classList.toggle('bg-rose-600', active && danger);
      chip.classList.toggle('text-white', active);
      chip.classList.toggle('shadow-xs', active);
      chip.classList.toggle('bg-rose-50', !active && danger);
      chip.classList.toggle('text-rose-700', !active && danger);
      chip.classList.toggle('bg-slate-100', !active && !danger);
      chip.classList.toggle('text-slate-700', !active && !danger);
    });
  }
  syncRegistryChips();
  gradeFilter.addEventListener('change', syncRegistryChips);
  statusFilter.addEventListener('change', syncRegistryChips);

  // Quick Filter Chips Handler
  document.querySelectorAll('.quick-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const type = chip.dataset.filterType;
      const val = chip.dataset.val || '';

      if (type === 'all') {
        gradeFilter.value = '';
        statusFilter.value = '';
        classFilter.value = '';
      } else if (type === 'grade') {
        gradeFilter.value = val;
        statusFilter.value = '';
      } else if (type === 'status') {
        statusFilter.value = val;
      }

      syncRegistryChips();
      currentPage = 1;
      updateClassFilterOptions();
      loadStudents();
    });
  });

  // ปุ่มเปลี่ยนหน้า Pagination
  document.getElementById('btnPrevPage').addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage--;
      loadStudents();
    }
  });

  document.getElementById('btnNextPage').addEventListener('click', () => {
    currentPage++;
    loadStudents();
  });

  // ปุ่มรีเฟรชข้อมูล (เชื่อมต่อ SweetAlert2 พร้อมแอนิเมชันไอคอนหมุน)
  document.getElementById('btnRefresh').addEventListener('click', async () => {
    const navIcon = document.getElementById('navRefreshIcon');
    if (navIcon) navIcon.classList.add('animate-spin');

    Swal.fire({
      title: 'กำลังรีเฟรชข้อมูล...',
      text: 'กำลังดึงข้อมูลสดล่าสุดจากระบบ',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });

    try {
      await window.authFetch('/api/refresh', { method: 'POST' });
      await Promise.all([
        loadAllClassrooms(), loadOverview(),
        activeView === 'students' && loadStudents(),
        activeView === 'live' && loadLiveScans(true),
        activeView === 'today' && loadTodayView(),
        activeView === 'dashboard' && currentUserProfile?.role === 'admin' && loadPeakHours(),
        loadAbsentList(document.getElementById('absentClassFilter')?.value || '')
      ]);
      Swal.fire({
        icon: 'success',
        title: 'รีเฟรชสำเร็จ!',
        text: 'ดึงข้อมูลสดล่าสุดเรียบร้อยแล้ว',
        timer: 1800,
        showConfirmButton: false
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: err.message
      });
    } finally {
      if (navIcon) navIcon.classList.remove('animate-spin');
    }
  });

  // ฟิลเตอร์ห้องคนขาด
  document.getElementById('absentClassFilter').addEventListener('change', (e) => {
    loadAbsentList(e.target.value);
  });

  // Modal Setup
  setupBotModal();
  setupBulkActions();
  setupAlertsCheckButton();
}

/**
 * เติมตัวเลือกห้องเรียนใน Modal Pop-up (ครบถ้วน 100%)
 */
function populateModalClassrooms() {
  const select = document.getElementById('modalClassroom');
  if (!select) return;

  const isTeacher = currentUserProfile?.role === 'teacher';
  if (isTeacher) {
    const rooms = currentUserProfile.assignedClassrooms || [];
    select.innerHTML = '';
    rooms.forEach(room => {
      const opt = document.createElement('option');
      opt.value = room;
      opt.innerText = `ห้อง ${room}`;
      select.appendChild(opt);
    });
    if (rooms.length === 1) {
      select.value = rooms[0];
    }
    return;
  }

  // หากโหลดตัวเลือกครบ 10 ห้องขึ้นไปแล้ว ไม่จำเป็นต้องล้างสร้างใหม่ซ้ำๆ
  if (select.children.length > 10 && allClassesList.length > 0 && select.children.length >= allClassesList.length) {
    return;
  }

  const currentVal = select.value;
  select.innerHTML = '<option value="ทั้งหมด">ทั้งหมด (สรุปภาพรวมทั้งวิทยาลัย)</option>';

  const list = (allClassesList && allClassesList.length > 0) ? allClassesList : DEFAULT_CLASSROOMS;
  list.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.classroom;
    opt.innerText = `ห้อง ${c.classroom} (${c.gradeLevel || 'ปวช.'})`;
    select.appendChild(opt);
  });

  if (currentVal) select.value = currentVal;
}

function populateAbsentClassFilter() {
  const select = document.getElementById('absentClassFilter');
  if (!select) return;

  const isTeacher = currentUserProfile?.role === 'teacher';
  if (isTeacher) {
    const rooms = currentUserProfile.assignedClassrooms || [];
    select.innerHTML = rooms.length > 1 ? '<option value="">ทุกห้องที่ดูแล</option>' : '';
    rooms.forEach(room => {
      const opt = document.createElement('option');
      opt.value = room;
      opt.innerText = `ห้อง ${room}`;
      select.appendChild(opt);
    });
    if (rooms.length === 1) select.value = rooms[0];
    return;
  }

  if (select.children.length > 10) return;

  const currentVal = select.value;
  select.innerHTML = '<option value="">ทุกกลุ่มเรียน/ห้อง</option>';

  const list = (allClassesList && allClassesList.length > 0) ? allClassesList : DEFAULT_CLASSROOMS;
  list.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.classroom;
    opt.innerText = `ห้อง ${c.classroom} (${c.gradeLevel || ''})`;
    select.appendChild(opt);
  });

  if (currentVal) select.value = currentVal;
}

// Expose the whole value to assistive technology while individual digits roll.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function showMetric(el, text) {
  if (!el || el.textContent === text) return;
  const old = el.textContent;
  if (reducedMotion.matches || document.hidden || el.closest('.view-panel.hidden')) {
    el.textContent = text;
    return;
  }
  const value = document.createElement('span');
  value.className = 'sr-only';
  value.textContent = text;
  const display = document.createElement('span');
  display.setAttribute('aria-hidden', 'true');
  let lastWheel;
  for (let i = 0; i < text.length; i++) {
    const digit = text[i];
    const from = old[old.length - text.length + i];
    if (!/\d/.test(digit) || digit === from) {
      const fixed = document.createElement('span');
      fixed.dataset.digit = digit;
      display.append(fixed);
      continue;
    }
    const slot = document.createElement('span');
    slot.className = 'metric-slot';
    const wheel = document.createElement('span');
    wheel.dataset.digit = digit;
    const start = Number(from) || 0;
    const delta = Number(digit) - start;
    wheel.dataset.steps = [start, Math.round(start + delta/3), Math.round(start + delta*2/3)].join('\n');
    wheel.style.animationDelay = Math.min(i, 5)*38 + 'ms';
    slot.append(wheel);
    display.append(slot);
    lastWheel = wheel;
  }
  if (!lastWheel) {
    el.textContent = text;
    return;
  }
  const finish = () => {
    if (display.parentElement === el) el.textContent = text;
  };
  lastWheel.addEventListener('animationend', finish, {once:true});
  lastWheel.addEventListener('animationcancel', finish, {once:true});
  el.replaceChildren(value, display);
}

function buildSkeletonCardHtml(lines = 2) {
  return `
    <div class="sk-card p-4 space-y-3">
      <div class="flex items-center space-x-3">
        <div class="w-9 h-9 rounded-full sk-shimmer shrink-0"></div>
        <div class="flex-1 space-y-2">
          <div class="h-3.5 w-2/3 rounded-md sk-shimmer"></div>
          <div class="h-2.5 w-1/2 rounded-md sk-shimmer"></div>
        </div>
      </div>
      ${lines >= 2 ? `<div class="h-9 w-full rounded-xl sk-shimmer"></div>` : ''}
    </div>
  `;
}

function renderInitialSkeletons() {
  const rowSkeleton = `
    <div class="sk-card p-3 flex items-center justify-between gap-3">
      <div class="flex items-center space-x-2.5 flex-1">
        <div class="w-7 h-7 rounded-lg sk-shimmer shrink-0"></div>
        <div class="space-y-1.5 flex-1">
          <div class="h-3 w-3/5 rounded sk-shimmer"></div>
          <div class="h-2.5 w-2/5 rounded sk-shimmer"></div>
        </div>
      </div>
      <div class="h-4 w-10 rounded-full sk-shimmer shrink-0"></div>
    </div>
  `;

  ['topRoomsList', 'riskRoomsList', 'teacherRiskStudentsList', 'teacherGoodStudentsList'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = `<div class="space-y-2.5">${rowSkeleton}${rowSkeleton}${rowSkeleton}</div>`;
  });

  ['botCardsContainer', 'adminUsersContainer'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = buildSkeletonCardHtml(2).repeat(3);
  });

  ['todayPresentContainer', 'todayAbsentContainer'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = buildSkeletonCardHtml(1).repeat(6);
  });
}

let lastOverviewContent = '';
async function loadOverview() {
  try {
    const res = await window.authFetch('/api/overview');
    const result = await res.json();
    if (!result.success) return;

    overviewData = result.data;
    const { lastUpdated, ...metrics } = overviewData;
    if (lastUpdated) {
      const dt = new Date(lastUpdated);
      document.getElementById('lastUpdatedText').textContent = `อัปเดต: ${dt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`;
    }
    const content = JSON.stringify(metrics);
    if (content === lastOverviewContent) return;

    // อัปเดตเฉพาะตัวเลขที่เปลี่ยน
    const kpiIds = [
      ['kpiTotalStudents', overviewData.totalStudents.toLocaleString()],
      ['kpiAvgPct', `${overviewData.avgPercentage}%`],
      ['kpiGoodCount', overviewData.goodCount.toLocaleString()],
      ['kpiWarningCount', overviewData.warningCount.toLocaleString()],
      ['kpiDangerCount', overviewData.dangerCount.toLocaleString()]
    ];
    kpiIds.forEach(([id, text]) => {
      const el = document.getElementById(id);
      showMetric(el, text);
    });

    if (overviewData.totalStudents > 0) {
      const pctIds = [
        ['kpiGoodPct', `${Math.round((overviewData.goodCount / overviewData.totalStudents) * 100)}% ของทั้งหมด`],
        ['kpiWarningPct', `${Math.round((overviewData.warningCount / overviewData.totalStudents) * 100)}% ของทั้งหมด`],
        ['kpiDangerPct', `${Math.round((overviewData.dangerCount / overviewData.totalStudents) * 100)}% ของทั้งหมด`]
      ];
      pctIds.forEach(([id, text]) => {
        const el = document.getElementById(id);
        if (el && el.textContent !== text) el.textContent = text;
      });
    } else {
      for (const id of ['kpiGoodPct', 'kpiWarningPct', 'kpiDangerPct']) {
        document.getElementById(id).textContent = '—';
      }
    }

    // อัปเดตตัวเลือกห้องเรียนใน Dropdown ค้นหา
    updateClassFilterOptions();

    // วาดกราฟ & Leaderboard
    renderCharts(overviewData);
    renderLeaderboard(overviewData);
    lastOverviewContent = content;
  } catch (err) {
    console.error('Error loading overview:', err);
  }
}

function roomCaption(name) {
  return name.startsWith('ห้อง') ? name : 'ห้อง ' + name;
}

function updateClassFilterOptions() {
  const classSelect = document.getElementById('classFilter');
  if (!classSelect) return;

  if (currentUserProfile?.role === 'teacher') {
    const rooms = currentUserProfile.assignedClassrooms || [];
    const previousRoom = classSelect.value;
    const roomBadge = document.getElementById('registryRoom');
    const singleRoom = rooms.length === 1;
    roomBadge.classList.toggle('hidden', !singleRoom);
    roomBadge.textContent = singleRoom ? roomCaption(rooms[0]) : '';
    classSelect.classList.toggle('hidden', singleRoom);
    classSelect.innerHTML = rooms.length > 1 ? '<option value="">ทุกห้องที่ดูแล</option>' : '';
    rooms.forEach(room => {
      const opt = document.createElement('option');
      opt.value = room;
      opt.innerText = `ห้อง ${room}`;
      classSelect.appendChild(opt);
    });
    if (rooms.length === 1) {
      classSelect.value = rooms[0];
    } else if (rooms.includes(previousRoom)) {
      classSelect.value = previousRoom;
    }
    return;
  }

  const grade = document.getElementById('gradeFilter').value;
  const currentVal = classSelect.value;

  classSelect.innerHTML = '<option value="">ทุกกลุ่มเรียน/ห้อง</option>';

  if (overviewData && overviewData.classrooms && overviewData.classrooms.length > 0) {
    const filteredClasses = overviewData.classrooms.filter(c => !grade || c.gradeLevel === grade);
    filteredClasses.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.classroom;
      opt.innerText = `${c.classroom} (${c.totalStudents} คน, เฉลี่ย ${c.avgPercentage}%)`;
      classSelect.appendChild(opt);
    });
    if (filteredClasses.some(c => c.classroom === currentVal)) {
      classSelect.value = currentVal;
    }
  } else {
    const list = (allClassesList && allClassesList.length > 0) ? allClassesList : DEFAULT_CLASSROOMS;
    const filteredClasses = list.filter(c => !grade || c.gradeLevel === grade);
    filteredClasses.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.classroom;
      opt.innerText = `ห้อง ${c.classroom} (${c.gradeLevel || ''})`;
      classSelect.appendChild(opt);
    });
    if (filteredClasses.some(c => c.classroom === currentVal)) {
      classSelect.value = currentVal;
    }
  }
}

// Keep the latest render request until a chart actually enters the viewport.
const pendingCharts = new Map();
const chartObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    chartObserver.unobserve(target);
    const draw = pendingCharts.get(target);
    pendingCharts.delete(target);
    draw?.();
  }
}) : null;

function whenChartVisible(el, draw) {
  if (!chartObserver) return draw();
  pendingCharts.set(el, draw);
  chartObserver.observe(el);
}

function renderCharts(data) {
  // Use the same compact breakdown for teachers and admins on every screen.
  const buckets = [
    ['Good', data.goodCount],
    ['Warning', data.warningCount],
    ['Danger', data.dangerCount]
  ].map(([name, raw]) => [name, Math.max(0, Number(raw) || 0)]);
  const total = buckets.reduce((sum, [, count]) => sum + count, 0);
  for (const [name, count] of buckets) {
    const percent = total ? count * 100 / total : 0;
    const bar = document.getElementById("status" + name + "Bar");
    bar.style.width = percent + "%";
    document.getElementById("status" + name + "Count").textContent =
      total ? count.toLocaleString("th-TH") + " คน (" + percent.toLocaleString("th-TH", { maximumFractionDigits: 1 }) + "%)" : "—";
  }
  document.getElementById("statusBreakdownEmpty").classList.toggle("hidden", total > 0);
  const track = document.getElementById('statusGoodBar').parentElement;
  if (total && !track.classList.contains('status-fill')) {
    whenChartVisible(track, () => track.classList.add('status-fill'));
  }

  // 2. Grade Bar Chart
  if (currentUserProfile?.role !== 'admin' || !window.Chart) return;
  const canvas = document.getElementById('gradeBarChart');
  whenChartVisible(canvas.parentElement, () => drawGradeChart(canvas, data.byGrade || {}));
}

function drawGradeChart(canvas, byGrade) {
  const gradeLabels = Object.keys(byGrade);
  const gradeAvgs = gradeLabels.map(g => byGrade[g].avgPercentage);
  const gradeCounts = gradeLabels.map(g => byGrade[g].count);
  const label = ctx => `เข้าร่วมเฉลี่ย: ${ctx.parsed.y}% (จำนวนนักเรียน: ${gradeCounts[ctx.dataIndex]} คน)`;
  if (gradeBarChartInstance) {
    gradeBarChartInstance.data.labels = gradeLabels;
    gradeBarChartInstance.data.datasets[0].data = gradeAvgs;
    gradeBarChartInstance.options.plugins.tooltip.callbacks.label = label;
    gradeBarChartInstance.update('none');
    return;
  }

  gradeBarChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: gradeLabels,
      datasets: [
        {
          label: 'ร้อยละการเข้าร่วมเฉลี่ย (%)',
          data: gradeAvgs,
          backgroundColor: '#3B82F6',
          borderRadius: 8
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: reducedMotion.matches || document.hidden ? false : { duration: 550, easing: 'easeOutCubic' },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label }
        }
      },
      scales: {
        y: {
          min: 0,
          max: 100,
          ticks: {
            callback: (val) => `${val}%`,
            font: { family: 'Prompt' }
          }
        },
        x: {
          ticks: { font: { family: 'Prompt' } }
        }
      }
    }
  });
}

/**
 * โหลดรายชื่อนักเรียนและสร้างตาราง
 */
let registryRequest = 0;
async function loadStudents() {
  const request = ++registryRequest;
  const search = document.getElementById('searchInput').value;
  const grade = document.getElementById('gradeFilter').value;
  const classroom = document.getElementById('classFilter').value;
  const status = document.getElementById('statusFilter').value;

  const queryParams = new URLSearchParams({
    search,
    grade,
    class: classroom,
    status,
    page: currentPage,
    limit: pageSize
  });

  const tbody = document.getElementById('studentTableBody');
  const mobileContainer = document.getElementById('studentCardsContainer');

  tbody.innerHTML = Array.from({ length: 5 }).map(() => `
    <tr class="border-b border-slate-100">
      <td class="py-3 px-4"><div class="h-3.5 w-6 mx-auto rounded sk-shimmer"></div></td>
      <td class="py-3 px-4"><div class="h-3.5 w-20 rounded sk-shimmer"></div></td>
      <td class="py-3 px-4"><div class="h-3.5 w-36 rounded sk-shimmer"></div></td>
      <td class="py-3 px-4"><div class="h-3.5 w-16 rounded sk-shimmer"></div></td>
      <td class="py-3 px-4"><div class="h-3.5 w-10 mx-auto rounded sk-shimmer"></div></td>
      <td class="py-3 px-4"><div class="h-3.5 w-10 mx-auto rounded sk-shimmer"></div></td>
      <td class="py-3 px-4"><div class="h-3.5 w-12 mx-auto rounded sk-shimmer"></div></td>
      <td class="py-3 px-4"><div class="h-5 w-20 mx-auto rounded-full sk-shimmer"></div></td>
    </tr>
  `).join('');
  if (mobileContainer) {
    mobileContainer.innerHTML = buildSkeletonCardHtml(1).repeat(4);
  }

  try {
    const res = await window.authFetch(`/api/students?${queryParams.toString()}`);
    const result = await res.json();
    if (request !== registryRequest || !result.success) return;

    document.getElementById('studentCount').innerText = result.total.toLocaleString();
    document.getElementById('pageIndicator').innerText = `หน้า ${result.page} / ${result.totalPages || 1}`;
    document.getElementById('paginationInfo').innerText = `แสดง ${result.total ? (result.page - 1) * pageSize + 1 : 0} - ${Math.min(result.page * pageSize, result.total)} จาก ${result.total} คน`;

    document.getElementById('btnPrevPage').disabled = result.page <= 1;
    document.getElementById('btnNextPage').disabled = result.page >= result.totalPages;

    if (result.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-slate-400">ไม่พบข้อมูลนักเรียนที่ตรงตามเงื่อนไข</td></tr>`;
      if (mobileContainer) {
        mobileContainer.innerHTML = `<div class="text-center py-8 text-slate-400 text-xs bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">ไม่พบข้อมูลนักเรียนที่ตรงตามเงื่อนไข</div>`;
      }
      return;
    }

    // Render Desktop Table
    tbody.innerHTML = result.data.map(s => {
      const numPct = typeof s.percentage === 'number' ? s.percentage : parseFloat(s.percentage) || 0;
      const cleanPct = numPct % 1 === 0 ? Math.round(numPct) : (Math.round(numPct * 10) / 10).toFixed(1);
      const isGood = numPct >= 80;
      const isWarning = numPct >= 60 && numPct < 80;
      const badgeBg = isGood ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : isWarning ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200';
      const badgeText = isGood ? 'ผ่านเกณฑ์' : isWarning ? 'เฝ้าระวัง' : 'ตกเกณฑ์';
      const barColor = isGood ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-rose-500';
      const barWidth = clampPct(numPct);

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-3 px-4 font-mono font-medium text-blue-600 text-xs">${escapeHtml(s.studentId)}</td>
          <td class="py-3 px-4 font-medium text-slate-800">${escapeHtml(s.name)}</td>
          <td class="py-3 px-4 text-xs text-slate-600">
            <span class="inline-block bg-slate-100 px-2 py-0.5 rounded font-mono">${escapeHtml(s.classroom)}</span>
            <span class="text-slate-400 ml-1">(${escapeHtml(s.gradeLevel)})</span>
          </td>
          <td class="py-3 px-4 text-center font-medium text-slate-700">${Number(s.totalActivities) || 0}</td>
          <td class="py-3 px-4 text-center font-medium text-emerald-600">${Number(s.attended) || 0}</td>
          <td class="py-3 px-4 text-center font-medium text-rose-600">${Number(s.absent) || 0}</td>
          <td class="py-3 px-4 w-48 min-w-[150px]">
            <div class="flex items-center space-x-2.5">
              <span class="text-xs font-bold w-12 text-right shrink-0 text-slate-700">${escapeHtml(cleanPct)}%</span>
              <div class="flex-1 bg-slate-200/80 rounded-full h-2 overflow-hidden">
                <div class="${barColor} h-2 rounded-full transition-all" style="width: ${barWidth}%"></div>
              </div>
            </div>
          </td>
          <td class="py-3 px-4 text-center">
            <span class="inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${badgeBg}">
              ${badgeText}
            </span>
          </td>
        </tr>
      `;
    }).join('');

    // Render Mobile Cards View
    if (mobileContainer) {
      mobileContainer.innerHTML = result.data.map(s => {
        const numPct = typeof s.percentage === 'number' ? s.percentage : parseFloat(s.percentage) || 0;
        const cleanPct = numPct % 1 === 0 ? Math.round(numPct) : (Math.round(numPct * 10) / 10).toFixed(1);
        const isGood = numPct >= 80;
        const isWarning = numPct >= 60 && numPct < 80;
        const badgeBg = isGood ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : isWarning ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200';
        const badgeText = isGood ? '<span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5"></span>ผ่านเกณฑ์' : isWarning ? '<span class="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5"></span>เฝ้าระวัง' : '<span class="inline-block w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5"></span>ตกเกณฑ์';
        const open = search.trim() && String(s.studentId) === search.trim();
        return `
          <details class="registry-item" ${open ? 'open' : ''}>
            <summary>
              <span class="registry-name">${escapeHtml(s.name)}</span>
              <span class="registry-status border ${badgeBg}">${badgeText}</span>
              <span class="registry-count">ขาด ${escapeHtml(s.absent ?? '—')} ครั้ง · เข้าร่วม ${escapeHtml(cleanPct)}%</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </summary>
            <dl>
              <div><dt>รหัสนักศึกษา</dt><dd>${escapeHtml(s.studentId)}</dd></div>
              <div><dt>ห้องเรียน</dt><dd>${escapeHtml(s.classroom)} (${escapeHtml(s.gradeLevel)})</dd></div>
              <div><dt>เข้าแถว / กิจกรรม</dt><dd>${escapeHtml(s.attended ?? '—')} / ${escapeHtml(s.totalActivities ?? '—')} ครั้ง</dd></div>
            </dl>
          </details>
        `;
      }).join('');
    }
  } catch (err) {
    if (request !== registryRequest) return;
    console.error('Error loading students:', err);
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-rose-500">เกิดข้อผิดพลาดในการโหลดข้อมูล</td></tr>`;
    if (mobileContainer) {
      mobileContainer.innerHTML = `<div class="text-center py-8 text-rose-500 text-xs bg-rose-50/50 rounded-2xl border border-rose-200">เกิดข้อผิดพลาดในการโหลดข้อมูล</div>`;
    }
  }
}

/**
 * โหลดรายชื่อคนขาดแถวประจำวัน
 */
async function loadAbsentList(classroomFilter = '') {
  const mobileContainer = document.getElementById('absentCardsContainer');
  const tbody = document.getElementById('absentTableBody');

  try {
    const filterVal = classroomFilter || (document.getElementById('absentClassFilter')?.value || '');
    const url = filterVal ? `/api/absent?class=${encodeURIComponent(filterVal)}` : '/api/absent';
    const res = await window.authFetch(url);
    const result = await res.json();
    if (!result.success) return;

    // Sidebar & KPI badges
    const sidebarBadge = document.getElementById('sidebarAbsentBadge');
    if (sidebarBadge) sidebarBadge.innerText = (result.totalAbsent || 0).toLocaleString();

    const totalEl = document.getElementById('absentTotalCount');
    showMetric(totalEl, (result.filteredCount !== undefined ? result.filteredCount : result.totalAbsent).toLocaleString());

    const dateSub = document.getElementById('absentDateSubtitle');
    if (dateSub && result.date) {
      dateSub.innerText = `ข้อมูลประจำวันที่ ${result.date}`;
    }

    const dateText = document.getElementById('absentDateText');
    if (dateText && result.date) {
      dateText.innerText = result.date;
    }

    const pctEl = document.getElementById('absentPctVal');
    if (pctEl) {
      const totalStudents = (overviewData && overviewData.totalStudents) ? overviewData.totalStudents : 1361;
      const count = result.filteredCount !== undefined ? result.filteredCount : result.totalAbsent;
      const pct = Math.round((count / totalStudents) * 100);
      pctEl.innerText = `${pct}%`;
    }

    if (!result.data || result.data.length === 0) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="text-center py-10 text-slate-400 font-medium">ไม่พบข้อมูลนักเรียนขาดแถวตามเงื่อนไขที่เลือก</td></tr>`;
      if (mobileContainer) {
        mobileContainer.innerHTML = `<div class="text-center py-8 text-slate-400 text-xs bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">ไม่พบข้อมูลนักเรียนขาดแถวตามเงื่อนไขที่เลือก</div>`;
      }
      return;
    }

    // Render Desktop Table (6 columns)
    if (tbody) {
      tbody.innerHTML = result.data.map((s, idx) => `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-2.5 px-4 text-center text-xs text-slate-400 font-mono">${idx + 1}</td>
          <td class="py-2.5 px-4 font-semibold text-slate-800">${escapeHtml(s.name)}</td>
          <td class="py-2.5 px-4 text-xs font-mono font-medium text-slate-600">${escapeHtml(s.classroom)}</td>
          <td class="py-2.5 px-4 text-xs font-mono text-blue-600">${escapeHtml(s.studentId || '-')}</td>
          <td class="py-2.5 px-4 text-center">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
              <span class="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5"></span>
              ไม่มาเข้าแถว
            </span>
          </td>
          <td class="py-2.5 px-4 text-center text-xs font-semibold text-rose-600 font-mono">
            ${s.absent !== undefined ? Number(s.absent) + ' ครั้ง' : '-'}
          </td>
        </tr>
      `).join('');
    }

    // Render Mobile Cards View
    if (mobileContainer) {
      mobileContainer.innerHTML = result.data.map((s, idx) => `
        <div class="bg-white p-3.5 rounded-2xl border border-rose-100 shadow-2xs flex items-center justify-between gap-3">
          <div class="flex items-center space-x-2.5 min-w-0">
            <span class="w-6 h-6 rounded-full bg-rose-50 text-rose-600 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 border border-rose-100">
              ${idx + 1}
            </span>
            <div class="truncate">
              <div class="font-bold text-xs text-slate-800 truncate">${escapeHtml(s.name)}</div>
              <div class="text-[10px] text-slate-400 flex items-center space-x-1 mt-0.5">
                <span class="font-mono text-blue-600 font-semibold">${escapeHtml(s.studentId || '-')}</span>
                <span>•</span>
                <span class="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-medium">${escapeHtml(s.classroom)}</span>
                <span>(${escapeHtml(s.gradeLevel || 'ปวช.')})</span>
              </div>
            </div>
          </div>
          <div class="text-right shrink-0">
            <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center space-x-1">
              <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              <span>ขาดแถว</span>
            </span>
            ${s.absent !== undefined ? `<div class="text-[10px] text-slate-400 mt-1 font-mono">ขาดสะสม ${Number(s.absent)} ครั้ง</div>` : ''}
          </div>
        </div>
      `).join('');
    }
  } catch (err) {
    console.error('Error loading absent list:', err);
  }
}

/**
 * ==========================================================
 * ระบบจัดการบอต & แจ้งเตือนกลุ่ม LINE (POP-UP MODAL & CRUD)
 * ==========================================================
 */

async function loadBots() {
  const mobileContainer = document.getElementById('botCardsContainer');
  if (!mobileContainer) return;

  try {
    const res = await window.authFetch('/api/bots');
    const result = await res.json();
    if (!result.success) return;

    cachedBots = result.data.bots || [];
    departmentBotsList = result.data.departmentBots || [];
    knownGroupsList = result.data.knownGroups || [];
    if (result.data.globalSettings) {
      globalBotSettings = { ...globalBotSettings, ...result.data.globalSettings };
    }
    syncGlobalBotSettingsUI();
    renderDepartmentBots();

    const botTotalEl = document.getElementById('botTotalCount');
    if (botTotalEl) botTotalEl.innerText = cachedBots.length.toLocaleString();

    // ล้าง id ที่ถูกลบไปแล้วออกจาก selectedBotIds
    const currentIds = new Set(cachedBots.map(b => b.id));
    for (const id of selectedBotIds) {
      if (!currentIds.has(id)) selectedBotIds.delete(id);
    }

    renderBots();
  } catch (err) {
    console.error('Error loading bots:', err);
  }
}

function syncGlobalBotSettingsUI() {
  const gEnabled = document.getElementById('globalBotEnabled');
  const gTime = document.getElementById('globalBotTime');
  const gType = document.getElementById('globalBotAlertType');
  const gCalc = document.getElementById('globalBotCalcMode');

  if (gEnabled) gEnabled.checked = globalBotSettings.enabled !== false;
  if (gTime) gTime.value = globalBotSettings.time || '08:30';
  if (gType) gType.value = globalBotSettings.alertType || 'present_absent';
  if (gCalc) gCalc.value = globalBotSettings.calcMode || 'realtime';

  const tTime = document.getElementById('teacherGlobalTimeText');
  const tBadge = document.getElementById('teacherGlobalStatusBadge');
  if (tTime) tTime.textContent = `${globalBotSettings.time || '08:30'} น.`;
  if (tBadge) {
    if (globalBotSettings.enabled !== false) {
      tBadge.textContent = 'ระบบเปิดใช้งาน';
      tBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200';
    } else {
      tBadge.textContent = 'ระบบพักส่งชั่วคราว';
      tBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200';
    }
  }
}

function setupGlobalBotControls() {
  const btnSave = document.getElementById('btnSaveGlobalBotSettings');
  if (!btnSave) return;

  btnSave.addEventListener('click', async () => {
    const enabled = document.getElementById('globalBotEnabled')?.checked ?? true;
    const time = document.getElementById('globalBotTime')?.value || '08:30';
    const alertType = document.getElementById('globalBotAlertType')?.value || 'present_absent';
    const calcMode = document.getElementById('globalBotCalcMode')?.value || 'realtime';

    btnSave.disabled = true;
    try {
      const res = await window.authFetch('/api/bots/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, time, alertType, calcMode })
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'บันทึกไม่สำเร็จ');
      globalBotSettings = { ...globalBotSettings, ...(json.data || {}) };
      syncGlobalBotSettingsUI();
      renderBots();
      Toast.fire({ icon: 'success', title: 'บันทึกการตั้งค่าส่วนกลางแล้ว', text: json.message });
    } catch (err) {
      Swal.fire({ position: 'center', icon: 'error', title: 'บันทึกไม่สำเร็จ', text: err.message });
    } finally {
      btnSave.disabled = false;
    }
  });
}

function setupTeacherBindModal() {
  const modal = document.getElementById('teacherBindLineModal');
  const btnOpen = document.getElementById('btnTeacherConnectLine');
  const btnClose = document.getElementById('btnCloseTeacherBindModal');
  const btnCopy = document.getElementById('btnCopyBindCommand');
  const btnRefresh = document.getElementById('btnRefreshAfterBind');

  if (btnOpen) btnOpen.addEventListener('click', openTeacherBindModal);
  if (btnClose && modal) btnClose.addEventListener('click', () => modal.classList.add('hidden'));

  if (btnCopy) {
    btnCopy.addEventListener('click', async () => {
      const cmd = document.getElementById('teacherBindCommandText')?.textContent?.trim() || '';
      if (!cmd || cmd.includes('---')) return;
      try {
        await navigator.clipboard.writeText(cmd);
        Toast.fire({ icon: 'success', title: 'คัดลอกข้อความแล้ว', text: 'นำไปวางส่งในแชทบอต LINE ได้เลยครับ', timer: 1800 });
      } catch {
        Toast.fire({ icon: 'error', title: 'ไม่สามารถคัดลอกอัตโนมัติได้' });
      }
    });
  }

  if (btnRefresh && modal) {
    btnRefresh.addEventListener('click', async () => {
      await loadBots();
      const hasBound = cachedBots.some(b => String(b.targetGroupId || '').trim().length > 0);
      if (hasBound) {
        modal.classList.add('hidden');
        Toast.fire({ icon: 'success', title: 'เชื่อมต่อ LINE ส่วนตัวสำเร็จ!' });
      } else {
        Toast.fire({ icon: 'info', title: 'ยังไม่พบการส่งรหัส', text: 'กรุณานำข้อความไปส่งในแชทบอต LINE แล้วกดตรวจสอบอีกครั้ง' });
      }
    });
  }
}

async function openTeacherBindModal() {
  const modal = document.getElementById('teacherBindLineModal');
  const cmdEl = document.getElementById('teacherBindCommandText');
  const addLink = document.getElementById('teacherBindAddBotLink');
  if (!modal || !cmdEl) return;

  cmdEl.textContent = 'กำลังสร้างรหัส...';
  modal.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();

  try {
    const res = await window.authFetch('/api/bots/bind-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'สร้างรหัสไม่สำเร็จ');

    cmdEl.textContent = json.data.commandText || `ผูกบัญชี ${json.data.code}`;
    if (addLink) {
      if (json.data.botAddUrl) {
        addLink.href = json.data.botAddUrl;
        addLink.classList.remove('hidden');
      } else {
        addLink.classList.add('hidden');
      }
    }
  } catch (err) {
    modal.classList.add('hidden');
    Swal.fire({ position: 'center', icon: 'error', title: 'ไม่สามารถสร้างรหัสได้', text: err.message });
  }
}

function renderDepartmentBots() {
  const container = document.getElementById('deptBotsContainer');
  const readyCountEl = document.getElementById('deptTokenReadyCount');
  if (!container || currentUserProfile?.role !== 'admin') return;

  if (readyCountEl) {
    const ready = departmentBotsList.filter(d => d.hasToken).length;
    readyCountEl.textContent = ready;
  }

  if (departmentBotsList.length === 0) {
    container.innerHTML = '<div class="col-span-full text-center py-8 text-xs text-slate-400">ไม่พบข้อมูลบอตแผนก</div>';
    return;
  }

  container.innerHTML = departmentBotsList.map(d => {
    const safeDeptId = escapeHtml(d.id);
    const roomsPreview = d.rooms.length > 0 ? d.rooms.join(', ') : '-';
    const tokenBadge = d.hasToken
      ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">ใส่ Token แล้ว</span>'
      : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">ยังไม่ใส่ Token</span>';

    return `
      <div class="bg-white p-4 rounded-2xl border ${d.hasToken ? 'border-slate-200' : 'border-amber-200 bg-amber-50/20'} shadow-2xs space-y-3 flex flex-col justify-between">
        <div class="space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="font-bold text-slate-900 text-xs sm:text-sm truncate">${escapeHtml(d.name)}</div>
              <div class="text-[11px] text-slate-500 font-medium">${escapeHtml(d.department)} • ${d.totalRooms} ห้อง</div>
            </div>
            <button type="button" data-action="toggle-dept-bot" data-dept-id="${safeDeptId}" class="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold border inline-flex items-center space-x-1 cursor-pointer transition active:scale-95 ${d.enabled ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}">
              <span class="w-1.5 h-1.5 rounded-full ${d.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}"></span>
              <span>${d.enabled ? 'เปิด' : 'ปิด'}</span>
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            ${tokenBadge}
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
              ครูเชื่อม LINE แล้ว ${d.connectedCount}/${d.totalRooms} ห้อง
            </span>
          </div>

          <div class="text-[10px] font-mono text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100 leading-relaxed line-clamp-2" title="${escapeHtml(roomsPreview)}">
            ${escapeHtml(roomsPreview)}
          </div>
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
          <button type="button" data-action="quota-dept-bot" data-dept-id="${safeDeptId}" ${d.hasToken ? '' : 'disabled'} class="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 text-indigo-700 rounded-xl text-[11px] font-semibold inline-flex items-center space-x-1 cursor-pointer transition">
            <i data-lucide="bar-chart-2" class="w-3 h-3"></i>
            <span>โควตา</span>
          </button>
          <button type="button" data-action="edit-dept-token" data-dept-id="${safeDeptId}" class="px-3 py-1.5 ${d.hasToken ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'} rounded-xl text-[11px] font-bold inline-flex items-center space-x-1 cursor-pointer transition active:scale-95">
            <i data-lucide="key" class="w-3 h-3"></i>
            <span>${d.hasToken ? 'แก้ Token' : 'ใส่ Token'}</span>
          </button>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

function setupDeptBotTokenModal() {
  const modal = document.getElementById('deptBotTokenModal');
  const form = document.getElementById('deptBotTokenForm');
  const btnClose = document.getElementById('btnCloseDeptTokenModal');
  const btnCancel = document.getElementById('btnCancelDeptTokenModal');

  if (btnClose && modal) btnClose.addEventListener('click', () => modal.classList.add('hidden'));
  if (btnCancel && modal) btnCancel.addEventListener('click', () => modal.classList.add('hidden'));

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const deptId = document.getElementById('deptTokenModalId')?.value || '';
      const token = document.getElementById('deptTokenModalInput')?.value.trim() || '';
      if (!deptId || !token) return;

      try {
        const res = await window.authFetch(`/api/bots/departments/${encodeURIComponent(deptId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channelAccessToken: token })
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || 'บันทึกไม่สำเร็จ');
        if (modal) modal.classList.add('hidden');
        await loadBots();
        Toast.fire({ icon: 'success', title: 'บันทึก Token บอตแผนกแล้ว', text: json.message });
      } catch (err) {
        Swal.fire({ position: 'center', icon: 'error', title: 'บันทึกไม่สำเร็จ', text: err.message });
      }
    });
  }
}

function openDeptTokenModal(deptId) {
  const dept = departmentBotsList.find(d => d.id === deptId);
  const modal = document.getElementById('deptBotTokenModal');
  if (!dept || !modal) return;

  document.getElementById('deptTokenModalId').value = dept.id;
  document.getElementById('deptTokenModalTitle').textContent = dept.name;
  document.getElementById('deptTokenModalSubtitle').textContent = `${dept.department} (${dept.totalRooms} ห้อง)`;
  document.getElementById('deptTokenModalRooms').textContent = dept.rooms.join(', ');
  document.getElementById('deptTokenModalInput').value = dept.channelAccessToken || '';

  modal.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

async function toggleDepartmentBot(deptId) {
  const dept = departmentBotsList.find(d => d.id === deptId);
  if (!dept) return;
  try {
    const res = await window.authFetch(`/api/bots/departments/${encodeURIComponent(deptId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !dept.enabled })
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'สลับสถานะไม่สำเร็จ');
    await loadBots();
    Toast.fire({ icon: 'success', title: json.data?.enabled ? 'เปิดบอตแผนกแล้ว' : 'ปิดบอตแผนกชั่วคราวแล้ว', timer: 1400 });
  } catch (err) {
    Swal.fire({ position: 'center', icon: 'error', title: 'ผิดพลาด', text: err.message });
  }
}

async function checkDepartmentBotQuota(deptId) {
  const dept = departmentBotsList.find(d => d.id === deptId);
  if (!dept) return;
  try {
    const res = await window.authFetch(`/api/bots/departments/${encodeURIComponent(deptId)}/quota`);
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'ตรวจสอบโควตาไม่สำเร็จ');
    const q = json.data;
    Swal.fire({
      position: 'center',
      icon: 'info',
      title: `โควตา: ${dept.name}`,
      html: `<div class="text-sm space-y-1"><div>ใช้ไปแล้ว: <strong>${q.used}</strong> / ${q.limit} ข้อความ</div><div>คงเหลือเดือนนี้: <strong class="text-emerald-600">${q.remaining}</strong> ข้อความ</div></div>`,
      confirmButtonColor: '#4F46E5'
    });
  } catch (err) {
    Swal.fire({ position: 'center', icon: 'error', title: 'ตรวจสอบโควตาไม่สำเร็จ', text: err.message });
  }
}

function getBotDepartmentCategory(classroom) {
  if (!classroom || classroom === 'ทั้งหมด') return 'ภาพรวมทั้งวิทยาลัย';
  const prefix = String(classroom).replace(/[\d\/().\s]|ม\.6/g, '').trim();
  if (prefix === 'ชฟ' || prefix === 'สฟ') return 'ช่างไฟฟ้ากำลัง';
  if (prefix === 'ชย' || prefix === 'สย') return 'ช่างยนต์ / เทคนิคเครื่องกล';
  if (prefix === 'ชอ' || prefix === 'สอ' || prefix === 'สอพ') return 'ช่างอิเล็กทรอนิกส์';
  if (prefix === 'สธ') return 'โยธา';
  if (prefix === 'ชก' || prefix === 'ทผ') return 'ช่างกลโรงงาน';
  if (prefix === 'ชช' || prefix === 'ทล') return 'ช่างเชื่อมโลหะ';
  if (prefix === 'ชส' || prefix === 'สส') return 'ช่างก่อสร้าง';
  if (prefix === 'ชทค' || prefix === 'สทค') return 'เทคนิคคอมพิวเตอร์';
  if (prefix === 'ชสร' || prefix === 'สร') return 'เทคโนโลยีสารสนเทศ';
  if (prefix === 'ชคธ' || prefix === 'ทธด') return 'คอมฯ ธุรกิจ / ธุรกิจดิจิทัล';
  if (prefix === 'บช') return 'การบัญชี';
  return 'อื่นๆ';
}

function setupBotFilterControls() {
  const searchEl = document.getElementById('botSearchInput');
  const gradeEl = document.getElementById('botGradeFilter');
  const statusEl = document.getElementById('botStatusFilter');

  if (searchEl) searchEl.addEventListener('input', () => renderBots());
  if (gradeEl) gradeEl.addEventListener('change', () => renderBots());
  if (statusEl) statusEl.addEventListener('change', () => renderBots());
}

function buildBotCardHtml(b, isAdmin) {
  const safeBotId = escapeHtml(b.id);
  const roomLabel = b.classroom === 'ทั้งหมด' ? 'ทั้งวิทยาลัย' : `ห้อง ${escapeHtml(b.classroom)}`;
  const roomBadgeClass = b.classroom === 'ทั้งหมด'
    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
    : 'bg-blue-50 text-blue-700 border-blue-100';
  const globalTime = escapeHtml(globalBotSettings.time || b.time || '08:30');
  const isBound = Boolean(String(b.targetGroupId || '').trim());

  if (!isAdmin) {
    return `
      <div class="bg-white p-4 sm:p-5 rounded-2xl border ${isBound ? 'border-emerald-200' : 'border-amber-200'} shadow-2xs space-y-3.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-flex items-center space-x-1 font-bold px-2.5 py-0.5 rounded-lg border text-xs ${roomBadgeClass}">
                <i data-lucide="school" class="w-3.5 h-3.5 shrink-0"></i>
                <span>${roomLabel}</span>
              </span>
              <span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${isBound ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}">
                <span class="w-1.5 h-1.5 rounded-full ${isBound ? 'bg-emerald-500' : 'bg-amber-500'}"></span>
                <span>${isBound ? 'เชื่อมต่อ LINE ส่วนตัวแล้ว' : 'รอเชื่อมต่อ LINE'}</span>
              </span>
            </div>
            <div class="text-[11px] text-slate-500 flex items-center space-x-1 pt-0.5">
              <i data-lucide="clock" class="w-3 h-3 text-slate-400"></i>
              <span>ส่งอัตโนมัติเวลา ${globalTime} น. (ตามเวลากลาง)</span>
            </div>
          </div>
          <div class="shrink-0">
            ${b.enabled ? `
              <button type="button" data-action="toggle-bot" data-bot-id="${safeBotId}" class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center space-x-1 active:scale-95 transition cursor-pointer">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>เปิดรับแจ้งเตือน</span>
              </button>
            ` : `
              <button type="button" data-action="toggle-bot" data-bot-id="${safeBotId}" class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 inline-flex items-center space-x-1 active:scale-95 transition cursor-pointer">
                <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                <span>ปิดชั่วคราว</span>
              </button>
            `}
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button type="button" data-action="teacher-connect-line" class="px-3 py-2 ${isBound ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'} rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 transition cursor-pointer active:scale-95">
            <i data-lucide="link" class="w-3.5 h-3.5"></i>
            <span>${isBound ? 'เปลี่ยนบัญชี LINE' : 'เชื่อมต่อ LINE ส่วนตัว'}</span>
          </button>
          ${isBound ? `
            <button type="button" data-action="test-bot" data-bot-id="${safeBotId}" class="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-xs transition cursor-pointer active:scale-95">
              <i data-lucide="send" class="w-3.5 h-3.5"></i>
              <span>ทดสอบส่งเข้า LINE ฉัน</span>
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  const isChecked = selectedBotIds.has(b.id);
  const checkboxHtml = `
    <input type="checkbox" class="bot-row-check rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 mt-0.5 cursor-pointer shrink-0"
      value="${safeBotId}" data-action="select-bot" data-bot-id="${safeBotId}" ${isChecked ? 'checked' : ''}>
  `;

  const rawToken = String(b.channelAccessToken || '').trim();
  const maskedToken = rawToken
    ? (rawToken.length > 14 ? `${rawToken.slice(0, 8)}••••••••${rawToken.slice(-6)}` : '••••••••••••')
    : 'ยังไม่ได้ตั้งค่า Token';
  const targetIdText = isBound ? escapeHtml(b.targetGroupId) : 'รอครูเชื่อมต่อ LINE';

  const adminTokenSection = `
    <div class="bg-slate-50/90 p-2.5 rounded-xl border border-slate-100 space-y-1.5 text-[10px]">
      <div class="flex items-center justify-between gap-2">
        <span class="text-slate-400 font-semibold flex items-center space-x-1 shrink-0">
          <i data-lucide="key" class="w-3 h-3 text-emerald-600"></i>
          <span>Token:</span>
        </span>
        <div class="flex items-center space-x-1 min-w-0">
          <span class="bot-token-text font-mono text-slate-700 truncate max-w-[140px]" data-bot-id="${safeBotId}" data-revealed="false">${escapeHtml(maskedToken)}</span>
          ${rawToken ? `
            <button type="button" data-action="toggle-card-token" data-bot-id="${safeBotId}" class="p-1 text-slate-400 hover:text-indigo-600 rounded-md hover:bg-white transition cursor-pointer shrink-0" title="ดู / ซ่อน Token">
              <i data-lucide="eye" class="w-3 h-3"></i>
            </button>
            <button type="button" data-action="copy-card-token" data-bot-id="${safeBotId}" class="p-1 text-slate-400 hover:text-emerald-600 rounded-md hover:bg-white transition cursor-pointer shrink-0" title="คัดลอก Token">
              <i data-lucide="copy" class="w-3 h-3"></i>
            </button>
          ` : ''}
        </div>
      </div>
      <div class="flex items-center justify-between gap-2">
        <span class="text-slate-400 font-semibold shrink-0">ปลายทาง LINE:</span>
        <span class="font-mono ${isBound ? 'text-slate-600' : 'text-amber-600 font-sans font-semibold'} truncate">${targetIdText}</span>
      </div>
    </div>
  `;

  return `
    <div class="bg-white p-3.5 sm:p-4 rounded-2xl border ${isChecked ? 'border-indigo-300 ring-2 ring-indigo-200/50 bg-indigo-50/20' : 'border-slate-200'} shadow-2xs space-y-3 hover:border-slate-300 transition">
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-start space-x-2.5 min-w-0">
          ${checkboxHtml}
          <div class="min-w-0">
            <div class="font-bold text-slate-800 text-xs sm:text-sm truncate">${escapeHtml(b.name)}</div>
            <div class="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
              <span class="inline-flex items-center space-x-1 font-bold px-2 py-0.5 rounded-md border text-[10px] ${roomBadgeClass}">
                <i data-lucide="school" class="w-3 h-3 shrink-0"></i>
                <span>${roomLabel}</span>
              </span>
              <span class="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${isBound ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}">
                <span>${isBound ? 'ผูก LINE แล้ว' : 'รอครูผูก'}</span>
              </span>
            </div>
          </div>
        </div>
        <div class="shrink-0">
          ${b.enabled ? `
            <button type="button" data-action="toggle-bot" data-bot-id="${safeBotId}" class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center space-x-1 active:scale-95 transition cursor-pointer">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>เปิด</span>
            </button>
          ` : `
            <button type="button" data-action="toggle-bot" data-bot-id="${safeBotId}" class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 inline-flex items-center space-x-1 active:scale-95 transition cursor-pointer">
              <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
              <span>ปิด</span>
            </button>
          `}
        </div>
      </div>

      ${adminTokenSection}

      <div class="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <button type="button" data-action="check-quota" data-bot-id="${safeBotId}" class="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-medium text-[11px] flex items-center space-x-1 active:scale-95 transition cursor-pointer">
          <i data-lucide="bar-chart-2" class="w-3 h-3"></i>
          <span>โควตา</span>
        </button>
        <div class="flex items-center space-x-1">
          <button type="button" data-action="test-bot" data-bot-id="${safeBotId}" class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-medium flex items-center space-x-1 shadow-xs active:scale-95 transition cursor-pointer" title="ส่งทดสอบ">
            <i data-lucide="send" class="w-3 h-3"></i>
            <span>ส่งทดสอบ</span>
          </button>
          <button type="button" data-action="edit-bot" data-bot-id="${safeBotId}" class="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition active:scale-95 cursor-pointer" title="แก้ไข">
            <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" data-action="delete-bot" data-bot-id="${safeBotId}" class="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition active:scale-95 cursor-pointer" title="ลบ">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderBots() {
  const mobileContainer = document.getElementById('botCardsContainer');
  if (!mobileContainer) return;

  const isAdmin = currentUserProfile?.role === 'admin';

  if (cachedBots.length === 0) {
    mobileContainer.innerHTML = isAdmin
      ? `
        <div class="col-span-full max-w-xs mx-auto py-12 text-center space-y-2 text-slate-400">
          <i data-lucide="bell-ring" class="w-8 h-8 text-slate-300 mx-auto"></i>
          <div class="font-medium text-slate-600 text-xs sm:text-sm">ยังไม่มีการตั้งค่าบอตแจ้งเตือน</div>
          <p class="text-[11px] text-slate-400">กดปุ่ม "+ เพิ่มบอตห้องใหม่" ด้านบนเพื่อเริ่มสร้างการแจ้งเตือน</p>
        </div>
      `
      : `
        <div class="col-span-full max-w-sm mx-auto py-10 text-center space-y-2 text-slate-500 bg-white rounded-2xl border border-dashed border-slate-200 p-6">
          <i data-lucide="bell-off" class="w-8 h-8 text-slate-300 mx-auto"></i>
          <div class="font-bold text-slate-700 text-xs sm:text-sm">ยังไม่มีบอตสำหรับห้องของคุณในระบบ</div>
          <p class="text-[11px] text-slate-400">ผู้ดูแลระบบ (Admin) จะเป็นผู้เพิ่ม Token บอตประจำแผนกให้ จากนั้นคุณสามารถกด "เชื่อมต่อ LINE ส่วนตัว" ด้านบนได้ทันที</p>
        </div>
      `;
    updateBulkToolbar();
    if (window.lucide) lucide.createIcons();
    return;
  }

  let botsToRender = [...cachedBots];

  if (isAdmin) {
    const query = (document.getElementById('botSearchInput')?.value || '').trim().toLowerCase();
    const deptFilterVal = document.getElementById('botGradeFilter')?.value || 'all';
    const statusFilterVal = document.getElementById('botStatusFilter')?.value || 'all';

    botsToRender = botsToRender.filter(b => {
      const dept = getBotDepartmentCategory(b.classroom);
      if (query) {
        const hay = `${b.name || ''} ${b.classroom || ''} ${dept}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (deptFilterVal !== 'all' && dept !== deptFilterVal) return false;
      if (statusFilterVal === 'active' && !b.enabled) return false;
      if (statusFilterVal === 'paused' && b.enabled) return false;
      if (statusFilterVal === 'unbound' && String(b.targetGroupId || '').trim().length > 0) return false;
      return true;
    });

    if (botsToRender.length === 0) {
      mobileContainer.innerHTML = `
        <div class="col-span-full py-12 text-center space-y-2 text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200">
          <i data-lucide="search-x" class="w-8 h-8 text-slate-300 mx-auto"></i>
          <div class="font-medium text-slate-600 text-xs sm:text-sm">ไม่พบบอตที่ตรงกับตัวกรอง</div>
        </div>
      `;
      updateBulkToolbar();
      if (window.lucide) lucide.createIcons();
      return;
    }

    const groupOrder = [
      'ช่างไฟฟ้ากำลัง',
      'ช่างยนต์ / เทคนิคเครื่องกล',
      'ช่างอิเล็กทรอนิกส์',
      'โยธา',
      'ช่างกลโรงงาน',
      'ช่างเชื่อมโลหะ',
      'ช่างก่อสร้าง',
      'เทคนิคคอมพิวเตอร์',
      'เทคโนโลยีสารสนเทศ',
      'คอมฯ ธุรกิจ / ธุรกิจดิจิทัล',
      'การบัญชี',
      'ภาพรวมทั้งวิทยาลัย',
      'อื่นๆ'
    ];
    const grouped = new Map();
    groupOrder.forEach(g => grouped.set(g, []));
    botsToRender.forEach(b => {
      const cat = getBotDepartmentCategory(b.classroom);
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat).push(b);
    });

    const sectionsHtml = [];
    for (const [groupName, items] of grouped.entries()) {
      if (items.length === 0) continue;
      items.sort((a, b) => String(a.classroom || '').localeCompare(String(b.classroom || ''), 'th'));
      const boundCount = items.filter(i => String(i.targetGroupId || '').trim().length > 0).length;
      const groupIcon = groupName === 'ภาพรวมทั้งวิทยาลัย' ? 'building-2' : 'layers';
      const badgeTone = groupName === 'ภาพรวมทั้งวิทยาลัย'
        ? 'bg-indigo-100 text-indigo-700 border-indigo-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';

      sectionsHtml.push(`
        <div class="col-span-full space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div class="flex items-center space-x-2">
              <div class="w-7 h-7 rounded-lg ${badgeTone} border flex items-center justify-center shrink-0">
                <i data-lucide="${groupIcon}" class="w-3.5 h-3.5 stroke-[2]"></i>
              </div>
              <h4 class="font-bold text-xs sm:text-sm text-slate-800">${escapeHtml(groupName)}</h4>
            </div>
            <div class="flex items-center space-x-2 text-[11px]">
              <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">ผูก LINE ${boundCount}/${items.length}</span>
              <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-semibold">ทั้งหมด ${items.length} ห้อง</span>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${items.map(b => buildBotCardHtml(b, true)).join('')}
          </div>
        </div>
      `);
    }
    mobileContainer.innerHTML = sectionsHtml.join('');
  } else {
    mobileContainer.innerHTML = botsToRender.map(b => buildBotCardHtml(b, false)).join('');
  }

  updateBulkToolbar();
  if (window.lucide) lucide.createIcons();
}

/**
 * สลับการเลือก Checkbox รายแถว
 */
function toggleBotRowSelect(id, isChecked) {
  if (isChecked) {
    selectedBotIds.add(id);
  } else {
    selectedBotIds.delete(id);
  }
  updateBulkToolbar();
}

/**
 * อัปเดตแถบ Action Bar สำหรับ Bulk Action
 */
function updateBulkToolbar() {
  const bar = document.getElementById('bulkActionBar');
  const countEl = document.getElementById('selectedBotsCount');
  const selectAll = document.getElementById('selectAllBots');

  const count = selectedBotIds.size;
  if (countEl) countEl.innerText = count;

  if (bar) {
    if (count > 0) {
      bar.classList.remove('hidden');
    } else {
      bar.classList.add('hidden');
    }
  }

  if (selectAll && cachedBots.length > 0) {
    selectAll.checked = (count === cachedBots.length && count > 0);
    selectAll.indeterminate = (count > 0 && count < cachedBots.length);
  }
}

/**
 * จัดการ Modal สำหรับ เพิ่ม/แก้ไข บอต
 */
function setupBotModal() {
  const backdrop = document.getElementById('botModal') || document.getElementById('botModalBackdrop');
  const btnOpen = document.getElementById('btnOpenAddModal') || document.getElementById('btnOpenAddBotModal');
  const btnClose = document.getElementById('btnCloseBotModal') || document.getElementById('btnCloseModal');
  const btnCancel = document.getElementById('btnCancelBotModal') || document.getElementById('btnCancelModal');
  const form = document.getElementById('botForm') || document.getElementById('botModalForm');

  if (btnOpen) {
    btnOpen.addEventListener('click', () => openBotModal(null));
  }
  if (btnClose) {
    btnClose.addEventListener('click', closeBotModal);
  }
  if (btnCancel) {
    btnCancel.addEventListener('click', closeBotModal);
  }

  // อัปเดตคำอธิบายรูปแบบการคำนวณสถิติ
  const modalCalcMode = document.getElementById('modalCalcMode');
  if (modalCalcMode) {
    modalCalcMode.addEventListener('change', (e) => updateModalCalcModeDesc(e.target.value));
  }

  // ปุ่มสลับแสดง/ซ่อน Token
  const btnToggleEye = document.getElementById('btnToggleTokenVisible');
  const tokenInput = document.getElementById('modalToken');
  const tokenEyeIcon = document.getElementById('tokenEyeIcon');
  if (btnToggleEye && tokenInput) {
    btnToggleEye.addEventListener('click', () => {
      const isPass = tokenInput.type === 'password';
      tokenInput.type = isPass ? 'text' : 'password';
      if (tokenEyeIcon) {
        tokenEyeIcon.setAttribute('data-lucide', isPass ? 'eye-off' : 'eye');
        if (window.lucide) lucide.createIcons();
      }
    });
  }

  // ปิดเมื่อคลิกนอก Backdrop
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeBotModal();
    });
  }

  // บันทึกฟอร์ม (พร้อมระบบป้องกัน Double-Click และแสดง SweetAlert2 โหลดกลางหน้าจอ)
  let isSubmittingBot = false;
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmittingBot) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const origBtnContent = submitBtn ? submitBtn.innerHTML : '';

      const id = document.getElementById('modalBotId')?.value;
      const classroomVal = (document.getElementById('modalClassroom')?.value || '').trim();
      const alertTypeVal = document.getElementById('modalAlertType') ? document.getElementById('modalAlertType').value : 'present_absent';
      const calcModeVal = document.getElementById('modalCalcMode') ? document.getElementById('modalCalcMode').value : 'realtime';
      const nameInput = document.getElementById('modalName') || document.getElementById('modalBotName');
      
      const rawToken = document.getElementById('modalToken')?.value.trim() || '';
      const payload = {
        id: id || undefined,
        name: nameInput ? nameInput.value.trim() : '',
        classroom: classroomVal || 'ทั้งหมด',
        targetGroupId: document.getElementById('modalGroupId')?.value.trim() || '',
        time: document.getElementById('modalTime')?.value || '08:30',
        alertType: alertTypeVal,
        calcMode: calcModeVal
      };
      if (rawToken) {
        payload.channelAccessToken = rawToken;
      }

      if (!payload.name) {
        Swal.fire({
          position: 'center',
          icon: 'warning',
          title: 'กรุณากรอกข้อมูลให้ครบถ้วน',
          text: 'กรุณาระบุชื่อบอต',
          confirmButtonColor: '#4F46E5',
          confirmButtonText: 'ตกลง'
        });
        return;
      }

      const existingBot = id ? cachedBots.find(b => b.id === id) : null;
      const hasExistingToken = Boolean(existingBot && existingBot.hasCustomToken);
      if (!rawToken && !hasExistingToken) {
        Swal.fire({
          position: 'center',
          icon: 'warning',
          title: 'กรุณากรอก Channel Access Token',
          text: 'Channel Access Token เป็นข้อมูลสำคัญที่จำเป็นต้องกรอก',
          confirmButtonColor: '#4F46E5',
          confirmButtonText: 'ตกลง'
        });
        return;
      }

      isSubmittingBot = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('opacity-75', 'cursor-not-allowed');
        submitBtn.innerHTML = `
          <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
          กำลังบันทึกข้อมูล...
        `;
      }

      Swal.fire({
        position: 'center',
        title: 'กำลังบันทึกข้อมูล...',
        text: 'กรุณารอสักครู่ ระบบกำลังบันทึกการตั้งค่าบอต',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      try {
        const res = await window.authFetch('/api/bots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!data.success) {
          Swal.fire({
            position: 'center',
            icon: 'error',
            title: 'บันทึกไม่สำเร็จ',
            text: data.message,
            confirmButtonColor: '#4F46E5',
            confirmButtonText: 'ตกลง'
          });
          return;
        }

        closeBotModal();
        await loadBots();
        await Swal.fire({
          position: 'center',
          icon: 'success',
          title: id ? 'แก้ไขข้อมูลบอตสำเร็จ!' : 'เพิ่มบอตใหม่สำเร็จ!',
          text: `ตั้งค่าบอตห้อง ${payload.classroom} เรียบร้อยแล้ว`,
          confirmButtonColor: '#4F46E5',
          confirmButtonText: 'ตกลง',
          timer: 1800
        });
      } catch (err) {
        Swal.fire({
          position: 'center',
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: err.message,
          confirmButtonColor: '#4F46E5',
          confirmButtonText: 'ตกลง'
        });
      } finally {
        isSubmittingBot = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
          submitBtn.innerHTML = origBtnContent;
        }
      }
    });
  }
}

async function openBotModal(botId = null) {
  const backdrop = document.getElementById('botModal') || document.getElementById('botModalBackdrop');
  const title = document.getElementById('botModalTitle') || document.getElementById('modalTitle');
  const form = document.getElementById('botForm') || document.getElementById('botModalForm');

  if (form) form.reset();
  populateModalClassrooms();
  const select = document.getElementById('modalClassroom');
  const nameInput = document.getElementById('modalName') || document.getElementById('modalBotName');
  const tokenInput = document.getElementById('modalToken');
  const tokenStatus = document.getElementById('modalTokenStatus');

  if (tokenInput) {
    tokenInput.value = '';
    tokenInput.type = 'password';
  }

  const knownWrap = document.getElementById('knownGroupsWrap');
  const knownSelect = document.getElementById('modalKnownGroupsSelect');
  if (knownWrap && knownSelect) {
    if (knownGroupsList.length > 0) {
      knownWrap.classList.remove('hidden');
      knownSelect.innerHTML = `<option value="">-- เลือกจากกลุ่มที่บอตตรวจพบ (${knownGroupsList.length}) --</option>` +
        knownGroupsList.map(g => `<option value="${escapeHtml(g.groupId)}">${escapeHtml(g.groupName || g.groupId)} (${escapeHtml(g.groupId.slice(0, 10))}...)</option>`).join('');
      knownSelect.onchange = () => {
        const gInput = document.getElementById('modalGroupId');
        if (gInput && knownSelect.value) gInput.value = knownSelect.value;
      };
    } else {
      knownWrap.classList.add('hidden');
    }
  }

  if (botId) {
    if (title) title.innerText = 'แก้ไขข้อมูลบอตแจ้งเตือน';
    const bot = cachedBots.find(b => b.id === botId);
    if (bot) {
      if (document.getElementById('modalBotId')) document.getElementById('modalBotId').value = bot.id;
      if (nameInput) nameInput.value = bot.name || '';

      // ตรวจสอบและเลือกห้องเรียนให้ถูกต้อง 100%
      if (select && bot.classroom) {
        select.value = bot.classroom;
        if (select.value !== bot.classroom) {
          for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].value.trim() === bot.classroom.trim()) {
              select.selectedIndex = i;
              break;
            }
          }
        }
      }

      if (document.getElementById('modalGroupId')) document.getElementById('modalGroupId').value = bot.targetGroupId || '';
      if (document.getElementById('modalTime')) document.getElementById('modalTime').value = bot.time || '08:30';
      if (document.getElementById('modalAlertType')) {
        let aType = bot.alertType || 'present_absent';
        if (aType.includes('|')) aType = aType.split('|')[0];
        document.getElementById('modalAlertType').value = aType;
      }
      if (document.getElementById('modalCalcMode')) {
        document.getElementById('modalCalcMode').value = bot.calcMode || 'realtime';
        updateModalCalcModeDesc(bot.calcMode || 'realtime');
      }
      if (tokenStatus) {
        tokenStatus.textContent = bot.hasCustomToken
          ? 'ตั้งค่า Token ไว้แล้ว (เว้นว่างเพื่อใช้ค่าเดิม)'
          : 'จำเป็นต้องกรอก Channel Access Token';
        tokenStatus.className = bot.hasCustomToken
          ? 'text-[11px] text-emerald-600 font-medium'
          : 'text-[11px] text-rose-500 font-medium';
      }
      if (tokenInput) {
        tokenInput.required = !bot.hasCustomToken;
        tokenInput.placeholder = bot.hasCustomToken
          ? 'กรอกเฉพาะเมื่อต้องการเปลี่ยน Token ใหม่'
          : 'วาง Channel Access Token ของบอต LINE OA';
      }
    }
  } else {
    if (title) title.innerText = 'เพิ่มบอตแจ้งเตือนกลุ่มใหม่';
    if (document.getElementById('modalBotId')) document.getElementById('modalBotId').value = '';
    if (nameInput) nameInput.value = '';
    if (document.getElementById('modalTime')) document.getElementById('modalTime').value = '08:30';
    if (select) select.selectedIndex = 0;
    if (document.getElementById('modalAlertType')) {
      document.getElementById('modalAlertType').value = 'present_absent';
    }
    if (document.getElementById('modalCalcMode')) {
      document.getElementById('modalCalcMode').value = 'realtime';
      updateModalCalcModeDesc('realtime');
    }
    if (tokenStatus) {
      tokenStatus.textContent = 'จำเป็นต้องกรอก';
      tokenStatus.className = 'text-[11px] text-rose-500 font-medium';
    }
    if (tokenInput) {
      tokenInput.required = true;
      tokenInput.placeholder = 'วาง Channel Access Token ของบอต LINE OA';
    }
  }

  if (backdrop) backdrop.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function closeBotModal() {
  const backdrop = document.getElementById('botModal') || document.getElementById('botModalBackdrop');
  if (backdrop) backdrop.classList.add('hidden');
}

function updateModalCalcModeDesc(mode) {
  const desc = document.getElementById('modalCalcModeDesc');
  if (!desc) return;
  if (mode === 'realtime') {
    desc.innerText = 'คำนวณบวกยอดเข้าแถวเช้านี้ (+1) ให้นักเรียนทันที เด็กเห็นยอดและเปอร์เซ็นต์ขยับทันที ไม่สับสน';
  } else if (mode === 'daily_focus') {
    desc.innerText = 'เน้นรายงานเฉพาะว่าวันนี้ใครมา/ใครขาด ซ่อนคอลัมน์สะสมของเทอมเพื่อความกระชับ อ่านง่าย';
  } else if (mode === 'official_note') {
    desc.innerText = 'ตัวเลขสะสมจะตรงตามข้อมูลหลักของอาจารย์ 100% พร้อมแถบแจ้งเตือนว่ายังไม่รวมยอดรอบเช้าวันนี้';
  }
}

/**
 * สลับสถานะ เปิด/ปิด บอต
 */
async function toggleBotStatus(id) {
  Swal.fire({
    position: 'center',
    title: 'กำลังอัปเดตสถานะบอต...',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const res = await window.authFetch(`/api/bots/${encodeURIComponent(id)}/toggle`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      await loadBots();
      await Swal.fire({
        position: 'center',
        icon: 'success',
        title: data.data.enabled ? 'เปิดการแจ้งเตือนแล้ว' : 'ปิดการแจ้งเตือนแล้ว',
        text: `บอตห้อง ${data.data.classroom} ${data.data.enabled ? 'จะส่งข้อความแจ้งเตือนตามเวลาที่กำหนด' : 'หยุดการส่งแจ้งเตือนชั่วคราว'}`,
        confirmButtonColor: '#4F46E5',
        confirmButtonText: 'ตกลง',
        timer: 1800
      });
    } else {
      Swal.fire({ position: 'center', icon: 'error', title: 'อัปเดตไม่สำเร็จ', text: data.message, confirmButtonColor: '#4F46E5' });
    }
  } catch (err) {
    Swal.fire({ position: 'center', icon: 'error', title: 'เกิดข้อผิดพลาด', text: err.message, confirmButtonColor: '#4F46E5' });
  }
}

/**
 * ==========================================================
 * ระบบตั้งค่าบอตโดยรวม (BULK ACTIONS & BULK EDIT MODAL)
 * ==========================================================
 */
function setupBulkActions() {
  const selectAll = document.getElementById('selectAllBots');
  const btnOpenBulk = document.getElementById('btnOpenBulkModal');
  const btnBulkEdit = document.getElementById('btnBulkEditSelected');
  const btnBulkDelete = document.getElementById('btnBulkDeleteSelected');
  const btnClearSelection = document.getElementById('btnBulkClearSelection');
  const btnCloseBulk = document.getElementById('btnCloseBulkModal');
  const btnCancelBulk = document.getElementById('btnCancelBulkModal');
  const bulkBackdrop = document.getElementById('bulkUpdateModal') || document.getElementById('bulkBotModalBackdrop');
  const bulkForm = document.getElementById('bulkUpdateForm') || document.getElementById('bulkBotModalForm');

  // ติ๊กเลือก/ไม่เลือกทั้งหมด
  if (selectAll) {
    selectAll.addEventListener('change', (e) => {
      const isChecked = e.target.checked;
      selectedBotIds.clear();
      if (isChecked) {
        cachedBots.forEach(b => selectedBotIds.add(b.id));
      }
      document.querySelectorAll('.bot-row-check').forEach(cb => {
        cb.checked = isChecked;
      });
      updateBulkToolbar();
    });
  }

  // ยกเลิกการเลือก
  if (btnClearSelection) {
    btnClearSelection.addEventListener('click', () => {
      selectedBotIds.clear();
      document.querySelectorAll('.bot-row-check').forEach(cb => {
        cb.checked = false;
      });
      if (selectAll) {
        selectAll.checked = false;
        selectAll.indeterminate = false;
      }
      updateBulkToolbar();
    });
  }

  // ปุ่มเปิดหน้าต่างตั้งค่าโดยรวม (จากหัวตาราง หรือ แถบ Bulk Toolbar)
  if (btnOpenBulk) {
    btnOpenBulk.addEventListener('click', () => {
      if (cachedBots.length === 0) {
        Swal.fire({ icon: 'info', title: 'ยังไม่มีบอต', text: 'กรุณาเพิ่มบอตอย่างน้อย 1 ตัวก่อนตั้งค่าโดยรวม' });
        return;
      }
      // หากยังไม่ได้เลือก ให้เลือกบอตทั้งหมดให้อัตโนมัติ เพื่อความสะดวก
      if (selectedBotIds.size === 0) {
        cachedBots.forEach(b => selectedBotIds.add(b.id));
        document.querySelectorAll('.bot-row-check').forEach(cb => { cb.checked = true; });
        updateBulkToolbar();
      }
      openBulkModal();
    });
  }

  if (btnBulkEdit) {
    btnBulkEdit.addEventListener('click', openBulkModal);
  }

  // ปุ่มปิดหน้าต่างตั้งค่าโดยรวม
  if (btnCloseBulk) btnCloseBulk.addEventListener('click', closeBulkModal);
  if (btnCancelBulk) btnCancelBulk.addEventListener('click', closeBulkModal);
  if (bulkBackdrop) {
    bulkBackdrop.addEventListener('click', (e) => {
      if (e.target === bulkBackdrop) closeBulkModal();
    });
  }

  // การติ๊กเลือกเปิด/ปิดการแก้ไขแต่ละฟิลด์
  const applyTime = document.getElementById('bulkApplyTime');
  const timeContainer = document.getElementById('bulkTimeContainer');
  if (applyTime && timeContainer) {
    applyTime.addEventListener('change', () => {
      if (applyTime.checked) {
        timeContainer.classList.remove('opacity-50', 'pointer-events-none');
      } else {
        timeContainer.classList.add('opacity-50', 'pointer-events-none');
      }
    });
  }

  const applyAlertType = document.getElementById('bulkApplyAlertType');
  const alertTypeContainer = document.getElementById('bulkAlertTypeContainer');
  if (applyAlertType && alertTypeContainer) {
    applyAlertType.addEventListener('change', () => {
      if (applyAlertType.checked) {
        alertTypeContainer.classList.remove('opacity-50', 'pointer-events-none');
      } else {
        alertTypeContainer.classList.add('opacity-50', 'pointer-events-none');
      }
    });
  }

  const applyCalcMode = document.getElementById('bulkApplyCalcMode');
  const calcModeContainer = document.getElementById('bulkCalcModeContainer');
  if (applyCalcMode && calcModeContainer) {
    applyCalcMode.addEventListener('change', () => {
      if (applyCalcMode.checked) {
        calcModeContainer.classList.remove('opacity-50', 'pointer-events-none');
      } else {
        calcModeContainer.classList.add('opacity-50', 'pointer-events-none');
      }
    });
  }

  const applyStatus = document.getElementById('bulkApplyStatus');
  const statusContainer = document.getElementById('bulkStatusContainer');
  if (applyStatus && statusContainer) {
    applyStatus.addEventListener('change', () => {
      if (applyStatus.checked) {
        statusContainer.classList.remove('opacity-50', 'pointer-events-none');
      } else {
        statusContainer.classList.add('opacity-50', 'pointer-events-none');
      }
    });
  }

  // บันทึกการตั้งค่าโดยรวม (Bulk Update)
  if (bulkForm) {
    bulkForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (selectedBotIds.size === 0) {
        Swal.fire({ position: 'center', icon: 'warning', title: 'ยังไม่ได้เลือกบอต', text: 'กรุณาเลือกบอตอย่างน้อย 1 ตัว' });
        return;
      }

      const updates = {};
      let hasChange = false;

      if (applyTime && applyTime.checked) {
        updates.time = document.getElementById('bulkTimeInput').value;
        hasChange = true;
      }

      if (applyAlertType && applyAlertType.checked) {
        updates.alertType = document.getElementById('bulkAlertTypeInput').value;
        hasChange = true;
      }

      if (applyCalcMode && applyCalcMode.checked) {
        updates.calcMode = document.getElementById('bulkCalcModeInput').value;
        hasChange = true;
      }

      if (applyStatus && applyStatus.checked) {
        const radio = document.querySelector('input[name="bulkStatusRadio"]:checked');
        updates.enabled = radio ? radio.value === 'true' : true;
        hasChange = true;
      }

      if (!hasChange) {
        Swal.fire({
          position: 'center',
          icon: 'warning',
          title: 'ยังไม่ได้เลือกการเปลี่ยนแปลง',
          text: 'กรุณาติ๊กเลือกหัวข้อที่ต้องการเปลี่ยนแปลงอย่างน้อย 1 หัวข้อ (เวลา, รูปแบบรายงาน หรือสถานะ)'
        });
        return;
      }

      Swal.fire({
        position: 'center',
        title: 'กำลังบันทึกการตั้งค่า...',
        text: `กำลังอัปเดตบอตจำนวน ${selectedBotIds.size} ตัว`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      try {
        const res = await window.authFetch('/api/bots/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            botIds: Array.from(selectedBotIds),
            updates
          })
        });
        const result = await res.json();

        if (!result.success) {
          Swal.fire({ position: 'center', icon: 'error', title: 'เกิดข้อผิดพลาด', text: result.message });
          return;
        }

        closeBulkModal();
        await Swal.fire({
          position: 'center',
          icon: 'success',
          title: 'ตั้งค่าโดยรวมสำเร็จ!',
          text: result.message,
          confirmButtonColor: '#4F46E5',
          confirmButtonText: 'ตกลง',
          timer: 2000
        });
        loadBots();
      } catch (err) {
        Swal.fire({ position: 'center', icon: 'error', title: 'เกิดข้อผิดพลาด', text: err.message });
      }
    });
  }

  // ลบบอตที่เลือกพร้อมกัน (Bulk Delete)
  if (btnBulkDelete) {
    btnBulkDelete.addEventListener('click', async () => {
      if (selectedBotIds.size === 0) return;

      const confirm = await Swal.fire({
        position: 'center',
        title: `ยืนยันที่จะลบ ${selectedBotIds.size} รายการ?`,
        text: 'บอตที่เลือกทั้งหมดจะถูกลบออกจากระบบอย่างถาวร ข้อมูลจะไม่สามารถกู้คืนได้',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#EF4444',
        cancelButtonColor: '#64748B',
        confirmButtonText: 'ใช่, ลบทั้งหมดที่เลือก',
        cancelButtonText: 'ยกเลิก'
      });

      if (!confirm.isConfirmed) return;

      Swal.fire({
        position: 'center',
        title: 'กำลังลบ...',
        text: `กำลังลบบอตจำนวน ${selectedBotIds.size} ตัว`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      try {
        const res = await window.authFetch('/api/bots/bulk', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ botIds: Array.from(selectedBotIds) })
        });
        const result = await res.json();

        if (result.success) {
          selectedBotIds.clear();
          await Swal.fire({
            position: 'center',
            icon: 'success',
            title: 'ลบสำเร็จแล้ว',
            text: result.message,
            confirmButtonColor: '#4F46E5',
            confirmButtonText: 'ตกลง',
            timer: 2000
          });
          loadBots();
        } else {
          Swal.fire({ position: 'center', icon: 'error', title: 'ไม่สามารถลบได้', text: result.message });
        }
      } catch (err) {
        Swal.fire({ position: 'center', icon: 'error', title: 'เกิดข้อผิดพลาด', text: err.message });
      }
    });
  }
}

function openBulkModal() {
  const backdrop = document.getElementById('bulkUpdateModal') || document.getElementById('bulkBotModalBackdrop');
  if (!backdrop) return;

  const countEl = document.getElementById('bulkSelectedCount') || document.getElementById('selectedBotsCount');
  const selectedBots = cachedBots.filter(b => selectedBotIds.has(b.id));

  if (countEl) countEl.innerText = selectedBots.length;

  // รีเซ็ต checkboxes
  const applyTime = document.getElementById('bulkApplyTime');
  const applyAlertType = document.getElementById('bulkApplyAlertType');
  const applyCalcMode = document.getElementById('bulkApplyCalcMode');
  const applyStatus = document.getElementById('bulkApplyStatus');
  if (applyTime) { applyTime.checked = false; applyTime.dispatchEvent(new Event('change')); }
  if (applyAlertType) { applyAlertType.checked = false; applyAlertType.dispatchEvent(new Event('change')); }
  if (applyCalcMode) { applyCalcMode.checked = false; applyCalcMode.dispatchEvent(new Event('change')); }
  if (applyStatus) { applyStatus.checked = false; applyStatus.dispatchEvent(new Event('change')); }

  backdrop.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function closeBulkModal() {
  const backdrop = document.getElementById('bulkUpdateModal') || document.getElementById('bulkBotModalBackdrop');
  if (backdrop) backdrop.classList.add('hidden');
}
function setupAlertsCheckButton() {
  const btn = document.getElementById('btnCheckNow') || document.getElementById('btnCheckAlertsNow');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    const confirmation = await Swal.fire({
      title: 'ส่งรายงาน LINE ทันทีหรือไม่',
      text: 'บอตทุกตัวที่เปิดอยู่จะส่งรายงานทันที แม้ยังไม่ถึงเวลาที่ตั้งไว้ รวมถึงบอตที่อยู่นอกตัวกรองปัจจุบัน',
      showCancelButton: true,
      confirmButtonText: 'ส่งรายงานทันที',
      cancelButtonText: 'ยกเลิก',
      focusCancel: true,
      confirmButtonColor: '#092647'
    });
    if (!confirmation.isConfirmed) return;
    Swal.fire({
      title: 'กำลังส่งรายงาน...',
      text: 'กำลังส่งรายงานผ่านบอตที่เปิดอยู่',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });

    try {
      const res = await window.authFetch('/api/bots/check-now', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        Swal.fire({
          icon: 'success',
          title: 'ตรวจสอบเรียบร้อย',
          text: data.message,
          confirmButtonColor: '#10B981'
        });
        loadBots();
      } else {
        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: data.message });
      }
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: err.message });
    }
  });
}

/**
 * ลบบอตแจ้งเตือน (SweetAlert2 Confirm & Loading กลางหน้าจอ)
 */
async function deleteBotItem(id) {
  const result = await Swal.fire({
    position: 'center',
    title: 'ยืนยันที่จะลบ?',
    text: 'คุณต้องการลบบอตแจ้งเตือนนี้หรือไม่? ข้อมูลจะไม่สามารถกู้คืนได้',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#EF4444',
    cancelButtonColor: '#64748B',
    confirmButtonText: 'ใช่, ลบเลย',
    cancelButtonText: 'ยกเลิก',
    customClass: {
      popup: 'rounded-2xl shadow-2xl border border-slate-100',
      title: 'text-slate-800 font-bold text-lg',
      confirmButton: 'rounded-xl px-5 py-2.5 font-semibold text-sm',
      cancelButton: 'rounded-xl px-5 py-2.5 font-semibold text-sm'
    }
  });

  if (!result.isConfirmed) return;

  Swal.fire({
    position: 'center',
    title: 'กำลังลบข้อมูล...',
    text: 'กำลังนำข้อมูลบอตออกจากระบบ',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const res = await window.authFetch(`/api/bots/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      selectedBotIds.delete(id);
      await loadBots();
      await Swal.fire({
        position: 'center',
        icon: 'success',
        title: 'ลบบอตสำเร็จเรียบร้อย',
        text: 'ข้อมูลบอตถูกนำออกจากระบบแล้ว',
        confirmButtonColor: '#4F46E5',
        confirmButtonText: 'ตกลง',
        timer: 1800
      });
    } else {
      Swal.fire({
        position: 'center',
        icon: 'error',
        title: 'ไม่สามารถลบได้',
        text: data.message,
        confirmButtonColor: '#4F46E5',
        confirmButtonText: 'ตกลง'
      });
    }
  } catch (err) {
    Swal.fire({
      position: 'center',
      icon: 'error',
      title: 'เกิดข้อผิดพลาด',
      text: err.message,
      confirmButtonColor: '#4F46E5',
      confirmButtonText: 'ตกลง'
    });
  }
}

/**
 * ทดสอบส่งข้อความแจ้งเตือนเข้ากลุ่ม LINE ทันที (SweetAlert2 Loading & Alert)
 */
async function testSendBotItem(id) {
  Swal.fire({
    title: 'กำลังส่งข้อความ...',
    text: 'กรุณารอสักครู่ ระบบกำลังสร้าง Flex Message และส่งเข้ากลุ่ม LINE',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const res = await window.authFetch(`/api/bots/${encodeURIComponent(id)}/test`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      Swal.fire({
        icon: 'success',
        title: 'ส่งสำเร็จแล้ว!',
        text: data.message,
        confirmButtonColor: '#2563EB',
        confirmButtonText: 'ตกลง'
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'ส่งไม่สำเร็จ',
        text: data.message,
        footer: 'ตรวจสอบว่าดึงบอตเข้ากลุ่ม LINE แล้ว และ Channel Access Token ถูกต้องหรือไม่'
      });
    }
  } catch (err) {
    Swal.fire({
      icon: 'error',
      title: 'เกิดข้อผิดพลาด',
      text: err.message
    });
  }
}

/**
 * ตรวจสอบโควตาข้อความ LINE ของบอต (Quota & Consumption)
 */
async function checkBotQuota(id) {
  Swal.fire({
    title: 'กำลังเช็คโควตา...',
    text: 'กำลังเชื่อมต่อตรวจสอบโควตากับ LINE Messaging API',
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    const res = await window.authFetch(`/api/bots/${encodeURIComponent(id)}/quota`);
    const result = await res.json();

    if (!result.success) {
      Swal.fire({
        icon: 'warning',
        title: 'ไม่สามารถตรวจสอบโควตาได้',
        text: result.message,
        confirmButtonColor: '#2563EB'
      });
      return;
    }

    const q = result.data;
    const isUnlimited = q.type === 'none';
    const pctUsed = clampPct(q.percentUsed);

    Swal.fire({
      title: `<span class="text-base font-bold text-slate-800">โควตาข้อความ LINE (${escapeHtml(q.botName)})</span>`,
      html: `
        <div class="space-y-4 text-left p-2">
          <!-- สรุปตัวเลข -->
          <div class="grid grid-cols-2 gap-3">
            <div class="bg-blue-50 border border-blue-100 p-3 rounded-2xl text-center">
              <div class="text-[11px] text-blue-600 font-medium">โควตารวมเดือนนี้</div>
              <div class="text-xl font-bold text-blue-800 mt-1">${escapeHtml(typeof q.totalLimit === 'number' ? q.totalLimit.toLocaleString() : q.totalLimit)}</div>
              <div class="text-[10px] text-blue-500">ข้อความ / เดือน</div>
            </div>
            <div class="bg-emerald-50 border border-emerald-100 p-3 rounded-2xl text-center">
              <div class="text-[11px] text-emerald-600 font-medium">ส่งไปแล้ว</div>
              <div class="text-xl font-bold text-emerald-700 mt-1">${Number(q.used || 0).toLocaleString()}</div>
              <div class="text-[10px] text-emerald-500">ข้อความ</div>
            </div>
          </div>

          <!-- คงเหลือ -->
          <div class="bg-slate-50 border border-slate-200 p-3 rounded-2xl flex justify-between items-center">
            <div>
              <div class="text-xs text-slate-500 font-medium">โควตาคงเหลือที่ส่งได้:</div>
              <div class="text-xs text-slate-400">สำหรับ Push Message เข้ากลุ่ม</div>
            </div>
            <div class="text-right">
              <div class="text-lg font-bold text-slate-800">${escapeHtml(typeof q.remaining === 'number' ? q.remaining.toLocaleString() : q.remaining)}</div>
              ${!isUnlimited ? `<div class="text-[10px] text-slate-500">ใช้ไปแล้ว ${pctUsed}%</div>` : ''}
            </div>
          </div>

          ${!isUnlimited ? `
            <div class="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div class="bg-blue-600 h-2 rounded-full" style="width: ${pctUsed}%"></div>
            </div>
          ` : ''}

          <div class="text-[11px] text-slate-400 bg-slate-100/60 p-2.5 rounded-xl">
            <strong>หมายเหตุ:</strong> LINE Official Account แพ็กเกจฟรีจะมีโควตา Push Message เริ่มต้นที่ 200 - 500 ข้อความ/เดือน โดยจะรีเซ็ตยอดใหม่ทุกวันที่ 1 ของเดือนครับ
          </div>
        </div>
      `,
      confirmButtonText: 'เข้าใจแล้ว',
      confirmButtonColor: '#2563EB'
    });
  } catch (err) {
    Swal.fire({
      icon: 'error',
      title: 'เกิดข้อผิดพลาดในการตรวจสอบ',
      text: err.message
    });
  }
}

/**
 * ==========================================================
 * ระบบสตรีมสแกนสดเรียลไทม์ (Live Scan Feed)
 * ==========================================================
 */
let livePollingTimer = null;
let isLiveFeedPaused = false;
let previousScanTotal = 0;
let scanRequestId = 0;
let scanPending = false;
let lastScanContent = '';
let lastScanGroup = '';
const liveDesktop = window.matchMedia('(min-width: 768px)');
let liveLayout = null;
let liveRows = [];

// When scans are prepended, only rebuild arrivals and the three "latest" badges.
// If the filter, sort order or any existing details changed, rebuild all rows.
function paintLiveRows(scans, arrivals = new Set()) {
  const desktop = liveDesktop.matches;
  const container = document.getElementById(desktop ? 'liveScanTableBody' : 'liveScanCardsContainer');
  if (!container) return;
  const sameLayout = desktop === liveLayout;
  if (!sameLayout) {
    document.getElementById(desktop ? 'liveScanCardsContainer' : 'liveScanTableBody')?.replaceChildren();
  }
  const old = liveRows;
  liveLayout = desktop;
  liveRows = scans;
  if (!scans.length) {
    container.innerHTML = desktop
      ? '<tr><td colspan="7" class="text-center py-12 text-slate-400">ยังไม่พบข้อมูลการสแกนตามเงื่อนไขที่เลือก</td></tr>'
      : '<div class="text-center py-8 text-slate-400 text-xs bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">ยังไม่พบข้อมูลการสแกนตามเงื่อนไขที่เลือก</div>';
    return;
  }
  const render = desktop ? liveTableRow : liveMobileRow;
  const added = sameLayout && old.length ? scans.findIndex(s => sameScan(s, old[0])) : -1;
  const keep = scans.length - added - 3;
  if (added >= 0 && keep > 0 && old.length >= keep + 3 &&
      scans.slice(added).every((s, i) => sameScan(s, old[i]))) {
    for (let i = 0; i < 3; i++) container.firstElementChild.remove();
    while (container.childElementCount > keep) container.lastElementChild.remove();
    container.insertAdjacentHTML('afterbegin', scans.slice(0, added + 3).map(render).join(''));
    if (desktop && added) {
      let rank = added + 3;
      for (const row of Array.from(container.children).slice(rank)) row.cells[0].textContent = ++rank;
    }
  } else {
    container.innerHTML = scans.map(render).join('');
  }
  for (const index of arrivals) {
    const row = container.children[index];
    row.classList.add('scan-arrival');
    row.addEventListener('animationend', () => row.classList.remove('scan-arrival'), {once:true});
  }
}

function sameScan(a, b) {
  return a.studentId === b.studentId && a.studentName === b.studentName && a.time === b.time &&
    a.classroom === b.classroom && a.teacherName === b.teacherName && a.gradeLevel === b.gradeLevel;
}

function syncLiveLayout() {
  if (liveLayout !== null) paintLiveRows(liveRows);
}
if (liveDesktop.addEventListener) liveDesktop.addEventListener('change', syncLiveLayout);
else liveDesktop.addListener(syncLiveLayout);

async function loadLiveScans(isFirst = false) {
  const requestId = ++scanRequestId;
  scanPending = true;
  try {
    const searchVal = (document.getElementById('liveSearchInput')?.value || '').trim();
    const classVal = (document.getElementById('liveClassFilter')?.value || '').trim();
    const teacherVal = (document.getElementById('liveTeacherFilter')?.value || '').trim();

    const params = new URLSearchParams();
    if (searchVal) params.set('search', searchVal);
    if (classVal) params.set('class', classVal);
    if (teacherVal) params.set('teacher', teacherVal);
    params.set('limit', '250');

    const res = await window.authFetch(`/api/scans/live?${params.toString()}`);
    const result = await res.json();
    if (!result.success) return;

    if (requestId !== scanRequestId || activeView !== 'live') return;
    // Avoid rebuilding up to 250 table rows and mobile cards on unchanged polls.
    const content = JSON.stringify([result.date, result.totalScanned, result.latestTime,
      result.latestStudent, result.teacherStats, result.classroomStats, result.data]);
    const group = JSON.stringify([result.date, searchVal, classVal, teacherVal]);
    if (content === lastScanContent && group === lastScanGroup) return;
    const arrivals = new Set();
    if (!isFirst && !reducedMotion.matches && group === lastScanGroup && result.totalScanned > previousScanTotal) {
      result.data.slice(0, 3).forEach((scan, i) => {
        if (!liveRows.some(old => sameScan(old, scan))) arrivals.add(i);
      });
    }
    lastScanGroup = group;

    // อัปเดตตัวเลขการสแกนสด
    const badge = document.getElementById('liveScanBadge');
    if (badge) badge.innerText = result.totalScanned.toLocaleString();

    const totalEl = document.getElementById('liveTotalCount');
    showMetric(totalEl, result.totalScanned.toLocaleString());

    const timeEl = document.getElementById('liveLatestTime');
    if (timeEl) timeEl.innerText = `${result.latestTime} น.`;

    const studentEl = document.getElementById('liveLatestStudent');
    if (studentEl) studentEl.innerText = `ล่าสุด: ${result.latestStudent || '-'}`;

    const teacherCountEl = document.getElementById('liveTeacherCount');
    if (teacherCountEl) teacherCountEl.innerText = (result.teacherStats || []).length;

    const topTeacherNameEl = document.getElementById('liveTopTeacherName');
    const topTeacherCountEl = document.getElementById('liveTopTeacherCount');
    if (result.teacherStats && result.teacherStats.length > 0) {
      if (topTeacherNameEl) topTeacherNameEl.innerText = result.teacherStats[0].teacherName;
      if (topTeacherCountEl) topTeacherCountEl.innerText = `${result.teacherStats[0].count} คน`;
    }

    const subTitle = document.getElementById('liveScanSubtitle');
    if (subTitle && result.date) {
      subTitle.innerText = `ข้อมูลประจำวันที่ ${result.date}`;
    }

    // แจ้งเตือนเมื่อมียอดคนสแกนเด้งเข้ามาใหม่!
    if (!isFirst && result.totalScanned > previousScanTotal && previousScanTotal > 0) {
      const diff = result.totalScanned - previousScanTotal;
      showNewScanToast(`มีนักเรียนสแกนเข้ามาใหม่ +${diff} คน! (${result.latestStudent})`);
    }
    previousScanTotal = result.totalScanned;


    // เติมตัวเลือก Dropdown อาจารย์ผู้สแกน และห้องเรียน
    populateLiveFilters(result.teacherStats || [], result.classroomStats || {});

    paintLiveRows(result.data, arrivals);
    lastScanContent = content;
  } catch (err) {
    console.error('Error loading live scans:', err);
  } finally {
    if (requestId === scanRequestId) scanPending = false;
  }
}

function liveTableRow(s, idx) {
  const isNew = idx < 3; // รายการ 3 อันดับแรกคือสแกนใหม่ล่าสุด
  const highlightClass = isNew ? 'bg-emerald-50/50 font-medium' : '';
  const newBadge = isNew
    ? '<span class="inline-block ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">สแกนล่าสุด</span>'
    : '';
  const studentIdCell = s.studentId && s.studentId !== '-'
    ? escapeHtml(s.studentId)
    : '<span class="text-slate-300">-</span>';

  return `
    <tr class="hover:bg-slate-50 transition border-b border-slate-100 ${highlightClass}">
      <td class="py-3 px-4 text-center text-xs text-slate-400 font-mono">${idx + 1}</td>
      <td class="py-3 px-4 text-center">
        <span class="inline-flex items-center space-x-1 font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-xs shadow-2xs">
          <svg aria-hidden="true" class="w-3 h-3 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>
          <span>${escapeHtml(s.time)} น.</span>
        </span>
      </td>
      <td class="py-3 px-4">
        <div class="font-bold text-slate-800 text-xs flex items-center">
          <span>${escapeHtml(s.studentName)}</span>
          ${newBadge}
        </div>
        <div class="text-[10px] text-slate-400">สแกนเข้าแถวสำเร็จ</div>
      </td>
      <td class="py-3 px-4">
        <span class="inline-block bg-slate-100 font-bold px-2 py-0.5 rounded text-xs text-slate-700 font-mono border border-slate-200">
          ${escapeHtml(s.classroom)}
        </span>
        <span class="text-slate-400 text-[11px] ml-1">(${escapeHtml(s.gradeLevel)})</span>
      </td>
      <td class="py-3 px-4 font-mono text-xs text-blue-600 font-bold">
        ${studentIdCell}
      </td>
      <td class="py-3 px-4">
        <div class="font-bold text-slate-800 text-xs flex items-center space-x-1">
          <svg aria-hidden="true" class="w-3 h-3 text-indigo-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/></svg>
          <span>${escapeHtml(s.teacherName)}</span>
        </div>
        <div class="text-[10px] text-slate-400">ครูเวรประจำจุดสแกน</div>
      </td>
      <td class="py-3 px-4 text-center">
        <span class="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>สแกนผ่าน</span>
        </span>
      </td>
    </tr>
  `.trim();
}

function liveMobileRow(s, idx) {
  const isNew = idx < 3;
  const borderClass = isNew ? 'border-emerald-300 ring-1 ring-emerald-200/50 bg-emerald-50/20' : 'border-slate-200 bg-white';
  const newBadge = isNew ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">ล่าสุด</span>' : '';

  return `
    <div class="p-3.5 rounded-2xl border ${borderClass} shadow-2xs space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="flex items-center space-x-1.5">
            <span class="font-bold text-slate-800 text-xs truncate">${escapeHtml(s.studentName)}</span>
            ${newBadge}
          </div>
          <div class="flex items-center space-x-1.5 mt-0.5 text-[10px] text-slate-400">
            <span class="font-mono text-blue-600 font-semibold">${s.studentId && s.studentId !== '-' ? escapeHtml(s.studentId) : '-'}</span>
            <span>•</span>
            <span class="bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-medium">${escapeHtml(s.classroom)}</span>
            <span>(${escapeHtml(s.gradeLevel)})</span>
          </div>
        </div>
        <span class="shrink-0 inline-flex items-center space-x-1 font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[11px]">
          <svg aria-hidden="true" class="w-3 h-3 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>
          <span>${escapeHtml(s.time)} น.</span>
        </span>
      </div>

      <div class="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
        <div class="flex items-center space-x-1 text-slate-500 truncate max-w-[200px]">
          <svg aria-hidden="true" class="w-3 h-3 text-indigo-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/></svg>
          <span class="truncate">ผู้สแกน: <strong class="text-slate-700">${escapeHtml(s.teacherName)}</strong></span>
        </div>
        <span class="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>สแกนผ่าน</span>
        </span>
      </div>
    </div>
  `.trim();
}

function showNewScanToast(msg) {
  const toast = document.getElementById('liveNewScanToast');
  const text = document.getElementById('liveNewScanText');
  if (!toast || !text) return;

  text.innerText = msg;
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 4000);
}

function populateLiveFilters(teacherStats, classroomStats) {
  const teacherSelect = document.getElementById('liveTeacherFilter');
  if (teacherSelect && teacherSelect.children.length <= 1 && teacherStats.length > 0) {
    teacherSelect.innerHTML = '<option value="">ทุกอาจารย์ผู้สแกน</option>';
    teacherStats.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.teacherName || '';
      opt.textContent = `${t.teacherName || ''} (${Number(t.count) || 0} คน)`;
      teacherSelect.appendChild(opt);
    });
  }

  const classSelect = document.getElementById('liveClassFilter');
  if (classSelect && classSelect.children.length <= 1 && Object.keys(classroomStats).length > 0) {
    const sortedRooms = Object.keys(classroomStats).sort();
    classSelect.innerHTML = '<option value="">ทุกกลุ่มเรียน/ห้อง</option>';
    sortedRooms.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = `${r} (${Number(classroomStats[r]) || 0} คน)`;
      classSelect.appendChild(opt);
    });
  }
}

function startLivePolling() {
  if (livePollingTimer) clearInterval(livePollingTimer);
  livePollingTimer = setInterval(() => {
    if (!isLiveFeedPaused && !document.hidden && activeView === 'live' && !scanPending) {
      loadLiveScans(false);
    }
  }, 5000);
}

function setupLiveScanControls() {
  const btnToggle = document.getElementById('btnToggleLiveFeed');
  const statusText = document.getElementById('liveFeedStatusText');
  const dot = document.getElementById('liveFeedDot');
  const btnRefresh = document.getElementById('btnRefreshLiveScans');
  const refreshIcon = document.getElementById('liveRefreshIcon');

  const searchInput = document.getElementById('liveSearchInput');
  const classFilter = document.getElementById('liveClassFilter');
  const teacherFilter = document.getElementById('liveTeacherFilter');

  if (btnToggle) {
    btnToggle.addEventListener('click', () => {
      isLiveFeedPaused = !isLiveFeedPaused;
      if (isLiveFeedPaused) {
        statusText.innerText = 'หยุดอัปเดตชั่วคราว';
        dot.className = 'w-2 h-2 rounded-full bg-slate-400';
        btnToggle.classList.remove('text-emerald-700', 'bg-white');
        btnToggle.classList.add('text-slate-500', 'bg-slate-100');
      } else {
        statusText.innerText = 'เปิดอัปเดตสด (ทุก 5 วิ)';
        dot.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
        btnToggle.classList.remove('text-slate-500', 'bg-slate-100');
        btnToggle.classList.add('text-emerald-700', 'bg-white');
        loadLiveScans(false);
      }
    });
  }

  if (btnRefresh) {
    btnRefresh.addEventListener('click', async () => {
      if (refreshIcon) refreshIcon.classList.add('animate-spin');
      try {
        await window.authFetch('/api/scans/refresh', { method: 'POST' });
        await loadLiveScans(true);
      } finally {
        if (refreshIcon) refreshIcon.classList.remove('animate-spin');
      }
    });
  }

  let searchDebounce;
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => loadLiveScans(false), 200);
    });
  }

  if (classFilter) {
    classFilter.addEventListener('change', () => loadLiveScans(false));
  }

  if (teacherFilter) {
    teacherFilter.addEventListener('change', () => loadLiveScans(false));
  }
}


// ============================================================================
// RBAC UI Scoping, Onboarding & Admin User Management
// ============================================================================

function applyRoleUI(profile) {
  if (!profile) return;
  const isAdmin = profile.role === 'admin';
  document.getElementById('viewDashboard').classList.toggle('advisor-view', !isAdmin);
  document.getElementById('teacherCumulative').classList.toggle('hidden', isAdmin);
  document.getElementById('teacherRiskCard').classList.toggle('hidden', isAdmin);
  const rooms = profile.assignedClassrooms || [];

  const roleBadge = document.getElementById('sidebarUserRoleBadge');
  if (roleBadge) {
    roleBadge.textContent = isAdmin
      ? 'ผู้ดูแลระบบ (Admin)'
      : `ที่ปรึกษา: ${rooms.join(', ') || 'ยังไม่เลือกห้อง'}`;
  }

  const adminNav = document.getElementById('sidebarNavAdminUsers');
  const mobileDrawerAdmin = document.getElementById('mobileDrawerNavAdminUsers');
  const mobileDrawerProposal = document.getElementById('mobileDrawerNavProposal');
  const mobileDrawerEmail = document.getElementById('mobileDrawerUserEmail');
  const mobileDrawerRole = document.getElementById('mobileDrawerRoleBadge');

  if (adminNav) adminNav.classList.toggle('hidden', !isAdmin);
  if (mobileDrawerAdmin) mobileDrawerAdmin.classList.toggle('hidden', !isAdmin);
  if (mobileDrawerProposal) mobileDrawerProposal.classList.toggle('hidden', !isAdmin);
  if (mobileDrawerEmail) mobileDrawerEmail.textContent = profile.email || '';
  if (mobileDrawerRole) {
    mobileDrawerRole.textContent = isAdmin
      ? 'ผู้ดูแลระบบ (Admin)'
      : `ที่ปรึกษา: ${rooms.join(', ') || 'ยังไม่เลือกห้อง'}`;
  }

  const sidebarNavToday = document.getElementById('sidebarNavToday');
  const sidebarNavLive = document.getElementById('sidebarNavLive');
  const sidebarNavAbsent = document.getElementById('sidebarNavAbsent');
  const mobileNavToday = document.getElementById('mobileNavToday');
  const mobileNavLive = document.getElementById('mobileNavLive');
  const mobileNavAbsent = document.getElementById('mobileNavAbsent');
  const mobileBottomNavGrid = document.getElementById('mobileBottomNavGrid');

  const btnRefresh = document.getElementById('btnRefresh');
  const btnCheckNow = document.getElementById('btnCheckNow');
  const btnOpenBulkModal = document.getElementById('btnOpenBulkModal');
  const botSelectAllLabel = document.getElementById('botSelectAllLabel');
  const bulkActionBar = document.getElementById('bulkActionBar');
  const botAdminFilterBar = document.getElementById('botAdminFilterBar');
  const botViewSubtitle = document.getElementById('botViewSubtitle');
  const sidebarProposal = document.getElementById('sidebarNavProposal');
  const sidebarDocsLabel = document.getElementById('sidebarDocsLabel');
  const gradeFilter = document.getElementById('gradeFilter');
  const botAdminSection = document.getElementById('botAdminSettingsSection');
  const botTeacherNote = document.getElementById('botTeacherScheduleNote');
  const todayRoomBadge = document.getElementById('todayRoomBadge');

  // Dashboard Role Elements
  const dashBannerBadge = document.getElementById('dashBannerBadge');
  const dashBannerTitle = document.getElementById('dashBannerTitle');
  const dashBannerSubtitle = document.getElementById('dashBannerSubtitle');
  const adminDashBannerActions = document.getElementById('adminDashBannerActions');
  const teacherDashBannerActions = document.getElementById('teacherDashBannerActions');
  const kpiTotalStudentsSub = document.getElementById('kpiTotalStudentsSub');
  const adminGradeBarCard = document.getElementById('adminGradeBarCard');
  const teacherDashboardFocus = document.getElementById('teacherDashboardFocus');
  const adminIntelligenceRow = document.getElementById('adminIntelligenceRow');

  if (!isAdmin) {
    // รวมเมนูมาเข้าแถวสด + ขาดแถว เป็นเมนูเดียวสำหรับครู
    if (sidebarNavToday) sidebarNavToday.classList.remove('hidden');
    if (sidebarNavLive) sidebarNavLive.classList.add('hidden');
    if (sidebarNavAbsent) sidebarNavAbsent.classList.add('hidden');
    if (mobileNavToday) mobileNavToday.classList.remove('hidden');
    if (mobileNavLive) mobileNavLive.classList.add('hidden');
    if (mobileNavAbsent) mobileNavAbsent.classList.add('hidden');
    if (mobileBottomNavGrid) {
      mobileBottomNavGrid.classList.remove('grid-cols-5');
      mobileBottomNavGrid.classList.add('grid-cols-4');
    }

    // ปรับ Dashboard ให้เป็นมุมมองเฉพาะห้องของครูที่ปรึกษา
    const roomLabel = rooms.join(', ') || 'ห้องที่ปรึกษา';
    if (dashBannerBadge) dashBannerBadge.textContent = 'วันนี้ · ห้องที่ปรึกษา';
    if (dashBannerTitle) dashBannerTitle.textContent = roomCaption(roomLabel);
    if (dashBannerSubtitle) dashBannerSubtitle.textContent = '';
    if (adminDashBannerActions) adminDashBannerActions.classList.add('hidden');
    if (teacherDashBannerActions) teacherDashBannerActions.classList.remove('hidden');
    if (kpiTotalStudentsSub) kpiTotalStudentsSub.textContent = `เฉพาะ${roomCaption(roomLabel)}`;
    if (adminGradeBarCard) adminGradeBarCard.classList.add('hidden');
    if (adminIntelligenceRow) adminIntelligenceRow.classList.add('hidden');
    if (teacherDashboardFocus) teacherDashboardFocus.classList.remove('hidden');

    const botGlobalControlCard = document.getElementById('botGlobalControlCard');
    const botAdminHeaderActions = document.getElementById('botAdminHeaderActions');
    const botTeacherScheduleCard = document.getElementById('botTeacherScheduleCard');
    const botDeptAdminSection = document.getElementById('botDeptAdminSection');
    const boundRoomsHeader = document.getElementById('boundRoomsHeader');

    if (btnRefresh) btnRefresh.classList.add('hidden');
    if (btnCheckNow) btnCheckNow.classList.add('hidden');
    if (btnOpenBulkModal) btnOpenBulkModal.classList.add('hidden');
    if (botAdminHeaderActions) botAdminHeaderActions.classList.add('hidden');
    if (botGlobalControlCard) botGlobalControlCard.classList.add('hidden');
    if (botDeptAdminSection) botDeptAdminSection.classList.add('hidden');
    if (boundRoomsHeader) boundRoomsHeader.classList.add('hidden');
    if (botTeacherScheduleCard) botTeacherScheduleCard.classList.remove('hidden');
    if (botSelectAllLabel) botSelectAllLabel.classList.add('hidden');
    if (bulkActionBar) bulkActionBar.classList.add('hidden');
    if (botAdminFilterBar) botAdminFilterBar.classList.add('hidden');
    if (botViewSubtitle) botViewSubtitle.textContent = `รับรายงานเข้าแถวทาง LINE ส่วนตัว เฉพาะห้อง ${roomLabel}`;
    if (sidebarProposal) sidebarProposal.classList.add('hidden');
    if (sidebarDocsLabel) sidebarDocsLabel.classList.add('hidden');

    // ซ่อนตัวกรองระดับชั้นและทางลัดทุกชั้นสำหรับครู
    if (gradeFilter) gradeFilter.classList.add('hidden');
    document.querySelectorAll('.quick-chip[data-filter-type="grade"]').forEach(el => {
      el.classList.add('hidden');
    });

    // หน้าบอทสำหรับครู: แสดงเฉพาะชื่อบอต, ห้องเรียน, Token, Group ID
    if (botAdminSection) botAdminSection.classList.add('hidden');
    if (botTeacherNote) botTeacherNote.classList.remove('hidden');

    if (todayRoomBadge) {
      todayRoomBadge.textContent = roomCaption(roomLabel);
    }

    const topSubtitle = document.getElementById('topBarSubtitle');
    if (topSubtitle) {
      topSubtitle.textContent = `แดชบอร์ดเฉพาะห้องที่ปรึกษา (${roomLabel})`;
    }

    loadTeacherDashboardLists();
  } else {
    const botGlobalControlCard = document.getElementById('botGlobalControlCard');
    const botAdminHeaderActions = document.getElementById('botAdminHeaderActions');
    const botTeacherScheduleCard = document.getElementById('botTeacherScheduleCard');
    const botDeptAdminSection = document.getElementById('botDeptAdminSection');
    const boundRoomsHeader = document.getElementById('boundRoomsHeader');

    if (sidebarNavToday) sidebarNavToday.classList.add('hidden');
    if (sidebarNavLive) sidebarNavLive.classList.remove('hidden');
    if (sidebarNavAbsent) sidebarNavAbsent.classList.remove('hidden');
    if (mobileNavToday) mobileNavToday.classList.add('hidden');
    if (mobileNavLive) mobileNavLive.classList.remove('hidden');
    if (mobileNavAbsent) mobileNavAbsent.classList.remove('hidden');
    if (btnCheckNow) btnCheckNow.classList.remove('hidden');
    if (btnOpenBulkModal) btnOpenBulkModal.classList.remove('hidden');
    if (botAdminHeaderActions) botAdminHeaderActions.classList.remove('hidden');
    if (botGlobalControlCard) botGlobalControlCard.classList.remove('hidden');
    if (botDeptAdminSection) botDeptAdminSection.classList.remove('hidden');
    if (boundRoomsHeader) boundRoomsHeader.classList.remove('hidden');
    if (botTeacherScheduleCard) botTeacherScheduleCard.classList.add('hidden');
    if (botSelectAllLabel) botSelectAllLabel.classList.remove('hidden');
    if (botAdminFilterBar) botAdminFilterBar.classList.remove('hidden');
    if (botViewSubtitle) botViewSubtitle.textContent = 'ส่งรายงานเข้า LINE ส่วนตัวของครูที่ปรึกษาแยกตาม 10 แผนกวิชา (112 ห้อง)';
    if (botAdminSection) botAdminSection.classList.remove('hidden');
    if (botTeacherNote) botTeacherNote.classList.add('hidden');
    if (adminDashBannerActions) adminDashBannerActions.classList.remove('hidden');
    if (teacherDashBannerActions) teacherDashBannerActions.classList.add('hidden');
    if (adminGradeBarCard) adminGradeBarCard.classList.remove('hidden');
    if (adminIntelligenceRow) adminIntelligenceRow.classList.remove('hidden');
    if (teacherDashboardFocus) teacherDashboardFocus.classList.add('hidden');
  }
}

function setupMobileDrawer() {
  const backdrop = document.getElementById('mobileDrawerBackdrop');
  const btnClose = document.getElementById('btnCloseMobileDrawer');
  const btnLogout = document.getElementById('mobileDrawerLogout');

  if (backdrop) backdrop.addEventListener('click', closeMobileDrawer);
  if (btnClose) btnClose.addEventListener('click', closeMobileDrawer);
  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      closeMobileDrawer();
      if (typeof window.logoutUser === 'function') {
        await window.logoutUser();
      } else {
        window.location.href = '/login.html';
      }
    });
  }
}

function openMobileDrawer() {
  const drawer = document.getElementById('mobileDrawer');
  const backdrop = document.getElementById('mobileDrawerBackdrop');
  const panel = document.getElementById('mobileDrawerPanel');
  if (!drawer || !backdrop || !panel) return;

  drawer.classList.remove('hidden');
  requestAnimationFrame(() => {
    backdrop.classList.remove('opacity-0');
    panel.classList.remove('translate-x-full');
  });
}

function closeMobileDrawer() {
  const drawer = document.getElementById('mobileDrawer');
  const backdrop = document.getElementById('mobileDrawerBackdrop');
  const panel = document.getElementById('mobileDrawerPanel');
  if (!drawer || !backdrop || !panel) return;

  backdrop.classList.add('opacity-0');
  panel.classList.add('translate-x-full');
  setTimeout(() => {
    drawer.classList.add('hidden');
  }, 200);
}

async function loadTeacherDashboardLists() {
  if (!currentUserProfile || currentUserProfile.role !== 'teacher') return;
  const riskEl = document.getElementById('teacherRiskStudentsList');
  const goodEl = document.getElementById('teacherGoodStudentsList');
  if (!riskEl && !goodEl) return;

  try {
    const res = await window.authFetch('/api/students?limit=200');
    const json = await res.json();
    if (!json.success) throw new Error('Report unavailable');
    const list = json.data || [];

    if (!list.length) {
      if (riskEl) riskEl.textContent = 'ยังไม่มีข้อมูลนักเรียนสำหรับติดตาม';
      if (goodEl) goodEl.textContent = 'ยังไม่มีข้อมูลนักเรียนสำหรับจัดอันดับ';
      return;
    }

    if (riskEl) {
      const riskStudents = [...list]
        .filter(s => (Number(s.percentage) || 0) < 80)
        .sort((a, b) => (Number(a.percentage) || 0) - (Number(b.percentage) || 0))
        .slice(0, 6);

      if (riskStudents.length === 0) {
        riskEl.innerHTML = `
          <div class="flex flex-col items-center justify-center py-8 text-center text-emerald-600">
            <div class="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center mb-2">
              <i data-lucide="check-circle-2" class="w-5 h-5"></i>
            </div>
            <div class="text-xs font-bold">ไม่มีนักเรียนเสี่ยงตกเกณฑ์</div>
            <div class="text-[11px] text-slate-400 mt-0.5">จากรายการที่โหลดได้</div>
          </div>
        `;
      } else {
        riskEl.innerHTML = riskStudents.map((s, idx) => {
          const pct = clampPct(s.percentage);
          const isDanger = pct < 60;
          const badgeCls = isDanger ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200';
          const barCls = isDanger ? 'bg-rose-500' : 'bg-amber-500';
          return `
            <div class="p-3 rounded-2xl border border-slate-100 bg-slate-50/70 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-bold text-slate-800 text-xs truncate">${idx + 1}. ${escapeHtml(s.name)}</div>
                  <div class="text-[10px] text-slate-500">${s.absent != null ? 'ขาด ' + escapeHtml(s.absent) + ' ครั้ง · ' : ''}เข้าร่วมต่ำกว่า 80%</div>
                  ${s.studentId ? '<button type="button" class="history-link" aria-label="ดูประวัติ ' + escapeHtml(s.name) + '" data-student-history="' + escapeHtml(s.studentId) + '">ดูประวัติ</button>' : ''}
                </div>
                <span class="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold font-mono border ${badgeCls}">${pct}%</span>
              </div>
              <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div class="h-full ${barCls} rounded-full" style="width:${pct}%;"></div>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    if (goodEl) {
      const goodStudents = [...list]
        .filter(s => (Number(s.percentage) || 0) >= 80)
        .sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0))
        .slice(0, 6);

      if (goodStudents.length === 0) {
        goodEl.innerHTML = `
          <div class="flex flex-col items-center justify-center py-8 text-center text-slate-400">
            <div class="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2">
              <i data-lucide="users" class="w-5 h-5 text-slate-400"></i>
            </div>
            <div class="text-xs font-semibold text-slate-600">ยังไม่มีนักเรียนถึงเกณฑ์ 80%</div>
            <div class="text-[11px] text-slate-400 mt-0.5">ติดตามการเข้าแถวอย่างต่อเนื่อง</div>
          </div>
        `;
      } else {
        goodEl.innerHTML = goodStudents.map((s, idx) => {
          const pct = clampPct(s.percentage);
          return `
            <div class="p-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-bold text-slate-800 text-xs truncate">${idx + 1}. ${escapeHtml(s.name)}</div>
                <div class="text-[10px] text-slate-500">รหัส ${escapeHtml(s.studentId || '-')} • เข้า ${escapeHtml(s.attended ?? 0)} ครั้ง</div>
              </div>
              <span class="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-emerald-100 text-emerald-800 border border-emerald-200">${pct}%</span>
            </div>
          `;
        }).join('');
      }
    }

    if (window.lucide) lucide.createIcons();
  } catch (err) {
    if (riskEl) riskEl.textContent = 'โหลดรายชื่อนักเรียนไม่สำเร็จ';
    if (goodEl) goodEl.textContent = 'โหลดรายชื่อนักเรียนไม่สำเร็จ';
    console.error('Error loading teacher dashboard lists:', err);
  }
}

let todayPresentCache = [];
let todayAbsentCache = [];
let todayActiveTab = 'present';

function setupTodayView() {
  const tabPresent = document.getElementById('todayTabPresent');
  const tabAbsent = document.getElementById('todayTabAbsent');
  const searchInput = document.getElementById('todaySearchInput');
  const btnRefresh = document.getElementById('btnTodayRefresh');

  const setTab = (tab) => {
    todayActiveTab = tab;
    for (const kind of ['Present', 'Absent']) {
      const active = tab === kind.toLowerCase();
      for (const prefix of ['todayCard', 'todayTab']) {
        document.getElementById(prefix + kind).setAttribute('aria-pressed', String(active));
      }
    }
    const presentBox = document.getElementById('todayPresentContainer');
    const absentBox = document.getElementById('todayAbsentContainer');
    if (presentBox) presentBox.classList.toggle('hidden', tab !== 'present');
    if (absentBox) absentBox.classList.toggle('hidden', tab !== 'absent');
    if (tabPresent) {
      tabPresent.className = tab === 'present'
        ? 'px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow-xs transition flex items-center justify-center space-x-1.5 cursor-pointer'
        : 'px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 transition flex items-center justify-center space-x-1.5 cursor-pointer';
    }
    if (tabAbsent) {
      tabAbsent.className = tab === 'absent'
        ? 'px-3.5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white shadow-xs transition flex items-center justify-center space-x-1.5 cursor-pointer'
        : 'px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 transition flex items-center justify-center space-x-1.5 cursor-pointer';
    }
    const pBadge = document.getElementById('todayTabPresentNum');
    const aBadge = document.getElementById('todayTabAbsentNum');
    if (pBadge) {
      pBadge.className = tab === 'present'
        ? 'px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-white/25 text-white'
        : 'px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-200 text-slate-700';
    }
    if (aBadge) {
      aBadge.className = tab === 'absent'
        ? 'px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-white/25 text-white'
        : 'px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-200 text-slate-700';
    }
  };

  document.getElementById('todayCardPresent').addEventListener('click', () => setTab('present'));
  document.getElementById('todayCardAbsent').addEventListener('click', () => setTab('absent'));
  setTab(todayActiveTab);
  if (tabPresent) tabPresent.addEventListener('click', () => setTab('present'));
  if (tabAbsent) tabAbsent.addEventListener('click', () => setTab('absent'));
  if (searchInput) {
    searchInput.addEventListener('input', () => renderTodayLists(searchInput.value));
  }
  if (btnRefresh) {
    btnRefresh.addEventListener('click', async () => {
      const icon = document.getElementById('todayRefreshIcon');
      if (icon) icon.classList.add('animate-spin');
      try {
        await loadTodayView(true);
      } finally {
        if (icon) icon.classList.remove('animate-spin');
      }
    });
  }
}

async function loadTodayView() {
  if (!currentUserProfile || currentUserProfile.role !== 'teacher') return;
  try {
    const [liveRes, absentRes] = await Promise.all([
      window.authFetch('/api/scans/live?limit=200'),
      window.authFetch('/api/absent')
    ]);
    const [liveJson, absentJson] = await Promise.all([liveRes.json(), absentRes.json()]);

    todayPresentCache = liveJson.success ? (liveJson.data || []) : [];
    todayAbsentCache = absentJson.success ? (absentJson.data || []) : [];

    const presentCount = todayPresentCache.length;
    const absentCount = todayAbsentCache.length;
    const total = presentCount + absentCount;
    const presentPct = total > 0 ? Math.round((presentCount / total) * 100) : 0;
    const absentPct = total > 0 ? Math.round((absentCount / total) * 100) : 0;

    const elTotal = document.getElementById('todayTotalCount');
    const elPresent = document.getElementById('todayPresentCount');
    const elAbsent = document.getElementById('todayAbsentCount');
    const elPresentPct = document.getElementById('todayPresentPct');
    const elAbsentPct = document.getElementById('todayAbsentPct');
    const elTabP = document.getElementById('todayTabPresentNum');
    const elTabA = document.getElementById('todayTabAbsentNum');
    const elDate = document.getElementById('todayDateText');

    showMetric(elTotal, total.toLocaleString());
    showMetric(elPresent, presentCount.toLocaleString());
    showMetric(elAbsent, absentCount.toLocaleString());
    if (elPresentPct) elPresentPct.textContent = `(${presentPct}%)`;
    if (elAbsentPct) elAbsentPct.textContent = `(${absentPct}%)`;
    if (elTabP) elTabP.textContent = presentCount;
    if (elTabA) elTabA.textContent = absentCount;

    if (elDate) {
      const dateLabel = liveJson.date || absentJson.date;
      const time = new Date().toLocaleTimeString('th-TH', {
        timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit'
      });
      const refreshed = liveJson.success && absentJson.success ? 'อัปเดต ' + time + ' น.' : 'โหลดข้อมูลไม่ครบ';
      elDate.textContent = [dateLabel, refreshed].filter(Boolean).join(' · ');
    }

    const searchInput = document.getElementById('todaySearchInput');
    renderTodayLists(searchInput ? searchInput.value : '');
  } catch (err) {
    console.error('Error loading today view:', err);
  }
}

function renderTodayLists(query = '') {
  const q = String(query || '').trim().toLowerCase();
  const presentBox = document.getElementById('todayPresentContainer');
  const absentBox = document.getElementById('todayAbsentContainer');

  if (presentBox) {
    const filtered = todayPresentCache.filter(s =>
      !q ||
      (s.studentName || '').toLowerCase().includes(q) ||
      (s.studentId || '').toLowerCase().includes(q)
    );
    if (filtered.length === 0) {
      presentBox.innerHTML = `
        <div class="col-span-full flex flex-col items-center justify-center py-10 px-4 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
          <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2.5">
            <i data-lucide="inbox" class="w-6 h-6 stroke-[1.75]"></i>
          </div>
          <div class="text-xs sm:text-sm font-bold text-slate-700">ยังไม่มีรายการมาเข้าแถววันนี้</div>
          <p class="text-[11px] text-slate-400 mt-0.5">เมื่อนักเรียนสแกนเข้าแถว รายชื่อจะปรากฏที่นี่อัตโนมัติ</p>
        </div>
      `;
    } else {
      presentBox.innerHTML = filtered.map((s, idx) => `
        <div class="p-3.5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 to-white hover:shadow-sm transition flex items-center justify-between gap-3">
          <div class="flex items-center space-x-3 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 font-black text-xs flex items-center justify-center shrink-0">
              ${idx + 1}
            </div>
            <div class="min-w-0">
              <div class="font-bold text-slate-800 text-xs sm:text-sm truncate">${escapeHtml(s.studentName)}</div>
              <div class="text-[11px] text-slate-500 mt-0.5 truncate">รหัส ${escapeHtml(s.studentId || '-')} • ครู: ${escapeHtml(s.teacherName || '-')}</div>
            </div>
          </div>
          <span class="shrink-0 inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold font-mono">
            <i data-lucide="clock" class="w-3 h-3"></i>
            <span>${escapeHtml(s.time || 'มาแล้ว')}</span>
          </span>
        </div>
      `).join('');
    }
  }

  if (absentBox) {
    const filtered = todayAbsentCache.filter(s =>
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.studentId || '').toLowerCase().includes(q)
    );
    if (filtered.length === 0) {
      absentBox.innerHTML = `
        <div class="col-span-full flex flex-col items-center justify-center py-10 px-4 text-center bg-emerald-50/70 rounded-2xl border border-emerald-200">
          <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2.5">
            <i data-lucide="check-circle-2" class="w-6 h-6 stroke-[2]"></i>
          </div>
          <div class="text-xs sm:text-sm font-bold text-emerald-800">มาเข้าแถวครบทุกคนแล้ว</div>
          <p class="text-[11px] text-emerald-600/80 mt-0.5">ไม่มีนักเรียนขาดแถวในวันนี้</p>
        </div>
      `;
    } else {
      absentBox.innerHTML = filtered.map((s, idx) => {
        const pct = clampPct(s.percentage);
        return `
          <div class="p-3.5 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/50 to-white hover:shadow-sm transition flex items-center justify-between gap-3">
            <div class="flex items-center space-x-3 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 font-black text-xs flex items-center justify-center shrink-0">
                ${idx + 1}
              </div>
              <div class="min-w-0">
                <div class="font-bold text-slate-800 text-xs sm:text-sm truncate">${escapeHtml(s.name)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5 truncate">รหัส ${escapeHtml(s.studentId || '-')} • สะสม <span class="font-semibold text-slate-700">${pct}%</span></div>
              </div>
            </div>
            <span class="shrink-0 inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
              <i data-lucide="user-x" class="w-3 h-3"></i>
              <span>ขาดแถว</span>
            </span>
          </div>
        `;
      }).join('');
    }
  }

  if (window.lucide) lucide.createIcons();
}

async function runOnboardingFlow() {
  const modal = document.getElementById('onboardingModal');
  const grid = document.getElementById('onboardingRoomsGrid');
  const searchInput = document.getElementById('onboardingSearchRoom');
  const previewEl = document.getElementById('onboardingSelectedPreview');
  const confirmBtn = document.getElementById('btnConfirmOnboarding');
  const logoutBtn = document.getElementById('btnOnboardingLogout');

  if (!modal || !grid || !confirmBtn) return true;

  if (logoutBtn) {
    logoutBtn.onclick = () => {
      if (typeof window.logoutUser === 'function') window.logoutUser();
    };
  }

  modal.classList.remove('hidden');

  let roomOptions = [...DEFAULT_CLASSROOMS];
  try {
    const res = await window.authFetch('/api/me/classroom-options');
    const json = await res.json();
    if (json.success && Array.isArray(json.data) && json.data.length > 0) {
      roomOptions = json.data;
    }
  } catch {
    // Fallback to DEFAULT_CLASSROOMS
  }

  const selectedRooms = new Set();

  const renderGrid = (query = '') => {
    const q = query.trim().toLowerCase();
    const filtered = roomOptions.filter(r =>
      !q || (r.classroom || '').toLowerCase().includes(q) || (r.gradeLevel || '').toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      grid.innerHTML = '<div class="col-span-full text-center py-6 text-xs text-slate-400">ไม่พบห้องเรียนที่ค้นหา</div>';
      return;
    }

    grid.innerHTML = filtered.map(r => {
      const checked = selectedRooms.has(r.classroom);
      const safeRoom = escapeHtml(r.classroom);
      const safeGrade = escapeHtml(r.gradeLevel || '');
      return `
        <label class="flex items-center space-x-2 p-2.5 rounded-xl border ${checked ? 'bg-blue-50 border-blue-400 text-blue-800' : 'bg-white border-slate-200 text-slate-700'} cursor-pointer text-xs font-semibold hover:border-blue-300 transition">
          <input type="checkbox" class="onboarding-room-cb rounded text-blue-600" value="${safeRoom}" ${checked ? 'checked' : ''}>
          <span class="truncate">${safeRoom}</span>
          <span class="text-[10px] text-slate-400 ml-auto">${safeGrade}</span>
        </label>
      `;
    }).join('');
  };

  const updatePreview = () => {
    if (previewEl) {
      previewEl.textContent = selectedRooms.size > 0 ? Array.from(selectedRooms).join(', ') : 'ยังไม่ได้เลือก';
    }
  };

  grid.addEventListener('change', (e) => {
    const cb = e.target.closest('.onboarding-room-cb');
    if (!cb) return;
    if (cb.checked) selectedRooms.add(cb.value);
    else selectedRooms.delete(cb.value);
    updatePreview();
    renderGrid(searchInput ? searchInput.value : '');
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => renderGrid(searchInput.value));
  }

  renderGrid('');
  updatePreview();

  return new Promise((resolve) => {
    confirmBtn.onclick = async () => {
      if (selectedRooms.size === 0) {
        Swal.fire({ position: 'center', icon: 'warning', title: 'กรุณาเลือกห้องที่ปรึกษา', text: 'กรุณาเลือกอย่างน้อย 1 ห้องก่อนเข้าใช้งาน' });
        return;
      }

      const ask = await Swal.fire({
        position: 'center',
        icon: 'question',
        title: 'ยืนยันห้องที่ปรึกษา?',
        text: `คุณเลือกห้อง: ${Array.from(selectedRooms).join(', ')} (เมื่อยืนยันแล้วจะล็อกสิทธิ์เฉพาะห้องนี้)`,
        showCancelButton: true,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ตรวจสอบอีกครั้ง',
        confirmButtonColor: '#2563eb'
      });

      if (!ask.isConfirmed) return;

      confirmBtn.disabled = true;
      try {
        const res = await window.authFetch('/api/me/classrooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ classrooms: Array.from(selectedRooms) })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'ไม่สามารถบันทึกห้องที่ปรึกษาได้');
        }
        currentUserProfile = data.data;
        modal.classList.add('hidden');
        resolve(true);
      } catch (err) {
        Swal.fire({ position: 'center', icon: 'error', title: 'บันทึกไม่สำเร็จ', text: err.message });
        confirmBtn.disabled = false;
      }
    };
  });
}

let editUserSelectedRooms = new Set();

function renderEditUserRoomsGrid(query = '') {
  const grid = document.getElementById('editUserRoomsGrid');
  const preview = document.getElementById('editUserRoomsPreview');
  if (preview) {
    preview.textContent = editUserSelectedRooms.size > 0
      ? Array.from(editUserSelectedRooms).join(', ')
      : 'ยังไม่ได้เลือก (ให้ครูเลือกเองตอนเข้าสู่ระบบ)';
  }
  if (!grid) return;

  const list = (allClassesList && allClassesList.length > 0) ? allClassesList : DEFAULT_CLASSROOMS;
  const q = String(query || '').trim().toLowerCase();
  const filtered = list.filter(r =>
    !q || (r.classroom || '').toLowerCase().includes(q) || (r.gradeLevel || '').toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    grid.innerHTML = '<div class="col-span-full text-center py-4 text-xs text-slate-400">ไม่พบห้องเรียนที่ค้นหา</div>';
    return;
  }

  grid.innerHTML = filtered.map(r => {
    const checked = editUserSelectedRooms.has(r.classroom);
    const safeRoom = escapeHtml(r.classroom);
    return `
      <label class="flex items-center space-x-2 p-2 rounded-xl border ${checked ? 'bg-blue-50 border-blue-400 text-blue-800' : 'bg-white border-slate-200 text-slate-700'} cursor-pointer text-xs font-semibold hover:border-blue-300 transition">
        <input type="checkbox" class="edit-user-room-cb rounded text-blue-600" value="${safeRoom}" ${checked ? 'checked' : ''}>
        <span class="truncate">${safeRoom}</span>
      </label>
    `;
  }).join('');
}

function toggleCardTokenVisibility(botId, btn) {
  const bot = cachedBots.find(b => b.id === botId);
  const textEl = document.querySelector(`.bot-token-text[data-bot-id="${CSS.escape(botId)}"]`);
  if (!bot || !bot.channelAccessToken || !textEl) return;

  const isRevealed = textEl.dataset.revealed === 'true';
  const rawToken = String(bot.channelAccessToken || '').trim();
  const maskedToken = rawToken.length > 14
    ? `${rawToken.slice(0, 8)}••••••••${rawToken.slice(-6)}`
    : '••••••••••••';

  if (isRevealed) {
    textEl.textContent = maskedToken;
    textEl.dataset.revealed = 'false';
    textEl.classList.remove('break-all', 'whitespace-normal');
    textEl.classList.add('truncate', 'max-w-[140px]');
    if (btn) btn.innerHTML = '<i data-lucide="eye" class="w-3 h-3"></i>';
  } else {
    textEl.textContent = rawToken;
    textEl.dataset.revealed = 'true';
    textEl.classList.remove('truncate', 'max-w-[140px]');
    textEl.classList.add('break-all', 'whitespace-normal');
    if (btn) btn.innerHTML = '<i data-lucide="eye-off" class="w-3 h-3"></i>';
  }
  if (window.lucide) lucide.createIcons();
}

async function copyCardToken(botId) {
  const bot = cachedBots.find(b => b.id === botId);
  if (!bot || !bot.channelAccessToken) return;
  try {
    await navigator.clipboard.writeText(bot.channelAccessToken);
    Toast.fire({ icon: 'success', title: 'คัดลอก Channel Access Token แล้ว', timer: 1500 });
  } catch {
    Toast.fire({ icon: 'error', title: 'ไม่สามารถคัดลอกอัตโนมัติได้' });
  }
}

function setupAdminUsersView() {
  const addModal = document.getElementById('adminAddUserModal');
  const btnOpenAdd = document.getElementById('btnOpenAddUserModal');
  const btnCloseAdd = document.getElementById('btnCloseAddUserModal');
  const btnCancelAdd = document.getElementById('btnCancelAddUserModal');
  const addForm = document.getElementById('adminAddUsersForm');
  const container = document.getElementById('adminUsersContainer');
  const editModal = document.getElementById('adminEditUserModal');
  const editForm = document.getElementById('adminEditUserForm');
  const btnCloseEdit = document.getElementById('btnCloseEditUserModal');
  const btnCancelEdit = document.getElementById('btnCancelEditUserModal');
  const editRoomsSearch = document.getElementById('editUserRoomsSearch');
  const editRoomsGrid = document.getElementById('editUserRoomsGrid');
  const btnClearRooms = document.getElementById('btnClearEditUserRooms');
  const btnToggleEditPwd = document.getElementById('btnToggleEditUserPassword');

  if (btnOpenAdd && addModal) {
    btnOpenAdd.addEventListener('click', () => {
      if (addForm) addForm.reset();
      addModal.classList.remove('hidden');
      if (window.lucide) lucide.createIcons();
    });
  }
  if (btnCloseAdd && addModal) btnCloseAdd.addEventListener('click', () => addModal.classList.add('hidden'));
  if (btnCancelAdd && addModal) btnCancelAdd.addEventListener('click', () => addModal.classList.add('hidden'));

  if (btnToggleEditPwd) {
    btnToggleEditPwd.addEventListener('click', () => {
      const pwdInput = document.getElementById('editUserNewPassword');
      const eyeIcon = document.getElementById('editUserPasswordEyeIcon');
      if (!pwdInput) return;
      const show = pwdInput.type === 'password';
      pwdInput.type = show ? 'text' : 'password';
      if (eyeIcon) {
        eyeIcon.setAttribute('data-lucide', show ? 'eye-off' : 'eye');
        if (window.lucide) lucide.createIcons();
      }
    });
  }

  if (btnCloseEdit && editModal) btnCloseEdit.addEventListener('click', () => editModal.classList.add('hidden'));
  if (btnCancelEdit && editModal) btnCancelEdit.addEventListener('click', () => editModal.classList.add('hidden'));

  if (editRoomsSearch) {
    editRoomsSearch.addEventListener('input', () => renderEditUserRoomsGrid(editRoomsSearch.value));
  }
  if (editRoomsGrid) {
    editRoomsGrid.addEventListener('change', (e) => {
      const cb = e.target.closest('.edit-user-room-cb');
      if (!cb) return;
      if (cb.checked) editUserSelectedRooms.add(cb.value);
      else editUserSelectedRooms.delete(cb.value);
      renderEditUserRoomsGrid(editRoomsSearch ? editRoomsSearch.value : '');
    });
  }
  if (btnClearRooms) {
    btnClearRooms.addEventListener('click', () => {
      editUserSelectedRooms.clear();
      renderEditUserRoomsGrid(editRoomsSearch ? editRoomsSearch.value : '');
    });
  }

  if (addForm) {
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emails = document.getElementById('adminAddEmails')?.value.trim() || '';
      const fullName = document.getElementById('adminAddFullName')?.value.trim() || '';
      const role = document.getElementById('adminAddRole')?.value || 'teacher';

      if (!emails) return;

      try {
        const res = await window.authFetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emails, fullName, role })
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || 'เพิ่มผู้ใช้งานไม่สำเร็จ');

        addForm.reset();
        if (addModal) addModal.classList.add('hidden');
        await loadAdminUsers();
        Toast.fire({ icon: 'success', title: 'เพิ่มสิทธิ์อีเมลสำเร็จ', text: data.message });
      } catch (err) {
        Swal.fire({ position: 'center', icon: 'error', title: 'เกิดข้อผิดพลาด', text: err.message });
      }
    });
  }

  if (container) {
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-user-action]');
      if (!btn) return;
      const action = btn.dataset.userAction;
      const email = btn.dataset.userEmail;
      if (!email) return;

      if (action === 'edit-user') {
        openEditUserModal(email);
      } else if (action === 'delete-user') {
        deleteAdminUser(email);
      }
    });
  }

  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('editUserEmailInput')?.value || '';
      const newEmail = document.getElementById('editUserNewEmail')?.value.trim() || '';
      const newPassword = document.getElementById('editUserNewPassword')?.value || '';
      const role = document.getElementById('editUserRole')?.value || 'teacher';
      const status = document.getElementById('editUserStatus')?.value || 'active';
      const fullName = document.getElementById('editUserFullName')?.value.trim() || '';
      const assignedClassrooms = Array.from(editUserSelectedRooms);

      try {
        const res = await window.authFetch(`/api/admin/users/${encodeURIComponent(email)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newEmail, newPassword, role, status, fullName, assignedClassrooms })
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || 'อัปเดตไม่สำเร็จ');
        if (editModal) editModal.classList.add('hidden');
        await loadAdminUsers();
        Toast.fire({ icon: 'success', title: 'อัปเดตข้อมูลผู้ใช้งานเรียบร้อย' });
      } catch (err) {
        Swal.fire({ position: 'center', icon: 'error', title: 'บันทึกไม่สำเร็จ', text: err.message });
      }
    });
  }
}

async function loadAdminUsers() {
  if (currentUserProfile?.role !== 'admin') return;
  const container = document.getElementById('adminUsersContainer');
  const countEl = document.getElementById('adminUsersCount');
  if (!container) return;

  try {
    const res = await window.authFetch('/api/admin/users');
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'โหลดรายชื่อไม่สำเร็จ');

    adminUsersCache = json.data || [];
    if (countEl) countEl.textContent = adminUsersCache.length;

    if (adminUsersCache.length === 0) {
      container.innerHTML = '<div class="col-span-full text-center py-10 text-xs text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200">ยังไม่มีรายชื่อผู้ใช้งาน</div>';
      return;
    }

    container.innerHTML = adminUsersCache.map(u => {
      const safeEmail = escapeHtml(u.email);
      const safeName = escapeHtml(u.fullName || 'ยังไม่ระบุชื่อ');
      const roleBadge = u.role === 'admin'
        ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">Admin</span>'
        : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">ครูที่ปรึกษา</span>';

      let statusBadge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">รอลงทะเบียน</span>';
      if (u.status === 'active') {
        statusBadge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">ใช้งานอยู่</span>';
      } else if (u.status === 'suspended') {
        statusBadge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">ระงับสิทธิ์</span>';
      }

      const roomsText = u.role === 'admin'
        ? 'เข้าถึงได้ทั้งหมด (112 ห้อง)'
        : (u.assignedClassrooms && u.assignedClassrooms.length > 0 ? u.assignedClassrooms.join(', ') : 'ยังไม่เลือกห้อง');

      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="font-bold text-slate-800 text-xs sm:text-sm truncate">${safeName}</div>
              <div class="text-[11px] text-slate-500 font-mono truncate">${safeEmail}</div>
            </div>
            <div class="flex items-center space-x-1 shrink-0">${roleBadge}${statusBadge}</div>
          </div>
          <div class="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span class="text-slate-400">ห้องที่ปรึกษา:</span>
            <span class="font-semibold text-slate-700">${escapeHtml(roomsText)}</span>
          </div>
          <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" data-user-action="edit-user" data-user-email="${safeEmail}" class="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl inline-flex items-center space-x-1.5 cursor-pointer transition active:scale-95">
              <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
              <span>แก้ไขสิทธิ์ / ห้อง</span>
            </button>
            <button type="button" data-user-action="delete-user" data-user-email="${safeEmail}" class="px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl inline-flex items-center space-x-1.5 cursor-pointer transition active:scale-95">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              <span>ลบ</span>
            </button>
          </div>
        </div>
      `;
    }).join('');
    if (window.lucide) lucide.createIcons();
  } catch (err) {
    container.innerHTML = `<div class="col-span-full text-center py-8 text-xs text-rose-500">${escapeHtml(err.message)}</div>`;
  }
}

function openEditUserModal(email) {
  const user = adminUsersCache.find(u => u.email === email);
  if (!user) return;

  const modal = document.getElementById('adminEditUserModal');
  if (!modal) return;

  document.getElementById('editUserEmailLabel').textContent = user.email;
  document.getElementById('editUserEmailInput').value = user.email;
  const newEmailEl = document.getElementById('editUserNewEmail');
  if (newEmailEl) newEmailEl.value = user.email;
  const newPwdEl = document.getElementById('editUserNewPassword');
  if (newPwdEl) {
    newPwdEl.value = '';
    newPwdEl.type = 'password';
  }
  document.getElementById('editUserRole').value = user.role || 'teacher';
  document.getElementById('editUserStatus').value = user.status || 'active';
  document.getElementById('editUserFullName').value = user.fullName || '';

  editUserSelectedRooms = new Set(user.assignedClassrooms || []);
  const searchEl = document.getElementById('editUserRoomsSearch');
  if (searchEl) searchEl.value = '';
  renderEditUserRoomsGrid('');

  modal.classList.remove('hidden');
}

async function deleteAdminUser(email) {
  const ask = await Swal.fire({
    position: 'center',
    icon: 'warning',
    title: 'ยืนยันการลบผู้ใช้งาน?',
    text: `ต้องการลบสิทธิ์อีเมล ${email} ออกจากระบบหรือไม่`,
    showCancelButton: true,
    confirmButtonText: 'ลบสิทธิ์',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#e11d48'
  });
  if (!ask.isConfirmed) return;

  try {
    const res = await window.authFetch(`/api/admin/users/${encodeURIComponent(email)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message || 'ลบไม่สำเร็จ');
    await loadAdminUsers();
    Toast.fire({ icon: 'success', title: 'ลบบัญชีผู้ใช้งานแล้ว' });
  } catch (err) {
    Swal.fire({ position: 'center', icon: 'error', title: 'ลบไม่สำเร็จ', text: err.message });
  }
}
