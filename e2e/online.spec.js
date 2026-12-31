const { test, expect } = require('@playwright/test');
const { readGuide, skipGuide } = require('./us-guide');

// Static files come from the shared node server (port 4174); the online
// preview talks to the Worker on port 8790 via ?api= (two-server development).
const ONLINE = 'http://127.0.0.1:4174/online/?api=http://127.0.0.1:8790';
const US = 'http://127.0.0.1:4174/us/?api=http://127.0.0.1:8790';

async function newPlayer(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(ONLINE);
  // First load fetches the whole question dataset, so allow more than the default.
  await expect(page.getByRole('button', { name: /部屋を作る/ })).toBeVisible({ timeout: 20 * 1000 });
  await expect(page.getByRole('button', { name: /合流する/ })).toBeVisible();
  await expect(page.locator('.us-brand .brand-live')).toHaveText('Live');
  return page;
}

async function chooseGame(host, category) {
  const game = host.locator(`[data-action="choose-game"][data-category="${category}"]`);
  await game.click();
  await expect(game).toHaveAttribute('aria-pressed', 'true');
}

async function expectFitChoices(page, mode) {
  await expect(page.locator('.us-perspective')).toHaveText(mode === 'guess' ? '主役にあてはまる？' : '自分にあてはまる？');
  await expect(page.locator(`[data-${mode}-choice] .us-option-text`)).toHaveText(['そう', 'ちがう']);
}

async function startRoom(browser, hostName = 'ホスト') {
  const host = await newPlayer(browser);
  await host.getByRole('button', { name: /部屋を作る/ }).click();
  await host.getByPlaceholder('あなたの名前').fill(hostName);
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/u);
  await chooseGame(host, 'predict');
  return { host, code };
}

async function join(guest, code, guestName = 'ゲスト') {
  if (await guest.locator('[data-action="live-join"]').count()) {
    await guest.getByRole('button', { name: /合流する/ }).click();
  }
  await guest.getByPlaceholder('あなたの名前').fill(guestName);
  await guest.getByPlaceholder('ルームコード').fill(code);
  await guest.getByRole('button', { name: '合流する' }).click();
}

