const { test, expect } = require('@playwright/test');
const { readGuide, skipGuide } = require('./us-guide');

// Each match coordinates two or three separate browsers, including reloads.
test.describe.configure({ timeout: 60_000 });

const action = (page, name) => page.locator(`button[data-action="${name}"]`);
const game = (page, category) => page.locator(`[data-action="choose-game"][data-category="${category}"]`);
const option = (page, index) => page.locator(`[data-sync-choice="${index}"]`);

async function player(browser, path) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 760 }, colorScheme: 'dark', reducedMotion: 'reduce',
  });
  await page.goto(path);
  return page;
}

async function syncRoom(browser, baseURL, count, category) {
  const host = await player(browser, `${baseURL}/us/`);
  const live = action(host, 'choose-live');
  await live.click();
  await expect(action(host, 'live-create')).toBeVisible();
  await host.reload();
  await expect(host.locator('h1')).toHaveText('Omoi Live');
  await action(host, 'back-to-mode').click();
  await expect(live).toBeFocused();
  await live.click();
  await action(host, 'live-create').click();
  await host.getByPlaceholder('あなたの名前').fill('そら');
  await action(host, 'create-room').click();
  const room = await host.locator('.online-code').innerText();
  await game(host, category).click();
  await expect(game(host, category)).toHaveAttribute('aria-pressed', 'true');
  await expect(action(host, 'sync-start')).toBeDisabled();
  await action(host, 'show-intro').click();
  await readGuide(host);
  const join = async (name, path) => {
    const page = await player(browser, `${baseURL}/${path}/?room=${room}`);
    await expect(page.locator('.us-group-art img')).toHaveCount(5);
    await page.getByPlaceholder('あなたの名前').fill(name);
    await action(page, 'join-room').click();
    await expect(page.locator('.online-code')).toHaveText(room);
    await expect(action(page, 'show-intro')).toBeVisible();
    return page;
  };
  const players = [host];
  const names = ['うみ', 'やま', 'つき', 'ほし', 'はな'];
  for (let i = 0; i < count - 1; ++i) {
    players.push(await join(names[i], i % 2 ? 'us' : 'online'));
  }
  await expect(host.locator('.online-players li')).toHaveCount(count);
  await expect(action(players[1], 'sync-start')).toHaveCount(0);
  for (const page of players) {
    await expect(page.locator('h1')).toHaveText({ solo: 'ひとりじめ', split: 'ぴったり半分', odd: 'まぎれもの' }[category]);
    await expect(action(page, 'start')).toHaveCount(0);
  }
  await action(host, 'sync-start').click();
  await expect(option(players[1], 0)).toBeVisible();
  await expect(players[1].locator('[data-sync-choice]')).toHaveCount({ solo: 3, split: 2, odd: 4 }[category]);
  await Promise.all([readGuide(host), skipGuide(...players.slice(1))]);
  for (const page of players) {
    await expect(page.locator('.us-play img')).toHaveAttribute('src', new RegExp(`/art/${category}[.]svg`));
  }
  return players;
}

