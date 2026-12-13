document.addEventListener('DOMContentLoaded', async () => {
  if (window.lucide) window.lucide.createIcons();
  if (typeof window.checkAuth === 'function') {
    await window.checkAuth(false);
  }
  setupLoginEventListeners();
});

let otpTimerInterval = null;
let otpRemainingSeconds = 0;
let pendingRegistration = { email: '', fullName: '' };

function stopOtpTimer() {
  if (otpTimerInterval) {
    clearInterval(otpTimerInterval);
    otpTimerInterval = null;
  }
}

function startOtpTimer(seconds = 300) {
  stopOtpTimer();
  otpRemainingSeconds = Math.max(0, parseInt(seconds, 10) || 300);

  const countdownEl = document.getElementById('otpCountdown');
  const expiredEl = document.getElementById('otpExpiredNotice');
  const btnVerify = document.getElementById('btnVerifyOtp');

  const updateDisplay = () => {
    const mins = String(Math.floor(otpRemainingSeconds / 60)).padStart(2, '0');
    const secs = String(otpRemainingSeconds % 60).padStart(2, '0');
    if (countdownEl) countdownEl.textContent = `${mins}:${secs}`;

    if (otpRemainingSeconds <= 0) {
      stopOtpTimer();
      if (expiredEl) expiredEl.classList.remove('hidden');
      if (btnVerify) {
        btnVerify.disabled = true;
        btnVerify.classList.add('opacity-50', 'cursor-not-allowed');
      }
    } else {
      if (expiredEl) expiredEl.classList.add('hidden');
      if (btnVerify) {
        btnVerify.disabled = false;
        btnVerify.classList.remove('opacity-50', 'cursor-not-allowed');
      }
    }
  };

  updateDisplay();
  otpTimerInterval = setInterval(() => {
    otpRemainingSeconds = Math.max(0, otpRemainingSeconds - 1);
    updateDisplay();
  }, 1000);
}

function switchAuthTab(mode) {
  const authForm = document.getElementById('authForm');
  const registerForm = document.getElementById('registerForm');
  const otpForm = document.getElementById('otpForm');
  const tabLogin = document.getElementById('tabBtnLogin');
  const tabRegister = document.getElementById('tabBtnRegister');
  const titleEl = document.getElementById('authCardTitle');
  const subEl = document.getElementById('authCardSubtitle');

  if (authForm) authForm.classList.toggle('hidden', mode !== 'login');
  if (registerForm) registerForm.classList.toggle('hidden', mode !== 'register');
  if (otpForm) otpForm.classList.toggle('hidden', mode !== 'otp');

  const isLogin = mode === 'login';
  if (tabLogin) {
    tabLogin.className = isLogin
      ? 'py-2 px-3 rounded-lg text-xs font-bold bg-blue-600 text-white shadow transition cursor-pointer'
      : 'py-2 px-3 rounded-lg text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer';
  }
  if (tabRegister) {
    tabRegister.className = !isLogin
      ? 'py-2 px-3 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow transition cursor-pointer'
      : 'py-2 px-3 rounded-lg text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer';
  }

  if (titleEl && subEl) {
    if (mode === 'login') {
      titleEl.textContent = 'เข้าสู่ระบบอาจารย์';
      subEl.textContent = 'สำหรับครูที่ปรึกษาและเจ้าหน้าที่ผู้ดูแลระบบ';
    } else if (mode === 'register') {
      titleEl.textContent = 'ลงทะเบียนอาจารย์ใหม่';
      subEl.textContent = 'ตรวจสอบสิทธิ์อีเมลและยืนยันตัวตนด้วย OTP';
    } else {
      titleEl.textContent = 'ยืนยันรหัส OTP ทางอีเมล';
      subEl.textContent = 'กรอกรหัส 6 หลักภายใน 5 นาทีเพื่อเปิดใช้งานบัญชี';
    }
  }
}

