(() => {
  const sheet = document.getElementById('welcome');
  const help = document.getElementById('openGuide');
  if (!sheet.showModal) return; // The regular howto.html link still works.

  const key = 'omoi-for-series:welcome-seen';
  function firstVisit() {
    for (const name of ['localStorage', 'sessionStorage']) {
      try {
        const storage = window[name];
        if (storage.getItem(key)) return false;
        storage.setItem(key, '1');
        return true;
      } catch { /* Try tab storage if persistent storage is blocked. */ }
    }
    return true;
  }

  const title = sheet.querySelector('#welcome-title');
  const usage = sheet.querySelector('#welcome-usage');
  const intro = sheet.querySelector('#welcome-v3');
  const back = sheet.querySelector('#welcome-back');
  const next = sheet.querySelector('#welcome-continue');
  const usageTitle = title.textContent;
  function showIntro(active) {
    usage.hidden = active;
    intro.hidden = back.hidden = !active;
    title.textContent = active ? 'v3でできること' : usageTitle;
    sheet.querySelector('#welcome-progress').textContent = active ? '2 / 2' : '1 / 2';
    next.textContent = active ? 'つかってみる' : '次へ';
    sheet.querySelector('.welcome-body').scrollTop = 0;
    if (sheet.open) title.focus({ preventScroll: true });
  }

  function openGuide() {
    sheet.returnValue = '';
    showIntro(false);
    sheet.showModal();
  }

  back.addEventListener('click', () => showIntro(false));
  next.addEventListener('click', () => {
    if (intro.hidden) showIntro(true);
    else sheet.close('start');
  });

  help.setAttribute('aria-haspopup', 'dialog');
  help.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openGuide();
  });
  sheet.querySelector('.welcome-top button').addEventListener('click', () => sheet.close());
  sheet.addEventListener('close', () => {
    const target = sheet.returnValue === 'start' ? document.querySelector('.hub-links a') : help;
    target.focus({ preventScroll: true });
  });
  // Leave the hub ready for users returning from a game via the back/forward cache.
  window.addEventListener('pagehide', () => sheet.close());

  // Older browsers do not support closedby="any".
  if (!('closedBy' in sheet)) {
    sheet.addEventListener('click', event => {
      if (event.target !== sheet) return;
      const rect = sheet.getBoundingClientRect();
      if (event.clientY < rect.top || event.clientX < rect.left || event.clientX > rect.right) sheet.close();
    });
  }

  const handle = sheet.querySelector('.welcome-top');
  let startY;
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
    handle.setPointerCapture(event.pointerId);
    startY = event.clientY;
  });
  handle.addEventListener('pointermove', event => {
    if (handle.hasPointerCapture(event.pointerId)) {
      sheet.style.transform = 'translateY(' + Math.max(0, event.clientY - startY) + 'px)';
    }
  });
  handle.addEventListener('pointerup', event => {
    if (handle.hasPointerCapture(event.pointerId) && event.clientY - startY > 72) sheet.close();
  });
  handle.addEventListener('lostpointercapture', () => sheet.style.removeProperty('transform'));

  if (firstVisit()) openGuide();
})();
