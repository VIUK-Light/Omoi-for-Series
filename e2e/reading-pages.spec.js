const { test, expect } = require('@playwright/test');

const pages = {
  couples: '/couples/questions/',
  us: '/us/party-games/',
  'self-care': '/self-care/questions/',
};
const question = page => page.locator('#main-question');

test.describe('JavaScriptを使わない場合', () => {
  test.use({ javaScriptEnabled: false });
  test('質問と画面の説明を読める', async ({ page }) => {
    for (const path of [pages.couples, pages['self-care']]) {
      await page.goto(path);
      await expect(page.locator('li[data-id] .q')).toHaveCount(20);
      await expect(page.locator('li[data-id] .q').last()).toBeVisible();
      await expect(question(page)).not.toBeEmpty();
      await expect(page.getByRole('button')).toHaveCount(0);
    }
    await page.goto(pages.us);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(5);
    await expect(page.locator('[data-try-game] img')).toHaveCount(2);
    await expect(page.locator('[data-try-game] img').first()).toBeVisible();
  });
});

test('Couples: テーマ・前後・ランダム・裏の質問で切り替わる', async ({ page }) => {
  await page.goto(pages.couples);
  const first = await page.locator('li[data-id] .q').first().textContent();
  await expect(question(page)).toHaveText(first);
  await page.getByRole('button', { name: '次の質問', exact: true }).click();
  await expect(question(page)).toHaveText(await page.locator('li[data-id] .q').nth(1).textContent());
  await page.getByRole('button', { name: '前の質問' }).click();
  await expect(question(page)).toHaveText(first);

  await page.getByRole('button', { name: '連絡', exact: true }).click();
  const inGroup = await page.locator('#group-3 .q').allTextContents();
  for (let i = 0; i < 6; i++) {
    expect(inGroup).toContain(await question(page).textContent());
    const before = await question(page).textContent();
    await page.getByRole('button', { name: 'ランダム' }).click();
    await expect(question(page)).not.toHaveText(before);
  }

  await page.getByRole('button', { name: '裏の質問も見る' }).click();
  await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
  await expect(page.locator('.question-card-front')).toHaveAttribute('aria-hidden', 'true');
  await page.getByRole('button', { name: '次の質問', exact: true }).click();
  await expect(page.locator('.question-card-front')).toHaveAttribute('aria-hidden', 'false');
});

test('Couples: 一覧と共有リンクから同じ質問を開き、コピーできる', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(pages.couples);
  const row = page.locator('li[data-id]').nth(11);
  const id = await row.getAttribute('data-id');
  const text = await row.locator('.q').textContent();
  await row.getByRole('link').click();
  await expect(question(page)).toHaveText(text);
  await expect(question(page)).toBeInViewport();
  await page.goto('about:blank');
  await page.goto(`${pages.couples}#q-${id}`);
  await expect(question(page)).toHaveText(text);
  await page.getByRole('button', { name: 'コピー' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(text);
});

test('Self-Care: 答えを求めず、Omoi Liveへ誘導しない', async ({ page }) => {
  await page.goto(pages['self-care']);
  await expect(page.getByRole('main').locator('input, textarea')).toHaveCount(0);
  await expect(page.getByRole('main')).not.toContainText('Omoi Live');
  const stored = () => page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  const storedBefore = await stored();
  const before = await question(page).textContent();
  await page.getByRole('button', { name: 'ほかの問いにする' }).click();
  await expect(question(page)).not.toHaveText(before);
  await expect(page.locator('#follow-up-question')).toBeHidden();
  await page.getByRole('button', { name: 'もう少し考える' }).click();
  await expect(page.locator('#follow-up-question')).toBeVisible();
  const picked = page.locator('li[data-id]').nth(7);
  await picked.locator('a').click();
  await expect(page.locator('[data-reader]')).toBeInViewport();
  await expect(page).toHaveURL(new RegExp(`${pages['self-care']}$`));
  expect(await stored()).toBe(storedBefore);
});

test('Self-Care: リンクで開いたあとに問いを変えると、URLの問いを外す', async ({ page }) => {
  const path = pages['self-care'];
  await page.goto(path);
  const linked = page.locator('li[data-id]').nth(3);
  const id = await linked.getAttribute('data-id');
  const linkedText = await linked.locator('.q').textContent();
  await page.goto(`${path}#q-${id}`);
  await expect(question(page)).toHaveText(linkedText);

  const picked = page.locator('li[data-id]').nth(7);
  await picked.locator('a').click();
  await expect(question(page)).toHaveText(await picked.locator('.q').textContent());
  await expect(page).toHaveURL(new RegExp(`${path}$`));

  await page.goto(`${path}#q-${id}`);
  await expect(question(page)).toHaveText(linkedText);
  await page.getByRole('button', { name: 'ほかの問いにする' }).click();
  await expect(question(page)).not.toHaveText(linkedText);
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
});

test('Party games: お試しは本編と同じ採点で何度でも遊べる', async ({ page }) => {
  await page.goto(pages.us);
  for (const category of ['solo', 'split']) {
    const demo = page.locator(`[data-try-game="${category}"]`);
    for (let i = 0; i < 6; i++) {
      await demo.locator('.us-option').nth(i % 2).click();
      const rows = demo.locator('.us-tally li');
      await expect(rows).toHaveCount(4);
      if (category === 'solo') {
        const picks = await rows.locator('span').allTextContents();
        const points = await rows.locator('strong').allTextContents();
        picks.forEach((pick, n) => {
          const alone = picks.filter(other => other === pick).length === 1;
          expect(points[n]).toMatch(alone ? /^＋[123]点/ : /^かぶり 0点/);
        });
      } else await expect(demo.getByRole('heading')).toHaveText(/ぴったり！|あと\d人！/);
      await demo.getByRole('button', { name: 'もう1回試す' }).click();
      await expect(demo.locator('.us-option').first()).toBeVisible();
    }
  }
});

test('Party games: 開始ボタンから本編のUsへ進める', async ({ page }) => {
  for (const key of ['solo', 'split', 'predict']) {
    await page.goto(pages.us);
    await page.locator(`#${key} .party-start`).click();
    await expect(page).toHaveURL(/\/us\/$/);
    await expect(page.locator('[data-action="choose-offline"]')).toBeVisible();
  }
});

for (const colorScheme of ['light', 'dark']) {
  test(`特集ページは横にはみ出さず、押しやすい大きさを保つ (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const path of Object.values(pages)) {
      await page.goto(path);
      for (const width of [320, 390, 430, 768, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} ${width}`).toBe(width);
        const small = await page.locator('main button:visible').evaluateAll(all =>
          all.filter(el => el.getBoundingClientRect().height < 44).map(el => el.textContent));
        expect(small, `${path} ${width}`).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });
}

test('シリーズのトップには特集へのリンクを並べない', async ({ page }) => {
  await page.goto('/');
  for (const path of Object.values(pages)) await expect(page.locator(`a[href="${path}"]`)).toHaveCount(0);
});
