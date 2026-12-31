const { test, expect } = require('@playwright/test');

test.use({ storageState: { cookies: [], origins: [] }, reducedMotion: 'reduce' });

for (const colorScheme of ['light', 'dark']) {
  test('each series has its own first visit in ' + colorScheme, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.route('https://**/*', route => route.abort());
    for (const id of ['couples', 'adults', 'self-care']) {
      await page.goto('/' + id + '/');
      const modal = page.locator('#welcome:modal');
      await expect(modal).toHaveAccessibleName(new RegExp('Omoi for ' + id, 'i'));
      const count = id === 'couples' ? 6 : 4;
      const button = modal.locator('#welcome-continue');
      const back = modal.getByRole('button', { name: '前の説明に戻る' });
      await expect(back).toBeHidden();
      await button.click();
      await back.click();
      await expect(modal).toHaveAccessibleName(new RegExp('Omoi for ' + id, 'i'));
      const image = modal.locator('img');
      await expect.poll(() => image.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
      for (const [width, height] of [[320, 568], [390, 844], [568, 320], [1280, 800]]) {
        await page.setViewportSize({ width, height });
        await expect(button).toBeInViewport({ ratio: 1 });
        if (width >= 960) expect(await modal.boundingBox()).toMatchObject({ width: 600, height: 500 });
        expect((await image.boundingBox()).width).toBeLessThanOrEqual(88);
        expect(await modal.locator('.welcome-body').evaluate(el =>
          el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
      }
      const copies = new Set();
      for (let step = 1; step <= count; step++) {
        await expect(modal.locator('#welcome-progress')).toHaveText(`${step} / ${count}`);
        await expect(button).toHaveText(step === count ? 'つかってみる' : '次へ');
        await expect.poll(() => image.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
        copies.add(await modal.locator('#welcome-usage').innerText());
        await button.press('Enter');
      }
      expect(copies.size).toBe(count);
      await expect(modal).toHaveCount(0);
      await page.reload();
      await expect(page.locator('.series-return')).toBeVisible();
      await expect(modal).toHaveCount(0);
    }
  });
}

test('first-time invitees can read the guide and keep the room code', async ({ page }) => {
  const now = Date.now();
  await page.clock.setFixedTime(now);
  for (const [id, steps] of [['couples', 6], ['adults', 4]]) {
    const entry = id === 'couples' ? '/couples/invite/' : '/adults/';
    await page.goto(entry + '?room=AB23CD');
    const modal = page.locator('#welcome:modal');
    for (let step = 1; step <= steps; step++) {
      await expect(modal.locator('#welcome-progress')).toHaveText(`${step} / ${steps}`);
      await modal.locator('#welcome-continue').click();
    }
    await expect(modal).toHaveCount(0);
    await expect(page.getByLabel('ルームコード')).toHaveValue('AB23CD');
    await page.getByPlaceholder('あなたの名前').fill('あき');
    await page.goto(entry + '?room=EF23GH');
    await expect(page.getByLabel('ルームコード')).toHaveValue('EF23GH');
    await expect(modal).toHaveCount(0);
  }
  await page.clock.setFixedTime(now + 24 * 60 * 60 * 1000);
  await page.goto('/couples/invite/?room=GH23JK');
  await expect(page.locator('#welcome:modal')).toBeVisible();
  await expect(page.getByLabel('ルームコード')).toHaveValue('GH23JK');
});

test('leaving a guide partway through keeps it available on the next visit', async ({ page }) => {
  await page.goto('/couples/');
  const modal = page.locator('#welcome:modal');
  await modal.getByRole('button', { name: '次へ' }).click();
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await page.reload();
  await expect(modal.locator('#welcome-progress')).toHaveText('1 / 6');
});

for (const [id, choices] of Object.entries({
  couples: { lite: 'ふたりの話', deep: '恋の相談室', quiz: 'ふたりクイズ' },
})) {
  test(id + ': each selection shows its own example on every visit', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(id => localStorage.setItem('omoi-for-series:welcome-seen:' + id, String(Date.now())), id);
    await page.goto('/' + id + '/');
    for (const [key, title] of Object.entries(choices)) {
      for (let visit = 0; visit < 2; visit++) {
        await page.locator(`[data-action="choose-game"][data-game="${key}"]`).click();
        const guide = page.getByRole('dialog', { name: title, exact: true });
        await expect(guide).toBeVisible();
        await expect(guide.locator('#choice-example')).toContainText('？');
        const next = guide.getByRole('button', { name: '次へ' });
        await expect(next).toBeInViewport({ ratio: 1 });
        await next.click();
        await expect(guide).toHaveCount(0);
        await page.locator('[data-action="back-to-games"]').click();
      }
    }
  });
}

test('Us opens the device and game choices directly, with a single optional rule guide', async ({ page }) => {
  await page.goto('/us/?deck=family');
  await page.locator('[data-action="choose-offline"]').click();
  await page.locator('[data-category="predict"]').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('[data-deck="family"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-people="2"]').click();
  await page.locator('[data-rounds="1"]').click();
  await page.locator('[data-action="start"]').click();
  await expect(page.getByRole('dialog', { name: '遊び方' })).toBeVisible();
});
