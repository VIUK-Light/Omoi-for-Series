const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');
const { PDFDocument } = require('pdf-lib');
const { finishHomeGuide } = require('./home-guide');

const cardNumbers = ':is(.paper-card:not(.paper-guide, .paper-blank), .letter-front) .paper-head span';

test('every published sheet, full deck, change pack and selection pack is downloadable', async ({ request }) => {
  const { decks, pdfName, sheetsFor, validEdition } = await import('../print/decks.mjs');
  const get = async name => {
    const response = await request.get('/print/files/' + name);
    expect(response.status(), name).toBe(200);
    return response;
  };
  const checkPDF = async (name, count) => {
    const pdf = await PDFDocument.load(await (await get(name)).body());
    expect(pdf.getPageCount(), name).toBe(count);
  };
  const catalog = await (await get('catalog.json')).json();
  expect(catalog.schema).toBe(1);
  await get('pdf-lib.mjs');
  for (const deck of decks) {
    const edition = catalog.decks[deck.key];
    expect(validEdition(edition), deck.key).toBe(true);
    const cards = edition.slots.filter(Boolean);
    if (!cards.length) continue;
    const sheets = sheetsFor(deck, cards, edition);
    await checkPDF(pdfName(deck, edition, 'all'), sheets.length);
    for (let i = 1; i <= sheets.length; i++) await checkPDF(pdfName(deck, edition, 'p' + i), 1);
    if (edition.changed.length) {
      await checkPDF(pdfName(deck, edition, 'changes'), sheetsFor(deck, cards, edition, true).length);
    }
    await checkPDF('cards/' + catalog.packs[deck.key] + '.pdf', cards.length + (deck.size === 2 ? 1 : 2));
  }
});

async function saveSelection(page, name, sheets) {
  const link = page.locator('#download');
  await expect(link).toHaveAttribute('href', /^blob:/);
  const downloading = page.waitForEvent('download');
  await link.click();
  const file = await downloading;
  expect(file.suggestedFilename()).toMatch(name);
  const pdf = await PDFDocument.load(await readFile(await file.path()));
  expect(pdf.getPageCount()).toBe(sheets);
  for (const sheet of pdf.getPages()) {
    expect(sheet.getWidth()).toBeCloseTo(595, -1);
    expect(sheet.getHeight()).toBeCloseTo(842, -1);
  }
}

test('the hub and only the three supported guides lead to printable cards', async ({ page }) => {
  await page.goto('/');
  await finishHomeGuide(page);
  await page.getByRole('link', { name: 'カードを印刷' }).click();
  await expect(page.locator('#series input')).toHaveCount(3);
  expect(await page.locator('#series input').evaluateAll(inputs => inputs.map(i => i.value)))
    .toEqual(['couples', 'adults', 'self-care']);
  for (const id of ['couples', 'self-care', 'adults']) {
    await page.goto(`/${id}/howto.html`);
    await expect(page.getByRole('link', { name: 'カードを印刷' })).toHaveAttribute('href', `../print/?series=${id}`);
  }
  for (const id of ['us', 'teens']) {
    await page.goto(`/${id}/howto.html`);
    await expect(page.locator('a[href*="print/"]')).toHaveCount(0);
  }
});

