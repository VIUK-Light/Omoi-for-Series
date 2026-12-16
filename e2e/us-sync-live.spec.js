const { test, expect } = require('@playwright/test');

const action = (page, name) => page.locator(`button[data-action="${name}"]`);
const option = (page, index) => page.locator(`[data-sync-choice="${index}"]`);

async function player(browser, path) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 760 }, colorScheme: 'dark', reducedMotion: 'reduce',
  });
  await page.goto(path);
  return page;
}

async function syncRoom(browser, baseURL, count) {
  const host = await player(browser, `${baseURL}/us/`);
  await action(host, 'choose-live').click();
  await action(host, 'live-create').click();
  await host.getByPlaceholder('あなたの名前').fill('そら');
  await action(host, 'create-room').click();
  const room = await host.locator('.online-code').innerText();
  await expect(action(host, 'sync-prepare')).toBeDisabled();
  const join = async (name, path) => {
    const page = await player(browser, `${baseURL}/${path}/?room=${room}`);
    await page.getByPlaceholder('あなたの名前').fill(name);
    await action(page, 'join-room').click();
    await expect(page.locator('.online-code')).toHaveText(room);
    return page;
  };
  const players = [host];
  const names = ['うみ', 'やま', 'つき', 'ほし', 'はな'];
  for (let i = 0; i < count - 1; ++i) {
    players.push(await join(names[i], i % 2 ? 'us' : 'online'));
  }
  await expect(host.locator('.online-players li')).toHaveCount(count);
  await expect(action(players[1], 'sync-start')).toHaveCount(0);
  await action(host, 'sync-prepare').click();
  await expect(host.locator('.us-example')).toBeVisible();
  await expect(players[1].locator('.online-code')).toBeVisible();
  await action(host, 'sync-cancel').click();
  await action(host, 'sync-prepare').click();
  await action(host, 'sync-start').click();
  await expect(action(players[1], 'sync-submit')).toHaveCount(count);
  return players;
}

test('Us Live reveals together and lets only overlapping choices retry once', async ({ browser, baseURL }) => {
  const [host, guest, third] = await syncRoom(browser, baseURL, 3);
  const { SYNC_CARDS } = await import('../shared/us-sync-cards.mjs');
  const prompt = await host.locator('#main-question').textContent();
  const first = SYNC_CARDS.find(c => c.prompt === prompt);
  for (const p of [guest, third]) {
    await expect(p.locator('#main-question')).toHaveText(prompt);
    await expect(p.locator('.us-option-text')).toHaveText(first.options.slice(0, 3));
  }
  await option(guest, 2).focus();
  await option(host, 2).click();
  await expect(guest.locator('.us-helper')).toContainText('1 / 3');
  await expect(option(guest, 2)).toBeFocused();
  await guest.keyboard.press('Enter');
  await expect(action(guest, 'sync-submit')).toHaveCount(0);
  await guest.reload();
  await expect(guest.locator('.us-helper')).toContainText('2 / 3');
  await expect(guest.locator('#main-question')).toHaveText(prompt);
  for (const page of [guest, third]) {
    await expect(page.locator('.online-guess-list')).toHaveCount(0);
    await expect(page.locator('.us-progress')).toContainText('1 / 3');
  }
  await option(third, 3).click();
  for (const page of [host, guest, third]) {
    await expect(page.locator('.online-guess-list li')).toHaveText([
      `2そら：${first.options[1]}`, `2うみ：${first.options[1]}`, `3やま：${first.options[2]}`,
    ]);
    await expect(page.locator('#question-card')).toContainText(first.followup);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }

  await expect(action(guest, 'sync-retry')).toHaveCount(0);
  await action(host, 'sync-retry').click();
  await expect(action(third, 'sync-submit')).toHaveCount(0);
  await expect(action(third, 'sync-pass')).toHaveCount(0);
  await expect(option(guest, 1)).toBeVisible();
  await expect(option(guest, 3)).toHaveCount(0);
  await option(host, 1).click();
  await expect(third.locator('.us-helper')).toContainText('1 / 2');
  await expect(third.locator('.online-guess-list li')).toHaveText([`3やま：${first.options[2]}`]);
  await option(guest, 1).click();
  await expect(host.locator('.online-guess-list li')).toHaveCount(3);
  await expect(action(host, 'sync-retry')).toHaveCount(0);
  await action(host, 'sync-next').click();

  await expect(third.locator('.us-progress')).toContainText('2 / 3');
  const second = await third.locator('#main-question').textContent();
  expect(second).not.toBe(prompt);
  await expect(host.locator('#main-question')).toHaveText(second);
  await action(guest, 'sync-pass').click();
  await option(third, 1).click();
  await expect(host.locator('.us-helper')).toContainText('2 / 3');
  await expect(host.locator('.online-guess-list')).toHaveCount(0);
  await option(host, 2).click();
  await expect(host.locator('.online-guess-list')).toContainText('うみ：パス');
  await action(host, 'sync-next').click();
  await expect(guest.locator('.us-progress')).toContainText('3 / 3');
  const last = await guest.locator('#main-question').textContent();
  expect([prompt, second]).not.toContain(last);
  await expect(third.locator('#main-question')).toHaveText(last);
  await option(guest, 2).click();
  await action(host, 'finish').click();
  await expect(host.locator('dialog')).toContainText('途中の答えは公開しません');
  await action(host, 'confirm-finish').click();
  for (const page of [host, guest, third]) {
    await expect(page.locator('#us-main h1')).toHaveText('今日はここまで');
    await expect(page.locator('.online-guess-list')).toHaveCount(0);
    await action(page, 'leave').click();
    await expect(action(page, 'live-create')).toBeVisible();
    await page.close();
  }
});

for (const count of [2, 4, 6]) test(`Us Live completes one shared three-card deal with ${count} people`, async ({ browser, baseURL }) => {
  const players = await syncRoom(browser, baseURL, count);
  const [host] = players;
  const seen = new Set();
  for (let turn = 1; turn <= 3; ++turn) {
    await expect(host.locator('.us-progress')).toContainText(`${turn} / 3`);
    const id = await host.locator('#question-card').getAttribute('data-question-id');
    expect(seen.has(id)).toBe(false);
    seen.add(id);
    if (turn === 2) await host.reload();
    await Promise.all(players.map(async page => {
      await expect(page.locator('#question-card')).toHaveAttribute('data-question-id', id);
      await expect(action(page, 'sync-submit')).toHaveCount(count);
    }));
    for (const [i, page] of players.entries()) await option(page, i + 1).click();
    await Promise.all(players.map(async page => {
      await expect(page.locator('.online-guess-list li')).toHaveCount(count);
      await expect(page.locator('.question-category')).toContainText('全員ちがう');
      await expect(action(page, 'sync-retry')).toHaveCount(0);
    }));
    await action(host, 'sync-next').click();
  }
  await Promise.all(players.map(async page => {
    await expect(page.locator('#us-main h1')).toHaveText('3枚のカードをめくりました');
    await expect(page.locator('.us-result')).toContainText('3 / 3 点');
    await expect(page.locator('.online-guess-list')).toHaveCount(0);
    await page.close();
  }));
});
