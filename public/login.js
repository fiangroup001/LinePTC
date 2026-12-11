document.addEventListener('DOMContentLoaded', async () => {
  if (window.lucide) window.lucide.createIcons();
  if (typeof window.checkAuth === 'function') {
    await window.checkAuth(false);
  }
  setupLoginEventListeners();
});

function setupLoginEventListeners() {
  const authForm = document.getElementById('authForm');
  const btnTogglePassword = document.getElementById('btnTogglePassword');
  const inputPassword = document.getElementById('inputPassword');
  const btnSubmit = document.getElementById('btnSubmit');
  const btnSubmitText = document.getElementById('btnSubmitText');
  const btnForgotPass = document.getElementById('btnForgotPass');
  const btnContactAdmin = document.getElementById('btnContactAdmin');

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
          timer: 1500,
          showConfirmButton: false
        });
        window.location.href = '/';
      } catch (err) {
        let msg = err && err.message ? err.message : 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ';
        if (msg.includes('Invalid login credentials')) {
          msg = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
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
}
