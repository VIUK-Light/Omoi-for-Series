// Run with node tools/render-og.mjs after installing Playwright Chromium.
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root));
const data = async (path, mime) => `data:${mime};base64,${(await read(path)).toString('base64')}`;
const font = await data('us/fonts/omoi-us-ui-bold.woff2', 'font/woff2');
const lettering = await data('shared/og/lettering.svg', 'image/svg+xml');
const left = await data('us/art/predict.svg', 'image/svg+xml');
const right = await data('us/art/solo.svg', 'image/svg+xml');
const pages = [
  ['series', 'Series', '#272622'],
  ['us', 'Us', '#2947ef', 'chats'],
  ['couples', 'Couples', '#c44a5c', 'heart'],
  ['adults', 'Adults', '#8056b0', 'moon-stars'],
  ['self-care', 'Self-Care', '#177a62', 'plant'],
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [file, name, accent, icon] of pages) {
    const symbol = icon ? await read(`shared/icons/${icon}-duotone.svg`) : '';
    await page.setContent(`<style>
      @font-face { font-family: Us; src: url("${font}"); font-weight: 700; }
      body { margin: 0; color: #272622; font: 700 42px Us; letter-spacing: -.025em; }
      .friend { position: absolute; width: 306px; top: 185px; }
      .left { left: 0; }
      .right { right: 0; transform: scaleX(-1); }
      footer { position: absolute; top: 485px; width: 100%; display: flex;
        align-items: center; justify-content: center; gap: 12px; }
      footer svg { width: 58px; height: 58px; }
      footer svg, span { color: ${accent}; }
    </style>
    <img src="${lettering}">
    <img class="friend left" src="${left}">
    <img class="friend right" src="${right}">
    <footer>${symbol}<div>Omoi for <span>${name}</span></div></footer>`);
    await page.evaluate(() => Promise.all([document.fonts.ready, ...Array.from(document.images, img => img.decode())]));
    await writeFile(new URL(`shared/og/${file}.png`, root), await page.screenshot());
  }
} finally {
  await browser.close();
}
