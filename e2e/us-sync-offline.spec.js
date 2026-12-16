const { test, expect } = require('@playwright/test');

const action = (page, action) => page.locator(`[data-action="${action}"]`);
const count = (page, n) => page.locator(`[data-action="sync-count"][data-count="${n}"]`);
const options = page => page.locator('#question-card .us-option-text');
async function pick(page, ...numbers) {
  for (const n of numbers) await page.locator(`[data-number="${n}"]`).click();
}
async function checkSize(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
test.use({ reducedMotion: 'reduce' });

test('rules before dealing, automatic collision, retry, score and new hands without storage or requests', async ({ page }) => {
  await page.goto('/');
  await page.locator('.hub-links a[href="us/"]').click();
  await expect(action(page, 'choose-sync')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await page.getByRole('button', { name: /かぶらず選べ！/ }).click();
  await expect(page.locator('.us-example')).toContainText('1か2で再挑戦');
  await expect(page.locator('#question-card')).toHaveCount(0);
  await action(page, 'finish').click();
  await expect(action(page, 'choose-sync')).toBeFocused();
  await action(page, 'choose-sync').click();
  await expect(action(page, 'sync-start')).toHaveText('3人ではじめる');
  await action(page, 'sync-start').click();
  await expect(page.locator('#main-question')).toBeFocused();
  const { SYNC_CARDS } = await import('../shared/us-sync-cards.mjs');
  const prompt = await page.locator('#main-question').textContent();
  const first = SYNC_CARDS.find(c => c.prompt === prompt);
  await pick(page, 1, 1, 3);
  await expect(action(page, 'sync-retry')).toBeVisible();
  await action(page, 'sync-flip').click();
  await expect(page.locator('#follow-up-question')).toBeFocused();
  await expect(page.locator('#follow-up-question')).toHaveText(first.followup);
  await expect(page.locator('.question-card-front')).toHaveAttribute('aria-hidden', 'true');
  await action(page, 'sync-flip').click();
  await expect(page.locator('#main-question')).toBeFocused();
  await action(page, 'sync-retry').click();
  await expect(action(page, 'sync-retry')).toHaveCount(0);
  await expect(page.locator('#main-question')).toHaveAccessibleDescription(/かぶった2人/);
  await expect(page.locator('[data-number="3"]')).toBeDisabled();
  await pick(page, 1, 1);
  await expect(action(page, 'sync-retry')).toHaveCount(0);
  await expect(page.locator('.us-instruction')).toContainText('またかぶった');
  const seen = new Set();
  for (let i = 0; i < 12; i++) {
    if (i && i % 3 === 0) await action(page, 'sync-start').click();
    const text = await page.locator('#main-question').textContent();
    const current = SYNC_CARDS.find(c => c.prompt === text);
    expect(seen.has(current.id)).toBe(false);
    seen.add(current.id);
    await expect(options(page)).toHaveText(current.options.slice(0, 3));
    await expect(page.locator('.us-progress')).toContainText(`${i % 3 + 1} / 3`);
    if (i) await pick(page, 1, 2, 3);
    if (i === 1) {
      await action(page, 'sync-undo').click();
      await expect(page.locator('.us-progress')).toContainText('0点・2点で勝ち');
      await pick(page, 3);
    }
    await expect(action(page, 'sync-next')).toHaveText(i % 3 === 2 ? '結果を見る' : '次のカードへ');
    await action(page, 'sync-next').click();
    if (i % 3 === 2) {
      await expect(page.locator('.us-result')).toContainText('勝ち');
      await expect(page.locator('.us-result')).toContainText(i === 2 ? '2 / 3 点' : '3 / 3 点');
    }
  }
  expect(seen.size).toBe(12);
  await action(page, 'finish').click();
  await expect(action(page, 'choose-sync')).toBeFocused();
  await expect(action(page, 'choose-offline')).toBeVisible();
  await expect(action(page, 'choose-shop')).toBeVisible();
  await expect(action(page, 'choose-live')).toBeVisible();
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []]);
});

test('all group sizes, keyboard, pass, retry and large text fit a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/us/');
  for (let n = 2; n <= 6; n++) {
    await action(page, 'choose-sync').click();
    await count(page, n).press('Enter');
    await expect(count(page, n)).toBeFocused();
    await expect(count(page, n)).toHaveAttribute('aria-pressed', 'true');
    await checkSize(page);
    await action(page, 'sync-start').press('Enter');
    if (n === 2) await action(page, 'toggle-large-text').click();
    for (let i = 0; i < 3; i++) {
      await expect(options(page)).toHaveCount(n);
      expect(new Set(await options(page).allTextContents()).size).toBe(n);
      await expect(page.locator('#question-card .us-choice-number')).toHaveText(
        Array.from({ length: n }, (_, j) => String(j + 1)));
      await checkSize(page);
      if (i === 0) {
        await pick(page, ...Array(n).fill(1));
        await action(page, 'sync-retry').click();
        await pick(page, ...Array.from({length: n}, (_, j) => j + 1));
        await action(page, 'sync-flip').click();
        await expect(page.locator('#follow-up-question')).toBeFocused();
        await checkSize(page);
        await action(page, 'sync-flip').click();
      }
      await action(page, 'sync-next').click();
    }
    await expect(page.locator('.us-result')).toContainText('負け');
    await expect(page.locator('.us-result')).toContainText('1 / 3 点');
    await action(page, 'finish').click();
  }
  await action(page, 'choose-sync').click();
  await action(page, 'sync-start').click();
  await page.reload();
  await expect(action(page, 'choose-sync')).toBeVisible();
});
