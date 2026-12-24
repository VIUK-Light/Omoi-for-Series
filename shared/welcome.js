(() => {
  const dialog = document.getElementById('welcome');
  const help = document.getElementById('openGuide');
  if (!dialog.showModal) return; // The regular howto.html link still works.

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

  const title = dialog.querySelector('#welcome-title');
  const usage = dialog.querySelector('#welcome-usage');
  const intro = dialog.querySelector('#welcome-v3');
  const next = dialog.querySelector('#welcome-continue');
  const usageTitle = title.textContent;
  function showIntro(active) {
    usage.hidden = active;
    intro.hidden = !active;
    title.textContent = active ? 'Omoi for Series v3の新機能' : usageTitle;
    next.textContent = active ? 'つかってみる' : '次へ';
    dialog.querySelector('.welcome-body').scrollTop = 0;
    if (dialog.open) title.focus({ preventScroll: true });
  }

  function openGuide() {
    dialog.returnValue = '';
    showIntro(false);
    dialog.showModal();
  }

  next.addEventListener('click', () => {
    if (intro.hidden) showIntro(true);
    else dialog.close('start');
  });

  help.setAttribute('aria-haspopup', 'dialog');
  help.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openGuide();
  });
  dialog.querySelector('.welcome-top button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    const target = dialog.returnValue === 'start' ? document.querySelector('.hub-links a') : help;
    target.focus({ preventScroll: true });
  });
  // Leave the hub ready for users returning from a game via the back/forward cache.
  window.addEventListener('pagehide', () => dialog.close());

  // Older browsers do not support closedby="any".
  if (!('closedBy' in dialog)) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientY < rect.top || event.clientY > rect.bottom ||
          event.clientX < rect.left || event.clientX > rect.right) dialog.close();
    });
  }

  if (firstVisit()) openGuide();
})();