test('preview, selected sheet, saved PDF and print dialog agree', async ({ page }) => {
  await page.goto('/print/');
  await expect(page.locator('#download')).toHaveAttribute('href', /couples-lite-v\d+-p1\.pdf$/);
  await expect(page.locator('#paper .paper-sheet')).toHaveCount(1);
  await expect(page.locator('#thumbnail .paper-guide')).toHaveCount(1);
  // A withdrawn card leaves a writable space until a new question takes the slot.
  await expect(page.locator('#thumbnail .paper-card:not(.paper-guide)')).toHaveCount(8);
  await expect(page.locator('#thumbnail .paper-question').first()).toBeVisible();
  await expect(page.locator('#thumbnail .paper-head img')).toHaveCount(0);
  await expect(page.locator('#prev')).toBeDisabled();
  await page.locator('#next').click();
  await expect(page.locator('#download')).toHaveAttribute('href', /-p2\.pdf$/);
  await page.locator('#zoom').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const number = await page.locator('#thumbnail .paper-head span').first().innerText();
  await expect(page.locator('#enlarged .paper-head span').first()).toHaveText(number);
  await page.getByRole('button', { name: '閉じる' }).click();
  const downloading = page.waitForEvent('download');
  await page.locator('#download').click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^omoi-couples-lite-v\d+-p2\.pdf$/);
  const pdf = (await readFile(await download.path())).toString('latin1');
  expect(pdf.startsWith('%PDF-')).toBeTruthy();
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.getByRole('radio', { name: '全ページ' }).check();
  await expect(page.locator('#download')).toHaveAttribute('href', /-all\.pdf$/);
  const total = await page.locator('#page option').count();
  await expect(page.locator('#paper .paper-sheet')).toHaveCount(total);
  await page.evaluate(() => { window.print = () => { window.printed = true; }; });
  await page.locator('#print').click();
  await page.waitForFunction(() => window.printed);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.studio')).toBeHidden();
  await expect(page.locator('#paper')).toBeVisible();
  const bytes = await page.pdf({ preferCSSPageSize: true });
  expect(bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(total);
});

test('the preview and browser print use the PDF line lengths for each card number', async ({ page, request }) => {
  const { lineLengths } = await (await request.get('/print/files/catalog.json')).json();
  await page.goto('/print/');
  for (const series of ['couples', 'adults', 'self-care']) {
    await page.locator(`#series input[value="${series}"]`).check();
    for (const mode of ['lite', 'deep']) {
      await page.locator(`#modes input[value="${mode}"]`).check();
      await expect(page.locator('#download')).toHaveAttribute('href', new RegExp(`${series}-${mode}-`));
      await page.getByRole('radio', { name: '全ページ' }).check();
      for (const root of ['#thumbnail', '#paper']) {
        const cards = await page.locator(root + ' :is(.paper-card, .paper-letter):not(.paper-guide, .paper-blank)')
          .evaluateAll(rows => rows.map(row => ({
            number: row.querySelector('.paper-head span').textContent,
            lines: [...row.querySelectorAll('.paper-lines')].map(field =>
              [...field.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => [...n.data].length)),
          })));
        expect(cards.length).toBeGreaterThan(0);
        for (const { number, lines } of cards) expect(lines, number).toEqual(lineLengths[number]);
      }
    }
  }
});

test('folding letters default to the filtered edition and keep distinct files', async ({ page }) => {
  await page.goto('/print/?series=couples');
  await page.getByRole('radio', { name: '恋の相談室' }).check();
  await expect(page.locator('#exclude')).toBeChecked();
  await expect(page.locator('#download')).toHaveAttribute('href', /couples-deep-filtered-v\d+-p1/);
  await expect(page.locator('#thumbnail .paper-letter')).toHaveCount(2);
  await expect(page.locator('#thumbnail .letter-prompts p').first()).toContainText('あなたはどう考える');
  const filtered = await page.locator('#page option').count();
  await page.locator('#exclude').uncheck();
  await expect(page.locator('#download')).toHaveAttribute('href', /couples-deep-v\d+-p1/);
  expect(await page.locator('#page option').count()).toBeGreaterThan(filtered);
  await expect(page.locator('#paper')).not.toContainText('性的な話題を除く');
});

