const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 320, height: 650 }, reducedMotion: 'reduce' });

const games = {
  adults: ['Lite', 'Deep'],
  'self-care': ['Lite', 'Deep'],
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
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(page.locator('[data-action="start"]')).toBeInViewport({ ratio: 1 });
    const images = page.locator('.series-cover img');
    expect(await images.evaluateAll(items => items.every(image => image.width <= 48))).toBe(true);
    await page.locator('[data-intensity="deep"]').click();
    await expect(selected).toHaveText(titles[1]);
    await page.setViewportSize({ width: 1464, height: 828 });
    expect(await images.evaluateAll(items => items.every(image => image.width <= 60))).toBe(true);
    await expect(images.first()).toHaveCSS('filter', 'grayscale(1)');
    await expect(images.last()).toHaveCSS('filter', 'none');
    await expect(page.getByRole('group', { name: 'レベル' })).toBeVisible();
    await expect(page.locator('.selection-content :is(small, .page-intro)')).toHaveCount(0);
    await expect(page.getByText('シリーズ選択へ戻る')).toHaveAttribute('href', '../');
    if (series === 'self-care') return;
    await page.setViewportSize({ width: 320, height: 650 });
    await page.locator('[data-action="back-to-mode"]').click();
    await page.locator('[data-action="choose-live"]').click();
    await page.locator('[data-action="live-create"]').click();
    await checkMenu(page, '.series-covers', titles);
  });
}