test('two players complete one round and the answer stays hidden until the reveal', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, code);

  await expect(host.locator('.online-players li')).toHaveCount(2);
  await host.getByRole('button', { name: '家族用' }).click();
  await host.getByRole('button', { name: '1周' }).click();
  await host.getByRole('button', { name: 'はじめる' }).click();
  await skipGuide(host, guest);

  // Turn 1: the main player alone sees the five candidates and picks one.
  await expect(host.locator('.us-progress')).toContainText('ホストの番');
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await expect(guest.locator('.us-progress')).toContainText('ホストの番');
  await expect(guest.locator('[data-pick]')).toHaveCount(0);
  await expect(guest.locator('.us-instruction')).toContainText('問いを選んでいます');
  await host.locator('[data-pick]').first().click();
  const prompt = await host.locator('#main-question').textContent();
  await expect(host.locator('header .us-brand')).toHaveText('Omoi for Us Live');
  await expect(host.locator('#question-card .card-series-name')).toHaveText(['Us', 'Us']);

  // Only the host sees their answer and reason before the reveal.
  await expectFitChoices(host, 'answer');
  await expect(guest.locator('[data-answer-choice]')).toHaveCount(0);
  await expect(guest.locator('.us-instruction')).toContainText('答えを書いています');
  await host.locator('[data-answer-choice="2"]').click();
  await host.locator('#online-reason').fill('自分はいつも逆だから');
  const menu = host.getByRole('button', { name: 'ゲームメニュー' });
  await expect(host.locator('.us-text-size')).toBeHidden();
  await menu.click();
  await host.locator('[data-size="large"]').click();
  await expect(host.locator('.us-text-size')).toBeHidden();
  await expect(host.locator('#main-question')).toHaveCSS('font-size', '26px');
  await expect(guest.locator('#main-question')).toHaveCSS('font-size', '22px');
  await expect(guest.locator('.us-text-size')).toBeHidden();
  await menu.click();
  await host.locator('[data-size="standard"]').click();
  await expect(host.locator('#main-question')).toHaveCSS('font-size', '22px');
  await expect(host.locator('[data-answer-choice="2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(host.locator('#online-reason')).toHaveValue('自分はいつも逆だから');
  await host.getByRole('button', { name: '答えを送る' }).click();
  await guest.getByRole('button', { name: '声で聞いた・質問しない' }).click();
  // The main moves to the waiting screen; their committed answer is not shown.
  await expect(host.locator('[data-action="reveal"]')).toBeVisible();

  // The guest predicts the choice and what the host must be thinking.
  await expectFitChoices(guest, 'guess');
  await expect(guest.locator('#main-question')).toHaveText(prompt);
  await expect(guest.locator('.us-instruction')).toContainText('ホストさんの答え');
  await guest.getByRole('button', { name: 'ゲームメニュー' }).click();
  await expect(guest.locator('.us-progress')).toBeVisible();
  await expect(guest.locator('[data-action="finish"]')).toHaveCount(0);
  await guest.keyboard.press('Escape');
  await menu.click();
  await host.locator('[data-size="standard"]').focus();
  await guest.locator('[data-guess-choice="1"]').click();
  await guest.locator('#online-reason').fill('前にもそうしていたから');
  await guest.getByRole('button', { name: '予想を送る' }).click();
  await expect(guest.locator('.us-helper')).toContainText('送信済み');
  await expect(host.locator('.online-mark.is-guessed')).toHaveCount(1);
  await expect(host.locator('#us-tools')).toBeVisible();
  await expect(host.locator('[data-size="standard"]')).toBeFocused();
  await host.keyboard.press('Escape');

  // Nothing secret is in the DOM before the reveal.
  await expect(host.locator('.us-revealed')).toHaveCount(0);
  const hidden = await host.content();
  expect(hidden).not.toContain('自分はいつも逆だから');
  expect(hidden).not.toContain('前にもそうしていたから');

  await host.getByRole('button', { name: '答えを公開' }).click();
  await expect(host.locator('.us-revealed')).toBeVisible();
  await expect(host.locator('.online-main-reason-text')).toHaveText('自分はいつも逆だから');
  await expect(guest.locator('.online-main-reason-text')).toHaveText('自分はいつも逆だから');
  await expect(host.locator('.online-guess-reason')).toHaveText('前にもそうしていたから');
  await expect(guest.locator('.online-guess-reason')).toHaveText('前にもそうしていたから');
  await expect(host.locator('.us-revealed .us-option-text')).toHaveText('ちがう');
  await expect(guest.locator('.online-guess-choice .us-option-text')).toHaveText('そう');
  await expect(host.locator('.online-guess-choice')).toContainText('ゲストさん');
  await expect(host.locator('.online-correct')).toHaveCount(0);

  await host.getByRole('button', { name: '次の人へ' }).click();
  await expect(guest.locator('.us-progress')).toContainText('ゲストの番');

  // Turn 2: the guest picks and answers; the host predicts.
  await expect(guest.locator('[data-pick]')).toHaveCount(5);
  await expect(host.locator('[data-pick]')).toHaveCount(0);
  await guest.locator('[data-pick]').last().click();
  await expectFitChoices(guest, 'answer');
  await expect(host.locator('[data-answer-choice]')).toHaveCount(0);
  await guest.locator('[data-answer-choice="1"]').click();
  await guest.locator('#online-reason').fill('よくあることだから');
  await guest.getByRole('button', { name: '答えを送る' }).click();
  await host.locator('[data-action="ask-skip"]').click();
  await expectFitChoices(host, 'guess');
  await host.locator('[data-guess-choice="1"]').click();
  await host.locator('#online-reason').fill('ゲストらしいから');
  await host.getByRole('button', { name: '予想を送る' }).click();
  await guest.getByRole('button', { name: '答えを公開' }).click();
  await expect(host.locator('.online-correct')).toHaveCount(1);
  await guest.getByRole('button', { name: '結果を見る' }).click();

  await expect(host.getByText('今回の結果')).toBeVisible();
  await expect(guest.getByText('今回の結果')).toBeVisible();
  await host.getByText('問いを振り返る').click();
  await expect(host.locator('.online-review-answer')).toHaveText(['ちがう — 自分はいつも逆だから', 'そう — よくあることだから']);
  await expect(host.getByRole('button', { name: '同じメンバーで最初から' })).toBeVisible();
  await expect(guest.getByText('ホストが次を選びます。')).toBeVisible();
  expect(prompt).toBeTruthy();

  await expect(guest.locator('[data-action="lobby"]')).toHaveCount(0);
  await host.getByRole('button', { name: '次のゲームを選ぶ' }).click();
  for (const page of [host, guest]) {
    await expect(page.locator('.online-code')).toHaveText(code);
    await expect(page.locator('.online-players .us-option-text')).toHaveText(['ホスト', 'ゲスト']);
    await expect(page.locator('main')).not.toContainText('自分はいつも逆だから');
  }
  await chooseGame(host, 'solo');
  await expect(guest.locator('h1')).toHaveText('ひとりじめ');
  await host.locator('[data-action="sync-start"]').click();
  await skipGuide(host, guest);
  for (const page of [host, guest]) await expect(page.locator('[data-sync-choice]')).toHaveCount(3);
});

