// Independent of the game module graph so a failed import is recoverable.
(() => {
  const app = document.querySelector('#take-for-app, #us-app');
  const fallback = document.getElementById('startup-help');
  // スクリプトが動くときだけ読み込み中と伝える。無効時も紹介と案内は読める。
  app.setAttribute('aria-busy', 'true');
  const loading = app.querySelector('[role="status"][hidden]');
  if (loading) loading.hidden = false;
  const fail = () => {
    if (app.getAttribute('aria-busy') !== 'true') return;
    if (loading) loading.hidden = true;
    fallback.hidden = false;
    fallback.querySelector('button').focus();
  };
  fallback.querySelector('button').onclick = () => location.reload();
  const timer = setTimeout(fail, 15000);
  window.addEventListener('error', event => {
    if (event.target?.id === 'game-module' || event instanceof ErrorEvent) fail();
  }, true);
  const observer = new MutationObserver(() => {
    if (app.getAttribute('aria-busy') === 'true') return;
    clearTimeout(timer);
    fallback.remove();
    observer.disconnect();
  });
  observer.observe(app, { attributes: true, attributeFilter: ['aria-busy'] });
})();
