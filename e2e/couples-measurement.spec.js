const { test, expect } = require('@playwright/test');

test('Couples only measures the first question after an explicit campaign opt-in', async ({ page }) => {
  const base = 'http://127.0.0.1:4174/couples/';
  const hits = [];
  await page.addInitScript(() => {
    if (window === window.top) localStorage.setItem('omoi-for-series:welcome-seen:couples', '1');
  });
  await page.route('https://x9.shinobi.jp/**', route => {
    hits.push(route.request().frame().url());
    return route.fulfill({ contentType: 'text/javascript', body: "if (window.localStorage === undefined) document.title = 'storage unavailable'" });
  });
  await page.goto(base);
  await expect(page.locator('#game-prompt')).toBeVisible();
  await expect(page.getByText('同意する')).toHaveCount(0);
  await page.goto(base + 'started/');
  await page.goto(base + '?from=ninja');
  await page.getByText('計測しない').click();
  await page.evaluate(() => document.dispatchEvent(new Event('couples:first-question')));
  await expect(page.locator('iframe[sandbox]')).toHaveCount(0);
  expect(hits).toEqual([]);
  await page.goto(base + '?from=ninja');
  await page.getByText('同意する').click();
  await page.locator('[data-game=lite]').click();
  await page.locator('.choice-guide button').first().press('Enter');
  await page.getByRole('button', { name: /この端末/ }).click();
  expect(hits).toEqual([]);
  await page.getByRole('button', { name: 'はじめる', exact: true }).click();
  await expect(page.locator('#question-card')).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new Event('couples:first-question')));
  await expect(page.locator('iframe[src="/couples/started/"]')).toHaveCount(1);
  await expect(page.frameLocator('iframe[src="/couples/started/"]').locator('title')).toHaveJSProperty('textContent', 'storage unavailable');
  await expect.poll(() => hits).toEqual([base + 'started/']);
});
