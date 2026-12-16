const { test, expect } = require('@playwright/test');

const action = (page, action) => page.locator(`[data-action="${action}"]`);
const count = (page, n) => page.locator(`[data-action="sync-count"][data-count="${n}"]`);
const options = page => page.locator('#question-card .us-option-text');
async function checkSize(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
test.use({ reducedMotion: 'reduce' });

test('one tap opens a complete conversation card, without choices stored or sent', async ({ page }) => {
  await page.goto('/');
  await page.locator('.hub-links a[href="us/"]').click();
  await expect(action(page, 'choose-sync')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await page.getByRole('button', { name: /せーのでそろえる/ }).click();
  await expect(page.locator('#main-question')).toBeFocused();
  const { SYNC_CARDS } = await import('../shared/us-sync-cards.mjs');
  const prompt = await page.locator('#main-question').textContent();
  const first = SYNC_CARDS.find(c => c.prompt === prompt);
  await expect(options(page)).toHaveText(first.options.slice(0, 3));
  await expect(page.locator('#us-main input, .us-options button')).toHaveCount(0);
  await action(page, 'sync-flip').click();
  await expect(page.locator('#follow-up-question')).toBeFocused();
  await expect(page.locator('#follow-up-question')).toHaveText(first.followup);
  await expect(page.locator('.question-card-front')).toHaveAttribute('aria-hidden', 'true');
  await action(page, 'sync-flip').click();
  await expect(page.locator('#main-question')).toBeFocused();
  await action(page, 'sync-retry').click();
  await expect(action(page, 'sync-retry')).toHaveCount(0);
  await expect(page.locator('.us-instruction')).toContainText('誰も出さなかった番号');
  await expect(page.locator('#main-question')).toHaveAccessibleDescription(/誰も出さなかった番号/);
  await expect(options(page)).toHaveCount(3);
  await action(page, 'sync-flip').click();
  await action(page, 'sync-flip').click();
  await expect(action(page, 'sync-retry')).toHaveCount(0);
  const seen = new Set();
  for (let i = 0; i < 12; i++) {
    const text = await page.locator('#main-question').textContent();
    const current = SYNC_CARDS.find(c => c.prompt === text);
    expect(seen.has(current.id)).toBe(false);
    seen.add(current.id);
    await expect(options(page)).toHaveText(current.options.slice(0, 3));
    await expect(page.locator('.us-progress')).toContainText(`${i % 3 + 1} / 3`);
    await expect(action(page, 'sync-next')).toHaveText(i % 3 === 2 ? 'もう3枚' : '次のカードへ');
    await action(page, 'sync-next').click();
    await expect(action(page, 'sync-retry')).toBeVisible();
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

test('all sizes offer exactly one distinct option per person and fit a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/us/');
  await action(page, 'choose-sync').click();
  await action(page, 'toggle-large-text').click();
  for (let n = 2; n <= 6; n++) {
    await count(page, n).press('Enter');
    await expect(count(page, n)).toBeFocused();
    for (let i = 0; i < 3; i++) {
      await expect(count(page, n)).toHaveAttribute('aria-pressed', 'true');
      await expect(options(page)).toHaveCount(n);
      expect(new Set(await options(page).allTextContents()).size).toBe(n);
      await expect(page.locator('#question-card .us-choice-number')).toHaveText(
        Array.from({ length: n }, (_, j) => String(j + 1)));
      await checkSize(page);
      await action(page, 'sync-flip').click();
      await expect(page.locator('#follow-up-question')).toBeFocused();
      await checkSize(page);
      await action(page, 'sync-next').click();
    }
  }
  await action(page, 'sync-retry').click();
  await count(page, 6).click();
  await expect(action(page, 'sync-retry')).toHaveCount(0);
  await count(page, 2).click();
  await expect(action(page, 'sync-retry')).toBeVisible();
  await page.reload();
  await expect(action(page, 'choose-sync')).toBeVisible();
});
