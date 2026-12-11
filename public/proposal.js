document.addEventListener('DOMContentLoaded', async () => {
  if (typeof window.checkAuth === 'function') {
    const user = await window.checkAuth(true);
    if (!user) return;
  } else {
    window.location.href = '/login.html';
    return;
  }

  if (window.lucide) window.lucide.createIcons();

  const btnPrint = document.getElementById('btnPrintProposal');
  if (btnPrint) {
    btnPrint.addEventListener('click', () => window.print());
  }
});