test('a reloaded player rejoins the same room and keeps their view', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, code);
  await expect(host.locator('.online-players li')).toHaveCount(2);

  await host.getByRole('button', { name: '家族用' }).click();
  await host.getByRole('button', { name: '1周' }).click();
  await host.getByRole('button', { name: 'はじめる' }).click();
  await skipGuide(host, guest);
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await host.locator('[data-pick]').first().click();
  await expectFitChoices(host, 'answer');
  await host.locator('[data-answer-choice]').first().click();
  await host.locator('#online-reason').fill('reloadingでも残る理由');
  await host.getByRole('button', { name: '答えを送る' }).click();
  // The asker keeps the question through a reload, and the main can answer out loud.
  await guest.reload();
  await guest.getByLabel('主役への質問').fill('きのうもそうだった？');
  await guest.getByRole('button', { name: '質問を送る' }).click();
  await host.getByRole('button', { name: '声で答えた' }).click();
  await expect(guest.locator('.online-asked dd')).toHaveText(['きのうもそうだった？', '声で答えました']);
  await expect(host.locator('[data-action="reveal"]')).toBeVisible();

  // The guest reloads mid-turn and must land back on the guess screen.
  await expectFitChoices(guest, 'guess');
  await guest.reload();
  await expect(guest.locator('.us-progress')).toContainText('ホストの番');
  await expectFitChoices(guest, 'guess');

  await expect(host.locator('[data-action="reveal"]')).toBeDisabled();
  await guest.locator('[data-action="guess-pass"]').click();
  const pass = guest.getByRole('dialog', { name: '自分の予想をパスしますか？' });
  await expect(pass).toContainText('0点');
  await expect(host.locator('[data-action="reveal"]')).toBeDisabled();
  await pass.getByRole('button', { name: 'パスする' }).click();
  await expect(guest.locator('[data-guess-choice]')).toHaveCount(0);
  // The host reloads as the main player who already answered.
  await host.reload();
  await expect(host.getByRole('button', { name: '答えを公開' })).toBeVisible();
  await host.getByRole('button', { name: '答えを公開' }).click();
  await expect(host.locator('.online-main-reason-text')).toHaveText('reloadingでも残る理由');
  await expect(guest.locator('.us-revealed')).toBeVisible();
});

test('passing is the main player’s call and redraws the candidates without recording the turn', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, code);
  await expect(host.locator('.online-players li')).toHaveCount(2);

  await host.getByRole('button', { name: '家族用' }).click();
  await host.getByRole('button', { name: '1周' }).click();
  await host.getByRole('button', { name: 'はじめる' }).click();
  await skipGuide(host, guest);
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  const candidates = await host.locator('[data-pick]').allTextContents();
  await host.getByRole('button', { name: '候補を引き直す' }).click();
  await host.getByRole('dialog', { name: '候補を引き直しますか？' }).getByRole('button', { name: '戻る' }).click();
  expect(await host.locator('[data-pick]').allTextContents()).toEqual(candidates);
  await host.locator('[data-pick]').first().click();
  await expectFitChoices(host, 'answer');

  // The guest has no pass button and the server ignores a guest pass.
  await expect(guest.locator('[data-action="pass"]')).toHaveCount(0);

  // The host can back out without losing a draft or moving the other player.
  await host.locator('#online-reason').fill('考え中の理由');
  const pass = host.getByRole('dialog', { name: 'この問いをパスしますか？' });
  await host.getByRole('button', { name: 'この問いをパス' }).click();
  await pass.getByRole('button', { name: '戻る' }).click();
  await expect(host.locator('#online-reason')).toHaveValue('考え中の理由');
  await expect(guest.locator('.us-instruction')).toContainText('答えを書いています');
  await host.getByRole('button', { name: 'この問いをパス' }).click();
  await pass.getByRole('button', { name: 'パスする' }).click();
  await expect(host.locator('.us-progress')).toContainText('ホストの番');
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await expect(host.locator('[data-answer-choice]')).toHaveCount(0);
  await expect(guest.locator('.us-progress')).toContainText('ホストの番');
});