function setupLoginEventListeners() {
  const authForm = document.getElementById('authForm');
  const registerForm = document.getElementById('registerForm');
  const otpForm = document.getElementById('otpForm');
  const tabLogin = document.getElementById('tabBtnLogin');
  const tabRegister = document.getElementById('tabBtnRegister');
  const btnTogglePassword = document.getElementById('btnTogglePassword');
  const inputPassword = document.getElementById('inputPassword');
  const btnSubmit = document.getElementById('btnSubmit');
  const btnSubmitText = document.getElementById('btnSubmitText');
  const btnForgotPass = document.getElementById('btnForgotPass');
  const btnContactAdmin = document.getElementById('btnContactAdmin');
  const btnBackToRegister = document.getElementById('btnBackToRegister');
  const btnResendOtp = document.getElementById('btnResendOtp');
  const inputEmail = document.getElementById('inputEmail');
  const btnToggleRegPassword = document.getElementById('btnToggleRegPassword');
  const regPassword = document.getElementById('regPassword');

  // ป้องกัน Browser Autofill มากรอกเองตอนเปิดหน้าเว็บ
  [inputEmail, inputPassword].forEach(el => {
    if (!el) return;
    el.value = '';
    el.addEventListener('focus', () => el.removeAttribute('readonly'), { once: true });
    el.addEventListener('click', () => el.removeAttribute('readonly'), { once: true });
  });
  setTimeout(() => {
    if (inputEmail && document.activeElement !== inputEmail) inputEmail.value = '';
    if (inputPassword && document.activeElement !== inputPassword) inputPassword.value = '';
  }, 120);

  if (btnToggleRegPassword && regPassword) {
    btnToggleRegPassword.addEventListener('click', () => {
      const isPass = regPassword.getAttribute('type') === 'password';
      regPassword.setAttribute('type', isPass ? 'text' : 'password');
      const regEye = document.getElementById('regEyeIcon');
      if (regEye) {
        regEye.setAttribute('data-lucide', isPass ? 'eye-off' : 'eye');
        if (window.lucide) lucide.createIcons();
      }
    });
  }

  if (tabLogin) tabLogin.addEventListener('click', () => { stopOtpTimer(); switchAuthTab('login'); });
  if (tabRegister) tabRegister.addEventListener('click', () => { stopOtpTimer(); switchAuthTab('register'); });
  if (btnBackToRegister) btnBackToRegister.addEventListener('click', () => { stopOtpTimer(); switchAuthTab('register'); });

  if (btnTogglePassword && inputPassword) {
    btnTogglePassword.addEventListener('click', () => {
      const isPass = inputPassword.getAttribute('type') === 'password';
      inputPassword.setAttribute('type', isPass ? 'text' : 'password');
      const eyeIcon = document.getElementById('eyeIcon');
      if (eyeIcon) {
        eyeIcon.setAttribute('data-lucide', isPass ? 'eye-off' : 'eye');
        if (window.lucide) window.lucide.createIcons();
      }
    });
  }

  if (btnForgotPass) {
    btnForgotPass.addEventListener('click', () => {
      Swal.fire({
        position: 'center',
        icon: 'info',
        title: 'แจ้งรีเซ็ตรหัสผ่าน',
        text: 'กรุณาติดต่อเจ้าหน้าที่งานกิจกรรมนักเรียนนักศึกษา หรือผู้ดูแลระบบวิทยาลัย เพื่อขอรับการรีเซ็ตรหัสผ่านใหม่',
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'รับทราบ'
      });
    });
  }

  if (btnContactAdmin) {
    btnContactAdmin.addEventListener('click', () => {
      Swal.fire({
        position: 'center',
        icon: 'question',
        title: 'ติดต่อผู้ดูแลระบบ',
        html: `
          <div class="text-left text-xs sm:text-sm text-slate-600 space-y-2 p-1">
            <p><strong>หน่วยงาน:</strong> งานกิจกรรมนักเรียน นักศึกษา</p>
            <p><strong>สถานที่:</strong> ตึกอำนวยการ วิทยาลัยเทคนิคปัตตานี</p>
            <p><strong>สำหรับ:</strong> ขอเพิ่มสิทธิ์อาจารย์ที่ปรึกษา หรือรับบัญชีเข้าใช้งานระบบ</p>
          </div>
        `,
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'ตกลง'
      });
    });
  }

  // Login submit
  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('inputEmail').value.trim();
      const password = inputPassword.value;

      if (!email || !password) {
        Swal.fire({
          position: 'center',
          icon: 'warning',
          title: 'กรุณากรอกข้อมูล',
          text: 'กรุณากรอกทั้งอีเมลและรหัสผ่านเพื่อเข้าสู่ระบบ',
          confirmButtonColor: '#2563eb'
        });
        return;
      }

      btnSubmit.disabled = true;
      btnSubmit.classList.add('opacity-75', 'cursor-not-allowed');
      btnSubmitText.textContent = 'กำลังตรวจสอบสิทธิ์...';

      Swal.fire({
        position: 'center',
        title: 'กำลังเข้าสู่ระบบ...',
        text: 'ระบบกำลังตรวจสอบสิทธิ์อาจารย์ กรุณารอสักครู่',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      try {
        await window.loginUser(email, password);
        await Swal.fire({
          position: 'center',
          icon: 'success',
          title: 'เข้าสู่ระบบสำเร็จ!',
          text: 'ยินดีต้อนรับเข้าสู่ระบบ LineTrack PTC',
          confirmButtonColor: '#2563eb',
          timer: 450,
          showConfirmButton: false
        });
        window.location.href = '/';
      } catch (err) {
        let msg = err && err.message ? err.message : 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ';
        if (msg.includes('Invalid login credentials')) {
          msg = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
        } else if (msg.includes('Email not confirmed')) {
          msg = 'อีเมลนี้ยังไม่ได้ยืนยันรหัส OTP กรุณาลงทะเบียนใหม่เพื่อรับรหัส OTP';
        }

        Swal.fire({
          position: 'center',
          icon: 'error',
          title: 'เข้าสู่ระบบไม่สำเร็จ',
          text: msg,
          confirmButtonColor: '#2563eb',
          confirmButtonText: 'ลองใหม่อีกครั้ง'
        });
        btnSubmit.disabled = false;
        btnSubmit.classList.remove('opacity-75', 'cursor-not-allowed');
        btnSubmitText.textContent = 'เข้าสู่ระบบอาจารย์';
      }
    });
  }

  // Register submit
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('regEmail')?.value.trim().toLowerCase() || '';
      const password = document.getElementById('regPassword')?.value || '';
      const confirmPassword = document.getElementById('regConfirmPassword')?.value || '';

      if (password.length < 6) {
        Swal.fire({ position: 'center', icon: 'warning', title: 'รหัสผ่านสั้นเกินไป', text: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
        return;
      }
      if (password !== confirmPassword) {
        Swal.fire({ position: 'center', icon: 'warning', title: 'รหัสผ่านไม่ตรงกัน', text: 'กรุณากรอกรหัสผ่านและยืนยันรหัสผ่านให้ตรงกัน' });
        return;
      }

      Swal.fire({
        position: 'center',
        title: 'กำลังตรวจสอบสิทธิ์อีเมล...',
        text: 'กรุณารอสักครู่ ระบบกำลังตรวจสอบรายชื่อและส่ง OTP',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ email, password, confirmPassword })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'ลงทะเบียนไม่สำเร็จ');
        }

        pendingRegistration = { email, fullName: '' };

        if (!data.otpRequired && data.session?.access_token) {
          sessionStorage.setItem('lt_synced_at', String(Date.now()));
          if (typeof window.setSupabaseClientSession === 'function') {
            await window.setSupabaseClientSession(data.session.access_token, data.session.refresh_token);
          }
          await Swal.fire({
            position: 'center',
            icon: 'success',
            title: 'ลงทะเบียนสำเร็จ!',
            text: 'กำลังพาไปเลือกห้องที่ปรึกษา...',
            timer: 500,
            showConfirmButton: false
          });
          window.location.href = '/';
          return;
        }

        Swal.close();
        const targetEl = document.getElementById('otpTargetEmail');
        if (targetEl) targetEl.textContent = email;
        const otpInput = document.getElementById('inputOtpCode');
        if (otpInput) otpInput.value = '';
        switchAuthTab('otp');
        startOtpTimer(data.expiresInSeconds || 300);
        if (window.lucide) window.lucide.createIcons();
      } catch (err) {
        Swal.fire({
          position: 'center',
          icon: 'error',
          title: 'ลงทะเบียนไม่สำเร็จ',
          text: err.message || 'เกิดข้อผิดพลาด',
          confirmButtonColor: '#2563eb'
        });
      }
    });
  }

  // OTP Verification submit
  if (otpForm) {
    otpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (otpRemainingSeconds <= 0) {
        Swal.fire({
          position: 'center',
          icon: 'warning',
          title: 'รหัส OTP หมดอายุแล้ว',
          text: 'กรุณากดปุ่ม "ส่งรหัส OTP ใหม่" เพื่อรับรหัสชุดใหม่'
        });
        return;
      }

      const token = document.getElementById('inputOtpCode')?.value.trim() || '';
      if (!/^\d{6,8}$/.test(token)) {
        Swal.fire({ position: 'center', icon: 'warning', title: 'รูปแบบรหัสไม่ถูกต้อง', text: 'กรุณากรอกรหัส OTP ตัวเลข 6 หลัก' });
        return;
      }

      Swal.fire({
        position: 'center',
        title: 'กำลังยืนยันรหัส OTP...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      try {
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            email: pendingRegistration.email,
            fullName: pendingRegistration.fullName,
            token
          })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'ยืนยันรหัส OTP ไม่สำเร็จ');
        }

        stopOtpTimer();
        sessionStorage.setItem('lt_synced_at', String(Date.now()));
        if (data.session?.access_token && typeof window.setSupabaseClientSession === 'function') {
          await window.setSupabaseClientSession(data.session.access_token, data.session.refresh_token);
        }

        await Swal.fire({
          position: 'center',
          icon: 'success',
          title: 'ยืนยันตัวตนสำเร็จ!',
          text: 'กรุณาเลือกห้องเรียนที่ปรึกษาของคุณในขั้นตอนถัดไป',
          timer: 500,
          showConfirmButton: false
        });
        window.location.href = '/';
      } catch (err) {
        Swal.fire({
          position: 'center',
          icon: 'error',
          title: 'ยืนยันตัวตนไม่สำเร็จ',
          text: err.message || 'รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว',
          confirmButtonColor: '#2563eb'
        });
      }
    });
  }

  // Resend OTP
  if (btnResendOtp) {
    btnResendOtp.addEventListener('click', async () => {
      if (!pendingRegistration.email) return;
      Swal.fire({
        position: 'center',
        title: 'กำลังส่งรหัส OTP ใหม่...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });
      try {
        const res = await fetch('/api/auth/resend-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ email: pendingRegistration.email })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'ส่งรหัส OTP ใหม่ไม่สำเร็จ');
        }
        startOtpTimer(data.expiresInSeconds || 300);
        Swal.fire({
          position: 'center',
          icon: 'success',
          title: 'ส่งรหัส OTP ใหม่แล้ว',
          text: 'กรุณาตรวจสอบอีเมลและกรอกรหัสภายใน 5 นาที',
          timer: 1800,
          showConfirmButton: false
        });
      } catch (err) {
        Swal.fire({
          position: 'center',
          icon: 'error',
          title: 'ส่งรหัสใหม่ไม่สำเร็จ',
          text: err.message || 'กรุณารอสักครู่แล้วลองใหม่'
        });
      }
    });
  }
}
