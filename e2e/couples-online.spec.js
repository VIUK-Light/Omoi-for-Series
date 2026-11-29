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
  await expect(page.getByRole('button', { name: /Omoi Live/ })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: /通常のOmoi/ })).toBeVisible();
  return page;
}

async function openLiveChoice(page) {
  await page.getByRole('button', { name: /Omoi Live/ }).click();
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
  await expect(host.getByText('あなたの考え')).toBeVisible();
  await expect(host.locator('#follow-up-question')).not.toHaveText('');
  await expect(partner.locator('#main-question')).toBeVisible({ timeout: 10000 });
});

test('a partner who leaves mid-session can rejoin by name and continue', async ({ browser }) => {
  const host = await newPage(browser);
  await openCreateRoom(host);
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();

  const partner = await newPage(browser);
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: '合流する' }).click();
  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });

  await host.getByRole('button', { name: '問いを選ぶ' }).click();
  await expect(partner.locator('#main-question')).toBeVisible({ timeout: 10000 });

  // Leaving mid-question clears the tab session but keeps the server seat.
  await partner.getByRole('button', { name: 'オンラインをやめる' }).click();
  await expect(partner.getByText(/前回のルーム/)).toContainText(code);
  await expect(host.getByText(/相手は接続を切っています/)).toBeVisible({ timeout: 10000 });

  // The same name + code reclaims the seat without a reload.
  await partner.getByRole('button', { name: /合流する/ }).click();
  await partner.locator('#couples-online-name').fill('ユウ');
  await expect(partner.locator('#couples-online-code')).toHaveValue(code);
  await partner.getByRole('button', { name: '合流する' }).click();
  await expect(partner.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.getByText(/相手は接続を切っています/)).toHaveCount(0, { timeout: 10000 });

  // The resumed seat can finish the same question.
  await host.locator('#couples-thought').fill('ホストの考え');
  await host.locator('#couples-prediction').fill('相手はこう考える');
  await host.getByRole('button', { name: '答えを送る' }).click();
  await partner.locator('#couples-thought').fill('戻ってきた考え');
  await partner.locator('#couples-prediction').fill('ホストはこう考える');
  await partner.getByRole('button', { name: '答えを送る' }).click();
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
  await expect(host.getByText('戻ってきた考え')).toBeVisible();
});

test('the offline Couples flow keeps working after choosing 通常のOmoi', async ({ browser }) => {
  const page = await newPage(browser);
  await page.getByRole('button', { name: /通常のOmoi/ }).click();
  await expect(page.getByRole('button', { name: 'はじめる' })).toBeEnabled({ timeout: 15000 });
  await page.getByRole('button', { name: 'はじめる' }).click();
  await expect(page.locator('#question-card')).toBeVisible();
  await page.locator('[data-action="reveal"]').click();
  await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
  await page.getByRole('button', { name: '今日はここまで' }).click();
  await expect(page.getByText('おつかれさま')).toBeVisible();
});

test('two partners create or join via Omoi Live, write and get their entries revealed together', async ({ browser }) => {
  const host = await newPage(browser);
  await openCreateRoom(host);
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/u);

  const partner = await newPage(browser);
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: '合流する' }).click();

  // Both see the shared room; the host draws the question.
  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });
  await host.getByRole('button', { name: '問いを選ぶ' }).click();

  // Writing: each side sees the same question card and their own form only.
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.locator('#question-card .brand-live').first()).toHaveText('Live');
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

test('a deep (episode) question works without the joining partner selecting Deep beforehand', async ({ browser }) => {
  const host = await newPage(browser);
  await openCreateRoom(host);
  await host.getByRole('button', { name: 'Deep' }).click();
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();

  const partner = await newPage(browser);
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: '合流する' }).click();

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

test('Couples Omoi Live validates errors on join and supports back navigation', async ({ browser }) => {
  const page = await newPage(browser);
  await openJoinRoom(page);
  await page.locator('#couples-online-name').fill('ユウ');
  await page.locator('#couples-online-code').fill('ZZZZ99');
  await page.getByRole('button', { name: '合流する' }).click();
  await expect(page.locator('.error-message')).toContainText('見つかりません');

  await page.getByRole('button', { name: /ルームの入り方に戻る/ }).click();
  await expect(page.getByRole('button', { name: /部屋を作る/ })).toBeVisible();
  await page.getByRole('button', { name: /あそびかたに戻る/ }).click();
  await expect(page.getByRole('button', { name: /通常のOmoi/ })).toBeVisible();
});

test('Omoi Live prompt appears only on Couples and Us, not Adults', async ({ browser }) => {
  const couples = await newPage(browser);
  await expect(couples.getByRole('button', { name: /Omoi Live/ })).toBeVisible();
  const adults = await browser.newContext().then(async context => {
    const page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:4174/adults/');
    await expect(page.getByRole('button', { name: 'はじめる' })).toBeVisible({ timeout: 15000 });
    return page;
  });
  await expect(adults.getByRole('button', { name: /Omoi Live/ })).toHaveCount(0);
});
