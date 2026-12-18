const { test, expect } = require('@playwright/test');

const COUPLES = 'http://127.0.0.1:4174/couples/';

async function newPage(browser, { published = false } = {}) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  if (published) {
    // Simulate the published build: no draft follow-ups are merged, so Lite
    // questions only have the built-in fallback follow-up.
    await page.route('**/shared/series-manifest.json', async route => {
      const response = await route.fetch();
      const manifest = await response.json();
      manifest.series.couples.draftPreview = false;
      await route.fulfill({ response, json: manifest });
    });
    await page.route('**/shared/display-copy/couples.json', route => route.fulfill({
      json: { schemaVersion: 1, series: 'couples', questions: {} },
    }));
  }
  await page.goto(COUPLES);
  await expect(page.getByRole('button', { name: /各自の端末/ })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: /一つの端末/ })).toBeVisible();
  return page;
}

async function openLiveChoice(page) {
  await page.getByRole('button', { name: /各自の端末/ }).click();
  await expect(page.getByRole('button', { name: /部屋を作る/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /合流する/ })).toBeVisible();
  await expect(page.locator('.wordmark .brand-live')).toHaveText('Live');
}

async function openCreateRoom(page) {
  await openLiveChoice(page);
  await page.getByRole('button', { name: /部屋を作る/ }).click();
  await expect(page.getByRole('button', { name: '部屋を作る' })).toBeEnabled({ timeout: 15000 });
}

async function openJoinRoom(page) {
  await openLiveChoice(page);
  await page.getByRole('button', { name: /合流する/ }).click();
  await expect(page.getByRole('button', { name: '合流する' })).toBeEnabled({ timeout: 15000 });
}

async function startLivePair(browser, { deep = false } = {}) {
  const host = await newPage(browser);
  await openCreateRoom(host);
  if (deep) await host.getByRole('button', { name: 'Deep' }).click();
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/u);

  const partner = await newPage(browser);
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: '合流する' }).click();

  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });
  await host.getByRole('button', { name: '問いを選ぶ' }).click();
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  return { host, partner, code, prompt: await host.locator('#main-question').textContent() };
}

