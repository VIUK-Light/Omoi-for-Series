const { test, expect } = require('@playwright/test');

const action = (page, name) => page.locator(`[data-action="${name}"]`);
const help = page => page.getByRole('link', { name: '使い方' });
const guide = page => page.getByRole('dialog', { name: '使い方' });

test.use({ viewport: { width: 320, height: 650 }, reducedMotion: 'reduce' });

async function openGuide(page) {
  await help(page).click();
  const dialog = guide(page);
  await expect(dialog.locator('.howto-steps')).toBeVisible();
  await expect(dialog.locator('.howto-start')).toHaveCount(0);
  await dialog.locator('article').evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(dialog.getByRole('button', { name: '戻る' })).toBeInViewport({ ratio: 1 });
}

for (const series of ['adults', 'couples', 'self-care']) {
  test(`${series}: closing the guide and reloading keep the current card, side and progress`, async ({ page }) => {
    await page.goto(`/${series}/`);
    if (series === 'couples') await page.locator('[data-game="lite"]').click();
    if (series === 'couples') await page.locator('.choice-guide button').press('Enter');
    if (series !== 'self-care') await action(page, 'choose-offline').click();
    await action(page, 'start').click();
    await action(page, 'reveal').click();
    await action(page, 'next').click();
    await action(page, 'reveal').click();
    const card = page.locator('#question-card');
    const id = await card.getAttribute('data-question-id');
    const text = await page.locator('#follow-up-question').textContent();

    for (const method of ['return', 'back', 'escape']) {
      await openGuide(page);
      if (method === 'return') await guide(page).getByRole('button', { name: '戻る' }).click();
      if (method === 'back') await page.goBack();
      if (method === 'escape') await page.keyboard.press('Escape');
      await expect(guide(page)).toHaveCount(0);
      expect(await page.evaluate(() => Boolean(history.state?.seriesGuide))).toBe(false);
      await expect(help(page)).toBeFocused();
      await expect(page.locator('.progress')).toHaveText('質問 2');
      await expect(card).toHaveAttribute('data-question-id', id);
      await expect(card).toHaveAttribute('aria-labelledby', 'follow-up-question');
      await expect(page.locator('#follow-up-question')).toHaveJSProperty('textContent', text);
    }
    await page.reload();
    await expect(page.locator('.progress')).toHaveText('質問 2');
    await expect(card).toHaveAttribute('data-question-id', id);
    await expect(card).toHaveAttribute('aria-labelledby', 'follow-up-question');
    await expect(page.locator('#follow-up-question')).toHaveJSProperty('textContent', text);
    await action(page, 'next').click();
    await expect(page.locator('.progress')).toHaveText('質問 3');
    await expect(card).not.toHaveAttribute('data-question-id', id);
    await action(page, 'finish').click();
    await page.getByRole('dialog').getByRole('button', { name: '終了する' }).click();
    await expect(card).toHaveCount(0);
    await page.reload();
    await expect(action(page, 'start')).toBeEnabled();
    await expect(card).toHaveCount(0);
  });
}

test('Reloading restores the guide and one Back returns to the same card', async ({ page }) => {
  await page.goto('/adults/');
  await action(page, 'choose-offline').click();
  await action(page, 'start').click();
  await action(page, 'reveal').click();
  const card = page.locator('#question-card');
  const first = await card.getAttribute('data-question-id');
  await openGuide(page);
  await page.reload();
  await expect(guide(page)).toBeVisible();
  await page.goBack();
  await expect(guide(page)).toHaveCount(0);
  await expect(card).toHaveAttribute('data-question-id', first);
  await expect(card).toHaveAttribute('aria-labelledby', 'follow-up-question');
  await action(page, 'next').click();
  const second = await card.getAttribute('data-question-id');
  await openGuide(page);
  await guide(page).getByRole('button', { name: '戻る' }).click();
  await expect(guide(page)).toHaveCount(0);
  await page.reload();
  await expect(card).toHaveAttribute('data-question-id', second);
  await expect(page.locator('.progress')).toHaveText('質問 2');
});

test('Closing the Adults guide does not cancel the Deep warning or change settings', async ({ page }) => {
  await page.goto('/adults/');
  await action(page, 'choose-offline').click();
  await page.locator('[data-intensity="deep"]').click();
  await page.locator('[data-style="normal"]').click();
  await action(page, 'start').click();
  await openGuide(page);
  await page.keyboard.press('Escape');
  await expect(guide(page)).toHaveCount(0);
  await expect(page.locator('.deep-warning-card')).toBeVisible();
  await page.reload();
  await expect(page.locator('.deep-warning-card')).toBeVisible();
  await action(page, 'confirm-deep').click();
  const id = await page.locator('#question-card').getAttribute('data-question-id');
  await page.reload();
  await expect(page.locator('#question-card')).toHaveAttribute('data-question-id', id);
  await expect(action(page, 'next')).toBeEnabled();
  await expect(action(page, 'reveal')).toHaveCount(0);
});

