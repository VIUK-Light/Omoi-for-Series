const { test, expect } = require('@playwright/test');
const { finishHomeGuide, finishSeriesGuideIfOpen } = require('./home-guide');
const { readGuide, skipGuide } = require('./us-guide');
const gameMenu = page => page.getByRole('button', { name: 'ゲームメニュー' });
const STORAGE = 'omoi-for-us:game:v1';
const snapshot = page => page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), STORAGE);
async function choosePredict(page) {
  await page.locator('[data-action="choose-offline"]').click();
  await page.locator('[data-action="choose-game"][data-category="predict"]').click();
}
async function enterSetup(page) {
  await expect(page.locator('.us-game-list, [data-deck="everyone"]')).toBeVisible();
  await finishSeriesGuideIfOpen(page);
  if (await page.locator('.us-game-list').count()) await choosePredict(page);
  await expect(page.locator('[data-deck="everyone"]')).toBeVisible();
}
async function openSetup(page, path = '/us/') {
  await page.goto(path);
  await enterSetup(page);
}
async function chooseSettings(page, deck, count, rounds) {
  await page.locator(`[data-deck="${deck}"]`).click();
  await page.locator(`[data-people="${count}"]`).click();
  await page.locator(`[data-rounds="${rounds}"]`).click();
}
async function configureAndStart(page, count = 2, deck = 'family', rounds = 1) {
  await openSetup(page, `/us/?deck=${deck}`);
  await chooseSettings(page, deck, count, rounds);
  await page.locator('[data-action="start"]').click();
  await skipGuide(page);
}
async function start(page, count = 2, deck = 'family', rounds = 1) {
  await configureAndStart(page, count, deck, rounds);
  await expect(page.locator('[data-choice]')).toHaveCount(2);
}
async function reveal(page, choice = '2') {
  await page.locator(`[data-choice="${choice}"]`).click();
  await expect(page.locator('.us-revealed')).toHaveCount(0);
  await page.locator('[data-action="receive"]').click();
  await page.locator('[data-prediction="1"]').click();
  await expect(page.locator('.us-revealed')).toBeVisible();
}
async function complete(page, choice = '2') {
  await reveal(page, choice);
  await page.locator('[data-action="advance"]').click();
}

test('the hub lists all five series and opens Us from its single entry', async ({ page }) => {
  await page.goto('/');
  await finishHomeGuide(page);
  await expect(page.locator('.hub-links > a strong')).toHaveText(['Couples', 'Us', 'Adults', 'Self-Care', 'Teens']);
  await page.locator('.hub-links a[href="us/"]').click();
  await expect(page.getByRole('group', { name: '端末を選ぶ' })).toBeVisible();
  await expect(page.locator('.us-modes strong')).toHaveText(['Omoi Live', 'この端末']);
  await expect(page.locator('[data-action="choose-game"]')).toHaveCount(0);
  await choosePredict(page);
  await expect(page.getByRole('button', { name: '遊び方' })).toBeVisible();
  await enterSetup(page);
  await expect(page.getByRole('heading', { name: /なんて答える？/ })).toBeVisible();
  await expect(page.locator('[data-deck]')).toHaveCount(3);
  await expect(page.locator('[data-people]')).toHaveCount(0);
});

test('Us loads both bundled font weights without external requests or console errors', async ({ page }) => {
  const external = [], errors = [];
  page.on('request', request => { if (!['127.0.0.1', 'localhost'].includes(new URL(request.url()).hostname)) external.push(request.url()); });
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await openSetup(page);
  // Ask for both weights explicitly: fonts.ready can resolve before the
  // load of a not-yet-used face has started.
  await page.evaluate(() => Promise.all([document.fonts.load('16px "Omoi Us UI"'), document.fonts.load('700 16px "Omoi Us UI"')]));
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => Array.from(document.fonts).filter(font => font.family.includes('Omoi Us UI') && font.status === 'loaded').length)).toBe(2);
  expect(external).toEqual([]); expect(errors).toEqual([]);
});

test('the main player commits on screen and the guess screen reveals no selected mark, including after reload', async ({ page }) => {
  await start(page);
  await expect(page.getByRole('link', { name: 'Omoi for Us', exact: true })).toHaveAttribute('href', '../');
  await expect(page.locator('#question-card .card-series-name')).toHaveText(['Us', 'Us']);
  await expect(page.locator('#main-question .question-line').first()).toBeVisible();
  await expect(page.locator('.us-instruction')).toContainText('さんだけが画面を見て');
  await expect(page.locator('.us-perspective')).toHaveText('自分にあてはまる？');
  const labels = ['そう', 'ちがう'];
  await expect(page.locator('[data-choice] .us-option-text')).toHaveText(labels);
  await page.locator('[data-choice="2"]').click();
  expect((await snapshot(page)).answer).toBe('2');
  expect((await snapshot(page)).screen).toBe('handoff');
  await expect(page.locator('[data-prediction]')).toHaveCount(0);
  await page.locator('[data-action="reselect"]').click();
  expect((await snapshot(page)).answer).toBeNull();
  await expect(page.locator('[data-choice] .us-option-text')).toHaveText(labels);
  await page.locator('[data-choice="1"]').click();
  await page.locator('[data-action="receive"]').click();
  await expect(page.locator('.us-perspective')).toHaveText(['質問タイム', '主役にあてはまる？']);
  await expect(page.locator('.us-ask-examples li')).toHaveCount(3);
  expect((await snapshot(page)).screen).toBe('guess');
  await expect(page.locator('[data-choice], .us-revealed')).toHaveCount(0);
  await expect(page.locator('#question-card [aria-pressed="true"], #question-card [aria-selected="true"]')).toHaveCount(0);
  // The shared controls show both possible predictions with no clue to the private answer.
  await expect(page.locator('[data-prediction]')).toHaveText(['そうと予想', 'ちがうと予想']);
  await expect(page.locator('.question-card-front .us-option')).toHaveCount(0);
  await expect(page.locator('#question-card .us-reason').first()).toContainText('ひとつだけ質問しよう');
  await page.reload();
  await expect(page.locator('[data-prediction="1"]')).toBeVisible();
  await expect(page.locator('.us-notice')).toHaveCount(0);
  await expect(page.locator('[data-choice], .us-revealed')).toHaveCount(0);
  await expect(page.locator('[data-action="reselect"]')).toHaveCount(0);
  await page.locator('[data-prediction="1"]').click();
  await expect(page.locator('.us-revealed .us-choice-number')).toHaveText('1');
  await expect(page.locator('.us-revealed .us-option-text')).toHaveText('そう');
  await expect(page.locator('[data-action="reselect"], [data-choice]')).toHaveCount(0);
});

