// Cloudflare Turnstile の共通ヘルパ。ブラウザ側でウィジェットを描画し、
// トークンを取得してから API へ送る。secret の検証は Worker 側 (src/index.js) で行う。
let scriptPromise;

export function ensureScript() {
  if (typeof window.turnstile?.render === 'function') return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
  script.async = true;
  script.defer = true;
  scriptPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Turnstile script timed out')), 10000);
    script.onload = () => { clearTimeout(timer); resolve(waitForTurnstile()); };
    script.onerror = () => { clearTimeout(timer); reject(new Error('Turnstile script failed to load')); };
    document.head.appendChild(script);
  }).catch(error => {
    script.remove();
    throw error;
  }).finally(() => { scriptPromise = null; });
  return scriptPromise;
}

export function waitForTurnstile(timeout = 10000) {
  return new Promise((resolve, reject) => {
    if (typeof window.turnstile?.render === 'function') return resolve();
    const start = Date.now();
    const timer = setInterval(() => {
      if (typeof window.turnstile?.render === 'function') { clearInterval(timer); resolve(); }
      else if (Date.now() - start > timeout) { clearInterval(timer); reject(new Error('Turnstile not loaded')); }
    }, 100);
  });
}

// .turnstile-slot 要素にウィジェットを描画する。描画済み (data-widget-id) はスキップ。
export function mountSlots({ sitekey, action, onToken }) {
  if (!window.turnstile) return;
  document.querySelectorAll('.turnstile-slot:not([data-widget-id])').forEach(el => {
    const id = window.turnstile.render(el, {
      sitekey,
      action,
      callback: token => onToken(token || '', el),
      'expired-callback': () => onToken('', el),
      'error-callback': () => onToken('', el),
    });
    el.dataset.widgetId = String(id);
  });
}

export function resetSlot(el) {
  if (!el) return;
  const id = el.dataset?.widgetId;
  if (id != null && window.turnstile) {
    try { window.turnstile.reset(id); } catch { /* ignore */ }
  }
  if (el) delete el.dataset.widgetId;
}

export function resetAllSlots() {
  document.querySelectorAll('.turnstile-slot[data-widget-id]').forEach(el => resetSlot(el));
}
