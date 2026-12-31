// Run node tools/render-og.mjs after installing Playwright Chromium.
// All artwork and type come from the site. No running game or server needed.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const font = await readFile(new URL('us/fonts/omoi-us-ui-bold.woff2', root), 'base64');
const themes = {
  teens: ['Teens', '#007565', 'paper-plane'],
  couples: ['Couples', '#bf3e52', 'heart'],
  us: ['Us', '#2947ef', 'chats'],
  adults: ['Adults', '#7850a0', 'moon-stars'],
  'self-care': ['Self-Care', '#177a62', 'plant'],
};
const cards = [
  ['teens', 'teens', 'あの日、何を<br>見落とした？', 90, 'shared/art/teens-dm.svg'],
  ['couples', 'couples', '次に会ったら<br>何したい？', 94, 'shared/art/couples-cups.webp'],
  ['us', 'us', 'かぶったら0点。<br>どれにする？', 88, 'us/art/solo.svg'],
  ['adults', 'adults', '人前でのキス、<br>どこまでなら平気？', 72, 'shared/art/adults-deep.svg'],
  ['self-care', 'self-care', '予定のない<br>半日ができたら、<br>どう過ごしたい？', 76, 'shared/art/self-care-deep.svg'],
  ['online', 'us', 'みんな、<br>なんて答える？', 90, 'us/art/predict.svg'],
  ['couples-invite', 'couples', '一緒に<br>遊ばない？', 96, 'shared/art/couples-letter.webp'],
  ['us-invite', 'us', '部屋で<br>待ってるよ', 96, 'us/art/split.svg'],
];
const lineup = ['shared/art/couples-lite.svg', 'us/art/predict.svg', 'shared/art/adults-deep.svg', 'shared/art/self-care-deep.svg'];

async function artwork(path) {
  const type = path.endsWith('.svg') ? 'svg+xml' : 'webp';
  const data = await readFile(new URL(path, root), 'base64');
  return `<img src="data:image/${type};base64,${data}">`;
}

const style = `
  @font-face { font-family: Omoi; src: url(data:font/woff2;base64,${font}); font-weight: 700; }
  body { margin: 0; display: grid; place-items: center; height: 100vh;
    background: var(--accent); color: #272622; font: 700 45px/1.2 Omoi, sans-serif; }
  main { box-sizing: border-box; width: calc(100vw - 40px); height: calc(100vh - 40px);
    border-radius: 31px; background: white; display: flex; align-items: center; position: relative; }
  header { letter-spacing: -.035em; display: flex; align-items: center; gap: 18px; }
  header svg { color: var(--accent); width: 58px; }
  span { color: var(--accent); }
  h1 { margin: 46px 0 0; letter-spacing: -.045em; line-height: 1.38; }
  section { margin-left: 68px; }
  main > img { position: absolute; right: 38px; width: 438px; max-height: 401px; object-fit: contain; }
  main > img[src^="data:image/webp"] { right: 68px; width: 390px; }
  .series { justify-content: center; flex-direction: column; }
  .series h1 { font-size: 111px; margin: 22px 0 24px; }
  .series img { width: 217px; }
  .series div { display: flex; gap: 12px; }
  .github h1 { margin: 0; }
  .github p { font-size: 44px; margin: 0 0 45px; }
`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ colorScheme: 'light' });
  async function render(file, accent, body, width = 1200, height = 630) {
    await page.setViewportSize({ width, height });
    await page.setContent(`<!doctype html><html lang="ja"><style>${style}</style>
      <body style="--accent:${accent}">${body}</body></html>`);
    await page.evaluate(async () => {
      await Promise.all([...document.images].map(img => img.decode()));
      await document.fonts.ready;
    });
    await page.screenshot({ path: fileURLToPath(new URL(file, root)) });
  }

  const mascots = (await Promise.all(lineup.map(artwork))).join('');
  await render('shared/og/series.png', '#e87835', `
    <main class="series"><header>Omoi for Series</header>
      <h1>今日、何話す？</h1><div>${mascots}</div></main>`);
  await render('.github/social-preview.png', '#e87835', `
    <main class="series github"><h1>Omoi for Series</h1>
      <p>スマホで遊べる質問カードと会話ゲーム</p><div>${mascots}</div></main>`, 1280, 640);

  for (const [file, theme, question, size, art] of cards) {
    const [name, color, symbol] = themes[theme];
    const icon = await readFile(new URL(`shared/icons/${symbol}-duotone.svg`, root), 'utf8');
    const live = file.endsWith('-invite') || file === 'online';
    await render(`shared/og/${file}.png`, color, `
      <main><section>
        <header>${icon}<div>Omoi for <span>${name}</span>${live ? ' Live' : ''}</div></header>
        <h1 style="font-size:${size}px">${question}</h1>
      </section>${await artwork(art)}</main>`);
  }
} finally {
  await browser.close();
}
