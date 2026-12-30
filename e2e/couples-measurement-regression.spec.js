const { test, expect } = require('@playwright/test');
const { finishSeriesGuideIfOpen, finishHomeGuide } = require('./home-guide');

const base = 'http://127.0.0.1:4174';
const couples = base + '/couples/';
const campaign = couples + '?from=ninja';
const consent = page => page.getByRole('button', { name: '同意する', exact: true });
const decline = page => page.getByRole('button', { name: '計測しない', exact: true });
const action = (page, name) => page.locator(`[data-action="${name}"]`);
const frame = page => page.locator('iframe[src="/couples/started/"]');

// Never run the real provider tag or use the production Live Worker in these tests.
async function intercept(page) {
  const hits = [];
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:')
    ? route.continue() : route.abort());
  await page.route('https://x9.shinobi.jp/**', route => {
    hits.push({ url: route.request().url(), frame: route.request().frame().url(),
      referrer: route.request().headers().referer ?? '' });
    return route.fulfill({ contentType: 'text/javascript', body: `
      document.title = [window.origin, document.referrer, window.localStorage === undefined,
        (() => { try { return !!parent.document.body; } catch { return 'blocked'; } })()].join('|');
    ` });
  });
  return hits;
}

async function go(page, url = campaign) {
  await page.goto(url);
  await expect(page.locator('#game-prompt')).toBeVisible();
}

async function choose(page, game = 'lite', live = false) {
  await page.locator(`[data-game="${game}"]`).click();
  await page.locator('.choice-guide button').first().press('Enter');
  if (game !== 'quiz') {
    await page.getByRole('button', { name: live ? /Omoi Live/ : /この端末/ }).click();
  }
}

async function start(page) {
  await page.getByRole('button', { name: 'はじめる', exact: true }).click();
  await expect(page.locator('#question-card')).toBeVisible();
}

async function finish(page) {
  await page.getByRole('button', { name: '今日はここまで' }).click();
  await page.getByRole('dialog', { name: 'ここで終わりますか？' })
    .getByRole('button', { name: '終了する' }).click();
  await expect(action(page, 'again')).toBeVisible();
}

async function expectNoTag(page, hits) {
  await expect(frame(page)).toHaveCount(0);
  expect(hits).toEqual([]);
}

async function expectTag(page, hits) {
  await expect(frame(page)).toHaveCount(1);
  await expect(frame(page)).toHaveAttribute('sandbox', 'allow-scripts');
  await expect(frame(page)).toHaveAttribute('referrerpolicy', 'no-referrer');
  await expect(frame(page).contentFrame().locator('title')).toHaveJSProperty('textContent', 'null||true|blocked');
  expect(hits).toHaveLength(1);
  expect(hits[0].frame).toBe(couples + 'started/');
  expect(hits[0].url).toBe('https://x9.shinobi.jp/ufo/453136544');
  expect(hits[0].referrer).not.toMatch(/\?|#|room=|private=/);
}

test('onboarding, keyboard consent and a replay measure only the first actual card', async ({ page }) => {
  const hits = await intercept(page);
  await page.addInitScript(() => { if (window.top === window) localStorage.clear(); });
  await go(page, campaign + '&private=not-for-the-tag');
  await finishSeriesGuideIfOpen(page);
  await expect(page.getByRole('complementary', { name: '広告の効果測定' })).toBeVisible();
  await consent(page).press('Enter');
  await expect(page.locator('#game-prompt')).toBeFocused();
  await expectNoTag(page, hits);
  await choose(page);
  await expectNoTag(page, hits);
  await start(page);
  await expectTag(page, hits);
  await finish(page);
  await action(page, 'again').click();
  await expect(page.locator('#question-card')).toBeVisible();
  await expectTag(page, hits);
});

test('slow measurement module still offers the choice', async ({ page }) => {
  const hits = await intercept(page);
  await page.route(/\/couples\/measurement\.mjs(?:\?.*)?$/, async route => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.continue();
  });
  await go(page);
  await consent(page).click();
  await choose(page);
  await start(page);
  await expectTag(page, hits);
});

for (const accepted of [true, false]) {
  test(`returning to the game chooser preserves the chance to decide (${accepted ? 'accept' : 'decline'})`, async ({ page }) => {
    const hits = await intercept(page);
    await go(page);
    await expect(consent(page)).toBeVisible();
    await page.locator('[data-game="lite"]').click();
    await page.locator('.choice-guide button').first().press('Enter');
    await action(page, 'back-to-games').click();
    await expect(consent(page)).toBeVisible();
    await (accepted ? consent(page) : decline(page)).press('Enter');
    await expect(page.locator('#game-prompt')).toBeFocused();
    await page.locator('[data-game="lite"]').click();
    await page.locator('.choice-guide button').first().press('Enter');
    await action(page, 'back-to-games').click();
    await expect(consent(page)).toHaveCount(0);
    await choose(page);
    await start(page);
    if (accepted) await expectTag(page, hits);
    else await expectNoTag(page, hits);
  });
}