async function submitLiteRound(host, partner, { a = 'わたしはこの意見に賛成の気持ち', b = 'わたしはどちらかというと反対', pa = 'ユウはきっと反対だと思う', pb = 'かなとは賛成側だと思う' } = {}) {
  await host.locator('#couples-thought').fill(a);
  await host.getByRole('button', { name: '意見を送る' }).click();
  await expect(host.locator('.couples-writing-status')).toContainText('送信済み');
  await expect(host.getByRole('button', { name: '意見を送り直す' })).toBeVisible();
  await expect(partner.locator('.couples-writing-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await partner.locator('#couples-thought').fill(b);
  await partner.getByRole('button', { name: '意見を送る' }).click();

  await expect(host.locator('#couples-prediction')).toBeVisible({ timeout: 10000 });
  await expect(partner.locator('#couples-prediction')).toBeVisible();
  await expect(host.locator('.online-own-note')).toContainText(a);
  await host.locator('#couples-prediction').fill(pa);
  await host.getByRole('button', { name: '予想を送る' }).click();
  await expect(partner.locator('.couples-prediction-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await partner.locator('#couples-prediction').fill(pb);
  await partner.getByRole('button', { name: '予想を送る' }).click();
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
}

async function submitDeepMain(host, partner) {
  await host.locator('[data-stance="自分の立場"][data-value="賛成"]').click();
  await host.locator('#couples-thought').fill('この事案には賛成の立場でいる');
  await host.getByRole('button', { name: '意見を送る' }).click();
  await expect(partner.locator('.couples-writing-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await partner.locator('[data-stance="自分の立場"][data-value="反対"]').click();
  await partner.locator('#couples-thought').fill('わたしは反対の立場を取る');
  await partner.getByRole('button', { name: '意見を送る' }).click();

  await expect(host.getByText('相手の立場の予想')).toBeVisible({ timeout: 10000 });
  await expect(host.locator('.online-own-note')).toContainText('賛成');
  await host.locator('[data-stance="相手の立場"][data-value="反対"]').click();
  await host.getByRole('button', { name: '予想を送る' }).click();
  await expect(partner.locator('.couples-prediction-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await partner.locator('[data-stance="相手の立場"][data-value="賛成"]').click();
  await partner.getByRole('button', { name: '予想を送る' }).click();
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
}

async function answerDeep(host, partner, hostAnswer, partnerAnswer) {
  const prompt = await host.locator('.deep-question-text').textContent();
  await host.locator('#couples-deep').fill(hostAnswer);
  await host.getByRole('button', { name: '答えを送る' }).click();
  await expect(partner.locator('.couples-deep-status')).toContainText('相手は送信済み', { timeout: 10000 });
  await partner.locator('#couples-deep').fill(partnerAnswer);
  await partner.getByRole('button', { name: '答えを送る' }).click();
  await expect(host.getByRole('heading', { name: 'ふたりの答え' })).toBeVisible({ timeout: 10000 });
  return prompt;
}

test('a Lite question opens in the published build where draft follow-ups are unavailable', async ({ browser }) => {
  const host = await newPage(browser, { published: true });
  await openCreateRoom(host);
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();

  const partner = await newPage(browser, { published: true });
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: '合流する' }).click();

  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });
  await host.getByRole('button', { name: '問いを選ぶ' }).click();

  // The card must still render instead of throwing on a null follow-up.
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.getByText('あなたの意見')).toBeVisible();
  await expect(host.locator('#follow-up-question')).not.toHaveText('');
  await expect(host.locator('.online-reason textarea')).toHaveCount(1);
  await expect(partner.locator('#main-question')).toBeVisible({ timeout: 10000 });
});

test('a partner who leaves mid-session can rejoin by name and continue', async ({ browser }) => {
  const { host, partner, code } = await startLivePair(browser);

  // Closing the tab drops the connection but keeps the server seat.
  await partner.close();
  await expect(host.getByText(/相手は接続を切っています/)).toBeVisible({ timeout: 10000 });

  // The same name + code reclaims the seat without a reload.
  const returning = await newPage(browser);
  await openJoinRoom(returning);
  await returning.locator('#couples-online-name').fill('ユウ');
  await returning.locator('#couples-online-code').fill(code);
  await returning.getByRole('button', { name: '合流する' }).click();
  await expect(returning.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.getByText(/相手は接続を切っています/)).toHaveCount(0, { timeout: 10000 });

  // The resumed seat can finish the same question.
  await submitLiteRound(host, returning, { b: '戻ってきた考え', pb: 'ホストはこう考える' });
  await expect(host.getByText('戻ってきた考え')).toBeVisible();
});

test('the offline Couples flow keeps working after choosing 一つの端末', async ({ browser }) => {
  const page = await newPage(browser);
  await page.getByRole('button', { name: /一つの端末/ }).click();
  await expect(page.locator('[data-intensity=quiz]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'はじめる' })).toBeEnabled({ timeout: 15000 });
  await page.getByRole('button', { name: 'はじめる' }).click();
  await expect(page.locator('#question-card')).toBeVisible();
  await page.locator('[data-action="reveal"]').click();
  await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
  await page.getByRole('button', { name: '今日はここまで' }).click();
  await expect(page.getByText('おつかれさま')).toBeVisible();
});

test('two partners write, predict each other and get the round revealed together', async ({ browser }) => {
  const { host, partner, prompt } = await startLivePair(browser);

  // Writing: each side sees the same card and only their own opinion field.
  await expect(host.locator('#question-card .brand-live').first()).toHaveText('Live');
  await expect(partner.locator('#main-question')).toHaveText(prompt);
  await expect(partner.locator('.online-reason textarea')).toHaveCount(1);
  await expect(host.locator('.couples-writing-status')).toContainText('まだ送信していません');

  await submitLiteRound(host, partner);

  // The prediction step shows the author's own opinion but never the partner's.
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
  await expect(partner.getByText('ふたりの考え')).toBeVisible();
  await expect(host.getByText('わたしはこの意見に賛成の気持ち')).toBeVisible();
  await expect(host.getByText('わたしはどちらかというと反対')).toBeVisible();
  await expect(host.getByText('お互いの予想')).toBeVisible();
  await expect(partner.getByText('かなとは賛成側だと思う')).toBeVisible();
  await expect(host.getByRole('button', { name: '次の問いへ' })).toBeVisible();
  await expect(partner.getByText('ホストが次を選びます。')).toBeVisible();

  // Next question: both sides go straight to the next writing screen.
  await host.getByRole('button', { name: '次の問いへ' }).click();
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.locator('#main-question')).not.toHaveText(prompt);
  await expect(partner.locator('#main-question')).toHaveText(await host.locator('#main-question').textContent());
  await expect(host.getByText('ふたりのルーム')).toHaveCount(0);
  await expect(partner.getByText('ふたりのルーム')).toHaveCount(0);
});

test('a deep question runs the stance prediction and two written follow-ups', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser, { deep: true });

  // Writing: the case stance and the opinion, no partner prediction yet.
  await expect(host.getByText('この事案に賛成？反対？')).toBeVisible();
  await expect(host.locator('[data-stance="自分の立場"][aria-pressed="true"]')).toHaveCount(0);
  await expect(host.locator('[data-stance="相手の立場"]')).toHaveCount(0);

  await submitDeepMain(host, partner);

  // The main reveal scores both stance predictions.
  await expect(host.locator('.couples-compare').first()).toContainText('賛成');
  await expect(host.locator('.couples-compare').first()).toContainText('反対');
  await expect(host.locator('.couples-compare').nth(1)).toContainText('的中');
  await expect(partner.locator('.couples-compare').nth(1)).toContainText('的中');

  // Deep follow-ups: text only, one at a time, revealed after both answer.
  // Some episodes carry three follow-ups after the shared opening, so read the
  // total from the progress line instead of assuming two.
  await expect(host.getByRole('button', { name: '深い問いへ' })).toBeVisible();
  await expect(partner.getByText('ホストが深い問いへ進みます。')).toBeVisible();
  await host.getByRole('button', { name: '深い問いへ' }).click();
  await expect(host.getByText(/深い問い 1 \/ \d+/)).toBeVisible({ timeout: 10000 });
  await expect(host.locator('[data-stance]')).toHaveCount(0);
  const total = Number((await host.locator('.progress').textContent()).match(/1 \/ (\d+)/)[1]);
  expect(total).toBeGreaterThanOrEqual(2);
  expect(total).toBeLessThanOrEqual(3);
  const prompts = [];
  for (let index = 1; index <= total; index += 1) {
    if (index > 1) {
      await host.getByRole('button', { name: '次の深い問いへ' }).click();
      await expect(host.getByText(`深い問い ${index} / ${total}`)).toBeVisible({ timeout: 10000 });
    }
    const prompt = await answerDeep(host, partner, `ホストの深い答え${index}`, `パートナーの深い答え${index}`);
    prompts.push(prompt.trim());
    await expect(host.getByText(`ホストの深い答え${index}`)).toBeVisible();
    await expect(partner.getByText(`パートナーの深い答え${index}`)).toBeVisible();
  }
  expect(prompts.every(Boolean)).toBe(true);
  expect(new Set(prompts).size).toBe(prompts.length);

  // The last follow-up leads to the next main question.
  await host.getByRole('button', { name: '次の問いへ' }).click();
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.getByText('この事案に賛成？反対？')).toBeVisible();
});

test('今日はここまで warns first, shows the round recap, then resets both players', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser);
  await submitLiteRound(host, partner);
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });

  // The warning can be cancelled and the room continues.
  await host.getByRole('button', { name: '今日はここまでにする' }).click();
  await expect(host.getByText('今日はここまでにしますか？')).toBeVisible();
  await host.getByRole('button', { name: 'まだ続ける' }).click();
  await expect(host.getByText('ふたりの考え')).toBeVisible();

  // Confirming ends the room for both and shows today's recap.
  await host.getByRole('button', { name: '今日はここまでにする' }).click();
  await host.getByRole('button', { name: '今日はここまでにする' }).click();
  await expect(host.getByRole('heading', { name: '今日はここまで' })).toBeVisible({ timeout: 10000 });
  await expect(host.getByText('1問、話しました。')).toBeVisible();
  await expect(host.locator('.couples-recap')).toContainText('わたしはこの意見に賛成の気持ち');
  await expect(partner.getByRole('heading', { name: '今日はここまで' })).toBeVisible({ timeout: 10000 });
  await expect(partner.getByText('相手が今日はここまでにしました。')).toBeVisible();
  expect(new URL(host.url()).searchParams.get('room')).toBeNull();
  expect(new URL(partner.url()).searchParams.get('room')).toBeNull();

  // Returning to the start clears the saved mode and shows the chooser.
  await host.getByRole('button', { name: '最初へ戻る' }).click();
  await expect(host.getByRole('button', { name: /一つの端末/ })).toBeVisible();
  await partner.getByRole('button', { name: '最初へ戻る' }).click();
  await expect(partner.getByRole('button', { name: /一つの端末/ })).toBeVisible();
  await host.reload();
  await expect(host.getByRole('button', { name: /一つの端末/ })).toBeVisible({ timeout: 15000 });
});

