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

test('Us Live reveals together and lets only overlapping choices retry once', async ({ browser, baseURL }) => {
  const host = await player(browser, `${baseURL}/us/`);
  await action(host, 'choose-live').click();
  await action(host, 'live-create').click();
  await host.getByPlaceholder('あなたの名前').fill('そら');
  await action(host, 'create-room').click();
  const room = await host.locator('.online-code').innerText();
  await expect(action(host, 'sync-start')).toBeDisabled();
  const join = async (name, path) => {
    const page = await player(browser, `${baseURL}/${path}/?room=${room}`);
    await page.getByPlaceholder('あなたの名前').fill(name);
    await action(page, 'join-room').click();
    await expect(page.locator('.online-code')).toHaveText(room);
    return page;
  };
  const guest = await join('うみ', 'online');
  const third = await join('やま', 'us');
  await expect(host.locator('.online-players li')).toHaveCount(3);
  await expect(action(guest, 'sync-start')).toHaveCount(0);
  await action(host, 'sync-start').click();
  await expect(action(guest, 'sync-submit')).toHaveCount(3);
  await option(guest, 2).focus();
  await option(host, 2).click();
  await expect(guest.locator('.us-helper')).toContainText('1 / 3');
  await expect(option(guest, 2)).toBeFocused();
  await guest.keyboard.press('Enter');
  await expect(action(guest, 'sync-submit')).toHaveCount(0);
  await guest.reload();
  await expect(guest.locator('.us-helper')).toContainText('2 / 3');
  for (const page of [guest, third]) {
    await expect(page.locator('.online-guess-list')).toHaveCount(0);
    await expect(page.locator('.us-progress')).toContainText('1 / 3');
  }
  await option(third, 3).click();
  for (const page of [host, guest, third]) {
    await expect(page.locator('.online-guess-list li')).toHaveText([
      '2そら：遊び放題のゲーム室', '2うみ：遊び放題のゲーム室', '3やま：お菓子を作れる台所',
    ]);
    await expect(page.locator('#question-card')).toContainText('どの部屋とどの部屋をつなげたい？');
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
  await expect(third.locator('.online-guess-list li')).toHaveText(['3やま：お菓子を作れる台所']);
  await option(guest, 1).click();
  await expect(host.locator('.online-guess-list li')).toHaveCount(3);
  await expect(action(host, 'sync-retry')).toHaveCount(0);
  await action(host, 'sync-next').click();

  await expect(third.locator('#main-question')).toContainText('停電の夜');
  await action(guest, 'sync-pass').click();
  await option(third, 1).click();
  await expect(host.locator('.us-helper')).toContainText('2 / 3');
  await expect(host.locator('.online-guess-list')).toHaveCount(0);
  await option(host, 2).click();
  await expect(host.locator('.online-guess-list')).toContainText('うみ：パス');
  await action(host, 'sync-next').click();
  await expect(guest.locator('#main-question')).toContainText('10年後');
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