test('six people complete one turn each in 24 clicks', async ({ page }) => {
  await start(page, 6);
  const counts = page.locator('[data-prediction]'); let clicks = 0;
  const click = async locator => { await locator.click(); clicks++; };
  for (let turn = 0; turn < 6; turn++) {
    await click(page.locator('[data-choice="1"]'));
    await click(page.locator('[data-action="receive"]'));
    await expect(counts).toHaveText(['0人', '1人', '2人', '3人', '4人', '5人']);
    await click(counts.nth(turn));
    await expect(page.locator('.us-goal')).toContainText(turn ? `＋${turn}点` : '0点');
    await click(page.locator('[data-action="advance"]'));
  }
  expect(clicks).toBe(24);
  await expect(page.locator('.us-result')).toContainText('15 / 30 点');
  await expect(page.locator('.us-result')).toContainText('負け');
  await expect(page.getByRole('heading', { name: '今回の結果', exact: true })).toBeVisible();
  await page.getByText('問いを振り返る', { exact: true }).click();
  await expect(page.locator('.us-discoveries li')).toHaveCount(6);
  await page.getByRole('button', { name: '次のゲームを選ぶ' }).click();
  expect(await snapshot(page)).toBeNull();
  await page.reload();
  await page.locator('[data-action="choose-game"][data-category="solo"]').click();
  await expect(page.locator('[data-action="sync-count"][data-count="6"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-action="sync-start"]').click();
  await expect(page.locator('[data-action="sync-declare"]')).toHaveCount(4);
});

test('the optional condition flips the same card and adds neither a second guess nor points', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await start(page); await reveal(page);
  await page.evaluate(() => { window.usCardBeforeFlip = document.querySelector('#question-card'); });
  await page.locator('[data-action="toggle-condition"]').click();
  expect(await page.evaluate(() => window.usCardBeforeFlip === document.querySelector('#question-card'))).toBe(true);
  await expect(page.locator('.question-card-front')).toHaveAttribute('aria-hidden', 'true');
  expect(await page.locator('.question-card-front').evaluate(face => face.inert)).toBe(true);
  await expect.poll(() => page.locator('.question-card-inner').evaluate(inner => Math.abs(new DOMMatrix(getComputedStyle(inner).transform).m11 + 1))).toBeLessThan(.001);
  await expect(page.locator('.question-card-back [data-choice]')).toHaveCount(0);
  await expect(page.locator('.us-public-answer .us-option-text')).toHaveText('ちがう');
  await page.reload(); await expect(page.locator('.us-condition')).toBeVisible();
  expect((await snapshot(page)).conditionOpen).toBe(true);
  await page.locator('[data-action="toggle-condition"]').click();
  await expect(page.locator('.question-card-front')).toHaveAttribute('aria-hidden', 'false');
  await page.locator('[data-action="advance"]').click();
  await expect(page.locator('.us-progress')).toContainText('2 / 2');
  await complete(page);
  await expect(page.getByRole('heading', { name: '今回の結果', exact: true })).toBeVisible();
});

test('only pass sits below the question, with progress, size and finish in the header menu', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => { Math.random = () => 0.99999; });
  await start(page, 2, 'everyone');
  const before = await snapshot(page);
  const menu = gameMenu(page);
  const panel = page.locator('#us-tools');
  await expect(page.locator('header .us-brand')).toHaveText('Omoi for Us');
  await expect(menu).toBeInViewport({ ratio: 1 });
  await expect(page.locator('main .us-actions button')).toHaveText(['この問いをパス']);
  await expect(page.locator('[data-action="pass"]')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('main .us-progress, .us-session-shell footer')).toHaveCount(0);
  await expect(panel).toBeHidden();
  await menu.click();
  await expect(panel).toBeInViewport({ ratio: 1 });
  await expect(panel.getByRole('group', { name: '進み具合' })).toContainText('1 / 2 人目');
  await expect(panel.locator('.us-progress')).toContainText('0点・2点で勝ち');
  await expect(panel.getByRole('button')).toHaveText(['標準', '大きめ', 'ここで終える']);
  await page.mouse.click(6, 6);
  await expect(panel).toBeHidden();
  expect(await snapshot(page)).toEqual(before);
});