test('both letter editions preserve font sizes and start each bullet on its own line', async ({ page, request }) => {
  const { decks } = await (await request.get('/print/files/catalog.json')).json();
  const questions = await (await request.get('/shared/questions/couples.json')).json();
  const lists = new Map(questions.map(q => [q.id, q.text.split('\n').filter(line => line.startsWith('・'))]));
  const longLetters = new Set(['editorial-couples-episode-134', 'editorial-couples-episode-155']);
  await page.goto('/print/?series=couples');
  await page.getByRole('radio', { name: '恋の相談室' }).check();
  for (const key of ['couples-deep-filtered', 'couples-deep']) {
    await page.locator('#exclude').setChecked(key.endsWith('-filtered'));
    await expect(page.locator('#download')).toHaveAttribute('href', new RegExp(key + '-v'));
    await page.getByRole('radio', { name: '全ページ' }).check();
    await page.emulateMedia({ media: 'print' });
    const sizes = await page.locator('#paper .paper-letter:not(.paper-blank)').evaluateAll(letters => {
      const points = el => Math.round(parseFloat(getComputedStyle(el).fontSize) * 72 / 96);
      return letters.map(letter => ({
        body: points(letter.querySelector('.letter-copy')),
        prompts: [...letter.querySelectorAll('.letter-prompts p')].map(points),
      }));
    });
    const entries = decks[key].slots.filter(Boolean);
    const filtered = key.endsWith('-filtered');
    expect(entries.some(e => e.id === 'editorial-couples-episode-155')).toBe(!filtered);
    if (filtered) await expect(page.locator('#paper')).not.toContainText('卑猥');
    else await expect(page.locator('#paper')).toContainText('卑猥');
    expect(sizes.map(s => s.body)).toEqual(entries.map(e => longLetters.has(e.id) ? 12 : 13));
    expect(sizes.every(s => s.prompts.length && s.prompts.every(pt => pt === 14))).toBeTruthy();

    const items = page.locator('#paper .letter-copy li');
    await expect(items).toHaveText(entries.flatMap(entry => lists.get(entry.id)));
    expect(await items.evaluateAll(rows => rows.every(row => !row.previousElementSibling ||
      row.getBoundingClientRect().top >= row.previousElementSibling.getBoundingClientRect().bottom))).toBeTruthy();
    await page.emulateMedia({ media: 'screen' });
  }
});

test('save and print follow the preview on mobile and stay directly under it on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/print/');
  await expect(page.locator('#download')).toBeVisible();
  await page.locator('#next').click();
  await page.evaluate(() => document.fonts.ready);
  const box = selector => page.locator(selector).boundingBox();
  const range = await box('#range');
  const proof = await box('#proof');
  const summary = await box('.summary');
  expect(proof.y).toBeGreaterThanOrEqual(range.y + range.height);
  expect(summary.y).toBeGreaterThanOrEqual(proof.y + proof.height);
  for (const selector of ['#download', '#print']) {
    expect((await box(selector)).y).toBeGreaterThanOrEqual(summary.y + summary.height);
  }
  await page.locator('#zoom').press('Tab');
  await expect(page.locator('#download')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#print')).toBeFocused();
  for (const [width, height] of [[800, 844], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo(0, 0));
    const preview = await box('#proof');
    const options = await box('#range');
    expect(preview.x).toBeGreaterThan(options.x + options.width);
    for (const selector of ['#download', '#print']) {
      const button = await box(selector);
      expect(button.y).toBeGreaterThanOrEqual(preview.y + preview.height);
      expect(button.x).toBeGreaterThanOrEqual(preview.x);
      expect(button.x + button.width).toBeLessThanOrEqual(preview.x + preview.width + 1);
      expect(button.y + button.height).toBeLessThanOrEqual(height);
    }
  }
  await expect(page.locator('#download')).toHaveAttribute('href', /-p2\.pdf$/);
});

