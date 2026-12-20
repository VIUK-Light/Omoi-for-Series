const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 320, height: 650 }, reducedMotion: 'reduce' });

const games = {
  couples: ['ふたりの話', '恋の相談室', 'ふたりクイズ'],
  adults: ['ふたりの好み', '心の奥の話'],
  'self-care': ['今日の自分', '心の奥を探る'],
};

async function checkMenu(page, selector, titles) {
  const menu = page.locator(selector);
  await expect(menu.locator('strong')).toHaveText(titles);
  await expect(menu.locator('img')).toHaveCount(titles.length);
  await expect.poll(() => menu.locator('img').evaluateAll(images =>
    images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
}

for (const [series, titles] of Object.entries(games)) {
  test(series + ': choose the device before the illustrated game when both devices are available', async ({ page }) => {
    await page.route('https://**/*', route => route.abort());
    await page.goto('/' + series + '/');
    if (series !== 'self-care') {
      await checkMenu(page, '.series-preview', titles);
      await expect(page.locator('.series-preview :is(button, a), [data-intensity]')).toHaveCount(0);
      await expect(page.locator('[data-action="choose-live"]')).toBeInViewport();
      await page.locator('[data-action="choose-offline"]').click();
    }
    await checkMenu(page, '.series-covers', titles.slice(0, 2));
    await expect(page.locator('.series-devices')).toHaveCount(0);
    const selected = page.locator('.series-cover[aria-pressed="true"] strong');
    await expect(selected).toHaveText(titles[0]);
    await page.locator('[data-intensity="deep"]').click();
    await expect(selected).toHaveText(titles[1]);
    if (series === 'self-care') return;
    await page.locator('[data-action="back-to-mode"]').click();
    await page.locator('[data-action="choose-live"]').click();
    await page.locator('[data-action="live-create"]').click();
    await checkMenu(page, '.series-covers', titles);
    if (series === 'couples') {
      await page.locator('[data-intensity="quiz"]').click();
      await expect(selected).toHaveText(titles[2]);
    }
  });
}