test('display settings also collapse in browsers without native popovers', async ({ page }) => {
  await page.addInitScript(() => { delete HTMLElement.prototype.showPopover; });
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page);
  const before = await snapshot(page);
  const settings = page.locator('.us-tools-toggle');
  const large = page.locator('[data-size="large"]');
  await expect(large).toBeHidden();
  await settings.click();
  await expect(large).toBeInViewport({ ratio: 1 });
  await large.click();
  await expect(large).toBeHidden();
  await expect(settings).toBeFocused();
  await expect(page.locator('.us-question .question-text')).toHaveCSS('font-size', '26px');
  expect(await snapshot(page)).toEqual(before);
});

test('larger display persists and every state fits narrow screens', async ({ page }) => {
  await start(page);
  const settings = gameMenu(page);
  const standard = page.locator('[data-size="standard"]');
  const large = page.locator('[data-size="large"]');
  const question = page.locator('.us-question .question-text');
  await expect(standard).toBeHidden();
  await expect(large).toBeHidden();
  await expect(question).toHaveCSS('font-size', '22px');
  await settings.click();
  await expect(standard).toHaveAttribute('aria-pressed', 'true');
  await large.click();
  await expect(large).toBeHidden();
  await expect(settings).toBeFocused();
  await expect(question).toHaveCSS('font-size', '26px');
  await settings.click();
  await standard.click();
  await expect(question).toHaveCSS('font-size', '22px');
  await settings.click();
  await large.click();
  const stage = page.locator('.card-stage');
  expect((await stage.boundingBox()).width).toBeGreaterThan(340);
  await page.setViewportSize({ width: 375, height: 667 });
  expect((await stage.boundingBox()).width).toBeGreaterThan(340);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.us-question .us-option').first().evaluate(button => parseFloat(getComputedStyle(button).fontSize))).toBeGreaterThanOrEqual(16);
  await page.reload();
  await expect(settings).toBeVisible();
  await expect(large).toBeHidden();
  await expect(question).toHaveCSS('font-size', '26px');
  await page.setViewportSize({ width: 320, height: 844 });
  await settings.press('Enter');
  await expect(large).toHaveAttribute('aria-pressed', 'true');
  await expect(large).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(large).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await reveal(page); await page.locator('[data-action="toggle-condition"]').click();
  await expect(page.locator('.us-condition')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const version of [1, 2]) test(`old format ${version} recovers with an update notice`, async ({ page }) => {
  await start(page);
  await page.evaluate(({ key, version }) => { const game = JSON.parse(sessionStorage.getItem(key)); game.version = version; sessionStorage.setItem(key, JSON.stringify(game)); }, { key: STORAGE, version });
  await page.reload(); await expect(page.locator('[data-deck="everyone"]')).toBeVisible();
  await expect(page.locator('.us-notice')).toContainText('更新'); expect(await snapshot(page)).toBeNull();
});

for (const deck of ['family', 'friends']) test(`both archived ${deck} routes preselect the matching deck`, async ({ page }) => {
  for (const suffix of ['/', '/howto.html']) {
    await page.goto(`/${deck}${suffix}`);
    await page.locator(`a[href="../us/?deck=${deck}"]`).click();
    await enterSetup(page);
    await expect(page.locator(`[data-deck="${deck}"]`)).toHaveAttribute('aria-pressed', 'true');
  }
});

test('a Live invitation does not discard or get blocked by a saved offline game', async ({ page }) => {
  await start(page);
  await reveal(page);
  const saved = await snapshot(page);
  await page.route('https://challenges.cloudflare.com/**', route => route.abort());
  await page.goto('/us/?room=ABCDEF');
  await expect(page.getByRole('heading', { name: '部屋に合流する' })).toBeVisible();
  await expect(page.locator('#online-code')).toHaveValue('ABCDEF');
  expect(await snapshot(page)).toEqual(saved);

  await page.locator('[data-action="back-to-live-action"]').click();
  await page.locator('[data-action="back-to-mode"]').click();
  await page.locator('[data-action="resume"]').click();
  await expect(page.locator('.us-revealed .us-choice-number')).toBeVisible();
  expect(new URL(page.url()).searchParams.has('room')).toBe(false);
  await page.reload();
  await expect(page.locator('.us-revealed .us-choice-number')).toBeVisible();
  expect(await snapshot(page)).toEqual(saved);
});

test('two players can resume a revealed answer and replay', async ({ page }) => {
  await start(page); await reveal(page);
  await page.reload();
  await expect(page.locator('.us-revealed .us-option-text')).toHaveText('ちがう');
  await page.locator('[data-action="advance"]').click();
  await complete(page);
  await expect(page.getByRole('heading', { name: '今回の結果', exact: true })).toBeVisible();
  await page.locator('[data-action="again"]').click();
  await skipGuide(page);
  await expect(page.locator('[data-choice]')).toHaveCount(2);
});

for (const count of [4, 6]) test(`${count} participants complete one turn each`, async ({ page }) => {
  await start(page, count);
  for (let turn = 0; turn < count; turn++) {
    await expect(page.locator('.us-progress')).toContainText(`${turn + 1} / ${count}`);
    await complete(page);
  }
  await expect(page.getByRole('heading', { name: '今回の結果', exact: true })).toBeVisible();
});

test('pass and early finish discard the unfinished turn', async ({ page }) => {
  await start(page, 3); await complete(page);
  const id = (await snapshot(page)).questionId;
  await page.locator('[data-choice="1"]').click();
  const beforePass = await snapshot(page);
  const pass = page.getByRole('dialog', { name: 'この問いをパスしますか？' });
  await page.locator('[data-action="pass"]').click();
  await expect(pass.getByRole('button', { name: '戻る' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pass).toBeHidden();
  expect(await snapshot(page)).toEqual(beforePass);
  await page.locator('[data-action="pass"]').click();
  await pass.getByRole('button', { name: 'パスする' }).click();
  expect((await snapshot(page)).questionId).not.toBe(id);
  expect((await snapshot(page)).turnIndex).toBe(1);
  expect((await snapshot(page)).answer).toBeNull();
  await gameMenu(page).click();
  await page.locator('[data-action="finish"]').click();
  await page.locator('[data-action="confirm-finish"]').click();
  await expect(page.getByRole('heading', { name: 'ここまでの結果', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '次のゲームを選ぶ' }).click();
  await expect(page.locator('main h1:focus, [data-action="choose-game"]:focus')).toHaveCount(1);
  await expect(page.locator('.us-modes')).toHaveCount(0);
  expect(await snapshot(page)).toBeNull();
  await page.reload();
  await expect(page.locator('.us-game-list button')).toHaveCount(5);
});

test('damaged saved progress recovers to setup', async ({ page }) => {
  await page.addInitScript(key => sessionStorage.setItem(key, '{bad'), STORAGE);
  await openSetup(page);
  await expect(page.locator('.us-notice')).toContainText('前のゲームを読み込めませんでした。');
});

test('a different-deck link parks the previous answer until the user chooses a game', async ({ page }) => {
  await start(page, 2, 'family');
  await page.locator('[data-choice="2"]').click();
  await page.goto('/us/?deck=friends');
  await expect(page.locator('[data-deck="friends"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-action="resume"]').click();
  await page.locator('[data-action="receive"]').click();
  await expect(page.locator('[data-prediction="1"]')).toBeVisible();
  await expect(page.locator('.us-revealed')).toHaveCount(0);
  expect((await snapshot(page)).answer).toBe('2');
  await page.goto('/us/?deck=friends');
  await chooseSettings(page, 'friends', 2, 1);
  await page.locator('[data-action="start"]').click();
  await skipGuide(page);
  expect((await snapshot(page)).audience).toBe('friends');
});

test('blocked storage still permits in-memory private choice and reveal', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.getItem = () => { throw new Error('blocked'); }; Storage.prototype.setItem = () => { throw new Error('blocked'); }; });
  await start(page); await reveal(page);
  await expect(page.locator('.us-notice')).toContainText('再読み込みするとゲームが終了します');
});

test.describe('v3 review on an isolated hostname', () => {
  const origin = 'https://v3-review.test';

  test.beforeEach(async ({ page, baseURL }) => {
    // Only the checkout is served at this non-LAN origin, including the real review data.
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      const response = await route.fetch({ url: baseURL + url.pathname + url.search });
      await route.fulfill({ response });
    });
  });

  for (const deck of ['everyone', 'family', 'friends']) test(`Us can play the ${deck} deck offline`, async ({ page }) => {
    await openSetup(page, `${origin}/us/`);
    await chooseSettings(page, deck, 2, 1);
    await expect(page.locator(`[data-deck="${deck}"]`)).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-action="start"]').click();
    await skipGuide(page);
    await expect(page.locator('#question-card')).toHaveAttribute('data-question-id', new RegExp(`^us-${deck}-`));
    await expect(page.locator('[data-choice] .us-option-text')).toHaveText(['そう', 'ちがう']);
    await reveal(page, '1');
    await expect(page.locator('.us-revealed .us-option-text')).toHaveText('そう');
  });

  test('Couples Lite reveals its own follow-up on one device', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${origin}/couples/`);
    await expect(page.locator('#welcome:modal')).toBeVisible();
    await finishSeriesGuideIfOpen(page);
    await page.locator('[data-game="lite"]').click();
    await page.locator('.choice-guide button').press('Enter');
    await page.locator('[data-action="choose-offline"]').click();
    await page.locator('[data-style="deep-dive"]').click();
    await page.locator('[data-action="start"]').click();
    const id = await page.locator('#question-card').getAttribute('data-question-id');
    const followUps = require('../shared/followups/couples.json').questions;
    const copies = require('../shared/display-copy/couples.json').questions;
    const expected = copies[id]?.followUp?.mobile ?? followUps[id];
    expect(expected).toBeTruthy();
    await page.locator('[data-action="reveal"]').click();
    await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
    await expect(page.locator('#follow-up-question')).toHaveText(expected);
  });

  test('Us Live opens the room chooser', async ({ page }) => {
    await page.route(`${origin}/api/config`, route => route.fulfill({ json: { voiceAvailable: false } }));
    await page.goto(`${origin}/online/`);
    await expect(page.locator('[data-action="live-create"]')).toBeVisible();
    await expect(page.locator('[data-action="live-join"]')).toBeVisible();
  });
});

for (const width of [320, 390, 768, 1280]) test(`all game states including entrance motion fit ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 }); await start(page, 4);
  const widths = await page.evaluate(async () => { const values = [], until = performance.now() + 450; do { values.push(document.documentElement.scrollWidth); await new Promise(requestAnimationFrame); } while (performance.now() < until); return values; });
  expect(Math.max(...widths)).toBeLessThanOrEqual(width);
  await page.locator('[data-choice="1"]').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('[data-action="receive"]').click();
  await page.locator('[data-prediction="1"]').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('[data-action="toggle-condition"]').click(); await expect(page.locator('.us-condition')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('keyboard play covers private answer, reveal and optional discussion with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await start(page);
  await page.keyboard.press('Tab'); await expect(page.locator('[data-choice="1"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab'); await expect(page.locator('[data-action="receive"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab'); await expect(page.locator('[data-prediction="1"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab'); await expect(page.locator('[data-action="advance"]')).toBeFocused();
  await page.locator('[data-action="toggle-condition"]').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.us-condition')).toBeVisible();
  expect(await page.locator('.question-card-inner').evaluate(inner => getComputedStyle(inner).transitionDuration)).toBe('0s');
  await gameMenu(page).press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-size="standard"]')).toBeFocused();
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await expect(page.locator('[data-action="finish"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#us-dialog')).toBeVisible();
  await expect(page.locator('#us-tools')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(gameMenu(page)).toBeFocused();
});

test('Couples, Adults and Self-Care retain their existing card flows', async ({ page }) => {
  for (const series of ['couples', 'adults', 'self-care']) {
    await page.goto(`/${series}/`);
    if (series === 'couples') await page.locator('[data-game="lite"]').click();
    if (series === 'couples') await page.locator('.choice-guide button').press('Enter');
    if (series === 'couples' || series === 'adults') await page.locator('[data-action="choose-offline"]').click();
    await expect(page.locator('[data-action="start"]')).toBeEnabled();
    if (series === 'adults') await page.locator('[data-intensity="deep"]').click();
    await page.locator('[data-action="start"]').click(); if (series === 'adults') await page.locator('[data-action="confirm-deep"]').click();
    await expect(page.locator('#question-card')).toBeVisible(); await page.locator('[data-action="reveal"]').click();
    await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
    await page.locator('[data-action="finish"]').click();
    await page.getByRole('dialog').getByRole('button', { name: '終了する' }).click();
    await expect(page.getByRole('heading', { name: 'おつかれさま' })).toBeVisible();
  }
});

test('the three steps overlay the real first question on every new game and can reopen during play', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/us/?deck=friends');
  await choosePredict(page);
  await expect(page.locator('[data-deck="friends"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-people]')).toHaveCount(5);
  await expect(page.locator('[data-rounds], [data-action="start"]')).toHaveCount(0);
  await page.locator('[data-people="2"]').click();
  await page.locator('[data-rounds="1"]').click();
  await page.locator('[data-action="start"]').click();
  const before = await snapshot(page);
  const card = page.locator('#question-card');
  await expect(card).toHaveAttribute('data-question-id', before.questionId);
  await expect(page.locator('.us-header [data-action="show-intro"]')).toHaveText('遊び方');
  await expect(page.locator('.us-instruction')).toHaveCSS('opacity', '0');
  await expect(page.locator('.us-tools-toggle')).toHaveCSS('opacity', '0');
  await expect(page.locator('.us-header [data-action="show-intro"]')).toHaveCSS('opacity', '0');
  await page.locator('[data-choice="1"]').evaluate(el => el.focus());
  expect(await page.evaluate(() => document.activeElement.closest('dialog') !== null)).toBe(true);
  await readGuide(page);
  await expect(page.locator('.us-instruction')).toHaveCSS('opacity', '1');
  await expect(gameMenu(page)).toHaveCSS('opacity', '1');
  await expect(page.locator('#us-tools')).toBeHidden();
  await page.locator('[data-action="show-intro"]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-action="show-intro"]')).toBeFocused();
  expect(await snapshot(page)).toEqual(before);
  await complete(page);
  await complete(page);
  await page.locator('[data-action="again"]').click();
  await readGuide(page);
  await page.reload();
  await expect(page.locator('[data-choice]')).toHaveCount(2);
  await expect(page.locator('dialog.us-guide')).toHaveCount(0);
});

test('each setup choice reveals only the next question and never starts the game', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openSetup(page);
  const startButton = page.locator('[data-action="start"]');
  await expect(page.locator('.us-fieldset legend')).toHaveText(['誰と遊ぶ？']);
  await expect(page.locator('[aria-pressed="true"], .us-goal, [data-action="start"]')).toHaveCount(0);
  await page.locator('[data-deck="everyone"]').press('Enter');
  await expect(page.locator('[data-people]')).toHaveCount(5);
  await expect(page.locator('[data-rounds], .us-goal, [data-action="start"]')).toHaveCount(0);
  await page.locator('[data-deck="friends"]').click();
  await expect(page.locator('[data-rounds]')).toHaveCount(0);
  await page.locator('[data-people="4"]').click();
  await expect(page.locator('[data-rounds]')).toHaveCount(3);
  await expect(page.locator('.us-goal, [data-action="start"]')).toHaveCount(0);
  await page.locator('[data-rounds="3"]').click();
  await expect(startButton).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#us-rounds-help')).toHaveText('1人3回ずつ主役・全12問');
  await expect(page.locator('.us-goal')).toHaveText('全12問・36点満点。19点で勝ち！');
  await page.locator('[data-people="2"]').click();
  await expect(page.locator('.us-goal')).toHaveText('全6問・6点満点。4点で勝ち！');
  expect(await snapshot(page)).toBeNull();
  await page.getByRole('button', { name: /ゲームを選び直す/ }).click();
  await page.locator('[data-action="choose-game"][data-category="predict"]').click();
  await expect(page.locator('.us-fieldset legend')).toHaveText(['誰と遊ぶ？', '何人で遊ぶ？']);
});

test('reviewing the rules preserves deck and chosen length', async ({ page }) => {
  await openSetup(page);
  await page.locator('[data-deck="friends"]').click();
  await page.locator('[data-people="5"]').click();
  await page.locator('[data-rounds="5"]').click();
  await expect(page.locator('#us-rounds-help')).toHaveText('1人5回ずつ主役・全25問');
  await page.locator('[data-action="show-intro"]').click();
  await readGuide(page);
  await expect(page.locator('[data-deck="friends"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-people="5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-rounds="5"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-action="start"]').click();
  await skipGuide(page);
  expect((await snapshot(page)).rounds).toBe(5);
  await expect(page.locator('.us-progress')).toContainText('1 / 5 周目');
});

test('three rounds rotate fairly and another round keeps draws', async ({ page }) => {
  await openSetup(page);
  await chooseSettings(page, 'everyone', 2, 3);
  await expect(page.locator('#us-rounds-help')).toHaveText('1人3回ずつ主役・全6問');
  await page.locator('[data-action="start"]').click();
  await skipGuide(page);
  const seen = new Set();
  for (let turn = 0; turn < 6; turn++) {
    await expect(page.locator('.us-progress')).toContainText(`${Math.floor(turn / 2) + 1} / 3 周目`);
    await expect(page.locator('.us-progress')).toContainText(`${turn % 2 + 1} / 2 人目`);
    const state = await snapshot(page);
    expect(seen.has(state.questionId)).toBe(false); seen.add(state.questionId);
    if (turn === 2) {
      await page.reload();
      await expect(page.locator('[data-choice]')).toHaveCount(2);
      await expect(page.locator('.us-notice')).toHaveCount(0);
    }
    await complete(page);
  }
  await expect(page.getByRole('heading', { name: '今回の結果', exact: true })).toBeVisible();
  await page.locator('[data-action="continue"]').click();
  await expect(page.locator('.us-progress')).toContainText('4 / 4 周目');
  await complete(page); await complete(page);
  await page.locator('[data-action="again"]').click();
  await skipGuide(page);
  expect((await snapshot(page)).rounds).toBe(3);
});

test('version 3 can resume without resetting progress', async ({ page }) => {
  await start(page);
  await page.locator('[data-choice="2"]').click();
  await page.locator('[data-action="receive"]').click();
  await page.locator('[data-prediction="1"]').click();
  await page.evaluate(key => {
    const game = JSON.parse(sessionStorage.getItem(key));
    game.version = 3; game.prediction = '1'; delete game.rounds; delete game.initialRounds;
    sessionStorage.setItem(key, JSON.stringify(game));
  }, STORAGE);
  await page.reload();
  await expect(page.locator('[data-action="advance"]')).toBeVisible();
  await expect(page.locator('.us-prediction')).toContainText('「そう」');
  expect((await snapshot(page)).rounds).toBe(1);
});

test('reloading an extended game preserves the originally chosen length for a fresh game', async ({ page }) => {
  await start(page, 2, 'friends', 1);
  await complete(page); await complete(page);
  await page.locator('[data-action="continue"]').click();
  await complete(page); await complete(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: '今回の結果', exact: true })).toBeVisible();
  await page.locator('[data-action="again"]').click();
  await skipGuide(page);
  expect((await snapshot(page)).rounds).toBe(1);
  await expect(page.locator('.us-progress')).toContainText('1 / 1 周目');
});


