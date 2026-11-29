const { test, expect } = require('@playwright/test');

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

async function startRoom(browser, hostName = 'ホスト') {
  const host = await newPlayer(browser);
  await host.getByRole('button', { name: /部屋を作る/ }).click();
  await host.getByPlaceholder('あなたの名前').fill(hostName);
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/u);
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

  // Turn 1: the main player alone sees the five candidates and picks one.
  await expect(host.locator('.us-progress')).toContainText('ホストの番');
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await expect(guest.locator('.us-progress')).toContainText('ホストの番');
  await expect(guest.locator('[data-pick]')).toHaveCount(0);
  await expect(guest.locator('.us-instruction')).toContainText('問いを選んでいます');
  await host.locator('[data-pick]').first().click();
  const prompt = await host.locator('#main-question').textContent();

  // The host commits 賛成/反対 with a reason that never leaves the server.
  await expect(host.locator('[data-answer-choice]')).toHaveCount(2);
  await expect(guest.locator('[data-answer-choice]')).toHaveCount(0);
  await expect(guest.locator('.us-instruction')).toContainText('答えを書いています');
  await host.locator('[data-answer-choice="2"]').click();
  await host.locator('#online-reason').fill('そうは思わないから');
  await host.getByRole('button', { name: '答えを送る' }).click();
  // The main moves to the waiting screen; their committed answer is not shown.
  await expect(host.locator('[data-action="reveal"]')).toBeVisible();

  // The guest predicts the choice and what the host must be thinking.
  await guest.waitForSelector('[data-guess-choice]');
  await guest.locator('[data-guess-choice="1"]').click();
  await guest.locator('#online-reason').fill('賛成のはず');
  await guest.getByRole('button', { name: '予想を送る' }).click();
  await expect(guest.locator('.us-helper')).toContainText('送信済み');
  await expect(host.locator('.online-mark.is-guessed')).toHaveCount(1);

  // Nothing secret is in the DOM before the reveal.
  await expect(host.locator('.us-revealed')).toHaveCount(0);
  const hidden = await host.content();
  expect(hidden).not.toContain('そうは思わないから');
  expect(hidden).not.toContain('賛成のはず');

  await host.getByRole('button', { name: '答えを公開' }).click();
  await expect(host.locator('.us-revealed')).toBeVisible();
  await expect(host.locator('.online-main-reason-text')).toHaveText('そうは思わないから');
  await expect(guest.locator('.online-main-reason-text')).toHaveText('そうは思わないから');
  await expect(host.locator('.online-guess-reason')).toHaveText('賛成のはず');
  await expect(guest.locator('.online-guess-reason')).toHaveText('賛成のはず');
  await expect(host.locator('.online-correct')).toHaveCount(0);

  await host.getByRole('button', { name: '次の人へ' }).click();
  await expect(guest.locator('.us-progress')).toContainText('ゲストの番');

  // Turn 2: the guest picks and answers; the host predicts.
  await expect(guest.locator('[data-pick]')).toHaveCount(5);
  await expect(host.locator('[data-pick]')).toHaveCount(0);
  await guest.locator('[data-pick]').last().click();
  await expect(guest.locator('[data-answer-choice]')).toHaveCount(2);
  await expect(host.locator('[data-answer-choice]')).toHaveCount(0);
  await guest.locator('[data-answer-choice="1"]').click();
  await guest.locator('#online-reason').fill('そっちのほうがいい');
  await guest.getByRole('button', { name: '答えを送る' }).click();
  await host.waitForSelector('[data-guess-choice]');
  await host.locator('[data-guess-choice="1"]').click();
  await host.locator('#online-reason').fill('同じ意見のはず');
  await host.getByRole('button', { name: '予想を送る' }).click();
  await guest.getByRole('button', { name: '答えを公開' }).click();
  await expect(host.locator('.online-correct')).toHaveCount(1);
  await guest.getByRole('button', { name: '結果を見る' }).click();

  await expect(host.getByText('今回の結果')).toBeVisible();
  await expect(guest.getByText('今回の結果')).toBeVisible();
  await host.getByText('問いを振り返る').click();
  await expect(host.getByText('そうは思わないから')).toBeVisible();
  await expect(host.getByRole('button', { name: '同じメンバーで最初から' })).toBeVisible();
  await expect(guest.getByText('ホストが次を選びます。')).toBeVisible();
  expect(prompt).toBeTruthy();
});

test('a reloaded player rejoins the same room and keeps their view', async ({ browser }) => {
  const { host, code } = await startRoom(browser);
  const guest = await newPlayer(browser);
  await join(guest, code);
  await expect(host.locator('.online-players li')).toHaveCount(2);

  await host.getByRole('button', { name: '家族用' }).click();
  await host.getByRole('button', { name: '1周' }).click();
  await host.getByRole('button', { name: 'はじめる' }).click();
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await host.locator('[data-pick]').first().click();
  await expect(host.locator('[data-answer-choice]')).toHaveCount(2);
  await host.locator('[data-answer-choice]').first().click();
  await host.locator('#online-reason').fill('reloadingでも残る理由');
  await host.getByRole('button', { name: '答えを送る' }).click();
  await expect(host.locator('[data-action="reveal"]')).toBeVisible();

  // The guest reloads mid-turn and must land back on the guess screen.
  await guest.waitForSelector('[data-guess-choice]');
  await guest.reload();
  await expect(guest.locator('.us-progress')).toContainText('ホストの番');
  await expect(guest.locator('[data-guess-choice]')).toHaveCount(2);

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
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await host.locator('[data-pick]').first().click();
  await expect(host.locator('[data-answer-choice]')).toHaveCount(2);

  // The guest has no pass button and the server ignores a guest pass.
  await expect(guest.locator('[data-action="pass"]')).toHaveCount(0);

  // The main player passes: everyone is back at the pick screen.
  await host.getByRole('button', { name: 'この問いをパス' }).click();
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

test('entering /us/ asks Omoi Live or 通常のOmoi first, then 部屋を作る or 合流する', async ({ browser }) => {
  const host = await (await browser.newContext()).newPage();
  await host.goto(US);
  await expect(host.getByRole('button', { name: /Omoi Live/ })).toBeVisible({ timeout: 20 * 1000 });
  await expect(host.getByRole('button', { name: /通常のOmoi/ })).toBeVisible();
  await host.getByRole('button', { name: /Omoi Live/ }).click();
  await expect(host.getByRole('button', { name: /部屋を作る/ })).toBeVisible();
  await expect(host.getByRole('button', { name: /合流する/ })).toBeVisible();

  await host.getByRole('button', { name: /部屋を作る/ }).click();
  await host.getByRole('button', { name: /ルームの入り方に戻る/ }).click();
  await host.getByRole('button', { name: /あそびかたに戻る/ }).click();
  await expect(host.getByRole('button', { name: /通常のOmoi/ })).toBeVisible();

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
});
