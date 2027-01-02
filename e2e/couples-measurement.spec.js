const { test, expect } = require('@playwright/test');

for (const [path, params] of [['/', '?ninja-uid=test&req_id=test'], ['/couples/', '?from=ninja']]) {
  test('campaign visit without ad prompts or measurement on ' + path, async ({page}) => {
    const hits = [];
    await page.addInitScript(() => {
      for (const suffix of ['',':couples']) localStorage.setItem('omoi-for-series:welcome-seen'+suffix,String(Date.now()));
    });
    await page.route(/shinobi\.jp|omoi-ad-referrers|couples\/started|ad-visit\.mjs|measurement\.mjs/, route => {
      hits.push(route.request().url());
      return route.abort();
    });
    await page.goto(path + params);
    if (path === '/') await expect(page.locator('.hub-links .couples')).toBeVisible();
    else await expect(page.locator('#game-prompt')).toBeVisible();
    await expect(page.getByText(/計測しない|同意する/)).toHaveCount(0);
    if (path === '/') await page.locator('.hub-links .couples').click();
    await page.locator('[data-game=lite]').click();
    await page.locator('.choice-guide button').first().press('Enter');
    await page.getByRole('button', {name:/この端末/}).click();
    await page.locator('[data-action=start]').click();
    await expect(page.locator('#question-card')).toBeVisible();
    await expect(page.locator('iframe[sandbox]')).toHaveCount(0);
    expect(hits).toEqual([]);
  });
}