test('Guide retry and browser Back keep Live invitation and typed name', async ({ page }) => {
  await page.route('**/adults/howto.html', route => route.abort(), { times: 1 });
  await page.goto('/adults/?room=AB23CD');
  const name = page.getByLabel('あなたの名前');
  await name.fill('あき');
  await help(page).click();
  await expect(guide(page).getByRole('alert')).toBeVisible();
  await guide(page).getByRole('button', { name: 'もう一度読み込む' }).click();
  await expect(guide(page).locator('.howto-steps')).toBeVisible();
  const example = guide(page).getByRole('link', { name: 'パートナーと性について話す質問20選' });
  const [article] = await Promise.all([page.waitForEvent('popup'), example.click()]);
  await expect(article).toHaveURL('/adults/communication/');
  expect(await article.evaluate(() => [document.referrer, window.opener])).toEqual(['', null]);
  await article.close();
  await expect(guide(page)).toBeVisible();
  await page.goBack();
  await expect(guide(page)).toHaveCount(0);
  await expect(page).toHaveURL('/adults/?room=AB23CD');
  await expect(name).toHaveValue('あき');
  await expect(page.getByLabel('ルームコード')).toHaveValue('AB23CD');
  await page.reload();
  await expect(name).toHaveValue('あき');
  await expect(page.getByLabel('ルームコード')).toHaveValue('AB23CD');
});

test('Reloading Live setup restores the form but a fresh invitation never fills a previous name', async ({ page }) => {
  await page.goto('/adults/');
  await action(page, 'choose-live').click();
  await action(page, 'live-create').click();
  await page.getByLabel('あなたの名前').fill('あお');
  await page.locator('[data-intensity="deep"]').click();
  await page.locator('[data-style="normal"]').click();
  await page.reload();
  await expect(page.getByLabel('あなたの名前')).toHaveValue('あお');
  await expect(page.locator('[data-style="normal"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-intensity="deep"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/adults/?room=ABC234');
  await expect(page.getByLabel('あなたの名前')).toHaveValue('');
  await expect(page.getByLabel('ルームコード')).toHaveValue('ABC234');
});

test('A fresh visit and a stale card ID do not restart a private one-device session', async ({ page }) => {
  await page.goto('/adults/');
  await action(page, 'choose-offline').click();
  await action(page, 'start').click();
  await expect(page.locator('#question-card')).toBeVisible();
  await page.evaluate(() => {
    const key = 'omoi-for-adults:screen:v1';
    const saved = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.setItem(key, JSON.stringify({ ...saved, questionId: 'invalid' }));
  });
  await page.reload();
  await expect(action(page, 'start')).toBeEnabled();
  await action(page, 'start').click();
  await expect(page.locator('#question-card')).toBeVisible();
  await page.goto('/adults/');
  await expect(action(page, 'choose-offline')).toBeVisible();
  await page.reload();
  await expect(action(page, 'choose-offline')).toBeVisible();
  await expect(page.locator('#question-card')).toHaveCount(0);
});

test('all entry pages expose a working retry when the entry module fails', async ({ page }) => {
  for (const path of ['self-care', 'couples', 'adults', 'us', 'online']) {
    await page.route(/\/(?:app|online)\.js(?:\?|$)/, route => route.abort(), { times: 1 });
    await page.goto('/' + path + '/');
    const help = page.locator('#startup-help');
    await expect(help.getByRole('link')).toHaveCount(2);
    await help.getByRole('button', { name: 'もう一度読み込む' }).click();
    await expect(help).toHaveCount(0);
    await expect(page.locator('main')).toBeVisible();
  }
});

test('Self-Care keeps the current question until skipping or finishing is confirmed', async ({ page }) => {
  await page.goto('/self-care/');
  await page.locator('[data-style="deep-dive"]').click();
  await action(page, 'start').click();
  const card = page.locator('#question-card');
  const first = await card.getAttribute('data-question-id');
  await expect(action(page, 'reveal')).toHaveText('もう少し考える');
  const skip = page.getByRole('button', { name: 'この問いを飛ばす' });
  const dialog = page.getByRole('dialog');
  await skip.click();
  await expect(dialog.getByRole('button', { name: '戻る' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(skip).toBeFocused();
  await expect(card).toHaveAttribute('data-question-id', first);
  await skip.click();
  await dialog.getByRole('button', { name: '飛ばす' }).click();
  await expect(card).not.toHaveAttribute('data-question-id', first);
  await expect(card).toHaveAttribute('aria-labelledby', 'main-question');
  await action(page, 'finish').click();
  await dialog.getByRole('button', { name: 'まだ続ける' }).click();
  await expect(page.locator('.progress')).toHaveText('質問 2');
  await action(page, 'finish').click();
  await dialog.getByRole('button', { name: '終了する' }).click();
  await expect(page.locator('main')).toContainText('カードを2枚表示しました。');
});
