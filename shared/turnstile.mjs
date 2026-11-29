// Cloudflare Turnstile の共通ヘルパ。ブラウザ側でウィジェットを描画し、
// トークンを取得してから API へ送る。secret の検証は Worker 側 (src/index.js) で行う。
const TEST_SITE_KEY = '1x00000000000000000000AA'; // dev 用: 常に成功するテストキー

let cachedSiteKey = null;

export function ensureScript() {
  if (window.turnstile) return Promise.resolve();
  if (document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]')) {
    return waitForTurnstile();
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.defer = true;
    script.onload = () => waitForTurnstile().then(resolve).catch(reject);
    script.onerror = () => reject(new Error('Turnstile script failed to load'));
    document.head.appendChild(script);
  });
}

export async function fetchSiteKey(apiBase) {
  if (cachedSiteKey) return cachedSiteKey;
  try {
    const res = await fetch(`${apiBase}/api/config`, { cache: 'no-cache' });
    if (res.ok) {
      const data = await res.json();
      if (data.turnstileSiteKey) { cachedSiteKey = data.turnstileSiteKey; return cachedSiteKey; }
    }
  } catch { /* fall through to test key */ }
  cachedSiteKey = TEST_SITE_KEY;
  return cachedSiteKey;
}

export function waitForTurnstile(timeout = 10000) {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve();
    const start = Date.now();
    const timer = setInterval(() => {
      if (window.turnstile) { clearInterval(timer); resolve(); }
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
