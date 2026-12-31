const { test, expect } = require('@playwright/test');
const { finishHomeGuide } = require('./home-guide');

test('hub opens a series and renders its setup screen', async ({ page }) => {
  await page.goto('/');
  await finishHomeGuide(page);

  await expect(page).toHaveTitle(/Omoi for Series/);
  await expect(page.getByRole('heading', { name: 'Omoi for Series' })).toBeVisible();
  await page.getByRole('link', { name: /Couples/ }).click();

  await expect(page).toHaveURL(/\/couples\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日はどれにする？');
  await page.getByRole('button', { name: /ふたりの話/ }).click();
  await page.locator('.choice-guide button').press('Enter');
  await expect(page.getByRole('button', { name: /Omoi Live/ })).toBeVisible();
  await page.getByRole('button', { name: /この端末/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ふたりの話');
  await expect(page.locator('[data-style]')).toHaveCount(2);
});

test('each series entry has a direct way back to the series selection', async ({ page }) => {
  for (const series of ['couples', 'us', 'adults', 'self-care', 'teens']) {
    await page.goto(`/${series}/`);
    await expect(page.locator('#welcome')).toHaveCount(0);
    await expect(page.locator('.site-copyright')).toHaveText('© 2026-2027 VIUK-Light');
    const back = page.getByRole('link', { name: /シリーズ選択へ戻る$/ });
    await expect(back).toHaveAttribute('href', '../');
    const gap = await page.locator('.series-return').evaluate(footer => {
      const [back, terms] = footer.querySelectorAll('a');
      return terms.getBoundingClientRect().top - back.getBoundingClientRect().bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(0);
    await back.click();
    if (series === 'couples') await finishHomeGuide(page);
    await expect(page.getByRole('navigation', { name: 'シリーズ一覧' })).toBeVisible();
  }
});

test('Self-Care shows its question card heading', async ({ page }) => {
  await page.goto('/self-care/');
  await expect(page.getByRole('heading', { level: 1, name: 'セルフケア向けの質問カード', exact: true })).toBeVisible();
});

for (const series of ['adults', 'self-care', 'couples']) {
  test(`${series}: keyboard focus follows setup choices`, async ({ page }) => {
    await page.goto(`/${series}/`);
    if (series === 'couples') await page.locator('[data-game="lite"]').click();
    if (series === 'couples') await page.locator('.choice-guide button').press('Enter');
    if (series === 'couples' || series === 'adults') await page.locator('[data-action="choose-offline"]').click();
    const start = page.locator('[data-action="start"]');
    await expect(start).toBeEnabled();

    const normal = page.locator('[data-style="normal"]');
    await normal.press('Enter');
    await expect(normal).toHaveAttribute('aria-pressed', 'true');
    await expect(normal).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-style="deep-dive"]')).toBeFocused();

    if (series === 'couples') {
      await page.locator('[data-action="back-to-mode"]').press('Enter');
      await expect(page.locator('[data-action="choose-offline"]')).toBeFocused();
      await page.locator('[data-action="back-to-games"]').press('Enter');
      await expect(page.locator('[data-game="lite"]')).toBeFocused();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Space');
      await page.locator('.choice-guide button').press('Enter');
      await expect(page.getByRole('heading')).toHaveText('恋の相談室');
      await page.locator('[data-action="choose-offline"]').press('Enter');
      await page.keyboard.press('Tab');
      const filter = page.getByRole('button', { name: '性的な話題を含む質問を排除' });
      await expect(filter).toBeFocused();
      await page.keyboard.press('Space');
      await expect(filter).toHaveAttribute('aria-pressed', 'true');
      await expect(filter).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(start).toBeFocused();
      return;
    }
    const deep = page.locator('[data-intensity="deep"]');
    await deep.press('Space');
    await expect(deep).toHaveAttribute('aria-pressed', 'true');
    await expect(deep).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(normal).toBeFocused();
  });
}

test('all five series and the Adults label fit on the home screen', async ({ page }) => {
  await page.goto('/');
  await finishHomeGuide(page);
  const links = page.getByRole('navigation', { name: 'シリーズ一覧' }).getByRole('link');
  await expect(links).toHaveCount(5);
  await expect(links.last()).toHaveAttribute('href', 'teens/');
  await expect(links.nth(2)).toContainText('大人向け');
  await expect(page.getByRole('link', { name: '使い方' })).toHaveAttribute('href', 'howto.html');
  for (const [width, height] of [[320, 568], [390, 844], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await expect(links.last()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`series and Us navigation respect reduced motion (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const motion = reducedMotion === 'no-preference';
    const animation = (selector, name) => expect(page.locator(selector).first()).toHaveCSS('animation-name', motion ? name : 'none');
    await page.goto('/');
    await finishHomeGuide(page);
    await animation('.hub-links a', 'series-in');
    await page.locator('.hub-links a[href="us/"]').click();
    await animation('.us-modes', 'content-in');
    await expect(page.locator('.us-modes strong')).toHaveText(['Omoi Live', 'この端末']);
    await page.locator('[data-action="choose-offline"]').click();
    await page.locator('[data-action="choose-game"][data-category="predict"]').click();
    await page.locator('[data-action="show-intro"]').click();
    for (const action of ['intro-next', 'intro-prev']) {
      await page.locator(`[data-action="${action}"]`).click();
      await animation('.us-rule-card', 'content-in');
      if (motion) {
        const offset = await page.locator('.us-rule-card').evaluate(el => getComputedStyle(el).getPropertyValue('--enter-x'));
        expect(Math.sign(parseFloat(offset))).toBe(action === 'intro-next' ? 1 : -1);
      }
    }
    await page.locator('[data-action="intro-skip"]').click();
    await page.locator('[data-deck="everyone"]').click();
    await animation('fieldset:has([data-people])', 'content-in');
    await expect(page.locator('fieldset:has([data-deck])')).toHaveCSS('animation-name', 'none');
  });
}

const welcome = page => page.locator('#welcome');

test('the first visit guide explains play, introduces v3 and leaves the hub ready to use', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const dialog = welcome(page);
  await expect(dialog).toHaveAccessibleName('Omoi for Seriesへようこそ');
  await expect(dialog.locator('#welcome-usage')).toContainText('交代で答えてみましょう');
  await expect(dialog.locator('a, select, input')).toHaveCount(0);
  await expect(dialog.locator('.welcome-top')).not.toHaveText(/1\s*\/\s*2/);
  await expect(dialog.getByRole('button')).toHaveCount(1);
  const card = dialog.locator('#question-card');
  const copy = require('../shared/display-copy/couples.json').questions['love-1-2'];
  await expect(card).toHaveAttribute('data-question-id', 'love-1-2');
  await expect(card.locator('#main-question')).toHaveText(copy.text.mobile);
  await expect(card.locator('#follow-up-question')).toHaveText(copy.followUp.mobile);
  await expect(dialog.locator('.card-stage')).toHaveCSS('animation-name', 'card-deal');
  await expect(card.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
  await expect(dialog.locator('#welcome-v3')).toBeHidden();
  const next = dialog.getByRole('button', { name: '次へ' });
  await expect(next).toBeInViewport({ ratio: 1 });
  await next.click();
  await expect(dialog).toHaveAccessibleName('Omoi for Series v3.1');
  await expect(dialog.locator('.welcome-top')).not.toHaveText(/2\s*\/\s*2/);
  await expect(dialog.getByRole('button')).toHaveCount(1);
  await expect(dialog.locator('#welcome-usage')).toBeHidden();
  await expect(dialog.locator('dt')).toHaveText(['Teens', 'Us', 'ふたりクイズ', 'Omoi Live']);
  await expect(dialog.locator('dd').last()).toContainText('招待リンク');
  const start = dialog.getByRole('button', { name: 'つかってみる' });
  await expect(start).toBeInViewport({ ratio: 1 });
  await start.click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL('/');
  const couples = page.getByRole('link', { name: /Couples/ });
  await expect(couples).toBeFocused();
  await couples.click();
  for (const name of ['ふたりの話', '次へ', 'この端末', '深掘り', 'はじめる']) {
    await page.getByRole('button', { name }).click();
  }
  await expect(page.locator('#main-question')).toBeVisible();
  await page.getByRole('button', { name: 'さらに話す' }).click();
  await expect(page.locator('[data-action="next"]')).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
});

test('a reload after completion skips the guide and the footer has no replay button', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 320 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const dialog = welcome(page);
  await expect(dialog.locator('.card-stage')).toHaveCSS('animation-name', 'none');
  await expect(dialog.locator('.question-card-inner')).toHaveCSS('transition-duration', '0s');
  await dialog.locator('.welcome-body').evaluate(el => { el.scrollTop = el.scrollHeight; });
  const next = dialog.getByRole('button', { name: '次へ' });
  await next.click();
  await expect(dialog.locator('.welcome-body')).toHaveJSProperty('scrollTop', 0);
  await expect(dialog.locator('dl div').first()).toHaveCSS('animation-name', 'none');
  await dialog.getByRole('button', { name: 'つかってみる' }).click();
  await page.reload();
  await expect(dialog).toBeHidden();
  await expect(page.locator('footer button')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '使い方' })).toBeVisible();
});

test('the old welcome flag expires and the 24 hours start at completion', async ({ page }) => {
  const key = 'omoi-for-series:welcome-seen';
  const completedAt = Date.UTC(2027, 0, 1, 12);
  const expiresAt = completedAt + 24 * 60 * 60 * 1000;
  await page.clock.setFixedTime(completedAt - 60000);
  await page.goto('/howto.html');
  await page.evaluate(key => localStorage.setItem(key, '1'), key);
  await page.goto('/');
  const dialog = welcome(page);
  await expect(dialog).toBeVisible();
  await page.clock.setFixedTime(completedAt);
  await finishHomeGuide(page);

  await page.clock.setFixedTime(expiresAt - 1);
  await page.reload();
  await expect(dialog).toBeHidden();
  await page.clock.setFixedTime(expiresAt);
  await page.reload();
  await expect(dialog).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBeNull();
  await finishHomeGuide(page);
  await page.reload();
  await expect(dialog).toBeHidden();
});

test('the guide stays centered with a readable Couples card and one action in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const dialog = welcome(page);
  await expect(page.locator('#welcome:modal')).toBeVisible();
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expect(dialog.locator('.question-card-front')).toHaveCSS('background-color',
      colorScheme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(32, 35, 39)');
  }
  const buttons = new Map();
  for (const label of ['次へ', 'つかってみる']) {
    for (const [width, height] of [[320, 568], [390, 844], [640, 320], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      const box = await dialog.boundingBox();
      expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0);
      expect(box.y + box.height / 2).toBeCloseTo(height / 2, 0);
      expect(Math.min(box.x, box.y)).toBeGreaterThanOrEqual(15);
      await expect(dialog.locator('.welcome-body')).toBeInViewport({ ratio: 1 });
      const overflow = await dialog.locator('.welcome-body').evaluate(el =>
        el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight);
      expect(overflow).toBe(false);
      const lines = await dialog.locator('#welcome-title').evaluate(el =>
        Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)));
      expect(lines).toBe(1);
      const action = dialog.getByRole('button', { name: label });
      await expect(action).toBeInViewport({ ratio: 1 });
      if (label === '次へ') {
        await expect(dialog.locator('#question-card')).toBeInViewport({ ratio: 1 });
        buttons.set(width, await action.boundingBox());
      } else {
        await expect(dialog.locator('#welcome-preview')).toBeHidden();
        expect(await action.boundingBox()).toEqual(buttons.get(width));
      }
    }
    await dialog.getByRole('button', { name: label }).click();
  }
});

test('only つかってみる dismisses the guide, even with localStorage blocked', async ({ page }) => {
  const now = Date.now();
  await page.clock.setFixedTime(now);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const dialog = welcome(page);
  await expect(dialog).toHaveCSS('animation-name', 'none');
  const { width, height } = page.viewportSize();
  await page.reload();
  await expect(dialog).toBeVisible();
  for (const label of ['次へ', 'つかってみる']) {
    await page.mouse.click(width / 2, height - 4);
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: label }).press('Enter');
  }
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(dialog).toBeHidden();
  await page.clock.setFixedTime(now + 24 * 60 * 60 * 1000);
  await page.reload();
  await expect(dialog).toBeVisible();
});

test('the guide links to each series and its instructions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://**/*', route => route.abort());
  await page.goto('/');
  await finishHomeGuide(page);
  await page.getByRole('link', { name: '使い方' }).click();
  await expect(page).toHaveURL('/howto.html');
  for (const id of ['couples', 'us', 'adults', 'self-care', 'teens']) {
    const links = page.locator(`.guide-series [data-audience="${id}"] a`);
    await expect(links.first()).toHaveAttribute('href', id + '/');
    await expect(links.last()).toHaveAttribute('href', id + '/howto.html');
  }
});

for (const [width, height] of [[320, 568], [390, 844], [960, 720], [1024, 500], [1464, 800]]) {
  test(`the wordmark stays at the home position at ${width}x${height}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('https://**/*', route => route.abort());
    await page.addInitScript(() => localStorage.setItem('omoi-for-series:welcome-seen', String(Date.now())));
    await page.setViewportSize({ width, height });
    let origin;
    for (const path of ['/', '/howto.html', '/couples/', '/us/', '/adults/', '/self-care/', '/teens/']) {
      await page.goto(path);
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      const logo = page.locator('header .brand-target');
      await expect(logo).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const { x, y } = await page.locator('header > :first-child').first().boundingBox();
      if (path === '/' && width >= 960) {
        const header = await page.locator('.sheet > header').boundingBox();
        const main = await page.locator('#series').boundingBox();
        expect(x).toBe(main.x);
        expect(header.width).toBe(main.width);
      }
      origin ??= { x, y };
      expect(x, path).toBeCloseTo(origin.x, 1);
      expect(y, path).toBeCloseTo(origin.y, 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(await logo.evaluate(el => getComputedStyle(el).color !== getComputedStyle(el.parentElement).color)).toBe(true);
    }
  });
}
