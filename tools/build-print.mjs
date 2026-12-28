// Render the same A4 sheets used by the browser. No running site or Live service required.
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile, writeFile, rename, mkdir, mkdtemp, rm, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decks, series, readSeries, deckCards, editionFor, sheetsFor, pdfName, validEdition } from '../print/decks.mjs';
import { cardText, paperMarkup } from '../print/paper.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = join(root, 'print');
const files = join(dir, 'files');
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const read = key => json(join(root, 'shared', key + '.json'));

async function previousCatalog() {
  const source = process.argv[2] ?? process.env.PRINT_PREVIOUS_CATALOG;
  const path = source ? resolve(source) : join(files, 'catalog.json');
  let catalog;
  try {
    catalog = await json(path);
  } catch (error) {
    if (!source && error.code === 'ENOENT') return {};
    throw error;
  }
  if (catalog.schema !== 1 || !catalog.decks) throw new Error('印刷版の管理表が不正です。');
  for (const { key } of decks) {
    if (!validEdition(catalog.decks[key])) {
      throw new Error(`${key}: 前回の管理表が不正です。`);
    }
  }
  return catalog.decks;
}

async function checkLayout(page, cdp, key, count) {
  const { problems, wraps, lineLengths } = await page.evaluate(async ({ expected, cardText }) => {
    await Promise.all([...document.images].map(image => image.decode()));
    await document.fonts.ready;
    const problems = [];
    if (document.querySelectorAll('.paper-sheet').length !== expected) problems.push('用紙枚数');
    const report = el => problems.push([el.className,
      el.closest('.paper-card, .paper-letter')?.querySelector('.paper-head span')?.textContent]);
    const boxes = ['paper-sheet', 'paper-grid', 'paper-card', 'paper-head', 'paper-rim', 'paper-question',
      'paper-extra', 'letter-front', 'letter-back', 'letter-copy', 'letter-prompts', 'letter-note', 'paper-qr'];
    for (const el of document.querySelectorAll(boxes.map(name => '.' + name).join(','))) {
      if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) report(el);
    }
    // Centered grid items can cover a sibling without extending the outer box.
    for (const card of document.querySelectorAll('.paper-card, .letter-front, .letter-back')) {
      const box = card.getBoundingClientRect();
      const pad = 4 * 96 / 25.4 - 1; // 4 mm of cutting clearance, allow for pixel rounding
      let bottom = box.top + pad;
      for (const child of card.children) {
        const rect = child.getBoundingClientRect();
        if (rect.top < bottom || rect.bottom > box.bottom - pad ||
            rect.left < box.left + pad || rect.right > box.right - pad) report(child);
        bottom = rect.bottom;
      }
    }
    // Inspect the actual lines after font loading, including soft wraps and
    // inline spans. Short endings can be intentional, so report them for review.
    const wraps = new Set();
    const range = document.createRange();
    const lineLengths = {};
    const copy = cardText + ', .paper-guide p, .letter-note';
    for (const el of document.querySelectorAll(copy)) {
      const number = el.closest('.paper-card, .paper-letter').querySelector('.paper-head span').textContent;
      const lines = new Map();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        let offset = 0;
        for (const char of node.data) {
          range.setStart(node, offset);
          offset += char.length;
          if (char === '\n') continue;
          range.setEnd(node, offset);
          const y = Math.round(range.getBoundingClientRect().top);
          lines.set(y, (lines.get(y) ?? '') + char);
        }
      }
      const text = [...lines.values()];
      if (el.matches(cardText)) (lineLengths[number] ??= []).push(text.map(line => [...line].length));
      const rest = text.slice(1).map(line => line.trim());
      if (rest.some(line => /^[、。！？）」』ぁぃぅぇぉっゃゅょァィゥェォッャュョー]/u.test(line)) ||
          /^[ぁ-ん]{0,2}[。！？]$/u.test(rest.at(-1))) {
        wraps.add(number);
      }
    }
    return { problems, wraps: [...wraps], lineLengths };
  }, { expected: count, cardText });
  if (wraps.length) console.warn(`${key} 改行位置を確認してください: ${wraps.join('、')}`);
  if (problems.length) throw new Error(`${key} はみ出し: ${JSON.stringify(problems)}`);

  // Fail on a missing glyph even on machines that happen to have a fallback font.
  const text = await page.locator('#paper').innerText();
  const chars = [...new Set(text.replace(/\s/gu, ''))].join('');
  const { root: doc } = await cdp.send('DOM.getDocument');
  for (const weight of [400, 700]) {
    await page.evaluate(({ chars, weight }) => {
      const probe = document.createElement('div');
      probe.id = 'probe';
      probe.style.font = weight + ' 12pt OmoiPrint';
      probe.textContent = chars;
      document.querySelector('#paper').append(probe);
      probe.getBoundingClientRect();
    }, { chars, weight });
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: doc.nodeId, selector: '#probe' });
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
    await page.locator('#probe').evaluate(el => el.remove());
    if (!fonts.length || fonts.some(f => !f.isCustomFont)) {
      throw new Error(`${key} 書体に未収録の文字があります: ${JSON.stringify(fonts)}`);
    }
  }
  return lineLengths;
}