test('Couples starts with three illustrated games and only asks for a name in Live', async ({ page }) => {
  const actions = name => page.locator(`[data-action="${name}"]`);
  const name = page.getByLabel('あなたの名前');
  await page.goto('/couples/');
  const games = page.getByRole('group', { name: '今日はどれにする？' });
  await expect(games.getByRole('button')).toHaveCount(3);
  const talk = games.getByRole('group', { name: '質問や相談に答える' });
  await expect(talk.getByRole('button')).toHaveText(['ふたりの話', '恋の相談室']);
  await expect(games.getByRole('button', { name: /ふたりクイズ.*Live 限定/ })).toBeVisible();
  await checkMenu(page, '.couples-list', ['ふたりの話', '恋の相談室', 'ふたりクイズ']);
  await page.setViewportSize({ width: 1464, height: 828 });
  await expect(page.locator('.couples-list')).toHaveCSS('width', '696px');
  const quiz = games.getByRole('group', { name: '3択で本音を当てる' });
  const pairBox = await talk.boundingBox();
  const quizBox = await quiz.boundingBox();
  expect(quizBox.y).toBe(pairBox.y);
  expect(quizBox.x).toBeGreaterThan(pairBox.x + pairBox.width);
  const buttons = await talk.getByRole('button').evaluateAll(rows => rows.map(row => row.offsetTop));
  expect(buttons[0]).toBe(buttons[1]);
  for (const [width, height] of [[320, 568], [360, 740], [390, 844], [568, 320], [667, 375]]) {
    await page.setViewportSize({ width, height });
    if (width < 540) {
      const pair = await talk.boundingBox();
      expect((await quiz.boundingBox()).y).toBeGreaterThan(pair.y + pair.height);
    }
    await expect(actions('live-join')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.couples-row small')).toHaveCount(0);
    const back = page.getByText('シリーズ選択へ戻る');
    await expect(back).toBeInViewport({ ratio: 1 });
    const joinBox = await actions('live-join').boundingBox();
    expect((await back.boundingBox()).y).toBeGreaterThan(joinBox.y + joinBox.height);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(actions('live-join')).toBeInViewport({ ratio: 1 });
  await expect(actions('choose-live')).toHaveCount(0);
  await expect(name).toHaveCount(0);
  for (const [game, title] of [['lite', 'ふたりの話'], ['deep', '恋の相談室']]) {
    const row = page.locator(`[data-game="${game}"]`);
    await row.click();
    await page.locator('.choice-guide button').press('Enter');
    await expect(page.getByRole('heading')).toHaveText(title);
    await expect(page.getByText('どの端末で遊ぶ？')).toBeVisible();
    await expect(page.locator('input')).toHaveCount(0);
    await expect(actions('choose-offline')).toBeInViewport({ ratio: 1 });
    await actions('choose-offline').click();
    await expect(page.locator('input')).toHaveCount(0);
    await expect(actions('start')).toBeEnabled();
    await actions('back-to-mode').click();
    await actions('choose-live').click();
    await expect(name).toBeVisible();
    await expect(page.locator('#couples-online-code')).toHaveCount(0);
    await actions('back-to-mode').click();
    await expect(name).toHaveCount(0);
    await actions('back-to-games').click();
    await expect(row).toBeFocused();
  }
  await page.locator('[data-game="quiz"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await expect(actions('choose-offline')).toHaveCount(0);
  await expect(actions('start-live-create')).toBeEnabled();
  await expect(name).toBeVisible();
  await actions('back-to-games').click();
  await actions('live-join').click();
  await expect(name).toBeVisible();
  await expect(page.getByLabel('ルームコード')).toBeVisible();
  await expect(actions('start-live-join')).toBeEnabled();
  await name.press('Enter');
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription('名前とルームコードを入力してください。');
  await expect(name).toBeInViewport({ ratio: 1 });
  await name.fill('はる');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('Couples Deep remembers the filter and draws only the 21 eligible letters offline', async ({ page }) => {
  const filter = page.getByRole('button', { name: '性的な話題を含む質問を排除' });
  await page.goto('/couples/');
  await page.locator('[data-game="lite"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await expect(filter).toHaveCount(0);
  await page.locator('[data-action="back-to-games"]').click();
  await page.locator('[data-game="deep"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await expect(filter).toHaveAttribute('aria-pressed', 'false');
  await filter.click();
  await page.reload();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-action="choose-offline"]').click();
  await filter.click();
  await expect(filter).toHaveAttribute('aria-pressed', 'false');
  await filter.click();
  await page.locator('[data-action="start"]').click();
  const seen = [];
  const eligible = ['011','015','016','017','024','028','133','134','135','139','140','143','144','146','147','149','151','152','153','154','155'];
  for (let i = 0; i < eligible.length; i++) {
    const last = i === eligible.length - 1;
    if (i === 3 || last) await page.reload();
    const card = page.locator('#question-card');
    const id = await card.getAttribute('data-question-id');
    seen.push(id);
    const next = page.locator('[data-action="next"]');
    if (last) await expect(next).toHaveText('飛ばして終了');
    await next.click();
    const dialog = page.getByRole('dialog');
    if (last) await expect(dialog).toContainText('最後のカード');
    await dialog.getByRole('button', { name: '飛ばす' }).click();
    if (!last) await expect(card).not.toHaveAttribute('data-question-id', id);
  }
  expect([...seen].sort()).toEqual(eligible.map(id => 'editorial-couples-episode-' + id));
  await expect(page.locator('#question-card')).toHaveCount(0);
  await expect(page.locator('.finish-content')).toContainText('カードを21枚表示しました。');
  await page.getByRole('button', { name: 'もう一度' }).click();
  await expect(page.locator('.progress')).toHaveText('相談 1');
  await expect(page.locator('#question-card')).not.toHaveAttribute('data-question-id', seen.at(-1));
});

test('Couples invitation back clears the URL and never restores a name on the device chooser', async ({ page }) => {
  await page.goto('/couples/?room=AB23CD');
  await expect(page.getByLabel('ルームコード')).toHaveValue('AB23CD');
  await page.getByLabel('あなたの名前').fill('りん');
  await page.getByRole('button', { name: '戻る' }).click();
  await expect(page).toHaveURL('/couples/');
  await page.locator('[data-game="deep"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await page.reload();
  await expect(page.locator('input')).toHaveCount(0);
  await expect(page.getByRole('heading')).toHaveText('恋の相談室');
});
