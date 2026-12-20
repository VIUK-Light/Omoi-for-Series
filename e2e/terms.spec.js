const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });

const terms = page => page.getByRole('link', { name: /^利用規約/ });

test('the hub opens the terms on a narrow screen and links back to the series', async ({ page }) => {
  await page.goto('/');
  await terms(page).click();
  await expect(page).toHaveURL('/terms.html');
  await expect(page.getByRole('heading', { level: 1, name: '利用規約' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Omoi Live');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('link', { name: 'シリーズ一覧へ戻る' }).click();
  await expect(page).toHaveURL('/');
});

test('all series, guides and legacy pages link to the same terms', async ({ page }) => {
  const series = ['couples', 'us', 'adults', 'self-care', 'family', 'friends'];
  for (const path of ['/howto.html', ...series.flatMap(id => [`/${id}/`, `/${id}/howto.html`])]) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(terms(page), path).toBeVisible();
    await expect(terms(page), path).toHaveJSProperty('href', new URL('/terms.html', page.url()).href);
  }
});

for (const series of ['couples', 'us', 'online']) {
  test(`${series}: opening the terms preserves the invitation and keeps its code private`, async ({ page, context }) => {
    const invitation = `/${series}/?room=AB23CD`;
    await page.goto(invitation);
    const name = page.getByPlaceholder('あなたの名前');
    await name.fill('そら');
    const opened = context.waitForEvent('page');
    await terms(page).click();
    const tab = await opened;
    await expect(tab).toHaveURL('/terms.html');
    expect(await tab.evaluate(() => document.referrer)).not.toContain('AB23CD');
    await tab.close();
    await expect(page).toHaveURL(invitation);
    await expect(name).toHaveValue('そら');
  });
}