test('a fresh navigation does not restore a saved play mode', async ({ page }) => {
  await page.goto('/us/');
  await choosePredict(page);
  // Fresh navigation (not a reload) must not auto-jump into the saved choice.
  await page.goto('/us/');
  await expect(page.getByRole('group', { name: '端末を選ぶ' })).toBeVisible();
  await expect(page.locator('.us-modes strong')).toHaveText(['Omoi Live', 'この端末']);
  await expect(page.locator('[data-action="choose-game"]')).toHaveCount(0);
});

test('reloading restores the saved play mode', async ({ page }) => {
  await page.goto('/us/');
  await choosePredict(page);
  await page.reload();
  await expect(page.locator('[data-action="show-intro"]')).toBeVisible();
  await expect(page.locator('.us-game-list')).toHaveCount(0);
});

test('the prediction card keeps its cover art and both choices within reach on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { Math.random = () => 0.99999; });
  await start(page, 2, 'everyone');
  const art = page.locator('.question-card-front .card-series-name');
  await expect(art).toHaveCSS('background-image', /predict[.]svg/);
  await page.locator('[data-choice="2"]').click();
  await expect(page.locator('.us-turn-art img')).toHaveAttribute('src', /predict[.]svg.*#private$/);
  await page.locator('[data-action="receive"]').click();
  await expect(page.locator('.question-card-front [data-prediction]')).toHaveCount(2);
  await expect(page.locator('[data-action="pass"]')).toBeInViewport({ ratio: 1 });
  await page.locator('[data-prediction="1"]').click();
  await expect(art).toHaveCSS('background-image', /predict[.]svg.*#reveal/);
  await expect(page.locator('.us-revealed .us-option-text')).toHaveText('ちがう');
  await expect(page.locator('.us-goal')).toContainText('はずれ');
});

test('Us follows the system palette through a turn without changing the answer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await openSetup(page, '/us/?deck=family');
  const paper = 'rgb(32, 35, 39)';
  const ink = 'rgb(240, 240, 238)';
  await expect(page.locator('[data-deck="friends"]')).toHaveCSS('background-color', paper);
  await expect(page.locator('[data-deck="family"]')).not.toHaveCSS('background-color', paper);
  await chooseSettings(page, 'family', 4, 3);
  await page.locator('[data-action="start"]').click();
  await skipGuide(page);
  await expect(page.locator('.question-card-front')).toHaveCSS('background-color', 'rgb(41, 40, 66)');
  await expect(page.locator('[data-choice="2"]')).toHaveCSS('color', ink);
  await reveal(page);
  await page.locator('[data-action="toggle-condition"]').click();
  await expect(page.locator('.us-condition-copy')).toHaveCSS('color', ink);
  await gameMenu(page).click();
  await page.locator('[data-action="finish"]').click();
  await expect(page.locator('#us-dialog')).toHaveCSS('background-color', paper);
  await page.locator('[data-action="cancel-finish"]').click();
  const saved = await snapshot(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('.question-card-front')).toHaveCSS('background-color', 'rgb(230, 229, 255)');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('.us-condition-copy')).toHaveCSS('color', ink);
  expect(await snapshot(page)).toEqual(saved);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

const menuSizes = [[320, 568], [390, 844], [430, 932], [768, 1024], [834, 700], [1280, 800], [812, 375]];

test('Us fits every game preview above the fold with device choices below and a link at the bottom', async ({ page }) => {
  await page.goto('/us/');
  const covers = page.locator('.us-preview li');
  const back = page.getByRole('link', { name: 'シリーズ選択へ戻る', exact: true });
  await expect(covers).toHaveCount(5);
  await expect(covers.locator('img[alt=""]')).toHaveCount(5);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, img => img.decode()));
  });
  for (const [width, height] of menuSizes) {
    await page.setViewportSize({ width, height });
    const rects = await covers.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
    const [first, second] = rects;
    // Phones show three games and then two, wider screens a single row.
    const columns = width < 480 ? 3 : 5;
    for (const [i, rect] of rects.entries()) {
      if (i % columns) {
        expect(rect.left).toBeGreaterThan(rects[i - 1].right);
        expect(rect.top).toBe(rects[i - 1].top);
      } else if (i) expect(rect.top).toBeGreaterThan(rects[i - 1].bottom);
    }
    expect(first.top).toBeGreaterThan(height * 0.12);
    expect(first.top).toBe(second.top);
    expect(Math.max(...rects.map(r => r.height))).toBeLessThan(110);
    const modes = await page.locator('.us-modes').boundingBox();
    expect(modes.y).toBeGreaterThanOrEqual(Math.max(...rects.map(r => r.bottom)));
    expect(modes.y).toBeGreaterThan(height * 0.42);
    const footer = await back.boundingBox();
    expect(footer.y).toBeGreaterThanOrEqual(modes.y + modes.height);
    expect(footer.y + footer.height).toBeGreaterThan(height * 0.85);
    await expect(back).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await back.click();
  await expect(page.getByRole('navigation', { name: 'シリーズ一覧' })).toBeVisible();
});

