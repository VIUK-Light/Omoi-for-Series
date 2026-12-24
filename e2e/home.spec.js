const { test, expect } = require('@playwright/test');

test('hub opens a series and renders its setup screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '閉じる' }).click();

  await expect(page).toHaveTitle(/Omoi for Series/);
  await expect(page.getByRole('heading', { name: 'Omoi for Series' })).toBeVisible();
  await page.getByRole('link', { name: /Couples/ }).click();

  await expect(page).toHaveURL(/\/couples\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ゲームを選ぶ');
  await page.getByRole('button', { name: /ふたりの話/ }).click();
  await expect(page.getByRole('button', { name: /Omoi Live/ })).toBeVisible();
  await page.getByRole('button', { name: /この端末/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ふたりの話');
  await expect(page.locator('[data-style]')).toHaveCount(2);
});

test('each series entry has a direct way back to the series selection', async ({ page }) => {
  for (const series of ['couples', 'us', 'adults', 'self-care']) {
    await page.goto(`/${series}/`);
    const back = page.getByRole('link', { name: /シリーズ選択へ戻る$/ });
    await expect(back).toHaveAttribute('href', '../');
    await back.click();
    if (series === 'couples') await page.getByRole('button', { name: '閉じる' }).click();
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

test('all four series and the Adults label fit on the home screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '閉じる' }).click();
  const links = page.getByRole('navigation', { name: 'シリーズ一覧' }).getByRole('link');
  await expect(links).toHaveCount(4);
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
    await page.getByRole('button', { name: '閉じる' }).click();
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

const welcome = page => page.getByRole('dialog', { name: '誰と遊びますか？' });

test('the first visit guide opens once and remains available from 使い方', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const sheet = welcome(page);
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('navigation').getByRole('link')).toHaveCount(4);
  await expect(sheet).toContainText('この端末');
  await expect(sheet).toContainText('Omoi Live');
  await expect(sheet.getByRole('link', { name: '詳しい使い方を見る' })).toBeInViewport({ ratio: 1 });
  await sheet.getByRole('button', { name: '閉じる' }).click();
  await expect(sheet).toBeHidden();
  await page.reload();
  await expect(sheet).toBeHidden();
  const help = page.getByRole('link', { name: '使い方', exact: true });
  await help.click();
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toBeFocused();
  await help.click();
  await sheet.getByRole('link', { name: '詳しい使い方を見る' }).click();
  await expect(page).toHaveURL('/howto.html');
});

test('the guide links directly to each series and stays closed on return', async ({ page }) => {
  await page.goto('/');
  for (const series of ['couples', 'us', 'adults', 'self-care']) {
    if (series !== 'couples') await page.getByRole('link', { name: '使い方', exact: true }).click();
    await welcome(page).locator('a[href="' + series + '/"]').click();
    await expect(page).toHaveURL('/' + series + '/');
    await page.goBack();
    await expect(welcome(page)).toBeHidden();
  }
});

test('a blocked localStorage falls back to the tab and the sheet can be dragged down', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const sheet = welcome(page);
  await expect(sheet).toHaveCSS('animation-name', 'none');
  const title = await sheet.getByRole('heading').boundingBox();
  await page.mouse.move(title.x + 10, title.y + 8);
  await page.mouse.down();
  await page.mouse.move(title.x + 10, title.y + 110, { steps: 5 });
  await page.mouse.up();
  await expect(sheet).toBeHidden();
  await page.reload();
  await expect(sheet).toBeHidden();
  await page.getByRole('link', { name: '使い方', exact: true }).click();
  await expect(sheet).toHaveCSS('transform', 'none');
});