test('the lobby validates a duplicate name and reports a wrong room code', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, 'ZZZZ99');
  await expect(guest.locator('.us-notice')).toContainText('見つかりません');
  await join(guest, code, 'ホスト');
  await expect(guest.locator('.us-notice')).toContainText('使われています');
});

test('entering /us/ lets players create and join a room before choosing a game', async ({ browser }) => {
  const host = await (await browser.newContext()).newPage();
  await host.goto(US);
  await expect(host.getByRole('button', { name: /Omoi Live/ })).toBeVisible({ timeout: 20 * 1000 });
  await expect(host.locator('[data-action="choose-game"]')).toHaveCount(0);
  await expect(host.getByRole('button', { name: /この端末/ })).toBeVisible();
  await host.getByRole('button', { name: /Omoi Live/ }).click();
  await expect(host.getByRole('button', { name: /部屋を作る/ })).toBeVisible();
  await expect(host.getByRole('button', { name: /合流する/ })).toBeVisible();

  await host.getByRole('button', { name: /部屋を作る/ }).click();
  await host.getByRole('button', { name: /ルームの入り方に戻る/ }).click();
  await host.getByRole('button', { name: /端末を選び直す/ }).click();
  await expect(host.getByRole('button', { name: /この端末/ })).toBeVisible();

  await host.getByRole('button', { name: /Omoi Live/ }).click();
  await host.getByRole('button', { name: /部屋を作る/ }).click();
  await host.getByPlaceholder('あなたの名前').fill('たろう');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/u);

  const guest = await (await browser.newContext()).newPage();
  await guest.goto(US);
  await guest.getByRole('button', { name: /Omoi Live/ }).click();
  await guest.getByRole('button', { name: /合流する/ }).click();
  await guest.getByPlaceholder('あなたの名前').fill('はなこ');
  await guest.getByPlaceholder('ルームコード').fill(code);
  await guest.getByRole('button', { name: '合流する' }).click();

  await expect(host.locator('.online-players li')).toHaveCount(2);
  await expect(guest.locator('.online-players li')).toHaveCount(2);
  await expect(host.locator('[data-action="choose-game"][aria-pressed="true"]')).toHaveCount(0);
  await expect(host.locator('[data-action="sync-start"], [data-action="start"]')).toHaveCount(0);
  await expect(guest.locator('[data-action="choose-game"]')).toHaveCount(0);

  await chooseGame(host, 'predict');
  await expect(guest.locator('h1')).toHaveText('なんて答える？');
  await host.locator('[data-action="show-intro"]').click();
  await readGuide(host);
  await guest.locator('[data-action="show-intro"]').click();
  await expect(guest.locator('.us-guide[open]')).toHaveAttribute('data-game', 'predict');
  await chooseGame(host, 'split');
  await expect(guest.locator('h1')).toHaveText('ぴったり半分');
  await expect(guest.locator('.us-guide[open]')).toHaveCount(0);
  await guest.reload();
  await expect(guest.locator('.online-code')).toHaveText(code);
  await expect(guest.locator('h1')).toHaveText('ぴったり半分');
  await expect(guest.locator('[data-action="sync-start"]')).toHaveCount(0);
  await guest.locator('[data-action="leave"]').click();
  await expect(guest.locator('[data-action="live-join"]')).toBeVisible();
  expect(new URL(guest.url()).searchParams.has('room')).toBe(false);
  expect(await guest.evaluate(() => sessionStorage.getItem('omoi-for-us:online:v1'))).toBeNull();
});

