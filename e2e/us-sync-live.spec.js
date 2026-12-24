const { test, expect } = require('@playwright/test');
const { readGuide, skipGuide } = require('./us-guide');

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
  await host.locator('.choice-guide button').press('Enter');
  await expect(game(host, category)).toHaveAttribute('aria-pressed', 'true');
  await expect(action(host, 'sync-start')).toBeDisabled();
  await action(host, 'show-intro').click();
  await readGuide(host);
  const join = async (name, path) => {
    const page = await player(browser, `${baseURL}/${path}/?room=${room}`);
    await expect(page.locator('.us-group-art img')).toHaveCount(3);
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
    await expect(page.locator('h1')).toHaveText(category === 'solo' ? 'ひとりじめ' : 'ぴったり半分');
    await expect(action(page, 'start')).toHaveCount(0);
  }
  await action(host, 'sync-start').click();
  await expect(action(players[1], 'sync-submit')).toHaveCount(category === 'solo' ? 3 : 2);
  await Promise.all([readGuide(host), skipGuide(...players.slice(1))]);
  for (const page of players) {
    await expect(page.locator('.us-play img')).toHaveAttribute('src', new RegExp(`/art/${category}[.]svg`));
  }
  return players;
}

test('solo keeps a submitted choice private through reload and scores a collision once', async ({ browser, baseURL }) => {
  const [host, guest, third] = await syncRoom(browser, baseURL, 3, 'solo');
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
    await expect(page.locator('.us-tally strong')).toHaveText(['かぶり 0点計0点', 'かぶり 0点計0点', '＋2点計2点']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await expect(action(guest, 'sync-next')).toHaveCount(0);
  await action(host, 'sync-next').click();
  await expect(third.locator('.us-progress')).toContainText('2 / 5');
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

test('split shows exactly one player no target and awards a team win after five reveals', async ({ browser, baseURL }) => {
  const [host, guest] = await syncRoom(browser, baseURL, 2, 'split');
  for (let i = 0; i < 5; i++) {
    for (const page of [host, guest]) await expect(action(page, 'sync-submit')).toHaveCount(2);
    expect(await host.locator('.us-goal').count() + await guest.locator('.us-goal').count()).toBe(1);
    await option(host, 0).click();
    await option(guest, 1).click();
    await expect(guest.locator('h1')).toContainText('ぴったり！');
    await action(host, 'sync-next').click();
  }
  await expect(guest.locator('.us-result')).toContainText('満点');
  await expect(action(guest, 'sync-again')).toHaveCount(0);
  await action(host, 'sync-again').click();
  await skipGuide(host, guest);
  await expect(guest.locator('.us-progress')).toContainText('0点');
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
  await host.locator('.choice-guide button').press('Enter');
  await expect(guest.locator('h1')).toHaveText('なんて答える？');
  await action(host, 'start').click();
  await skipGuide(host, guest);
  await expect(host.locator('[data-pick]')).toHaveCount(5);
  await expect(guest.locator('.us-progress')).toContainText('そらの番');
  expect(await Promise.all(pages.map(session))).toEqual(seats);
  expect(connections).toEqual([]);
});