test('unanswered consent, leaving, ordinary navigation and direct goal URL do not measure', async ({ page }) => {
  const hits = await intercept(page);
  await go(page);
  await choose(page);
  await start(page);
  await expectNoTag(page, hits);
  await finish(page);
  await action(page, 'again').click();
  await expect(page.locator('#question-card')).toBeVisible();
  await expectNoTag(page, hits);
  // The consent state does not follow a user into an ordinary visit.
  await go(page);
  await expectNoTag(page, hits);
  await page.locator('header .wordmark').click();
  await expect(page).toHaveURL(base + '/');
  await finishHomeGuide(page);
  await page.locator('a[href="couples/"]').click();
  await expect(page.locator('#game-prompt')).toBeVisible();
  await expect(consent(page)).toHaveCount(0);
  await choose(page);
  await start(page);
  await expectNoTag(page, hits);
  await page.goto(couples + 'started/');
  await expectNoTag(page, hits);
});

test('DNT and GPC exclude campaign visits', async ({ browser }) => {
  for (const [property, value] of [['doNotTrack', '1'], ['globalPrivacyControl', true]]) {
    const page = await browser.newPage();
    const hits = await intercept(page);
    await page.addInitScript(({ property, value }) => {
      if (window.top !== window) return;
      Object.defineProperty(navigator, property, { value });
      localStorage.setItem('omoi-for-series:welcome-seen:couples', '1');
    }, { property, value });
    await go(page);
    await expect(consent(page)).toHaveCount(0);
    await choose(page);
    await start(page);
    await expectNoTag(page, hits);
    await page.close();
  }
});

test('reload does not reuse an earlier consent', async ({ page }) => {
  const hits = await intercept(page);
  await go(page);
  await consent(page).click();
  await page.reload();
  await expect(page.locator('#game-prompt')).toBeVisible();
  await expect(consent(page)).toHaveCount(0);
  await choose(page);
  await start(page);
  await expectNoTag(page, hits);
});

for (const game of ['lite', 'deep', 'quiz']) {
  test(`Live ${game} measures on real question, not on room creation or joining`, async ({ page: host, browser }) => {
    const guest = await browser.newPage({ viewport: { width: 320, height: 660 } });
    const hits = await intercept(host), guestHits = await intercept(guest);
    await guest.addInitScript(() => {
      if (window.top === window) localStorage.setItem('omoi-for-series:welcome-seen:couples', '1');
    });
    await go(host);
    await consent(host).click();
    await choose(host, game, true);
    await host.locator('#couples-online-name').fill('テストA');
    await host.getByRole('button', { name: '部屋を作る', exact: true }).click();
    const code = (await host.locator('.online-code').innerText()).trim();
    const quizGuide = page => page.getByRole('dialog', { name: 'ふたりクイズの遊び方' });
    if (game === 'quiz') await quizGuide(host).getByRole('button', { name: 'スキップ' }).click();
    await expectNoTag(host, hits);
    await guest.goto(couples + '?room=' + code + '&from=ninja');
    await expect(consent(guest)).toHaveCount(0);
    await guest.locator('#couples-online-name').fill('テストB');
    await guest.getByRole('button', { name: '合流する', exact: true }).click();
    await expect(guest.locator('.online-code')).toHaveText(code);
    if (game === 'quiz') {
      await quizGuide(guest).getByRole('button', { name: 'スキップ' }).click();
      await host.getByRole('button', { name: 'ふたりでクイズへ' }).click();
      await expect(host.locator('[data-quiz="ready"]')).toBeVisible();
      await expectNoTag(host, hits);
      await host.locator('[data-quiz="ready"]').click();
      await expectNoTag(host, hits);
      await guest.locator('[data-quiz="ready"]').click();
      await expect(host.locator('.quiz-count')).toContainText('1 /');
    } else {
      await guest.getByRole('dialog', { name: game === 'deep' ? '恋の相談室' : 'ふたりの話', exact: true })
        .getByRole('button', { name: '次へ' }).click();
      await expect(host.getByRole('button', { name: '問いを選ぶ' })).toBeDisabled();
      await expectNoTag(host, hits);
      await guest.getByRole('button', { name: 'この設定で遊ぶ' }).click();
      await host.getByRole('button', { name: '問いを選ぶ' }).click();
      await expect(host.locator('#main-question')).toBeVisible();
    }
    await expectTag(host, hits);
    await expectNoTag(guest, guestHits);
    await guest.close();
  });
}