// Keep each card on its own PDF page. Cropping an existing A4 sheet would
// leave other, unselected questions in the saved document's text layer.
async function makePack(page, deck, edition, sheets, out) {
  const blank = paperMarkup(deck, edition, [Array(deck.size).fill(null)]);
  const expected = 1 + sheets.flat().filter(Boolean).length + (deck.size === 8 ? 1 : 0);
  await page.evaluate(({ blank, version }) => {
    const root = document.querySelector('#paper');
    const cards = [...root.querySelectorAll('.paper-grid > :not(.paper-blank, .paper-guide)')];
    const template = document.createElement('template');
    template.innerHTML = blank;
    const frame = template.content.querySelector('.paper-sheet');
    const grid = frame.querySelector('.paper-grid');
    const empty = grid.querySelector('.paper-card.paper-blank');
    // Retain each slot's content width so moving it cannot change a line break.
    const rightBorders = cards.map(card => getComputedStyle(card).borderRightWidth);
    if (empty) cards.push(empty.cloneNode(true));
    for (const slot of grid.querySelectorAll('.paper-blank')) slot.replaceChildren();
    const counter = frame.querySelector('.paper-rim span');
    counter.textContent = '第' + version + '版';
    counter.style.marginRight = '16mm';
    // Reuse the validated content at the first slot, leaving cuts, guide,
    // header and footer on the frame only.
    for (const [i, card] of cards.entries()) {
      const sheet = frame.cloneNode(false);
      sheet.style.background = 'transparent';
      const slot = grid.cloneNode(false);
      slot.style.gridRow = '2';
      slot.style.outline = 'none';
      card.style.borderColor = 'transparent';
      card.style.borderRightWidth = rightBorders[i] ?? '0';
      slot.append(card);
      sheet.append(slot);
      template.content.append(sheet);
    }
    const guide = frame.querySelector('img');
    if (guide) guide.src = root.querySelector('img').src;
    root.replaceChildren(template.content);
  }, { blank, version: edition.version });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode()));
  });
  const bytes = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: false });
  if (bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length !== expected) {
    throw new Error(`${deck.key}: 選択印刷用のカード数が一致しません。`);
  }
  const hash = createHash('sha256').update(bytes).digest('hex');
  await writeFile(join(out, 'cards', hash + '.pdf'), bytes);
  return hash;
}

async function generate(browser, previous, out) {
  const page = await browser.newPage({ colorScheme: 'light' });
  await page.emulateMedia({ media: 'print' });
  const asset = async (name, mime) => 'data:' + mime + ';base64,' + await readFile(join(dir, name), 'base64');
  let css = await readFile(join(dir, 'paper.css'), 'utf8');
  for (const weight of ['regular', 'bold']) {
    const name = '../us/fonts/omoi-us-ui-' + weight + '.woff2';
    css = css.replace(name, await asset(name, 'font/woff2'));
  }
  const qr = await asset('qr.svg', 'image/svg+xml');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  await mkdir(join(out, 'cards'));
  // Serve the browser library locally, only when a custom PDF is requested.
  const lib = new URL(import.meta.resolve('pdf-lib/dist/pdf-lib.esm.min.js'));
  const notices = await Promise.all([
    'pdf-lib/LICENSE.md', '@pdf-lib/standard-fonts/LICENSE.md', '@pdf-lib/upng/LICENSE', 'pako/LICENSE',
  ].map(path => readFile(new URL(import.meta.resolve(path)), 'utf8')));
  await writeFile(join(out, 'pdf-lib.mjs'), '/*\n' + notices.join('\n') + '\n*/\n' + await readFile(lib, 'utf8'));
  const catalog = { schema: 1, decks: {}, lineLengths: {}, packs: {} };
  for (const { id } of series) {
    const questions = await readSeries(id, read);
    for (const deck of decks.filter(d => d.series === id)) {
      const cards = deckCards(deck, questions);
      const edition = await editionFor(cards, previous[deck.key]);
      catalog.decks[deck.key] = edition;
      if (!cards.length) continue;
      for (const changes of [false, true]) {
        const sheets = sheetsFor(deck, cards, edition, changes);
        if (!sheets.length) continue;
        const title = `Omoi for ${deck.name} ｜ ${deck.title} 第${edition.version}版`;
        const html = paperMarkup(deck, edition, sheets, changes)
          .replaceAll('src="qr.svg"', 'src="' + qr + '"');
        await page.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8">
          <title>${title}</title><style>${css}</style>
          <body><main id="paper">${html}</main></body></html>`);
        const lengths = await checkLayout(page, cdp, deck.key, sheets.length);
        if (!changes) Object.assign(catalog.lineLengths, lengths);
        const pdf = async (part, pageRanges) => {
          const path = join(out, pdfName(deck, edition, part));
          const bytes = await page.pdf({ path, preferCSSPageSize: true, printBackground: true, pageRanges, tagged: false });
          const pages = bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;
          if (pages !== (pageRanges ? 1 : sheets.length)) throw new Error(`${path}: 用紙枚数が不正です (${pages})`);
        };
        await pdf(changes ? 'changes' : 'all');
        if (!changes) {
          for (let i = 1; i <= sheets.length; i++) await pdf('p' + i, String(i));
          catalog.packs[deck.key] = await makePack(page, deck, edition, sheets, out);
        }
        console.log(`${deck.key} v${edition.version}${changes ? ' 更新分' : ''}  ${sheets.flat().filter(Boolean).length}枚 / A4 ${sheets.length}ページ`);
      }
    }
  }
  await writeFile(join(out, 'catalog.json'), JSON.stringify(catalog) + '\n');
}

// Replace the entire set only after all pages pass. Never copy withdrawn PDFs.
const previous = await previousCatalog();
const stage = await mkdtemp(join(dir, '.build-'));
try {
  const out = await mkdtemp(join(stage, 'files-'));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await generate(browser, previous, out);
  } finally {
    await browser.close();
  }
  const backup = join(stage, 'old');
  const exists = await access(files).then(() => true, () => false);
  if (exists) await rename(files, backup);
  try {
    await rename(out, files);
  } catch (error) {
    if (exists) await rename(backup, files);
    throw error;
  }
} finally {
  await rm(stage, { recursive: true, force: true });
}