test('solo keeps a submitted choice private through reload and scores a collision once', async ({ browser, baseURL }) => {
  const [host, guest, third] = await syncRoom(browser, baseURL, 3, 'solo');
  // Declarations open together. Until then only the count is public.
  await expect(action(guest, 'sync-submit')).toHaveCount(0);
  await option(guest, 0).focus();
  await option(host, 0).click();
  await expect(host.locator('#sync-instruction')).toContainText('1 / 3 人が宣言済み');
  await expect(option(guest, 0)).toBeFocused();
  await guest.keyboard.press('Enter');
  await guest.reload();
  await expect(guest.locator('#sync-instruction')).toContainText('2 / 3 人が宣言済み');
  await expect(third.locator('.us-option small')).toHaveCount(0);
  await option(third, 1).click();
  await expect(guest.locator('.us-option small')).toHaveText(['宣言　そら・あなた', '宣言　やま']);
  await expect(host.locator('.us-option small')).toHaveText(['宣言　あなた・うみ', '宣言　やま']);
  const order = await action(guest, 'sync-submit').allTextContents();
  await action(third, 'show-intro').click();
  await action(third, 'intro-next').click();
  await option(guest, 0).focus();
  await option(host, 0).click();
  await expect(host.locator('#sync-instruction')).toContainText('1 / 3');
  await expect(action(guest, 'sync-submit')).toHaveText(order);
  await expect(option(guest, 0)).toBeFocused();
  await guest.keyboard.press('Enter');
  await expect(action(guest, 'sync-submit')).toHaveCount(0);
  await guest.reload();
  await expect(guest.locator('#sync-instruction')).toContainText('2 / 3');
  await expect(guest.locator('.us-play img')).toHaveAttribute('src', /solo\.svg.*#private$/);
  await expect(action(guest, 'sync-submit')).toHaveCount(0);
  await expect(third.locator('.us-tally')).toHaveCount(0);
  await expect(third.locator('.us-rule-meta span')).toContainText('2 / 3');
  await skipGuide(third);
  await option(third, 1).click();
  for (const page of [host, guest, third]) {
    await expect(page.locator('.us-tally strong')).toHaveText(['かぶり 0点計0点', 'かぶり 0点計0点', '＋3点計3点']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await expect(action(guest, 'sync-next')).toHaveCount(0);
  await action(host, 'sync-next').click();
  await expect(third.locator('.us-progress')).toContainText('2 / 5');
  await expect(action(guest, 'sync-declare')).toHaveCount(3);
  await option(guest, 2).click();
  await host.getByRole('button', { name: 'ゲームメニュー' }).click();
  await action(host, 'finish').click();
  await action(host, 'confirm-finish').click();
  await expect(third.locator('.us-intro')).toContainText('勝敗なし');
  await expect(third.locator('.us-tally')).toHaveCount(0);
  await action(host, 'sync-again').click();
  await skipGuide(host, guest);
  await expect(third.locator('.us-progress')).toContainText('合計0点');
});

test('split shows exactly one player no target and keeps going for ten rounds', async ({ browser, baseURL }) => {
  const [host, guest] = await syncRoom(browser, baseURL, 2, 'split');
  for (let i = 0; i < 10; i++) {
    for (const page of [host, guest]) await expect(action(page, 'sync-submit')).toHaveCount(2);
    expect(await host.locator('.us-goal').count() + await guest.locator('.us-goal').count()).toBe(1);
    await option(host, 0).click();
    await option(guest, 1).click();
    await expect(guest.locator('h1')).toContainText('ぴったり！');
    await expect(guest.locator('.us-hearts')).toContainText(`成功${i + 1}回`);
    await action(host, 'sync-next').click();
  }
  await expect(guest.locator('.us-result')).toContainText('全部ぴったりで完走！');
  await expect(action(guest, 'sync-again')).toHaveCount(0);
  await action(host, 'sync-again').click();
  await skipGuide(host, guest);
  await expect(guest.locator('.us-progress')).toContainText('成功0回・ハート3つ');
});

test('an early finish keeps the same sockets and seats for the next game', async ({ browser, baseURL }) => {
  const [host, guest] = await syncRoom(browser, baseURL, 2, 'solo');
  const pages = [host, guest];
  const session = page => page.evaluate(() => JSON.parse(sessionStorage.getItem('omoi-for-us:online:v1')));
  const seats = await Promise.all(pages.map(session));
  const connections = [];
  for (const page of pages) page.on('websocket', socket => connections.push(socket.url()));

  await option(guest, 0).click();
  await expect(guest.locator('#sync-instruction')).toContainText('1 / 2');
  await host.getByRole('button', { name: 'ゲームメニュー' }).click();
  await action(host, 'finish').click();
  await action(host, 'confirm-finish').click();
  await expect(guest.locator('h1')).toHaveText('ここまでの結果');
  await expect(action(guest, 'lobby')).toHaveCount(0);
  await host.getByRole('button', { name: '次のゲームを選ぶ' }).click();
  for (const page of pages) {
    await expect(page.locator('.online-code')).toHaveText(seats[0].roomId);
    await expect(page.locator('.online-players .us-option-text')).toHaveText(['そら', 'うみ']);
    await expect(page.locator('.online-players .offline')).toHaveCount(0);
  }
  await game(host, 'predict').click();
  await expect(guest.locator('h1')).toHaveText('なんて答える？');
  await action(host, 'start').click();
  await skipGuide(host, guest);
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await expect(guest.locator('.us-progress')).toContainText('そらの番');
  expect(await Promise.all(pages.map(session))).toEqual(seats);
  expect(connections).toEqual([]);
});

test('odd tells only its owner after everyone answers, survives a reload mid-vote and scores the vote', async ({ browser, baseURL }) => {
  const pages = await syncRoom(browser, baseURL, 3, 'odd');
  const [host, guest, third] = pages;
  const prompts = await Promise.all(pages.map(page => page.locator('h1').textContent()));
  const odd = prompts.findIndex(text => prompts.filter(other => other === text).length === 1);
  const others = [0, 1, 2].filter(i => i !== odd);
  for (const [i, page] of pages.entries()) {
    await expect(page.locator('.us-play')).not.toContainText('まぎれもの');
    await option(page, i).click();
  }
  for (const [i, page] of pages.entries()) {
    await expect(page.locator('h1')).toHaveText(prompts[others[0]]);
    await expect(page.locator('main')).toContainText(i === odd ? 'あなたがまぎれもの！' : 'みんなと同じ質問');
    if (i !== odd) await expect(page.locator('main')).not.toContainText(prompts[odd]);
    await expect(action(page, 'sync-vote')).toHaveCount(2);
    await expect(page.locator(`[data-sync-target="p${i + 1}"]`)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  const vote = async (i, target) => {
    await pages[i].locator(`[data-sync-target="p${target + 1}"]`).click();
    await pages[i].locator('.action-confirm .primary-button').click();
  };
  await vote(others[0], odd);
  await expect(pages[others[0]].locator('#sync-instruction')).toContainText('1 / 3');
  await pages[others[0]].reload();
  await expect(pages[others[0]].locator('#sync-instruction')).toContainText('1 / 3');
  await expect(action(pages[others[0]], 'sync-vote')).toHaveCount(0);
  await expect(pages[others[1]].locator('main')).not.toContainText(/投票済み|\d票/);
  await vote(odd, others[0]);
  await vote(others[1], odd);
  for (const page of pages) {
    await expect(page.locator('h1')).toHaveText('見つけた！');
    await expect(page.locator('.us-questions dd')).toHaveText([prompts[others[0]], prompts[odd]]);
    await expect(page.locator('.us-tally strong')).toHaveText([0, 1, 2].map(i => i === odd ? '0点計0点' : '＋1点計1点'));
  }
  await expect(action(guest, 'sync-next')).toHaveCount(0);
  await action(host, 'sync-next').click();
  await expect(third.locator('.us-progress')).toContainText('2 / 5');
  await expect(action(third, 'sync-submit')).toHaveCount(4);
});

test('odd waits for a third person and returns to the lobby when only two remain', async ({ browser, baseURL }) => {
  const [host, , third] = await syncRoom(browser, baseURL, 3, 'odd');
  await third.close();
  await host.locator('[data-action="recover-room"]').click();
  await expect(host.locator('.online-recovery')).toContainText('待機画面に戻る');
  await action(host, 'confirm-recovery').click();
  await expect(host.locator('.online-players li')).toHaveCount(2);
  await game(host, 'odd').click();
  await expect(action(host, 'sync-start')).toHaveText('3人そろったらはじめられます');
  await expect(action(host, 'sync-start')).toBeDisabled();
  await game(host, 'split').click();
  await expect(action(host, 'sync-start')).toBeEnabled();
});

test('clock hides every time until the server rings, survives a reload and scores a full round', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const host = await player(browser, `${baseURL}/us/`);
  await action(host, 'choose-live').click();
  await action(host, 'live-create').click();
  await host.getByPlaceholder('あなたの名前').fill('そら');
  await action(host, 'create-room').click();
  const room = await host.locator('.online-code').innerText();
  const guest = await player(browser, `${baseURL}/online/?room=${room}`);
  await guest.getByPlaceholder('あなたの名前').fill('うみ');
  await action(guest, 'join-room').click();
  await expect(guest.locator('.online-code')).toHaveText(room);
  await game(host, 'clock').click();
  await action(host, 'sync-start').click();
  await skipGuide(host, guest);
  await expect(action(guest, 'sync-clock')).toHaveCount(0);

  // First round: the guest never presses, so the room's alarm has to ring.
  await action(host, 'sync-clock').click();
  await expect(action(guest, 'sync-press')).toBeDisabled();
  await expect(action(host, 'sync-press')).toBeEnabled({ timeout: 8000 });
  await action(host, 'sync-press').click();
  await expect(action(host, 'sync-press')).toHaveCount(0);
  await expect(guest.locator('.us-clock-waiting li.is-pressed')).toHaveText('そら押した');
  await guest.reload();
  await expect(action(guest, 'sync-press')).toBeEnabled();
  await expect(guest.locator('.us-tally')).toHaveCount(0);
  for (const page of [host, guest]) {
    await expect(page.locator('h1')).toHaveText('ボーン！', { timeout: 60_000 });
    await expect(page.locator('.us-tally li')).toHaveCount(2);
    await expect(page.locator('.us-tally li').nth(1)).toContainText('間に合わず');
  }

  // Second round: everybody presses, so nobody waits for the bell.
  await host.waitForTimeout(800);
  await action(host, 'sync-next').click();
  await action(host, 'sync-clock').click();
  for (const page of [host, guest]) {
    await expect(action(page, 'sync-press')).toBeEnabled({ timeout: 8000 });
    await action(page, 'sync-press').click();
  }
  await expect(guest.locator('.us-tally li')).toHaveCount(2);
  await expect(guest.locator('.us-tally')).not.toContainText('間に合わず');
});