test('Couples 各自の端末 validates errors on join and supports back navigation', async ({ browser }) => {
  const page = await newPage(browser);
  await openJoinRoom(page);
  await page.locator('#couples-online-name').fill('ユウ');
  await page.locator('#couples-online-code').fill('ZZZZ99');
  await page.getByRole('button', { name: '合流する' }).click();
  await expect(page.locator('.error-message')).toContainText('見つかりません');

  await page.getByRole('button', { name: /ルームの入り方に戻る/ }).click();
  await expect(page.getByRole('button', { name: /部屋を作る/ })).toBeVisible();
  await page.getByRole('button', { name: /あそびかたに戻る/ }).click();
  await expect(page.getByRole('button', { name: /一つの端末/ })).toBeVisible();
});

test('各自の端末 prompt appears only on Couples and Us, not Adults', async ({ browser }) => {
  const couples = await newPage(browser);
  await expect(couples.getByRole('button', { name: /各自の端末/ })).toBeVisible();
  const adults = await browser.newContext().then(async context => {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:4174/adults/');
    await expect(page.getByRole('button', { name: 'はじめる' })).toBeVisible({ timeout: 15000 });
    return page;
  });
  await expect(adults.getByRole('button', { name: /各自の端末/ })).toHaveCount(0);
});