test('everyone is the Live default and opening a condition is private to that device', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, code);
  const third = await newPlayer(browser);
  await join(third, code, '三人目');
  await expect(host.locator('.online-players li')).toHaveCount(3);
  await expect(host.locator('[data-deck="everyone"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(host.locator('h1')).toHaveText('なんて答える？');
  await expect(host.locator('[data-action="sync-start"]')).toHaveCount(0);
  await host.getByRole('button', { name: 'はじめる' }).click();
  await skipGuide(host, guest, third);
  await expect(host.locator('[data-pick^="us-everyone-"]')).toHaveCount(5);
  const first = host.locator('[data-pick]').first();
  const id = await first.getAttribute('data-pick');
  const original = require('../shared/questions/us-everyone.json').questions.find(q => q.id === id);
  const candidateReport = host.getByRole('button', { name: '候補1の問いを報告' });
  await expect(candidateReport).toHaveAttribute('data-report-id', id);
  await candidateReport.click();
  await expect(host.locator('.report-excerpt')).toHaveText(original.prompt);
  await expect(guest.locator('[data-report-id]')).toHaveCount(0);
  await host.keyboard.press('Escape');
  await expect(first).toHaveAttribute('data-pick', id);
  await first.click();
  await host.locator('[data-answer-choice="1"]').click();
  await host.locator('#online-reason').fill('まずやってみたいから');
  await host.getByRole('button', { name: '答えを送る' }).click();

  // One guesser asks and the main dodges. Typing survives everybody else's updates.
  const ask = guest.getByLabel('主役への質問');
  const sendAsk = guest.getByRole('button', { name: '質問を送る' });
  await expect(sendAsk).toBeDisabled();
  await guest.getByRole('button', { name: 'どんなときにそう思う？' }).click();
  await expect(ask).toHaveValue('どんなときにそう思う？');
  await expect(ask).toBeFocused();
  await ask.fill('いつも');
  await third.reload();
  await expect(third.locator('.us-instruction')).toHaveText('ゲストさんが質問を考えています');
  await expect(third.locator('#online-reason, [data-action="ask-skip"], [data-guess-choice]')).toHaveCount(0);
  await expect(ask).toBeFocused();
  await ask.pressSequentially('そう？');
  await sendAsk.click();
  await expect(third.locator('main')).toContainText('いつもそう？');
  await expect(host.locator('main')).toContainText('いつもそう？');
  await host.getByLabel('あなたの返事').fill('日によるかな');
  await host.getByRole('button', { name: '返事を送る' }).click();
  for (const page of [host, guest, third]) {
    await expect(page.locator('.online-asked dd')).toHaveText(['いつもそう？', '日によるかな']);
  }
  for (const page of [guest, third]) await expect(page.locator('main')).not.toContainText('まずやってみたいから');
  await third.locator('[data-guess-choice="2"]').click();
  const typing = third.getByLabel('そう予想した理由');
  await typing.fill('きっと');
  const field = await typing.elementHandle();
  await guest.locator('[data-guess-choice="1"]').click();
  await guest.getByRole('button', { name: '予想を送る' }).click();
  await expect(host.locator('.online-mark.is-guessed')).toHaveCount(1);
  await expect(typing).toBeFocused();
  expect(await field.evaluate(node => node.isConnected)).toBe(true);
  await typing.pressSequentially('…');
  await third.locator('[data-action="send-guess"]').click();
  await expect(host.locator('.online-mark.is-guessed')).toHaveCount(2);
  for (const page of [host, guest, third]) {
    await expect(page.locator('[data-action="toggle-condition"]')).toHaveCount(0);
    await expect(page.locator('.us-condition-copy')).toHaveCount(0);
    await expect(page.locator('.us-revealed')).toHaveCount(0);
  }
  await host.getByRole('button', { name: '答えを公開' }).click();
  await expect(host.locator('.us-score-title')).toBeFocused();
  await expect(host.locator('.online-guess-choice')).toContainText(['ゲストさん', '三人目さん']);
  await expect(host.locator('.online-guess-choice .us-option-text')).toHaveText(['そう', 'ちがう']);
  await expect(host.locator('.online-guess-reason')).toContainText('きっと…');
  await expect(guest.locator('.us-score-title')).toBeFocused();
  const toggle = page => page.locator('[data-action="toggle-condition"]');
  await toggle(guest).click();
  await expect(guest.locator('.us-condition-copy')).toHaveText(original.condition);
  await expect(guest.locator('.report-button')).toHaveAttribute('data-report-part', 'condition');
  await expect(host.locator('.report-button')).toHaveAttribute('data-report-part', 'main');
  await expect(guest.locator('#follow-up-question')).toBeFocused();
  await expect(guest.locator('.question-card-front')).toHaveAttribute('inert', '');
  await expect(host.locator('.question-card-front')).toHaveAttribute('aria-hidden', 'false');
  await expect(toggle(host)).toHaveAttribute('aria-pressed', 'false');
  await toggle(guest).click();
  await expect(guest.locator('.us-score-title')).toBeFocused();
  await expect(guest.locator('.online-main-reason-text')).toHaveText('まずやってみたいから');
  await toggle(host).click();
  await host.getByRole('button', { name: '次の人へ' }).click();
  await expect(guest.locator('[data-pick^="us-everyone-"]')).toHaveCount(5);
  await expect(toggle(host)).toHaveCount(0);
  await guest.locator('[data-pick]').first().click();
  await expectFitChoices(guest, 'answer');
  expect((await guest.locator('.card-stage').boundingBox()).width).toBeLessThanOrEqual(340);
});