test('Us keeps the full game covers after choosing a device and fits the Live options', async ({ page }) => {
  await page.goto('/us/');
  for (const mode of ['offline', 'live']) {
    await page.locator(`[data-action="choose-${mode}"]`).click();
    const offline = mode === 'offline';
    const choices = page.locator(offline ? '.us-game-toggle' : '.us-modes button');
    const back = page.locator('[data-action="back-to-mode"]');
    await expect(choices).toHaveCount(offline ? 5 : 2);
    if (offline) {
      await expect(choices.locator('small')).toHaveText(['心理戦', '協力戦', '理解度', '推理戦・3人から', '集中戦']);
      await expect(choices.locator('.us-game-copy > span')).toHaveCount(5);
    }
    for (const [width, height] of menuSizes) {
      await page.setViewportSize({ width, height });
      const rects = await choices.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
      expect(rects[0].top).toBeLessThan(height / 2);
      expect(rects.at(-1).bottom).toBeGreaterThan(height / 2);
      for (const [index, rect] of rects.entries()) {
        expect(rect.height).toBeGreaterThanOrEqual(!offline ? 44 : height < 520 ? 80 : 100);
        if (!index) continue;
        // Two games per row, three on a phone on its side; the devices are always stacked.
        const columns = !offline ? 1 : width >= 640 && height <= 520 ? 3 : 2;
        if (index % columns) expect(rect.left).toBeGreaterThan(rects[index - 1].right);
        else expect(rect.top).toBeGreaterThan(rects[index - 1].bottom);
      }
      // The odd one at the end leaves no gap beside it, and every game is visible at once.
      if (offline) {
        expect(rects.at(-1).right).toBeCloseTo(Math.max(...rects.map(r => r.right)), 0);
        expect(rects.at(-1).bottom).toBeLessThanOrEqual(height);
      }
      await expect(back).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await back.click();
  }
});

test('Us previews every game before one device choice, then lets the group choose and switch games', async ({ page }) => {
  await page.goto('/us/');
  const titles = ['ひとりじめ', 'ぴったり半分', 'なんて答える？', 'まぎれもの', 'おしゃべり時計'];
  const menu = page.locator('.us-game-list');
  await expect(menu.locator('li')).toHaveText(titles);
  await expect(menu.getByRole('button')).toHaveCount(0);
  const art = await menu.locator('img').evaluateAll(images => images.map(image => image.src));
  await expect(page.locator('.us-modes')).toHaveCount(1);
  await expect(page.locator('.us-modes strong')).toHaveText(['Omoi Live', 'この端末']);
  // Every game is best with a screen each, so the device choice says so once.
  await expect(page.locator('.us-modes em')).toHaveText('推奨');
  const live = page.getByRole('button', { name: /Omoi Live/ });
  await expect(live).toContainText('推奨');
  await expect(live).toContainText('各自の端末');
  await live.focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-action="choose-offline"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.us-modes')).toHaveCount(0);
  await expect(menu.locator('button .us-game-copy strong')).toHaveText(titles);
  expect(await menu.locator('img').evaluateAll(images => images.map(image => image.src))).toEqual(art);
  for (const title of titles) {
    await menu.getByRole('button', { name: title }).press('Space');
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.getByRole('button', { name: /ゲームを選び直す/ }).press('Enter');
    await expect(menu.getByRole('button')).toHaveCount(5);
  }
  await page.getByRole('button', { name: /端末を選び直す/ }).click();
  await expect(live).toBeVisible();
});

test('Us uses the chosen deck and resumes it after a different deck link', async ({ page }) => {
  await openSetup(page);
  await chooseSettings(page, 'everyone', 4, 3);
  await expect(page.locator('[data-deck="everyone"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-action="start"]').click();
  await skipGuide(page);
  const saved = await snapshot(page);
  expect(saved.audience).toBe('everyone');
  expect(saved.questionId).toMatch(/^us-everyone-/);
  await reveal(page);
  await page.locator('[data-action="toggle-condition"]').click();
  await page.reload();
  await expect(page.locator('.us-condition-copy')).toHaveText(
    require('../shared/questions/us-everyone.json').questions.find(q => q.id === saved.questionId).condition);
  await page.goto('/us/?deck=family');
  await expect(page.locator('.us-notice')).toContainText('だれとでも');
  await page.locator('[data-action="resume"]').click();
  expect((await snapshot(page)).questionId).toBe(saved.questionId);
  expect(new URL(page.url()).searchParams.get('deck')).toBe('everyone');
});

test('coming back to Us leaves the previous answer hidden until explicit resume', async ({ page }) => {
  await start(page, 3);
  await reveal(page);
  const saved = await snapshot(page);
  await page.goto('/');
  await finishHomeGuide(page);
  await page.locator('.hub-links a[href="us/"]').click();
  await expect(page.locator('.us-game-list')).toBeVisible();
  await expect(page.locator('#question-card')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-action="resume"]')).toBeVisible();
  await expect(page.locator('#question-card')).toHaveCount(0);
  expect(await snapshot(page)).toEqual(saved);
  await choosePredict(page);
  await page.reload();
  await expect(page.locator('#question-card')).toHaveCount(0);
  await page.locator('[data-action="resume"]').click();
  await expect(page.locator('.us-revealed')).toBeVisible();
  expect(await snapshot(page)).toEqual(saved);
});

test('each correct prediction earns a point, and points survive reload, and reset on replay', async ({ page }) => {
  await start(page, 2);
  await reveal(page, '1');
  await expect(page.locator('.us-goal')).toContainText('的中');
  await expect(page.locator('[data-action="pass"]')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.us-progress')).toContainText('1点・2点で勝ち');
  await page.locator('[data-action="advance"]').click();
  await reveal(page, '2');
  await expect(page.locator('.us-goal')).toContainText('はずれ');
  await page.locator('[data-action="advance"]').click();
  await expect(page.locator('.us-result')).toContainText('負け');
  await expect(page.locator('.us-result')).toContainText('1 / 2 点');
  await page.locator('[data-action="again"]').click();
  await skipGuide(page);
  await expect(page.locator('.us-progress')).toContainText('0点・2点で勝ち');
  await complete(page, '1');
  await page.locator('[data-choice="2"]').click();
  await page.locator('[data-action="receive"]').click();
  await page.locator('[data-prediction="0"]').click();
  await page.locator('[data-action="advance"]').click();
  await expect(page.locator('.us-result')).toContainText('満点');
});

test('the guide tints only the background and respects reduced transparency', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Emulates the transparency preference through CDP');
  await page.goto('/us/');
  await choosePredict(page);
  await page.locator('[data-action="show-intro"]').click();
  const card = page.locator('.us-rule-card');
  const client = await page.context().newCDPSession(page);
  for (const colorScheme of ['light', 'dark']) {
    for (const preference of ['no-preference', 'reduce']) {
      await client.send('Emulation.setEmulatedMedia', { features: [
        { name: 'prefers-color-scheme', value: colorScheme },
        { name: 'prefers-reduced-transparency', value: preference },
      ] });
      await expect(card).toHaveCSS('opacity', '1');
      await expect(card).toHaveCSS('background-color', preference === 'reduce' ? /^rgb\(/ : /^rgba\(.+, 0\.\d+\)$/);
      if (preference === 'reduce') await expect(card).toHaveCSS('backdrop-filter', 'none');
    }
  }
});
