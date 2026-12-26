const { test, expect } = require('@playwright/test');
const { finishHomeGuide } = require('./home-guide');

const pageDark = 'rgb(11, 13, 16)';
const surface = 'rgb(32, 35, 39)';
const ink = 'rgb(240, 240, 238)';
const muted = 'rgb(185, 185, 181)';

test.use({ colorScheme: 'dark', reducedMotion: 'reduce' });
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
});

test('hub, guides and retired Family/Friends links follow the device theme', async ({ page }) => {
  await page.goto('/');
  await finishHomeGuide(page);
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('.sheet')).toHaveCSS('background-color', pageDark);
  await expect(page.locator('.hub-links a').first()).toHaveCSS('color', muted);
  const colors = await page.locator('.hub-links .series-icon').evaluateAll(links =>
    links.map(link => getComputedStyle(link).backgroundColor));
  expect(new Set(colors).size).toBe(5);

  for (const path of ['/howto.html', '/terms.html', '/adults/howto.html', '/self-care/howto.html', '/teens/howto.html', '/teens/', '/couples/howto.html',
    '/family/', '/family/howto.html', '/friends/', '/friends/howto.html', '/us/howto.html']) {
    await page.goto(path);
    await expect(page.locator('body')).toHaveCSS('background-color', pageDark);
    await expect(page.locator('h1')).toHaveCSS('color', ink);
    if (/^\/(family|friends)\//.test(path)) {
      await expect(page.locator('.us-prose .us-primary')).toHaveCSS('color', 'rgb(23, 26, 29)');
    }
  }
});

for (const series of ['couples', 'adults', 'self-care']) {
  test(series + ': dark settings, warning and both card faces; switching back keeps the card', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/' + series + '/');
    const tint = {
      couples: 'rgb(59, 43, 36)',
      adults: 'rgb(55, 43, 59)',
      'self-care': 'rgb(64, 43, 42)',
    }[series];
    if (series === 'couples') {
      const game = page.locator('[data-game="deep"]');
      await expect(game).toHaveCSS('color', ink);
      await expect(game.locator('img')).toHaveCSS('mix-blend-mode', 'screen');
      await game.press('Enter');
      await page.locator('.choice-guide button').press('Enter');
      await page.keyboard.press('Tab');
      const filter = page.getByRole('button', { name: '性的な話題を含む質問を排除' });
      await expect(filter).toBeFocused();
      await filter.press('Space');
      await expect(filter).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('Tab');
      const live = page.locator('[data-action="choose-live"]');
      await expect(live).toBeFocused();
      await expect(live).toHaveCSS('outline-style', 'solid');
      await page.locator('[data-action="choose-offline"]').click();
      await expect(page.getByRole('heading')).toHaveText('恋の相談室');
    } else {
      if (series === 'adults') await page.locator('[data-action="choose-offline"]').click();
      const deep = page.locator('[data-intensity="deep"]');
      const lite = page.locator('[data-intensity="lite"]');
      await expect(lite).toHaveCSS('background-color', tint);
      await expect(deep).toHaveCSS('background-color', surface);
      await expect(deep.locator('img')).toHaveCSS('filter', 'grayscale(1)');
      await deep.press('Enter');
      await expect(deep).toHaveCSS('outline-style', 'solid');
      await expect(deep).toHaveAttribute('aria-pressed', 'true');
      await expect(lite).toHaveAttribute('aria-pressed', 'false');
      await expect(deep).toHaveCSS('background-color', tint);
      await expect(deep.locator('img')).toHaveCSS('filter', 'none');
      await expect(lite).toHaveCSS('background-color', surface);
      await expect(lite.locator('img')).toHaveCSS('filter', 'grayscale(1)');
      await expect(deep.locator('small')).toHaveCount(0);
      await expect(deep.locator('strong')).toHaveCSS('color',
        series === 'adults' ? 'rgb(218, 180, 223)' : 'rgb(255, 173, 154)');
      await expect(lite.locator('strong')).toHaveCSS('color', ink);
    }
    const start = page.locator('[data-action="start"]');
    await expect(start).toBeEnabled();
    await expect(start).toHaveCSS('color', 'rgb(23, 26, 29)');
    await start.click();
    if (series === 'adults') {
      await expect(page.locator('.deep-warning-card')).toHaveCSS('background-color', surface);
      await page.locator('[data-action="confirm-deep"]').click();
    }
    await expect(page.locator('.question-card-front')).toHaveCSS('background-color', surface);
    const stack = await page.locator('.card-stage').evaluate(el => getComputedStyle(el, '::before').backgroundColor);
    expect(stack).toBe('rgb(43, 48, 54)');
    await expect(page.locator('#main-question')).toHaveCSS('color', ink);
    await page.locator('[data-action="reveal"]').click();
    const back = page.locator('.question-card-back');
    await expect(back).toHaveAttribute('aria-hidden', 'false');
    await expect(page.locator('#follow-up-question')).toHaveCSS('color', ink);
    await expect(back).toHaveCSS('background-color', tint);
    const id = await page.locator('#question-card').getAttribute('data-question-id');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(back).not.toHaveCSS('background-color', tint);
    await expect(page.locator('#question-card')).toHaveAttribute('data-question-id', id);
    await expect(back).toHaveAttribute('aria-hidden', 'false');
  });
}

test('Couples, Adults and Us Live invitation forms keep text and keyboard focus visible', async ({ page }) => {
  for (const series of ['couples', 'adults', 'online']) {
    await page.goto('/' + series + '/?room=AB23CD');
    const code = page.locator(series === 'online' ? '#online-code' : `#${series}-online-code`);
    await expect(code).toHaveValue('AB23CD');
    await code.focus();
    await expect(code).toHaveCSS('background-color', surface);
    await expect(code).toHaveCSS('color', ink);
    await expect(code).toHaveCSS('outline-style', 'solid');
  }
});

test('the single theme button follows the device until a preference is saved', async ({ page }) => {
  await page.goto('/');
  await finishHomeGuide(page);
  const mode = page.getByRole('button');
  await expect(mode).toHaveAccessibleName('ライトモードに切り替え');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(mode).toHaveAccessibleName('ダークモードに切り替え');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(mode).toHaveAccessibleName('ライトモードに切り替え');
  await mode.click();
  await page.reload();
  await expect(mode).toHaveAccessibleName('ダークモードに切り替え');
  await expect(page.locator('.sheet')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await mode.click();
  await expect(mode).toHaveAccessibleName('ライトモードに切り替え');
  await expect(page.locator('.sheet')).toHaveCSS('background-color', pageDark);
});