test('a Live voice prediction stays playable on both sides of the card until the next turn', async ({ browser, request }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, code);
  await host.locator('[data-action="start"]').click();
  await skipGuide(host, guest);
  await host.locator('[data-pick]').first().click();
  await host.locator('[data-answer-choice="2"]').click();
  await host.locator('#online-reason').fill('自分のペースがいい');
  await host.locator('[data-action="send-answer"]').click();
  await guest.locator('[data-action="ask-skip"]').click();

  // Supply a tone only to MediaRecorder. No microphone or speaker is used.
  await guest.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      const output = ctx.createMediaStreamDestination();
      const tone = ctx.createOscillator();
      tone.connect(output);
      tone.start();
      await ctx.resume();
      window.testRecording = output.stream;
      return output.stream;
    };
  });
  const record = guest.locator('[data-action="toggle-record"]');
  await guest.locator('[data-guess-choice="1"]').click();
  await record.click();
  await expect(guest.locator('.online-record-time')).toHaveText(/^1 \/ /);
  const sending = guest.waitForResponse(r => r.url().endsWith('/api/voice/upload') && r.request().method() === 'POST');
  await record.click();
  const response = await sending;
  expect(response.status()).toBe(200);
  const preview = guest.locator('.online-voice-preview');
  await expect(preview).toBeVisible();
  const url = await preview.getAttribute('src');
  await expect(host.locator('audio')).toHaveCount(0);
  await guest.locator('[data-action="send-guess"]').click();
  await expect(host.locator('.online-mark.is-guessed')).toHaveCount(1);
  await expect(host.locator('audio')).toHaveCount(0);
  // Once sent, a voice prediction cannot be overwritten.
  await expect(record).toHaveCount(0);
  await host.locator('[data-action="reveal"]').click();
  await expect(guest.locator('.us-score-title')).toBeVisible();
  expect(await guest.evaluate(() => window.testRecording.getTracks().every(track => track.readyState === 'ended'))).toBe(true);
  const audio = host.locator('.online-guess-audio');
  await expect(audio).toHaveAttribute('src', url);
  await audio.evaluate(node => node.load());
  await expect.poll(() => audio.evaluate(node => node.readyState)).toBeGreaterThanOrEqual(1);
  const before = await audio.elementHandle();
  await host.locator('[data-action="toggle-condition"]').click();
  await expect(host.locator('.us-condition-copy')).toBeVisible();
  expect(await before.evaluate(node => node.isConnected)).toBe(true);
  await host.locator('[data-action="advance"]').click();
  await expect(guest.locator('[data-pick]')).toHaveCount(5);
  expect((await request.get(url)).status()).toBe(404);
});

