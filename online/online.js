// Standalone entry point for /online/ (Omoi for Us — Omoi Live).
// Reuses the shared Us Omoi Live controller in ../us/us-online.mjs.
import { playableCards } from '../us/deck.mjs';
import { createUsOnlineController } from '../us/us-online.mjs?v=us-sync-live-1';
import { isReloadNavigation } from '../shared/navigation.mjs?v=couples-live-5';

const app = document.querySelector('#us-app');
const dialog = document.querySelector('#us-dialog');
const announcement = document.querySelector('#us-announcement');
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const roomParam = new URLSearchParams(location.search).get('room')?.trim().toUpperCase() || '';

let cards = [];
let loadState = 'loading';
let loadError = '';

const online = createUsOnlineController({
  app,
  dialog,
  announcement,
  getCards: () => cards,
  howtoHref: '../us/howto.html',
  backHref: '../us/',
});

function renderLoadState() {
  app.setAttribute('aria-busy', String(loadState === 'loading'));
  if (loadState === 'loading') {
    app.innerHTML = `<header class="us-header"><a class="us-brand" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Us</span> <span class="brand-live">Live</span></a><a class="us-text-link" href="../us/howto.html">遊び方</a></header><main id="us-main"><h1 class="us-page-title" tabindex="-1">接続を準備しています。</h1></main>`;
  } else if (loadState === 'unpublished') {
    app.innerHTML = `<header class="us-header"><a class="us-brand" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Us</span> <span class="brand-live">Live</span></a><a class="us-text-link" href="../us/howto.html">遊び方</a></header><main id="us-main"><h1 class="us-page-title" tabindex="-1">公開準備中です。</h1><p class="us-intro">Omoi for Usは、ただいま公開に向けて準備しています。</p><div class="us-actions"><a class="us-secondary" href="../">シリーズ一覧へ</a></div></main>`;
  } else if (loadState === 'error') {
    app.innerHTML = `<header class="us-header"><a class="us-brand" href="../"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Us</span> <span class="brand-live">Live</span></a><a class="us-text-link" href="../us/howto.html">遊び方</a></header><main id="us-main"><h1 class="us-page-title" tabindex="-1">開けませんでした。</h1><p class="us-error" role="alert">${escape(loadError)}</p><div class="us-actions"><button class="us-primary" data-action="retry" type="button">もう一度読み込む</button></div></main>`;
  }
}

app.addEventListener('click', event => {
  if (loadState !== 'error') return;
  if (event.target.closest('button[data-action="retry"]')) load();
});

async function load() {
  loadState = 'loading';
  renderLoadState();
  try {
    const [manifestResponse, dataResponse] = await Promise.all([
      fetch('../shared/series-manifest.json', { cache: 'no-cache' }),
      fetch('../shared/questions/us.json', { cache: 'no-cache' }),
    ]);
    if (!manifestResponse.ok || !dataResponse.ok) throw new Error('通信状態を確認して、もう一度お試しください。');
    const [manifest, data] = await Promise.all([manifestResponse.json(), dataResponse.json()]);
    const playable = playableCards(data, manifest.series?.us, location);
    if (!playable.available) {
      loadState = 'unpublished';
      renderLoadState();
      return;
    }
    cards = playable.cards;
    loadState = 'ready';
    const resumed = isReloadNavigation() ? await online.tryResume() : false;
    if (resumed) return;
    online.enter({
      action: roomParam ? 'join' : null,
      roomCode: roomParam,
      keepNotice: Boolean(online.getNotice()),
    });
  } catch (error) {
    loadState = 'error';
    loadError = error instanceof SyntaxError ? '質問データの形式を確認してください。' : error.message;
    renderLoadState();
  }
}

load();
