// Start node e2e/static-server.mjs, then run node tools/render-og.mjs.
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const font = await readFile(new URL('us/fonts/omoi-us-ui-bold.woff2', root), 'base64');
const pages = [
  ['couples', 'Couples', '#c13b50', '#ffeded'],
  ['us', 'Us', '#2947ef', '#edf1ff'],
  ['adults', 'Adults', '#8056b0', '#f4edff'],
  ['self-care', 'Self-Care', '#177a62', '#e3f5eb'],
];

async function capture(browser, series) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 650 }, deviceScaleFactor: 2,
    reducedMotion: 'reduce', colorScheme: 'light',
  });
  await page.route('https://**/*', route => route.abort());
  // Keep the same first card as the question layout tests.
  await page.addInitScript(() => { Math.random = () => 0.99999; });
  await page.goto(`http://127.0.0.1:4174/${series}/`);
  if (series === 'us') {
    await page.waitForSelector('.us-game-list');
  } else if (series === 'adults') {
    await page.waitForSelector('[data-action="choose-offline"]');
  } else {
    if (series === 'couples') await page.click('[data-action="choose-offline"]');
    await page.click('[data-intensity="lite"]');
    await page.click('[data-style="deep-dive"]');
    await page.click('[data-action="start"]');
    await page.waitForSelector('#main-question');
  }
  const shot = await page.screenshot({ animations: 'disabled' });
  const card = series === 'couples'
    ? await page.locator('.question-card-front').screenshot({
      animations: 'disabled',
      style: '.card-stage::before, .card-stage::after { display: none } .question-card-face { box-shadow: none }',
    })
    : null;
  await page.close();
  return { screen: shot.toString('base64'), card: card?.toString('base64') };
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const couples = await capture(browser, 'couples');
  // The series preview features one example card, without the app navigation.
  await page.setContent(`<!doctype html><html lang="ja"><style>
    @font-face { font-family: Us; src: url("data:font/woff2;base64,${font}"); font-weight: 700; }
    body { margin: 0; display: flex; align-items: center; justify-content: space-between;
      padding: 0 80px; height: 630px; background: white; color: #222; font: 700 43px Us, sans-serif; }
    main { letter-spacing: -.025em; }
    h1 { font-size: 77px; letter-spacing: -.045em; line-height: 1.38; margin: 38px 0 0 -.04em; }
    img { width: 366px; }
  </style>
  <main>Omoi for Series<h1>普段話さないこと<br>話さない？</h1></main>
  <img src="data:image/png;base64,${couples.card}"></html>`);
  await page.evaluate(() => Promise.all([document.fonts.ready, document.images[0].decode()]));
  await writeFile(new URL('shared/og/series.png', root), await page.screenshot());

  for (const [file, name, accent, paper] of pages) {
    const { screen } = file === 'couples' ? couples : await capture(browser, file);
    await page.setContent(`<!doctype html><html lang="ja"><style>
      @font-face { font-family: Us; src: url("data:font/woff2;base64,${font}"); font-weight: 700; }
      body { margin: 0; background: ${paper}; color: #272622; font: 700 43px Us, sans-serif; }
      main { position: absolute; left: 77px; top: 145px; }
      span { color: ${accent}; }
      h1 { font-size: 78px; letter-spacing: -.045em; line-height: 1.42; margin: 46px 0 0; }
      svg { color: ${accent}; width: 358px; display: block; margin: -4px 0 0 5px; }
      img { position: absolute; width: 338px; right: 100px; top: 33px; border-radius: 31px;
        transform: rotate(3deg); box-shadow: 0 18px 45px #41261726, 0 0 0 1px #4227270d; }
    </style>
    <main>Omoi for <span>${name}</span>
      <h1>普段話さないこと<br>話さない？</h1>
      <svg viewBox="0 0 360 25"><path d="M6 19 Q139 -1 354 11" stroke="currentColor" stroke-width="9" fill="none" stroke-linecap="round"/></svg>
    </main>
    <img src="data:image/png;base64,${screen}"></html>`);
    await page.evaluate(() => Promise.all([document.fonts.ready, document.images[0].decode()]));
    await writeFile(new URL(`shared/og/${file}.png`, root), await page.screenshot());
  }
} finally {
  await browser.close();
}
