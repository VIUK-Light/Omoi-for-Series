const { test, expect } = require('@playwright/test');

const COUPLES = 'http://127.0.0.1:4174/couples/';
const API = 'http://127.0.0.1:8790';

async function newPage(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(COUPLES);
  await expect(page.getByRole('button', { name: 'はじめる' })).toBeVisible({ timeout: 15000 });
  return page;
}

async function enableOnline(page) {
  await page.getByRole('button', { name: /オンラインでやる/ }).click();
  await expect(page.getByRole('button', { name: /ふたりでオンラインで始める/ })).toBeVisible();
}

test('the offline Couples flow keeps working when the online toggle is off', async ({ browser }) => {
  const page = await newPage(browser);
  await expect(page.getByRole('button', { name: /オンラインでやる/ })).toBeVisible();
  await page.getByRole('button', { name: 'はじめる' }).click();
  await expect(page.locator('#question-card')).toBeVisible();
  await page.locator('[data-action="reveal"]').click();
  await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
  await page.getByRole('button', { name: '今日はここまで' }).click();
  await expect(page.getByText('おつかれさま')).toBeVisible();
});

test('two partners connect online, write and get their entries revealed together', async ({ browser }) => {
  const host = await newPage(browser);
  await enableOnline(host);
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: /ふたりでオンラインで始める/ }).click();
  const code = (await host.locator('.online-code').textContent()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/u);

  const partner = await newPage(browser);
  await enableOnline(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: /ふたりでオンラインで始める/ }).click();

  // Both see the shared room; the host draws the question.
  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });
  await host.getByRole('button', { name: '問いを選ぶ' }).click();

  // Writing: each side sees the same question card and their own form only.
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  const prompt = await host.locator('#main-question').textContent();
  await expect(partner.locator('#main-question')).toHaveText(prompt);
  await expect(partner.locator('.online-reason textarea')).toHaveCount(2);
  await expect(host.locator('.selection-note')).toContainText('相手の記入を待って');

  await host.locator('#couples-thought').fill('わたしはこの意見に賛成の気持ち');
  await host.locator('#couples-prediction').fill('ユウはきっと反対だと思う');
  await host.getByRole('button', { name: '答えを送る' }).click();
  await expect(host.locator('.selection-note')).toContainText('相手の記入を待って');
  await expect(partner.locator('.selection-note')).toContainText('相手は記入ずみ', { timeout: 10000 });

  await partner.locator('#couples-thought').fill('わたしはどちらかというと反対');
  await partner.locator('#couples-prediction').fill('かなとは賛成側だと思う');
  await partner.getByRole('button', { name: '答えを送る' }).click();

  // Auto-reveal: both entries appear on both screens with the predictions.
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
  await expect(partner.getByText('ふたりの考え')).toBeVisible();
  await expect(host.getByText('わたしはこの意見に賛成の気持ち')).toBeVisible();
  await expect(host.getByText('わたしはどちらかというと反対')).toBeVisible();
  await expect(partner.getByText('かなとは賛成側だと思う')).toBeVisible();
  await expect(host.getByRole('button', { name: '次の問いへ' })).toBeVisible();
  await expect(partner.getByText('ホストが次を選びます。')).toBeVisible();

  // Next question: back to the shared selection state.
  await host.getByRole('button', { name: '次の問いへ' }).click();
  await expect(host.getByText('ふたりのルーム')).toBeVisible({ timeout: 10000 });
  await expect(partner.getByText('ふたりのルーム')).toBeVisible();
});

test('a deep (episode) question adds the 賛成/反対 vote and the stance prediction', async ({ browser }) => {
  const host = await newPage(browser);
  await enableOnline(host);
  await host.getByRole('button', { name: 'Deep' }).click();
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: /ふたりでオンラインで始める/ }).click();
  const code = (await host.locator('.online-code').textContent()).trim();

  const partner = await newPage(browser);
  await enableOnline(partner);
  await partner.getByRole('button', { name: 'Deep' }).click();
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: /ふたりでオンラインで始める/ }).click();

  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });
  await host.getByRole('button', { name: '問いを選ぶ' }).click();
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });

  // Deep writing: stance vote + thought + the partner's stance prediction.
  await expect(host.getByText('この事案に賛成？反対？')).toBeVisible();
  await expect(host.locator('[data-stance="自分の立場"][aria-pressed="true"]')).toHaveCount(0);
  await host.locator('[data-stance="自分の立場"][data-value="賛成"]').click();
  await host.locator('#couples-thought').fill('この事案には賛成の立場でいる');
  await host.locator('[data-stance="相手の立場"][data-value="反対"]').click();
  await expect(host.getByRole('button', { name: '答えを送る' })).toBeEnabled();
  await host.getByRole('button', { name: '答えを送る' }).click();
  // The partner (still writing) sees the marker that the main side submitted.
  await expect(partner.locator('.selection-note')).toContainText('相手は記入ずみ', { timeout: 10000 });

  await partner.locator('[data-stance="自分の立場"][data-value="賛成"]').waitFor({ timeout: 10000 });
  await partner.locator('[data-stance="自分の立場"][data-value="反対"]').click();
  await partner.locator('#couples-thought').fill('わたしは反対の立場を取る');
  await partner.locator('[data-stance="相手の立場"][data-value="賛成"]').click();
  await partner.getByRole('button', { name: '答えを送る' }).click();

  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
  await expect(host.locator('.couples-compare').first()).toContainText('賛成');
  await expect(host.locator('.couples-compare').first()).toContainText('反対');
  // Host predicted 反対 for the partner and was right.
  await expect(host.locator('.couples-compare').nth(1)).toContainText('的中');
  await expect(partner.getByRole('button', { name: 'オンラインをやめる' })).toBeVisible();
});

test('the online toggle survives only on the Couples page', async ({ browser }) => {
  const couples = await newPage(browser);
  await expect(couples.getByRole('button', { name: /オンラインでやる/ })).toBeVisible();
  const adults = await browser.newContext().then(async context => {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:4174/adults/');
    await expect(page.getByRole('button', { name: 'はじめる' })).toBeVisible({ timeout: 15000 });
    return page;
  });
  await expect(adults.getByRole('button', { name: /オンラインでやる/ })).toHaveCount(0);
});