test('the direct Live page lets a host select a game in the room before guests join', async ({ browser }) => {
  const host = await newPlayer(browser);
  await expect(host.locator('[data-action="choose-game"]')).toHaveCount(0);
  await host.locator('[data-action="live-create"]').click();
  await host.locator('#online-name').fill('そら');
  await host.getByRole('button', { name: '部屋を作る', exact: true }).click();
  await chooseGame(host, 'split');
  await host.locator('[data-action="show-intro"]').click();
  await readGuide(host);
  await expect(host.locator('[data-action="sync-start"]')).toBeDisabled();
  await expect(host.locator('h1')).toHaveText('ぴったり半分');
});

async function reachPredictionWait(host, ...guests) {
  await expect(host.locator('.online-players li')).toHaveCount(guests.length + 1);
  await expect(host.locator('.online-tag.offline')).toHaveCount(0);
  await host.locator('[data-action="start"]').click();
  await skipGuide(host, ...guests);
  await host.locator('[data-pick]').first().click();
  await host.locator('[data-answer-choice="1"]').click();
  await host.locator('#online-reason').fill('迷っても最後は試したいから');
  await host.locator('[data-action="send-answer"]').click();
  // The first seat after the main asks. They talked on their call instead.
  await guests[0].locator('[data-action="ask-skip"]').click();
  await expect(host.locator('[data-action="reveal"]')).toBeDisabled();
  for (const guest of guests) await expectFitChoices(guest, 'guess');
}

test('only the host can recover a missing guesser and reveal the prediction already submitted', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const [guest, third] = await Promise.all([newPlayer(browser), newPlayer(browser)]);
  await join(guest, code);
  await expect(host.locator('.online-players li')).toHaveCount(2);
  await join(third, code, '三人目');
  await reachPredictionWait(host, guest, third);

  await guest.locator('[data-guess-choice="1"]').click();
  await guest.locator('#online-reason').fill('前にも挑戦していたから');
  await guest.locator('[data-action="send-guess"]').click();
  await expect(host.locator('.online-mark.is-guessed')).toHaveCount(1);
  await expect(host.locator('[data-action="recover-room"]')).toBeHidden();
  await third.close();

  // Losing the socket alone must not give up the player's seat.
  const recover = host.locator('[data-action="recover-room"]');
  const reveal = host.locator('[data-action="reveal"]');
  await expect(recover).toBeVisible();
  await expect(guest.locator('[data-action="recover-room"]')).toBeHidden();
  await expect(reveal).toBeDisabled();
  await recover.click();
  await host.locator('[data-action="confirm-recovery"]').click();
  await expect(reveal).toBeEnabled();
  await expect(host.locator('main')).not.toContainText('前にも挑戦していたから');
  await expect(guest.locator('main')).not.toContainText('迷っても最後は試したいから');
  await reveal.click();

  for (const page of [host, guest]) {
    await expect(page.locator('.online-main-reason-text')).toHaveText('迷っても最後は試したいから');
    await expect(page.locator('.online-guess-choice')).toContainText(['ゲストさん']);
    await expect(page.locator('.online-guess-reason')).toHaveText('前にも挑戦していたから');
    await expect(page.locator('.online-correct')).toHaveCount(1);
  }
  await host.getByRole('button', { name: '次の人へ' }).click();
  await expect(guest.locator('.us-progress')).toContainText('ゲストの番');
  await expect(guest.locator('[data-pick]')).toHaveCount(5);
  await expect(host.locator('[data-pick]')).toHaveCount(0);
});

test('a lone guest can take over after the host disconnects and invite a new player to the same room', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, code);
  await reachPredictionWait(host, guest);
  const recover = guest.locator('[data-action="recover-room"]');
  await expect(recover).toBeHidden();
  await host.close();
  await recover.click();
  await guest.locator('[data-action="confirm-recovery"]').click();

  await expect(guest.locator('.online-code')).toHaveText(code);
  await expect(guest.locator('.online-players .us-option-text')).toHaveText(['ゲスト']);
  await expect(guest.locator('.online-tag.host')).toHaveText('ホスト');
  await expect(guest.locator('main')).not.toContainText('迷っても最後は試したいから');
  await chooseGame(guest, 'predict');
  await expect(guest.locator('[data-action="start"]')).toBeDisabled();

  const invite = await guest.locator('.room-invite input').inputValue();
  expect(invite).toBe(new URL(`/online/invite/?room=${code}`, ONLINE).href);
  const newcomer = await browser.newPage();
  await newcomer.goto(invite);
  await expect(newcomer.getByPlaceholder('ルームコード')).toHaveValue(code);
  await newcomer.getByPlaceholder('あなたの名前').fill('新しい人');
  await newcomer.getByRole('button', { name: '合流する' }).click();
  for (const page of [guest, newcomer]) {
    await expect(page.locator('.online-code')).toHaveText(code);
    await expect(page.locator('.online-players .us-option-text')).toHaveText(['ゲスト', '新しい人']);
    await expect(page.locator('.online-players li:has(.online-tag.host) .us-option-text')).toHaveText(['ゲスト']);
  }
  await expect(guest.locator('[data-action="start"]')).toBeEnabled();
  await expect(newcomer.locator('[data-action="choose-game"]')).toHaveCount(0);
});