test('mobile dark mode keeps a white print preview and Adults separate from Self-Care', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/print/?series=adults');
  await expect(page.locator('#adults')).toBeVisible();
  await expect(page.locator('#download')).toHaveAttribute('href', /adults-lite-v\d+-p1/);
  await page.getByRole('radio', { name: 'Deep' }).check();
  await expect(page.locator('#download')).toHaveAttribute('href', /adults-deep-v\d+-p1/);
  await page.getByRole('radio', { name: /Self-Care/ }).check();
  await expect(page.locator('#download')).toHaveAttribute('href', /self-care-lite-v\d+-p1/);
  await expect(page.locator('#adults')).toBeHidden();
  await expect(page.locator('#thumbnail .paper-sheet')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('#paper')).not.toContainText('Adults');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('an outdated catalog only allows live printing with the corrected card', async ({ page }) => {
  await page.route('**/print/files/catalog.json', async route => {
    const json = await (await route.fetch()).json();
    const state = json.decks['couples-lite'];
    state.slots.find(Boolean).hash = '0'.repeat(64);
    state.slots.push({ id: 'removed', hash: 'a'.repeat(64), number: ++state.last });
    await route.fulfill({ json });
  });
  await page.goto('/print/');
  await expect(page.locator('#native')).toBeVisible();
  await expect(page.locator('#paper .paper-lines')).toHaveCount(0);
  await expect(page.locator('#download')).not.toHaveAttribute('href', /./);
  await expect(page.locator('#update')).toContainText('外してください');
  await page.getByRole('radio', { name: '変更分' }).check();
  await expect(page.locator('#paper .paper-question')).toHaveCount(1);
  await expect(page.locator('#paper')).toContainText('版からの変更分');
  await page.unroute('**/print/files/catalog.json');
  await page.route('**/print/files/catalog.json', route => route.fulfill({ status: 404 }));
  await page.goto('/print/?series=teens');
  await expect(page.locator('#print')).toHaveText('印刷・PDF保存');
  await expect(page.locator('#paper .paper-sheet')).toHaveAttribute('data-series', 'couples');
  await expect(page.locator('#download')).toBeHidden();
});

test('withdrawing one approved question leaves a blank, preserves other numbers and needs no change sheet', async ({ page, request }) => {
  const catalog = await (await request.get('/print/files/catalog.json')).json();
  const state = catalog.decks['self-care-lite'];
  // Start from a populated first sheet regardless of gaps in the published catalog.
  state.slots = state.slots.filter(Boolean);
  await page.route('**/print/files/catalog.json', route => route.fulfill({ json: catalog }));
  const retired = state.slots[0];
  const number = 'SL-' + String(retired.number).padStart(3, '0');
  const expected = state.slots.slice(1, 8)
    .map(entry => 'SL-' + String(entry.number).padStart(3, '0'));
  await page.route('**/shared/questions/self-care.json', async route => {
    const json = await (await route.fetch()).json();
    json.questions.find(q => q.id === retired.id).reviewStatus = 'pending';
    await route.fulfill({ json });
  });
  await page.goto('/print/?series=self-care');
  await expect(page.locator('#update')).toContainText(number);
  await expect(page.locator('#thumbnail .paper-blank')).toHaveCount(8 - expected.length);
  await expect(page.locator('#thumbnail .paper-card:not(.paper-blank, .paper-guide) .paper-head span')).toHaveText(expected);
  await expect(page.getByRole('radio', { name: '変更分' })).toBeHidden();
  await expect(page.locator('#download')).toBeHidden();
  await page.locator('#choose').click();
  await expect(page.locator('#pick-list small')).not.toContainText([number]);
  await page.locator('#cancel-pick').click();
  await page.locator('#random').click();
  await expect(page.locator('#native')).toBeVisible();
  await expect(page.locator('#paper')).not.toContainText(number);
});

test('a mobile selection persists through searches, paginates in pick order and can be cancelled', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/print/');
  await page.locator('#choose').click();
  await expect(page.locator('#apply-pick')).toBeDisabled();
  const rows = page.locator('.pick-item');
  const numbers = await rows.locator('small').allTextContents();
  const order = [9, 1, 2, 3, 4, 5, 6, 7, 0];
  const picked = order.map(i => numbers[i]);
  const search = page.locator('#search');
  await search.fill(picked[0].toLowerCase().replace('-', ''));
  await expect(page.locator('.pick-item:visible')).toHaveCount(1);
  await page.locator('.pick-item:visible b').click();
  await search.fill('該当しない検索キーワード');
  await expect(page.locator('.no-cards')).toBeVisible();
  await search.fill('');
  for (const i of order.slice(1)) await rows.nth(i).locator('input').check();
  await page.locator('#only-picked').check();
  await expect(page.locator('.pick-item:visible small')).toHaveText(picked);
  await expect(page.locator('#picked-count span')).toHaveText(['9枚を選択', 'A4 2枚']);
  await page.locator('#apply-pick').click();
  await expect(page.locator('#paper ' + cardNumbers)).toHaveText(picked);
  await expect(page.locator('#thumbnail ' + cardNumbers)).toHaveText(picked.slice(0, 8));
  await page.locator('#next').click();
  await expect(page.locator('#thumbnail ' + cardNumbers)).toHaveText(picked.slice(8));
  await expect(page.locator('#thumbnail .paper-blank')).toHaveCount(7);
  await saveSelection(page, /^omoi-couples-lite-v\d+-selected\.pdf$/, 2);
  const href = await page.locator('#download').getAttribute('href');
  await page.locator('#choose').click();
  await page.locator('#clear-pick').click();
  await expect(page.locator('#apply-pick')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#download')).toHaveAttribute('href', href);
  await expect(page.locator('#thumbnail ' + cardNumbers)).toHaveText(picked.slice(8));
  await page.getByRole('radio', { name: 'このページ' }).check();
  await expect(page.locator('#download')).toHaveAttribute('href', /-p1\.pdf$/);
  await expect(page.locator('#paper .paper-sheet')).toHaveCount(1);
});

for (const series of ['couples', 'adults', 'self-care']) {
  test(series + ' draws one editable sheet per type and respects the current filter', async ({ page, request }) => {
    const { decks } = await (await request.get('/print/files/catalog.json')).json();
    await page.goto('/print/?series=' + series);
    const keys = [series + '-lite', series + '-deep'];
    if (series === 'couples') keys.splice(1, 0, 'couples-deep-filtered');
    for (const key of keys) {
      const letters = key.startsWith('couples-deep');
      const size = letters ? 2 : 8;
      await page.locator('#modes input[value="' + (key.endsWith('lite') ? 'lite' : 'deep') + '"]').check();
      if (letters) await page.locator('#exclude').setChecked(key.endsWith('filtered'));
      await expect(page.locator('#download')).toHaveAttribute('href', new RegExp(key + '-v'));
      const random = page.locator('#random');
      await expect(random).toHaveText('おまかせで' + (letters ? '2件' : '8枚'));
      await random.click();
      const first = await page.locator('#thumbnail ' + cardNumbers).allTextContents();
      expect(new Set(first).size).toBe(size);
      await expect(page.locator('#paper ' + cardNumbers)).toHaveText(first);
      await page.locator('#zoom').click();
      await expect(page.locator('#enlarged ' + cardNumbers)).toHaveText(first);
      await page.locator('#close').click();
      await saveSelection(page, new RegExp(key + '-v[0-9]+-random.pdf$'), 1);
      await random.click();
      const second = await page.locator('#thumbnail ' + cardNumbers).allTextContents();
      expect(new Set([...first, ...second]).size).toBe(2 * size);
      await page.locator('#choose').click();
      const options = page.locator('.pick-item input');
      expect(await options.evaluateAll(inputs => inputs.map(i => i.value)))
        .toEqual(decks[key].slots.filter(Boolean).map(c => c.id));
      await expect(page.locator('.pick-item input:checked')).toHaveCount(size);
      if (letters) {
        await page.locator('.pick-item summary').first().click();
        await expect(page.locator('.pick-item ol').first()).toBeVisible();
      }
      await page.locator('.pick-item', { hasText: second[0] }).locator('input').uncheck();
      await page.locator('#apply-pick').click();
      await expect(page.locator('#paper ' + cardNumbers)).toHaveText(second.slice(1));
      await expect(page.locator('#paper .paper-blank')).toHaveCount(1);
      await saveSelection(page, new RegExp(key + '-v[0-9]+-selected.pdf$'), 1);
    }
  });
}

test('a missing card pack leaves the draw printable and never offers the old PDF', async ({ page }) => {
  await page.route('**/print/files/cards/*.pdf', route => route.fulfill({ status: 404 }));
  await page.goto('/print/');
  await expect(page.locator('#download')).toHaveAttribute('href', /-p1\.pdf$/);
  await page.locator('#random').click();
  await expect(page.locator('#native')).toBeVisible();
  await expect(page.locator('#download')).not.toHaveAttribute('href', /./);
  await expect(page.locator('#print')).toHaveText('印刷・PDF保存');
  await expect(page.locator('#paper ' + cardNumbers)).toHaveCount(8);
  await page.getByRole('radio', { name: '全ページ' }).check();
  await expect(page.locator('#download')).toHaveAttribute('href', /-all\.pdf$/);
});
