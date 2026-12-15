const { test, expect } = require('@playwright/test');

const action = (page, name) => page.locator(`[data-action="${name}"]`);
const storage = page => page.evaluate(() => JSON.stringify([sessionStorage, localStorage]));
const fits = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
const privateText = /のんびり店番|お客さんと話したい|自分たちも遊びたい|だれも見たことのない店にしたい/;

async function start(page, count) {
  await page.getByRole('button', { name: /もしも会議/ }).click();
  await page.locator(`[data-count="${count}"]`).click();
  await action(page, 'shop-start').click();
}

async function round(page, choices) {
  for (const [index, choice] of choices.entries()) {
    await expect(page.locator('#main-question')).toBeFocused();
    await expect(page.locator('.us-progress')).toContainText(`${index + 1} / ${choices.length} 人目`);
    await expect(page.locator('body')).not.toContainText(privateText);
    await action(page, 'shop-ready').click();
    await expect(action(page, 'shop-wish')).toHaveCount(4);
    await expect(page.locator('.us-options [aria-pressed]')).toHaveCount(0);
    if (choice === null) await action(page, 'shop-pass').click();
    else await action(page, 'shop-wish').nth(choice).click();
    await fits(page);
  }
  await expect(page.locator('#main-question')).toHaveText('何を売る？');
}

async function chooseIdea(page, index) {
  await expect(action(page, 'shop-apply')).toBeDisabled();
  await action(page, 'shop-idea').nth(index).click();
  await expect(action(page, 'shop-idea').nth(index)).toHaveAttribute('aria-pressed', 'true');
  await action(page, 'shop-apply').click();
}

test.use({ reducedMotion: 'reduce' });

test('Us meeting keeps wishes secret, reveals each kind once, and permits a single shared revision', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await page.locator('.hub-links a[href="us/"]').click();
  await start(page, 4);
  const initial = await storage(page);
  const requests = [];
  page.on('request', req => requests.push(req.url()));
  await round(page, [2, null, 0, 2]);
  await expect(page.locator('body')).not.toContainText(privateText);
  await chooseIdea(page, 0);
  await chooseIdea(page, 0);
  await page.locator('#shop-draft').fill('おむすび <のり> & ごま');
  await action(page, 'toggle-large-text').click();
  await expect(page.locator('#shop-draft')).toHaveValue('おむすび <のり> & ごま');
  await fits(page);
  await action(page, 'toggle-large-text').click();
  await expect(page.locator('body')).not.toContainText(privateText);
  await expect(page.locator('#question-card')).toContainText('注文はジェスチャーだけ');
  await action(page, 'shop-reveal').click();
  await expect(page.locator('#main-question')).toHaveText('おむすび <のり> & ごま');
  await expect(page.locator('#question-card')).toContainText('焼きたてのおにぎり');
  await expect(page.locator('#question-card')).not.toContainText(/人目|プレイヤー|パス/);
  await expect(page.locator('.us-public-answer').last().locator('p')).toHaveText(['・のんびり店番をしたい', '・お客さんと話したい']);
  await fits(page);
  await action(page, 'shop-revise').click();
  await action(page, 'shop-cancel').click();
  await action(page, 'shop-revise').click();
  await page.locator('[data-field="product"]').click();
  await page.locator('#shop-draft').fill('やっぱりパン');
  await action(page, 'shop-cancel').click();
  await action(page, 'shop-revise').click();
  await page.locator('[data-field="rule"]').click();
  await expect(action(page, 'shop-apply')).toBeDisabled();
  await page.locator('#shop-draft').fill('好きな具を語ったら、のりが二枚');
  await action(page, 'shop-apply').click();
  await expect(page.locator('#question-card')).toContainText('本日限定、開店！');
  await expect(page.locator('#question-card')).toContainText('焼きたてのおにぎり');
  await expect(page.locator('#question-card')).toContainText('好きな具を語ったら、のりが二枚');
  await expect(page.locator('body')).not.toContainText(privateText);
  await expect(action(page, 'shop-revise')).toHaveCount(0);
  await fits(page);
  expect(JSON.parse(initial)).toEqual([{}, {}]);
  expect(JSON.parse(await storage(page))).toEqual([{ 'omoi-for-us:large-text': 'false' }, {}]);
  expect(requests).toEqual([]);
  await action(page, 'shop-again').click();
  await expect(page.locator('body')).not.toContainText('おむすび');
  await action(page, 'shop-exit').click();
  await expect(action(page, 'choose-offline')).toBeVisible();
});

test('everyone can pass, refine the plan before reveal and open it as-is without storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const method of ['getItem', 'setItem', 'removeItem']) Storage.prototype[method] = () => { throw new Error('blocked'); };
  });
  await page.goto('/us/');
  await start(page, 6);
  await round(page, [null, null, null, null, null, null]);
  await page.locator('#shop-draft').fill('　 ');
  await expect(action(page, 'shop-apply')).toBeDisabled();
  await chooseIdea(page, 1);
  await chooseIdea(page, 0);
  await page.locator('[data-field="product"]').click();
  await chooseIdea(page, 2);
  await action(page, 'shop-reveal').click();
  await expect(page.locator('#main-question')).toHaveText('一日商店');
  await expect(page.locator('body')).not.toContainText(/パス|人目|みんなの希望/);
  await action(page, 'shop-open').click();
  await expect(page.locator('#question-card')).toContainText('ひみつの地図');
  await expect(page.locator('#question-card')).toContainText('注文はジェスチャーだけ');
  await action(page, 'shop-exit').click();
  await action(page, 'choose-offline').click();
  await expect(action(page, 'intro-next')).toBeVisible();
});

test('keyboard, cancel, early exit and reload do not retain a meeting or disrupt ordinary Us', async ({ page }) => {
  await page.goto('/us/');
  await start(page, 2);
  await page.keyboard.press('Tab');
  await expect(action(page, 'shop-ready')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(action(page, 'shop-wish').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await action(page, 'finish').click();
  await expect(page.locator('dialog')).toContainText('会議の内容を消して');
  await page.keyboard.press('Escape');
  await expect(action(page, 'finish')).toBeFocused();
  await action(page, 'shop-ready').click();
  await action(page, 'shop-pass').click();
  await page.locator('#shop-draft').fill('ここで終える前の試作');
  await page.reload();
  await expect(action(page, 'choose-shop')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('ここで終える前の試作');

  await start(page, 2);
  await action(page, 'finish').click();
  await action(page, 'confirm-finish').click();
  await action(page, 'choose-offline').click();
  await action(page, 'intro-next').click();
  await action(page, 'start').click();
  await action(page, 'finish').click();
  await expect(page.locator('dialog')).toContainText('今の問いは記録せず');
});
