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

  function openGuide() {
    sheet.showModal();
    sheet.querySelector('.welcome-body').scrollTop = 0;
  }

  help.setAttribute('aria-haspopup', 'dialog');
  help.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openGuide();
  });
  sheet.querySelector('button').addEventListener('click', () => sheet.close());
  sheet.addEventListener('close', () => help.focus({ preventScroll: true }));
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