test('a delayed guess cannot cross a pass, affect scoring or appear on the next card', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  let release;
  await guest.routeWebSocket('**/ws/*', client => {
    const server = client.connectToServer();
    client.onMessage(message => {
      if (!release && JSON.parse(message).type === 'guess') {
        release = () => server.send(message);
      } else server.send(message);
    });
  });
  await join(guest, code);
  await host.locator('[data-action="start"]').click();
  await skipGuide(host, guest);
  async function answer() {
    await host.locator('[data-pick]').first().click();
    await host.locator('[data-answer-choice="1"]').click();
    await host.locator('#online-reason').fill('自分の理由');
    await host.locator('[data-action="send-answer"]').click();
    await guest.locator('[data-action="ask-skip"]').click();
    await guest.locator('[data-guess-choice="1"]').click();
  }
  await answer();
  await guest.locator('#online-reason').fill('前の問いだけの予想');
  await guest.locator('[data-action="send-guess"]').click();
  await expect.poll(() => Boolean(release)).toBe(true);
  await guest.locator('[data-action="guess-pass"]').click();
  const pendingPass = guest.getByRole('dialog', { name: '自分の予想をパスしますか？' });
  await expect(pendingPass).toBeVisible();
  await host.locator('[data-action="pass"]').click();
  await host.getByRole('dialog').getByRole('button', { name: 'パスする' }).click();
  await expect(pendingPass).toBeHidden();
  await answer();
  release();
  await expect(guest.locator('.us-notice')).toContainText('入力し直して');
  await expect(guest.locator('#online-reason')).toHaveValue('');
  await expect(host.locator('[data-action="reveal"]')).toBeDisabled();
  await guest.locator('[data-action="send-guess"]').click();
  await host.locator('[data-action="reveal"]').click();
  await expect(host.locator('main')).not.toContainText('前の問いだけの予想');
});

test('Us honours the linked deck, keeps lobby choices and releases an explicit departure', async ({ browser }) => {
  const host = await browser.newPage();
  await host.goto(US + '&deck=family');
  await host.locator('[data-action="choose-live"]').click();
  await host.locator('[data-action="live-create"]').click();
  const name = host.getByLabel('あなたの名前');
  await name.fill('幹事');
  await expect(host.locator('[data-action="create-room"]')).toBeEnabled();
  await name.press('Enter');
  const code = await host.locator('.online-code').innerText();
  await chooseGame(host, 'predict');
  await expect(host.locator('[data-deck="family"]')).toHaveAttribute('aria-pressed', 'true');
  await host.locator('[data-deck="friends"]').click();
  await host.locator('[data-rounds="10"]').click();
  await host.reload();
  for (const selector of ['[data-deck="friends"]', '[data-rounds="10"]']) {
    await expect(host.locator(selector)).toHaveAttribute('aria-pressed', 'true');
  }
  const guest = await newPlayer(browser);
  await join(guest, code);
  await expect(host.locator('[data-action="start"]')).toBeEnabled();
  await guest.goto('/');
  await guest.goBack();
  await guest.getByRole('button', { name: 'このタブの席に戻る' }).click();
  await guest.locator('[data-action="leave"]').click();
  await expect(host.locator('.online-players li')).toHaveCount(1);
  await expect(guest.locator('[data-action="live-join"]')).toBeVisible();
  await join(guest, code);
  await expect(host.locator('[data-action="start"]')).toBeEnabled();
});