test('a fresh navigation does not restore a saved Couples play mode', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/couples/');
  await expect(page.getByRole('button', { name: /各自の端末/ })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /各自の端末/ }).click();
  await expect(page.getByRole('button', { name: /部屋を作る/ })).toBeVisible();
  // Fresh navigation (not a reload) must not auto-jump into the saved choice.
  await page.goto('http://127.0.0.1:4174/couples/');
  await expect(page.getByRole('button', { name: /各自の端末/ })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: /一つの端末/ })).toBeVisible();
});

test('reloading restores the saved Couples play mode', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/couples/');
  await expect(page.getByRole('button', { name: /各自の端末/ })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /各自の端末/ }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /部屋を作る/ })).toBeVisible({ timeout: 15000 });
});

test('Live quiz lets both partners write truths and decoys, guess, score and replay', async ({ browser }) => {
  test.setTimeout(90000);
  const host = await newPage(browser);
  await openCreateRoom(host);
  await host.locator('[data-intensity="quiz"]').click();
  await host.locator('#couples-online-name').fill('かなと');
  await host.locator('#live-submit').click();
  const code = await host.locator('.online-code').innerText();
  await expect(host.locator('[data-online-intensity="quiz"]')).toHaveAttribute('aria-pressed', 'true');
  const partner = await newPage(browser);
  await partner.setViewportSize({ width: 320, height: 660 });
  await partner.emulateMedia({ colorScheme: 'dark' });
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.locator('#live-submit').click();
  const click = (page, action) => page.locator(`[data-quiz="${action}"]`).click();
  await host.getByRole('button', { name: 'クイズの遊び方へ' }).click();
  await click(host, 'ready');
  await expect(host.locator('.quiz-wait')).toBeVisible();
  await click(partner, 'ready');
  const custom = async (page, value) => {
    await page.getByLabel('自分で書く').fill(value);
    await page.getByRole('button', { name: '追加' }).click();
  };
  for (let i = 0; i < 5; i++) {
    const truth = '私の答え<' + i + '>';
    const choices = host.locator('.quiz-option');
    await expect(choices).toHaveCount(5);
    await custom(host, truth);
    if (!i) {
      await custom(host, truth);
      await expect(host.getByRole('alert')).toContainText('同じ答え');
    }
    await custom(host, '惑わす答え');
    await choices.first().click();
    await expect(host.locator('.quiz-option[aria-pressed=true]')).toHaveCount(2);
    await expect(host.locator('.quiz-option[aria-pressed=false]').first()).toBeDisabled();
    await partner.getByLabel('自分で書く').fill('入力途中');
    await click(host, 'submit');
    await expect(host.locator('.quiz-wait')).toBeVisible();
    await expect(partner.getByLabel('自分で書く')).toHaveValue('入力途中');
    await expect(partner.locator('body')).not.toContainText(truth);
    const other = partner.locator('.quiz-option');
    const answer = await other.first().innerText();
    await other.first().click();
    await other.first().click();
    await other.nth(1).click();
    await click(partner, 'submit');
    await expect(choices).toHaveCount(3);
    await expect(other).toHaveCount(3);
    if (!i) {
      const order = await other.allTextContents();
      await partner.reload();
      await expect(other).toHaveText(order);
    }
    await choices.filter({ hasText: answer.trim() }).first().click();
    await click(host, 'guess');
    await expect(host.locator('.quiz-wait')).toBeVisible();
    await other.filter({ hasText: '惑わす答え' }).click();
    await click(partner, 'guess');
    for (const page of [host, partner]) {
      await expect(page.locator('.quiz-scores strong')).toHaveText([`${i + 1}点`, '0点']);
      await expect(page.locator('.quiz-compare')).toContainText(truth);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await click(host, 'next');
  }
  await expect(partner.locator('h1')).toHaveText('かなとさんの勝ち！');
  await expect(host.locator('details .quiz-compare')).toHaveCount(5);
  await click(host, 'again');
  await expect(partner.locator('[data-quiz="ready"]')).toBeVisible();
  await click(host, 'ready');
  await click(partner, 'ready');
  await expect(host.locator('.quiz-count')).toContainText('1 / 5');
  await host.locator('[data-action="online-finish"]').click();
  await host.locator('[data-action="online-confirm-finish"]').click();
  await expect(partner.locator('.couples-recap > li')).toHaveCount(5);
});
