const { test, expect } = require('@playwright/test');

test('hub opens a series and renders its setup screen', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Omoi for Series/);
  await expect(page.getByRole('heading', { name: 'Omoi for Series' })).toBeVisible();
  await page.getByRole('link', { name: /Couples/ }).click();

  await expect(page).toHaveURL(/\/couples\/$/);
  await expect(page.getByRole('button', { name: /Omoi Live/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /通常のOmoi/ })).toBeVisible();
  await page.getByRole('button', { name: /通常のOmoi/ }).click();
  await expect(page.getByRole('heading', { name: 'カップルのための質問カード' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lite' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Deep' })).toBeVisible();
});

test('Self-Care shows its question card heading', async ({ page }) => {
  await page.goto('/self-care/');
  await expect(page.getByRole('heading', { level: 1, name: 'セルフケア向けの質問カード', exact: true })).toBeVisible();
});

for (const series of ['adults', 'self-care', 'couples']) {
  test(`${series}: keyboard focus follows setup choices`, async ({ page }) => {
    await page.goto(`/${series}/`);
    if (series === 'couples') await page.locator('[data-action="choose-offline"]').click();
    const start = page.locator('[data-action="start"]');
    await expect(start).toBeEnabled();

    const normal = page.locator('[data-style="normal"]');
    await normal.press('Enter');
    await expect(normal).toHaveAttribute('aria-pressed', 'true');
    await expect(normal).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-style="deep-dive"]')).toBeFocused();

    const deep = page.locator('[data-intensity="deep"]');
    await deep.press('Space');
    await expect(deep).toHaveAttribute('aria-pressed', 'true');
    await expect(deep).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(series === 'couples' ? start : normal).toBeFocused();
  });
}

test('all four series and the age notice fit on the home screen', async ({ page }) => {
  await page.goto('/');
  const links = page.getByRole('navigation', { name: 'シリーズ一覧' }).getByRole('link');
  await expect(links).toHaveCount(4);
  await expect(links.nth(2)).toContainText('18歳以上');
  await expect(page.getByRole('link', { name: '使い方' })).toHaveAttribute('href', 'howto.html');
  for (const [width, height] of [[320, 568], [390, 844], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await expect(links.last()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
