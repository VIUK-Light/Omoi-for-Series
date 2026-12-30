const { test, expect } = require('@playwright/test');

const COUPLES = 'http://127.0.0.1:4174/couples/';

async function newPage(browser, { pendingFollowUps = false } = {}) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  if (pendingFollowUps) {
    // If future individual follow-ups await review, fall back to the built-in one.
    await page.route('**/shared/followups/couples.json', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), reviewStatus: 'pending' } });
    });
    await page.route('**/shared/display-copy/couples.json', route => route.fulfill({
      json: { schemaVersion: 1, series: 'couples', questions: {} },
    }));
  }
  await page.goto(COUPLES);
  await expect(page.getByRole('heading', { name: '今日はどれにする？' })).toBeVisible({ timeout: 15000 });
  return page;
}

async function openCreateRoom(page, game = 'lite') {
  await page.locator(`[data-game="${game}"]`).click();
  await page.locator('.choice-guide button').press('Enter');
  if (game !== 'quiz') {
    await expect(page.locator('input')).toHaveCount(0);
    await page.getByRole('button', { name: /Omoi Live/ }).click();
  }
  await expect(page.getByRole('button', { name: '部屋を作る' })).toBeEnabled({ timeout: 15000 });
}

async function openJoinRoom(page) {
  await page.getByRole('button', { name: '招待コードで合流' }).click();
  await expect(page.getByRole('button', { name: '合流する' })).toBeEnabled({ timeout: 15000 });
}

async function changeGame(page, game) {
  await page.getByRole('button', { name: '選び直す' }).click();
  await page.locator(`[data-online-intensity="${game}"]`).click();
  await page.locator('.choice-guide button').press('Enter');
}

async function readGuestGuide(guest, name) {
  const guide = guest.getByRole('dialog', { name, exact: true });
  await expect(guide).toContainText('ふたりの予想がそろったら答え合わせ');
  await guide.getByRole('button', { name: '次へ' }).click();
  await expect(guide).toHaveCount(0);
}

async function joinLivePair(browser, { deep = false, beforeCreate } = {}) {
  const host = await newPage(browser);
  await beforeCreate?.(host);
  await openCreateRoom(host, deep ? 'deep' : 'lite');
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/u);

  const partner = await newPage(browser);
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: '合流する' }).click();

  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });
  await readGuestGuide(partner, deep ? '恋の相談室' : 'ふたりの話');
  return { host, partner, code };
}

async function startLivePair(browser, options) {
  const { host, partner, code } = await joinLivePair(browser, options);
  if (options?.exclude) {
    await host.getByRole('button', { name: '性的な話題を含む質問を排除' }).click();
    await expect(partner.getByText(/性的な話題を除外します/)).toBeVisible();
  }
  if (options?.letter) await pickLetter(host, options.letter, options.exclude);
  await expect(host.getByRole('button', { name: '問いを選ぶ' })).toBeDisabled();
  await partner.getByRole('button', { name: 'この設定で遊ぶ' }).click();
  await host.getByRole('button', { name: '問いを選ぶ' }).click();
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  return { host, partner, code, prompt: await host.locator('#main-question').textContent() };
}

async function submitLiteRound(host, partner, { a = 'わたしはこの意見に賛成の気持ち', b = 'わたしはどちらかというと反対', pa = 'ユウはきっと反対だと思う', pb = 'かなとは賛成側だと思う' } = {}) {
  await host.locator('#couples-thought').fill(a);
  await host.getByRole('button', { name: '意見を送る' }).click();
  await expect(host.locator('.couples-writing-status')).toContainText('送信済み');
  await expect(host.getByRole('button', { name: '意見を送り直す' })).toBeVisible();
  await expect(partner.locator('.couples-writing-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await partner.locator('#couples-thought').fill(b);
  await partner.getByRole('button', { name: '意見を送る' }).click();

  await expect(host.locator('#couples-prediction')).toBeVisible({ timeout: 10000 });
  await expect(partner.locator('#couples-prediction')).toBeVisible();
  await expect(host.locator('.couples-prediction-status')).toHaveText('まだ送信していません。');
  await expect(host.locator('.online-own-note')).toContainText(a);
  await host.locator('#couples-prediction').fill(pa);
  await host.getByRole('button', { name: '予想を送る' }).click();
  await expect(partner.locator('.couples-prediction-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await partner.locator('#couples-prediction').fill(pb);
  await partner.getByRole('button', { name: '予想を送る' }).click();
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
}

async function openLetters(host, partner) {
  await host.getByRole('button', { name: '意見を書く' }).click();
  await expect(partner.locator('#main-question')).toBeVisible();
  await partner.getByRole('button', { name: '意見を書く' }).click();
}

async function submitDeepMain(host, partner) {
  await host.getByRole('radio', { name: 'そう思う' }).check();
  await host.locator('#couples-thought').fill('この事案には賛成の立場でいる');
  await host.getByRole('button', { name: '意見を送る' }).click();
  await expect(partner.locator('.couples-writing-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await partner.getByRole('radio', { name: 'そう思わない' }).check();
  await partner.locator('#couples-thought').fill('わたしは反対の立場を取る');
  await partner.getByRole('button', { name: '意見を送る' }).click();

  await expect(host.getByRole('group', { name: 'ユウさんはどっちだと思う？' })).toBeVisible();
  await expect(partner.getByRole('group', { name: 'かなとさんはどっちだと思う？' })).toBeVisible();
  for (const page of [host, partner]) {
    await expect(page.locator('.consultation-reply')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(/この事案には賛成の立場でいる|わたしは反対の立場を取る/);
  }
  await host.getByRole('radio', { name: 'そう思わない' }).check();
  await host.getByRole('button', { name: '予想を送る' }).click();
  await expect(partner.locator('.couples-prediction-status')).toContainText('相手は送信済み', { timeout: 10000 });

  await expect(host.locator('.consultation-wait')).toContainText('ユウさんが予想中です');
  await expect(host.locator('.consultation-reply')).toHaveCount(0);
  await partner.getByRole('radio', { name: 'そう思う' }).check();
  await partner.getByRole('button', { name: '予想を送る' }).click();
  await expect(host.getByRole('region', { name: 'ふたりの考え' })).toBeVisible();
}

async function answerDeep(host, partner, hostAnswer, partnerAnswer) {
  const prompt = await host.locator('.deep-question-text').textContent();
  await host.locator('#couples-deep').fill(hostAnswer);
  await host.getByRole('button', { name: '答えを送る' }).click();
  await expect(partner.locator('.couples-deep-status')).toContainText('相手は送信済み', { timeout: 10000 });
  await partner.locator('#couples-deep').fill(partnerAnswer);
  await partner.getByRole('button', { name: '答えを送る' }).click();
  await expect(host.getByRole('region', { name: 'ふたりの答え' })).toBeVisible({ timeout: 10000 });
  return prompt;
}

test('a Lite question opens in the published build where draft follow-ups are unavailable', async ({ browser }) => {
  const host = await newPage(browser, { pendingFollowUps: true });
  await openCreateRoom(host);
  await host.locator('#couples-online-name').fill('かなと');
  await host.getByRole('button', { name: '部屋を作る' }).click();
  const code = (await host.locator('.online-code').textContent()).trim();

  const partner = await newPage(browser, { pendingFollowUps: true });
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.getByRole('button', { name: '合流する' }).click();

  await readGuestGuide(partner, 'ふたりの話');
  await expect(host.getByText('ふたりそろいました。')).toBeVisible({ timeout: 10000 });
  await expect(host.getByRole('button', { name: '問いを選ぶ' })).toBeDisabled();
  await partner.getByRole('button', { name: 'この設定で遊ぶ' }).click();
  await host.getByRole('button', { name: '問いを選ぶ' }).click();

  // The card must still render instead of throwing on a null follow-up.
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.getByText('あなたの意見')).toBeVisible();
  await expect(host.locator('#follow-up-question')).not.toHaveText('');
  await expect(host.locator('.online-reason textarea')).toHaveCount(1);
  await expect(partner.locator('#main-question')).toBeVisible({ timeout: 10000 });
});

test('a name and code cannot reclaim an offline seat, but the original tab can resume', async ({ browser }) => {
  const { host, partner, code } = await startLivePair(browser);

  // Leave the room without clearing the partner's tab-scoped session.
  await partner.goto(COUPLES);
  await expect(host.locator('.online-resume-note')).toContainText('遊んでいたタブ', { timeout: 10000 });

  async function tryJoin(page) {
    await openJoinRoom(page);
    await page.locator('#couples-online-name').fill('ユウ');
    await page.locator('#couples-online-code').fill(code);
    await page.getByRole('button', { name: '合流する' }).click();
  }

  const stranger = await newPage(browser);
  await tryJoin(stranger);
  await expect(stranger.locator('#live-error')).toContainText('その名前は使われています。');
  await expect(stranger.locator('#main-question')).toHaveCount(0);
  await expect(host.locator('.online-resume-note')).toBeVisible();

  await tryJoin(partner);
  await expect(partner.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.locator('.online-resume-note')).toHaveCount(0, { timeout: 10000 });
  await submitLiteRound(host, partner, { b: '戻ってきた考え', pb: 'ホストはこう考える' });
  await expect(host.getByText('戻ってきた考え')).toBeVisible();
});

test('the offline Couples flow keeps working after choosing この端末', async ({ browser }) => {
  const page = await newPage(browser);
  await page.locator('[data-game="lite"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await page.getByRole('button', { name: /この端末/ }).click();
  await expect(page.locator('header .brand-live')).toHaveCount(0);
  await expect(page.locator('input')).toHaveCount(0);
  await expect(page.locator('[data-game=quiz]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'はじめる' })).toBeEnabled({ timeout: 15000 });
  await page.getByRole('button', { name: 'はじめる' }).click();
  await expect(page.locator('#question-card')).toBeVisible();
  await page.locator('[data-action="reveal"]').click();
  await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
  await page.getByRole('button', { name: '今日はここまで' }).click();
  await page.getByRole('dialog', { name: 'ここで終わりますか？' }).getByRole('button', { name: '終了する' }).click();
  await expect(page.getByText('おつかれさま')).toBeVisible();
});

test('two partners write, predict each other and get the round revealed together', async ({ browser }) => {
  const { host, partner, prompt } = await startLivePair(browser);

  // Writing: each side sees the same card and only their own opinion field.
  await expect(host.locator('header .wordmark')).toHaveText('Omoi for Couples Live');
  await expect(host.locator('#question-card .card-series-name')).toHaveText(['Couples', 'Couples']);
  await expect(partner.locator('#main-question')).toHaveText(prompt);
  await expect(partner.locator('.online-reason textarea')).toHaveCount(1);
  await expect(host.locator('.couples-writing-status')).toContainText('相手が意見を送るまで変更できます。');

  await submitLiteRound(host, partner);

  // The prediction step shows the author's own opinion but never the partner's.
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });
  await expect(partner.getByText('ふたりの考え')).toBeVisible();
  for (const page of [host, partner]) await expect(page.locator('#couples-thoughts-title')).toBeFocused();
  await expect(host.getByText('わたしはこの意見に賛成の気持ち')).toBeVisible();
  await expect(host.getByText('わたしはどちらかというと反対')).toBeVisible();
  await expect(host.getByText('お互いの予想')).toBeVisible();
  await expect(partner.getByText('かなとは賛成側だと思う')).toBeVisible();
  await expect(host.getByRole('button', { name: '次の問いへ' })).toBeVisible();
  await expect(partner.getByText('ホストが次を選びます。')).toBeVisible();

  // Next question: both sides go straight to the next writing screen.
  await host.getByRole('button', { name: '次の問いへ' }).click();
  await expect(host.locator('#main-question')).toBeVisible({ timeout: 10000 });
  await expect(host.locator('#main-question')).not.toHaveText(prompt);
  await expect(partner.locator('#main-question')).toHaveText(await host.locator('#main-question').textContent());
  await expect(host.getByText('ふたりのルーム')).toHaveCount(0);
  await expect(partner.getByText('ふたりのルーム')).toHaveCount(0);
});

async function pickLetter(host, id, exclude = false) {
  const { couplesPool } = await import('../couples/pool.mjs');
  const letters = couplesPool(require('../shared/questions/couples.json'), 'deep', exclude);
  const position = letters.findIndex(q => q.id === id) + 1;
  expect(position).toBeGreaterThan(0);
  // Move this letter to the front during the Fisher-Yates shuffle.
  await host.evaluate(({ remaining, position }) => {
    Math.random = () => remaining-- === position ? 0 : 0.99999;
  }, { remaining: letters.length, position });
}

test('a host on a previous Worker draws only letters that Worker accepts', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser, {
    deep: true,
    letter: 'editorial-couples-episode-155',
    beforeCreate: page => page.routeWebSocket('**/ws/*', client => {
      const server = client.connectToServer();
      server.onMessage(message => {
        const data = JSON.parse(message);
        if (data.view) delete data.view.consultationCount;
        client.send(JSON.stringify(data));
      });
    }),
  });
  // The same shuffle picks the last of the 32 earlier letters.
  for (const page of [host, partner]) {
    await expect(page.locator('#main-question')).toContainText('高校で出会った彼と付き合って2年');
  }
});

test('a guest can skip the sensitive consultation while the other seat is writing', async ({ browser }) => {
  const { host, partner } = await joinLivePair(browser, { deep: true });
  await pickLetter(host, 'editorial-couples-episode-148');
  await expect(host.getByRole('button', { name: '問いを選ぶ' })).toBeDisabled();
  await partner.getByRole('button', { name: 'この設定で遊ぶ' }).click();
  await host.getByRole('button', { name: '問いを選ぶ' }).click();
  const skip = { name: 'この相談を飛ばす' };
  for (const page of [host, partner]) {
    await expect(page.locator('#main-question')).toContainText('せめて手袋をしたい');
    await expect(page.getByRole('button', skip)).toBeInViewport();
  }
  await host.getByRole('button', { name: '意見を書く' }).click();
  await host.getByRole('radio', { name: 'そう思う' }).check();
  await host.locator('#couples-thought').fill('飛ばした相談への意見');
  await host.getByRole('button', { name: '意見を送る' }).click();
  await expect(host.locator('.couples-writing-status')).toContainText('送信済み');
  await expect(host.getByRole('button', skip)).toBeVisible();
  await partner.reload();
  await host.getByRole('button', skip).click();
  const warning = { name: 'この相談を飛ばしますか？' };
  await expect(host.getByRole('dialog', warning)).toBeVisible();
  await partner.getByRole('button', skip).click();
  await partner.getByRole('dialog', warning).getByRole('button', { name: '飛ばす' }).click();
  for (const page of [host, partner]) {
    await expect(page.getByRole('dialog', warning)).toHaveCount(0);
    await expect(page.locator('#main-question')).not.toContainText('せめて手袋をしたい');
    await expect(page.getByRole('button', skip)).toBeVisible();
    await page.getByRole('button', { name: '意見を書く' }).click();
    await expect(page.locator('#couples-thought')).toHaveValue('');
    await expect(page.locator('input:checked')).toHaveCount(0);
  }
  await submitDeepMain(host, partner);
  await host.locator('[data-action="online-finish"]').click();
  await host.locator('[data-action="online-confirm-finish"]').click();
  for (const page of [host, partner]) {
    await expect(page.locator('.couples-recap > li')).toHaveCount(1);
    await expect(page.locator('main')).not.toContainText('飛ばした相談への意見');
  }
});

test('the host filters both initial and subsequent Live consultations for the pair', async ({ browser }) => {
  const { host, partner } = await joinLivePair(browser);
  const option = { name: '性的な話題を含む質問を排除' };
  await expect(host.getByRole('button', option)).toHaveCount(0);
  await changeGame(host, 'deep');
  await readGuestGuide(partner, '恋の相談室');
  await host.getByRole('button', option).click();
  await expect(partner.getByRole('button', option)).toHaveCount(0);
  await host.reload();
  await expect(host.getByRole('button', option)).toHaveAttribute('aria-pressed', 'true');
  // With an unfiltered deck this shuffle would pick episode 013, then 014.
  await host.evaluate(() => { Math.random = () => 0; });
  await expect(host.getByRole('button', { name: '問いを選ぶ' })).toBeDisabled();
  await partner.getByRole('button', { name: 'この設定で遊ぶ' }).click();
  await host.getByRole('button', { name: '問いを選ぶ' }).click();
  for (const page of [host, partner]) await expect(page.locator('#main-question')).toContainText('学生の頃は、地味で');
  await openLetters(host, partner);
  await submitDeepMain(host, partner);
  await host.getByRole('button', { name: '次の相談へ' }).click();
  for (const page of [host, partner]) await expect(page.locator('#main-question')).toContainText('元カノが、僕とは正反対の');
});

test('a consultation keeps predictions private through edits and rejoining, then lets the host skip follow-ups', async ({ browser }) => {
  const { host, partner, prompt } = await startLivePair(browser, { deep: true });
  await host.getByRole('button', { name: '意見を書く' }).click();
  await host.locator('#couples-thought').fill('一度は話してみたい');
  await expect(host.getByRole('button', { name: '意見を送る' })).toBeDisabled();
  await host.getByRole('radio', { name: 'そう思う' }).check();
  await host.getByRole('button', { name: '意見を送る' }).click();
  await expect(host.locator('.couples-writing-status')).toContainText('送信済み');
  await expect(partner.locator('#main-question')).toHaveText(prompt);
  await partner.getByRole('button', { name: '意見を書く' }).click();
  await expect(partner.locator('main')).not.toContainText('一度は話してみたい');
  await partner.getByRole('radio', { name: 'そう思わない' }).check();
  await partner.locator('#couples-thought').fill('言わないほうがいいかな');
  await partner.getByRole('button', { name: '意見を送る' }).click();
  await expect(host.getByRole('button', { name: '予想を送る' })).toBeDisabled();
  await host.getByRole('radio', { name: 'そう思わない' }).check();
  await host.getByRole('button', { name: '予想を送る' }).click();
  await host.getByRole('button', { name: '予想を変更する' }).click();
  await host.getByRole('radio', { name: 'そう思う' }).check();
  await host.getByRole('button', { name: '予想を送り直す' }).click();
  await expect(host.locator('.consultation-wait')).toContainText('ユウさんの答えを「そう思う」と予想しました');
  await host.reload();
  await expect(host.locator('.consultation-wait')).toBeVisible();
  await expect(host.locator('main')).not.toContainText('一度は話してみたい');
  await expect(partner.locator('main')).not.toContainText('一度は話してみたい');
  await partner.getByRole('radio', { name: 'そう思う' }).check();
  await partner.getByRole('button', { name: '予想を送る' }).click();
  await expect(host.locator('.consultation-predictions summary')).toHaveText('ユウさんの予想が当たりました');
  await expect(partner.locator('.consultation-predictions summary')).toHaveText('あなたの予想が当たりました');
  await host.locator('.consultation-predictions summary').click();
  await expect(host.locator('.consultation-predictions dd')).toHaveText(['ユウさんは「そう思う」', 'あなたは「そう思う」']);
  await expect(partner.getByRole('button', { name: '次の相談へ' })).toHaveCount(0);
  await host.getByRole('button', { name: '次の相談へ' }).click();
  await expect(partner.locator('#main-question')).toBeVisible();
  await expect(partner.locator('#main-question')).not.toHaveText(prompt);
});

test('a deep question runs stance prediction and the written follow-ups with the filter on', async ({ browser }) => {
  const letter = 'editorial-couples-episode-155';
  const { host, partner } = await startLivePair(browser, { deep: true, letter, exclude: true });
  for (const page of [host, partner]) {
    await expect(page.locator('#main-question')).toContainText('俺じゃ満足できないんだろうな');
    await expect(page.locator('#main-question br')).toHaveCount(4);
    await expect(page.locator('#main-question')).not.toContainText('嫉妬して怒った');
  }

  await expect(host.locator('.progress, .online-room-code')).toHaveCount(0);
  await expect(host.getByRole('heading', { name: '恋の相談室' })).toBeVisible();
  await expect(host.locator('#couples-thought, [data-stance]')).toHaveCount(0);
  await openLetters(host, partner);
  await expect(host.locator('#main-question')).toHaveCount(0);
  const choices = host.getByRole('group', { name: 'あなたの答え' });
  await expect(choices.getByRole('radio')).toHaveCount(2);
  await expect(choices.locator(':checked')).toHaveCount(0);
  await expect(host.getByRole('button', { name: '意見を送る' })).toBeDisabled();
  await choices.getByRole('radio', { name: 'そう思う' }).check();
  await host.locator('#couples-thought').fill('下書き');
  await expect(host.locator('.consultation-count')).toHaveText('3 / 200');
  const reread = host.getByRole('button', { name: '相談を読み返す' });
  expect((await reread.boundingBox()).height).toBeGreaterThanOrEqual(48);
  await expect(reread).toHaveCSS('font-size', '16px');
  await reread.click();
  await expect(host.locator('#main-question')).toBeVisible();
  await expect(partner.locator('#couples-thought')).toBeVisible();
  await host.getByRole('button', { name: '意見を書く' }).click();
  await expect(choices.getByRole('radio', { name: 'そう思う' })).toBeChecked();
  await expect(host.locator('#couples-thought')).toHaveValue('下書き');

  await submitDeepMain(host, partner);

  // Each reader sees their own answer first. Guesses are separate from opinions.
  await expect(host.locator('.consultation-reply h2')).toHaveText(['あなた「そう思う」', 'ユウさん「そう思わない」']);
  await expect(partner.locator('.consultation-reply h2')).toHaveText(['あなた「そう思わない」', 'かなとさん「そう思う」']);
  for (const page of [host, partner]) {
    const predictions = page.locator('.consultation-predictions');
    await expect(predictions.locator('summary')).toHaveText('ふたりとも、相手の答えを当てました');
    await expect(predictions.locator('dl')).toBeHidden();
    await predictions.locator('summary').click();
    await expect(predictions.locator('dl')).toBeVisible();
  }
  await expect(host.locator('.consultation-predictions dt')).toHaveText(['あなたの予想', 'ユウさんの予想']);
  await expect(host.locator('.consultation-predictions dd')).toHaveText(['ユウさんは「そう思わない」', 'あなたは「そう思う」']);
  await expect(partner.locator('.consultation-predictions dt')).toHaveText(['あなたの予想', 'かなとさんの予想']);
  await expect(partner.locator('.consultation-predictions dd')).toHaveText(['かなとさんは「そう思う」', 'あなたは「そう思わない」']);
  await expect(host.getByRole('button', { name: '次の相談へ' })).toBeVisible();
  await expect(partner.getByText('かなとさんが次へ進むのを待っています')).toBeVisible();
  const start = host.getByRole('button', { name: 'さらに話す' });
  const total = Number(await start.getAttribute('data-total'));
  await start.click();
  expect(total).toBeGreaterThanOrEqual(2);
  expect(total).toBeLessThanOrEqual(3);
  const prompts = [];
  for (let index = 1; index <= total; index += 1) {
    if (index > 1) {
      await host.getByRole('button', { name: '次の問いへ' }).click();
    }
    for (const page of [host, partner]) {
      await expect(page.locator('#couples-deep')).toBeVisible();
      await expect(page.locator('[data-stance], .progress, .online-room-code')).toHaveCount(0);
      await expect(page.getByText('深い問い', { exact: true })).toHaveCount(0);
    }
    if (index === 1) {
      await host.locator('#couples-deep').fill('書きかけの答え');
      await host.getByRole('button', { name: 'ふたりの意見を見返す' }).click();
      await expect(host.getByText('わたしは反対の立場を取る')).toBeVisible();
      await expect(host.locator('.consultation-predictions summary')).toBeVisible();
      await host.getByRole('button', { name: '回答に戻る' }).click();
      await expect(host.locator('#couples-deep')).toHaveValue('書きかけの答え');
    }
    const prompt = await answerDeep(host, partner, `ホストの深い答え${index}`, `パートナーの深い答え${index}`);
    for (const page of [host, partner]) {
      await expect(page.getByRole('region', { name: 'ふたりの答え' })).toBeVisible();
      await expect(page.locator('.consultation-predictions')).toHaveCount(0);
      await expect(page.locator('.progress, .online-room-code')).toHaveCount(0);
    }
    prompts.push(prompt.trim());
    await expect(host.getByText(`ホストの深い答え${index}`)).toBeVisible();
    await expect(partner.getByText(`パートナーの深い答え${index}`)).toBeVisible();
  }
  expect(prompts).toEqual(require('../shared/followups/couples.json').discussionQuestions[letter].slice(1));
  expect(prompts[2]).toContain('嫉妬して怒った');
  expect(prompts.every(Boolean)).toBe(true);
  expect(new Set(prompts).size).toBe(prompts.length);

  // The last follow-up opens a fresh letter on both devices.
  await host.getByRole('button', { name: '次の相談へ' }).click();
  for (const page of [host, partner]) {
    await expect(page.locator('#main-question')).toBeVisible();
    await expect(page.locator('#couples-thought')).toHaveCount(0);
  }
});

test('今日はここまで warns first, shows the round recap, then resets both players', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser);
  await submitLiteRound(host, partner);
  await expect(host.getByText('ふたりの考え')).toBeVisible({ timeout: 10000 });

  // The warning can be cancelled and the room continues.
  await host.getByRole('button', { name: '今日はここまでにする' }).click();
  await expect(host.getByText('今日はここまでにしますか？')).toBeVisible();
  await host.getByRole('button', { name: 'まだ続ける' }).click();
  await expect(host.getByText('ふたりの考え')).toBeVisible();

  // Confirming ends the room for both and shows today's recap.
  await host.getByRole('button', { name: '今日はここまでにする' }).click();
  await host.getByRole('button', { name: '今日はここまでにする' }).click();
  await expect(host.getByRole('heading', { name: '今日はここまで' })).toBeVisible({ timeout: 10000 });
  await expect(host.getByText('1問、話しました。')).toBeVisible();
  await expect(host.locator('.couples-recap')).toContainText('わたしはこの意見に賛成の気持ち');
  await expect(partner.getByRole('heading', { name: '今日はここまで' })).toBeVisible({ timeout: 10000 });
  await expect(partner.getByText('相手が今日はここまでにしました。')).toBeVisible();
  expect(new URL(host.url()).searchParams.get('room')).toBeNull();
  expect(new URL(partner.url()).searchParams.get('room')).toBeNull();

  // Returning to the start clears the saved mode and shows the chooser.
  await host.getByRole('button', { name: '最初へ戻る' }).click();
  await expect(host.getByRole('heading', { name: '今日はどれにする？' })).toBeVisible();
  await partner.getByRole('button', { name: '最初へ戻る' }).click();
  await expect(partner.getByRole('heading', { name: '今日はどれにする？' })).toBeVisible();
  await host.reload();
  await expect(host.getByRole('heading', { name: '今日はどれにする？' })).toBeVisible({ timeout: 15000 });
});

test('ending while a partner is still writing never reveals the first opinion', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser);
  await host.locator('#couples-thought').fill('まだ見せていない意見');
  await host.getByRole('button', { name: '意見を送る' }).click();
  await expect(partner.locator('.couples-writing-status')).toContainText('相手は送信済み');
  await partner.getByRole('button', { name: '今日はここまでにする' }).click();
  await partner.getByRole('button', { name: '今日はここまでにする' }).click();
  for (const page of [host, partner]) {
    await expect(page.getByRole('heading', { name: '今日はここまで' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.couples-recap')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('まだ見せていない意見');
  }
});

test('ending mid-Deep keeps the main reveal and only the completed follow-ups', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser, { deep: true });
  await openLetters(host, partner);
  await submitDeepMain(host, partner);
  await host.getByRole('button', { name: 'さらに話す' }).click();
  await answerDeep(host, partner, 'ふたりで話した答え', '一緒に読んだ答え');
  await host.getByRole('button', { name: '次の問いへ' }).click();
  await host.locator('#couples-deep').fill('まだ見せていない深い答え');
  await host.getByRole('button', { name: '答えを送る' }).click();
  await expect(partner.locator('.couples-deep-status')).toContainText('相手は送信済み');
  await partner.getByRole('button', { name: '今日はここまで', exact: true }).click();
  await partner.getByRole('button', { name: '今日はここまでにする' }).click();
  for (const page of [host, partner]) {
    await expect(page.getByRole('heading', { name: '今日はここまで' })).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.couples-recap')).toContainText('この事案には賛成の立場でいる');
    await expect(page.locator('.couples-recap .consultation-stance')).toHaveText(['「そう思う」', '「そう思わない」']);
    await expect(page.locator('.recap-deep')).toHaveCount(1);
    await expect(page.locator('.recap-deep .couples-entry-text')).toHaveText(['ふたりで話した答え', '一緒に読んだ答え']);
    await expect(page.locator('body')).not.toContainText('まだ見せていない深い答え');
  }
});

test('Couples Live validates errors on join and supports back navigation', async ({ browser }) => {
  const page = await newPage(browser);
  await openJoinRoom(page);
  await page.locator('#couples-online-name').fill('ユウ');
  await page.locator('#couples-online-code').fill('ZZZZ99');
  await page.getByRole('button', { name: '合流する' }).click();
  await expect(page.locator('.error-message')).toContainText('見つかりません');

  await page.getByRole('button', { name: '戻る' }).click();
  await expect(page.getByRole('button', { name: '招待コードで合流' })).toBeFocused();
  await expect(page.locator('input')).toHaveCount(0);
});

test('Couples and Adults offer a device choice while Self-Care stays offline', async ({ page }) => {
  for (const series of ['couples', 'adults', 'self-care']) {
    await page.goto(`/${series}/`);
    await expect(page.locator('#take-for-app')).toHaveAttribute('data-question-count', /^[1-9]/);
    if (series === 'couples') await page.locator('[data-game="lite"]').click();
    if (series === 'couples') await page.locator('.choice-guide button').press('Enter');
    await expect(page.locator('[data-action="choose-live"]')).toHaveCount(series === 'self-care' ? 0 : 1);
  }
});

test('a fresh navigation does not restore a saved Couples play mode', async ({ page }) => {
  await page.goto(COUPLES);
  await openCreateRoom(page);
  await page.goto(COUPLES);
  await expect(page.getByRole('heading', { name: '今日はどれにする？' })).toBeVisible();
  await expect(page.getByLabel('あなたの名前')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-game]')).toHaveCount(3);
});

test('the waiting host can change games without creating another room, then cancel or confirm leaving', async ({ page }) => {
  const live = page.locator('header .wordmark .brand-live');
  await page.goto(COUPLES);
  await openCreateRoom(page, 'deep');
  await expect(live).toBeVisible();
  await page.getByLabel('あなたの名前').fill('みく');
  await page.locator('#live-submit').click();
  await expect(page.getByRole('heading')).toHaveText('恋の相談室');
  await expect(page.locator('main img')).toHaveAttribute('src', /couples-waiting\.webp/);
  const code = await page.locator('.online-code').innerText();
  await expect(live).toBeVisible();
  const change = page.getByRole('button', { name: '選び直す' });
  for (const [width, height] of [[390, 844], [320, 568], [667, 375]]) {
    await page.setViewportSize({ width, height });
    await expect(change).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: '招待リンクを共有' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await change.click();
  await expect(page.locator('[data-online-intensity="deep"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(live).toBeInViewport();
  await expect(live).toHaveText('Live');
  await page.getByRole('button', { name: '戻る' }).click();
  await changeGame(page, 'lite');
  await page.reload();
  await expect(page.getByRole('heading')).toHaveText('ふたりの話');
  await expect(page.locator('.online-code')).toHaveText(code);
  await expect(live).toBeVisible();
  await page.getByRole('button', { name: '退出' }).click();
  await page.getByRole('button', { name: '戻る' }).click();
  await expect(page.locator('.online-code')).toHaveText(code);
  await page.getByRole('button', { name: '退出' }).click();
  await page.getByRole('button', { name: '退出する' }).click();
  await page.getByRole('button', { name: '最初へ戻る' }).click();
  await expect(page).toHaveURL(COUPLES);
  await expect(page.locator('[data-game]')).toHaveCount(3);
  await expect(live).toHaveCount(0);
  await openJoinRoom(page);
  await expect(live).toBeVisible();
  await expect(page.getByLabel('あなたの名前')).toHaveValue('');
});

test('reloading restores the chosen game, device step and Live setup', async ({ page }) => {
  await page.goto(COUPLES);
  await page.locator('[data-game="deep"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await page.reload();
  await expect(page.getByRole('heading', { name: '恋の相談室' })).toBeVisible();
  await expect(page.locator('input')).toHaveCount(0);
  await page.getByRole('button', { name: /Omoi Live/ }).click();
  await page.getByLabel('あなたの名前').fill('さき');
  await page.reload();
  await expect(page.getByRole('heading', { name: '恋の相談室' })).toBeVisible();
  await expect(page.getByLabel('あなたの名前')).toHaveValue('さき');
  await expect(page.getByRole('button', { name: '部屋を作る' })).toBeEnabled();
});

const quizAction = (page, action) => page.locator(`[data-quiz="${action}"]`).click();
const guide = page => page.getByRole('dialog', { name: 'ふたりクイズの遊び方' });
const skipGuide = page => guide(page).getByRole('button', { name: 'スキップ' }).click();
const openGuide = page => page.getByRole('button', { name: '遊び方', exact: true }).click();

test('quiz lobby groups invitations on desktop and keeps the three counts compact on phones', async ({ page }) => {
  await page.setViewportSize({ width: 1464, height: 828 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto(COUPLES);
  await openCreateRoom(page, 'quiz');
  await page.getByLabel('あなたの名前').fill('みく');
  await page.locator('#live-submit').click();
  await skipGuide(page);
  const share = page.getByRole('button', { name: '招待リンクを共有' });
  const counts = page.locator('[data-quiz="length"]');
  await expect(counts).toHaveText(['5問', '10問', '20問']);
  await counts.last().click();
  await expect(counts.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('main')).toHaveCSS('width', '560px');
  const art = await page.locator('main img').boundingBox();
  const title = await page.locator('h1').boundingBox();
  expect(art.x + art.width).toBeLessThan(title.x);
  expect((await share.boundingBox()).width).toBeGreaterThan(480);
  for (const [width, height, colorScheme] of [[320, 568, 'dark'], [390, 844, 'light'], [568, 320, 'light'], [667, 375, 'dark']]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme });
    await expect(share).toHaveCSS('height', '44px');
    await expect(share.locator('svg')).toBeVisible();
    await expect(page.getByRole('button', { name: '選び直す' })).toBeInViewport({ ratio: 1 });
    await expect(counts.last()).toHaveAttribute('aria-pressed', 'true');
    expect(await counts.evaluateAll(buttons => buttons.every(button =>
      getComputedStyle(button, '::before').content === 'none' && button.offsetHeight === 44 &&
      button.scrollWidth <= button.clientWidth))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

async function quizPair(browser, selectOnCreate = true) {
  const host = await newPage(browser);
  await openCreateRoom(host, selectOnCreate ? 'quiz' : 'lite');
  await host.locator('#couples-online-name').fill('かなと');
  await host.locator('#live-submit').click();
  const code = await host.locator('.online-code').innerText();
  if (selectOnCreate) await expect(guide(host)).toBeVisible();
  const partner = await newPage(browser);
  await partner.setViewportSize({ width: 320, height: 660 });
  await partner.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.locator('#live-submit').click();
  await expect(partner.locator('.online-code')).toHaveText(code);
  return { host, partner };
}

test('previewing quiz practice before creating a room counts only for that host', async ({ browser }) => {
  const page = await newPage(browser);
  await page.locator('[data-game="lite"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await page.getByRole('button', { name: /この端末/ }).click();
  await expect(page.locator('input')).toHaveCount(0);
  await expect(page.locator('[data-game="quiz"], [data-quiz="help"]')).toHaveCount(0);
  await page.goto(COUPLES);
  await openCreateRoom(page, 'quiz');
  await page.locator('#couples-online-name').fill('さき');
  await quizAction(page, 'help');
  const example = guide(page);
  await expect(example).toContainText('遊び方　1 / 3');
  await example.getByText('アイス', { exact: true }).click();
  await expect(example).toContainText('あなたの本音は「アイス」');
  await example.getByText('ラーメン', { exact: true }).click();
  await expect(example).toContainText('遊び方　3 / 3');
  for (const [answer, points] of [['肉まん', 'ふたりとも0点'], ['たこ焼き', '相手に＋1点'], ['プリン', 'あなたに＋2点']]) {
    await example.getByRole('button', { name: answer }).click();
    await expect(example.getByRole('heading')).toContainText(points);
    await expect(example).toContainText('5問・10問・20問');
    await expect(example).toContainText('おとり「ラーメン」');
    await example.getByRole('button', { name: '戻る' }).click();
  }
  await page.keyboard.press('Escape');
  await expect(example).toHaveCount(0);
  await expect(page.locator('[data-quiz="help"]')).toBeFocused();
  await expect(page.locator('#couples-online-name')).toHaveValue('さき');
  await page.locator('#live-submit').click();
  const code = await page.locator('.online-code').innerText();
  await expect(example).toHaveCount(0);
  const guest = await newPage(browser);
  await openJoinRoom(guest);
  await guest.locator('#couples-online-name').fill('ユウ');
  await guest.locator('#couples-online-code').fill(code);
  await guest.locator('#live-submit').click();
  await expect(guide(guest)).toBeVisible();
  await expect(page.locator('[data-action="online-draw"]')).toBeVisible();
  await expect(example).toHaveCount(0);
  await quizAction(page, 'help');
  await expect(example).toBeVisible();
  await skipGuide(page);
});

test('switching a waiting room to quiz opens practice only once and manual help stays available', async ({ browser }) => {
  const { host, partner } = await quizPair(browser, false);
  for (const page of [host, partner]) await expect(guide(page)).toHaveCount(0);
  await changeGame(host, 'quiz');
  for (const page of [host, partner]) await expect(guide(page)).toBeVisible();
  await skipGuide(host);
  await changeGame(host, 'lite');
  await expect(guide(partner)).toHaveCount(0);
  await expect(partner.locator('[data-quiz="help"]')).toHaveCount(0);
  await changeGame(host, 'quiz');
  for (const page of [host, partner]) {
    await expect(page.locator('.quiz-settings')).toBeVisible();
    await expect(guide(page)).toHaveCount(0);
  }
  await quizAction(partner, 'help');
  await guide(partner).locator('[data-pick]').first().click();
  await host.getByRole('button', { name: 'ふたりでクイズへ' }).click();
  await quizAction(host, 'ready');
  await expect(host.locator('.quiz-wait')).toBeVisible();
  await expect(guide(partner)).toContainText('遊び方　2 / 3');
  await host.locator('[data-action="online-finish"]').click();
  await host.locator('[data-action="online-confirm-finish"]').click();
  await expect(guide(partner)).toHaveCount(0);
  await expect(partner.locator('h1')).toHaveText('今日はここまで');
});

test('quiz length is shared with the guest, survives reloading and stays locked after start', async ({ browser }) => {
  const { host, partner } = await quizPair(browser);
  await skipGuide(host);
  await skipGuide(partner);
  const picker = host.getByRole('group', { name: '何問遊ぶ？' });
  await expect(picker.getByRole('button', { pressed: true })).toHaveText('10問');
  await expect(partner.locator('.quiz-lengths')).toHaveCount(0);
  await expect(partner.locator('.quiz-settings')).toContainText('全10問');
  const twenty = picker.getByRole('button', { name: '20問' });
  await twenty.focus();
  await host.setViewportSize({ width: 844, height: 390 });
  await host.keyboard.press('Space');
  await expect(partner.locator('.quiz-settings')).toContainText('全20問');
  await expect(twenty).toBeFocused();
  await host.reload();
  await expect(host.locator('.quiz-settings')).toBeVisible();
  await expect(guide(host)).toHaveCount(0);
  await expect(picker.getByRole('button', { pressed: true })).toHaveText('20問');
  await host.getByRole('button', { name: 'ふたりでクイズへ' }).click();
  for (const page of [host, partner]) {
    await expect(page.locator('.quiz-count')).toContainText('全20問');
    await expect(page.locator('.quiz-lengths')).toHaveCount(0);
    await quizAction(page, 'ready');
  }
  await expect(host.locator('.quiz-count')).toContainText('1 / 20');
  await expect(partner.locator('.quiz-count')).toContainText('1 / 20');
  await expect(host.locator('h1')).toHaveText(await partner.locator('h1').innerText());
  await host.locator('[data-action="online-finish"]').click();
  await host.locator('[data-action="online-confirm-finish"]').click();
  await expect(partner.locator('h1')).toHaveText('今日はここまで');
});

test('quiz practice stays dismissed when a seat rejoins, and opens in a new room', async ({ browser }) => {
  const { host, partner } = await quizPair(browser);
  await skipGuide(host);
  const code = await host.locator('.online-code').innerText();
  const lesson = guide(partner);
  for (let i = 0; i < 3; i++) await lesson.locator('[data-pick]').first().click();
  await lesson.getByRole('button', { name: '説明を閉じる' }).click();
  await expect(lesson).toHaveCount(0);
  await partner.goto(COUPLES);
  await expect(host.getByText('未接続')).toBeVisible();
  await openJoinRoom(partner);
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#couples-online-code').fill(code);
  await partner.locator('#live-submit').click();
  await expect(partner.locator('.quiz-settings')).toBeVisible();
  await expect(lesson).toHaveCount(0);
  await host.locator('[data-action="online-draw"]').click();
  await expect(partner.locator('[data-quiz="ready"]')).toBeVisible();
  await partner.reload();
  await expect(partner.locator('[data-quiz="ready"]')).toBeVisible();
  await expect(lesson).toHaveCount(0);
  await openGuide(partner);
  await expect(lesson).toBeVisible();
  await partner.keyboard.press('Escape');
  await host.locator('[data-action="online-finish"]').click();
  await host.locator('[data-action="online-confirm-finish"]').click();
  await partner.getByRole('button', { name: '最初へ戻る' }).click();
  await openCreateRoom(partner, 'quiz');
  await partner.locator('#couples-online-name').fill('ユウ');
  await partner.locator('#live-submit').click();
  await expect(lesson).toBeVisible();
  await expect(partner.locator('.online-code')).not.toHaveText(code);
});

test('quiz lets each partner mix typed answers and presets and swap individual roles', async ({ browser }) => {
  const { host, partner } = await quizPair(browser);
  await skipGuide(host);
  await skipGuide(partner);
  await host.locator('[data-action="online-draw"]').click();
  for (const page of [host, partner]) await quizAction(page, 'ready');
  const free = page => page.locator('.quiz-free input');
  const decide = page => page.getByRole('button', { name: '決定', exact: true });
  const review = page => page.locator('.quiz-edit strong');
  const edit = (page, index) => page.locator('.quiz-edit').nth(index).click();
  await expect(host.getByRole('textbox', { name: '本音を自分で書く' })).toBeVisible();
  await expect(host.locator('.quiz-hint')).toHaveCount(0);
  await expect(decide(host)).toBeDisabled();
  await free(host).fill('　 ');
  await expect(decide(host)).toBeDisabled();
  await free(host).fill('  自分の答えA  ');
  await free(host).press('Enter');
  await expect(host.locator('.quiz-truth strong')).toHaveText('自分の答えA');
  await free(host).fill('自分の 答えａ');
  await decide(host).click();
  await expect(host.getByRole('alert')).toContainText('同じ答え');
  await expect(free(host)).toBeFocused();
  const decoy = await host.locator('.quiz-option').first().innerText();
  await host.locator('.quiz-option').first().click();
  await expect(review(host)).toHaveCount(3);
  await expect(host.locator('.quiz-hint')).toHaveText('「はずれ」は自動で入ります。');
  const original = await review(host).allInnerTexts();
  expect(original.slice(0, 2)).toEqual(['自分の答えA', decoy]);
  await edit(host, 2);
  await free(host).fill('手入力のはずれ');
  await decide(host).click();
  await expect(host.locator('.quiz-hint')).toHaveCount(0);
  await edit(host, 0);
  await host.getByRole('button', { name: /はずれと交換/ }).click();
  const mine = ['手入力のはずれ', decoy, '自分の答えA'];
  await expect(review(host)).toHaveText(mine);
  await quizAction(host, 'write');
  expect(await host.locator('.quiz-custom input').evaluateAll(nodes => nodes.map(n => n.value))).toEqual(mine);
  await quizAction(host, 'presets');
  await partner.locator('.quiz-option').first().click();
  await free(partner).fill('相手を惑わす答え');
  await quizAction(host, 'submit');
  await expect(host.locator('.quiz-wait')).toBeVisible();
  await expect(free(partner)).toHaveValue('相手を惑わす答え');
  await expect(partner.locator('body')).not.toContainText(mine[0]);
  await decide(partner).click();
  await expect(review(partner).nth(1)).toHaveText('相手を惑わす答え');
  const theirs = await review(partner).allInnerTexts();
  await quizAction(partner, 'submit');
  for (const page of [host, partner]) {
    const options = page.locator('.quiz-guess .quiz-option');
    await expect(options).toHaveCount(3);
    expect((await options.allInnerTexts()).sort()).toEqual((page === host ? theirs : mine).slice().sort());
    await expect(page.locator('.quiz-free, .quiz-guess small')).toHaveCount(0);
    await page.getByRole('button', { name: page === host ? theirs[1] : mine[0], exact: true }).click();
    await quizAction(page, 'guess');
  }
  await expect(host.locator('.quiz-scores strong')).toHaveText(['0点', '3点']);
  await quizAction(host, 'next');
  for (const page of [host, partner]) await expect(free(page)).toHaveValue('');
});

test('quiz bulk input accepts partial answers, keeping a typed miss and filling only a blank miss', async ({ browser }) => {
  const { host, partner } = await quizPair(browser);
  for (const page of [host, partner]) await skipGuide(page);
  await host.locator('[data-action="online-draw"]').click();
  for (const page of [host, partner]) await quizAction(page, 'ready');
  const options = host.locator('.quiz-option');
  await expect(options).toHaveCount(5);
  const [first, second] = await options.allInnerTexts();
  await quizAction(host, 'write');
  const bulk = host.locator('.quiz-custom');
  await expect(bulk.locator('button')).toBeDisabled();
  await bulk.getByLabel('はずれ').fill('自分で決めたはずれ');
  await bulk.getByRole('button', { name: '残りを選ぶ' }).click();
  await expect(host.locator('.quiz-truth strong')).toHaveText('自分で決めたはずれ');
  const spaced = Array.from(first).join(' ');
  await host.getByRole('textbox', { name: '本音を自分で書く' }).fill(spaced);
  await host.getByRole('button', { name: '決定' }).click();
  await expect(options).toHaveCount(4);
  expect(await options.allInnerTexts()).not.toContain(first);
  await options.first().click();
  await expect(host.locator('.quiz-edit strong')).toHaveText([spaced, second, '自分で決めたはずれ']);
  await expect(host.locator('.quiz-hint')).toHaveCount(0);

  await quizAction(partner, 'write');
  const form = partner.locator('.quiz-custom');
  await form.getByLabel('本音').fill('自分の本音');
  await form.getByLabel('おとり').fill('相手を惑わす答え');
  await form.getByRole('button', { name: 'はずれを自動で入れる' }).click();
  await expect(partner.locator('.quiz-hint')).toHaveText('「はずれ」は自動で入ります。');
  await expect(partner.locator('.quiz-edit strong')).toHaveText(['自分の本音', '相手を惑わす答え', /.+/]);
  await quizAction(partner, 'submit');
  await quizAction(host, 'submit');
  await expect(partner.locator('.quiz-guess')).toContainText('自分で決めたはずれ');
});

test('Live quiz opens on entry, hides answer sources, scores both roles and replays', async ({ browser }) => {
  test.setTimeout(90000);
  const { host, partner } = await quizPair(browser);
  await expect(host.locator('main h1')).toHaveText('ふたりクイズ');
  for (const page of [host, partner]) {
    await expect(guide(page)).toBeVisible();
    await expect(guide(page)).toContainText('遊び方　1 / 3');
    await skipGuide(page);
  }
  await host.getByRole('button', { name: '5問', exact: true }).click();
  await expect(partner.locator('.quiz-settings')).toContainText('全5問');
  await host.getByRole('button', { name: 'ふたりでクイズへ' }).click();
  for (const page of [host, partner]) {
    await expect(page.locator('.quiz-count')).toContainText('全5問');
    await expect(page.locator('.quiz-preview')).toBeVisible();
    await expect(page.locator('.report-button')).toHaveAttribute('data-report-id', /^quiz-\d+-\d+$/);
    await expect(page.locator('.report-button')).toHaveAttribute('data-report-part', 'main');
    await expect(guide(page)).toHaveCount(0);
    await expect(page.locator('.quiz-points')).toContainText('＋2点');
  }
  await quizAction(host, 'ready');
  await expect(host.locator('.quiz-wait')).toBeVisible();
  await quizAction(partner, 'ready');
  const rounds = [
    [0, 1, 3, 0, '正解＆おとり成功！'],
    [0, 0, 5, 2, 'ふたりとも正解！'],
    [2, 2, 5, 2, 'ふたりとも、まさかのはずれ！'],
    [1, 1, 6, 3, 'お互いのおとりに引っかかった！'],
    [0, 2, 8, 3, '相手の本音を見抜いた！'],
  ];
  for (const [i, [mine, theirs, hostPoints, guestPoints, title]] of rounds.entries()) {
    const choices = host.locator('.quiz-option');
    const other = partner.locator('.quiz-option');
    await expect(choices).toHaveCount(5);
    await expect(other).toHaveCount(5);
    expect(new Set([...await choices.allInnerTexts(), ...await other.allInnerTexts()]).size).toBe(10);
    const custom = ['私の答え<' + i + '>', '惑わす答え', '別の答え'];
    await quizAction(host, 'write');
    const fields = host.locator('.quiz-custom input');
    for (const [index, text] of custom.entries()) await fields.nth(index).fill(text);
    if (!i) {
      await fields.last().fill('惑 わす答え');
      await host.locator('.quiz-custom button').click();
      await expect(host.getByRole('alert')).toContainText('同じ答え');
      await fields.last().fill(custom[2]);
      await openGuide(host);
      await skipGuide(host);
      await quizAction(host, 'presets');
      await quizAction(host, 'write');
      await expect(fields.first()).toHaveValue(custom[0]);
      await expect(fields.last()).toHaveValue(custom[2]);
    }
    await other.first().click();
    await other.first().click();
    const rows = partner.locator('.quiz-edit');
    await expect(rows).toHaveCount(3);
    if (!i) {
      const original = await rows.locator('strong').allInnerTexts();
      await rows.last().click();
      await partner.getByRole('button', { name: /おとりと交換/ }).click();
      await expect(rows.locator('strong')).toHaveText([original[0], original[2], original[1]]);
      await rows.first().click();
      await quizAction(partner, 'cancel');
      await quizAction(partner, 'write');
      await partner.locator('.quiz-custom input').first().fill('入力途中');
    }
    await host.locator('.quiz-custom button').click();
    await expect(host.locator('.quiz-wait')).toBeVisible();
    await expect(partner.locator('body')).not.toContainText(custom[0]);
    if (!i) {
      await expect(partner.locator('.quiz-custom input').first()).toHaveValue('入力途中');
      await quizAction(partner, 'presets');
    }
    const presets = await rows.locator('strong').allInnerTexts();
    await quizAction(partner, 'submit');
    await expect(choices).toHaveCount(3);
    await expect(other).toHaveCount(3);
    const order = await other.allInnerTexts();
    expect([...order].sort()).toEqual([...custom].sort());
    expect((await choices.allInnerTexts()).sort()).toEqual([...presets].sort());
    if (!i) {
      await partner.reload();
      await expect(other).toHaveText(order);
      await expect(guide(partner)).toHaveCount(0);
      await expect(partner.locator('.quiz-guess')).not.toContainText('自分で書く');
      const heights = await other.evaluateAll(nodes => nodes.map(n => n.clientHeight));
      expect(new Set(heights).size).toBe(1);
    }
    await choices.nth((await choices.allInnerTexts()).indexOf(presets[mine])).click();
    await quizAction(host, 'guess');
    await expect(host.locator('.quiz-wait')).toBeVisible();
    await other.nth(order.indexOf(custom[theirs])).click();
    await expect(partner.locator('.quiz-option[aria-pressed=true]')).toHaveCount(1);
    await quizAction(partner, 'guess');
    await expect(host.locator('h1')).toHaveText(title);
    for (const page of [host, partner]) {
      const scores = page === host ? [hostPoints, guestPoints] : [guestPoints, hostPoints];
      await expect(page.locator('.quiz-scores li').first()).toContainText('あなた');
      await expect(page.locator('.quiz-scores strong')).toHaveText(scores.map(n => n + '点'));
      await expect(page.locator('.quiz-compare')).toContainText(custom[0]);
      await expect(page.locator('.quiz-talk')).toBeVisible();
      await expect(page.locator('.report-button')).toHaveAttribute('data-report-part', 'follow-up');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await quizAction(host, 'next');
  }
  await expect(partner.locator('h1')).toHaveText('かなとさんの勝ち！');
  await expect(host.locator('.quiz-scores li').first()).toContainText('正解 3回');
  await expect(host.locator('.quiz-scores li').first()).toContainText('おとり成功 2回');
  await expect(host.locator('details .quiz-compare')).toHaveCount(5);
  await host.locator('summary').click();
  await host.setViewportSize({ width: 844, height: 390 });
  await openGuide(host);
  await skipGuide(host);
  await expect(host.locator('details[open] .quiz-compare').first()).toBeVisible();
  await quizAction(host, 'again');
  for (const page of [host, partner]) {
    await expect(page.locator('[data-quiz="ready"]')).toBeVisible();
    await expect(guide(page)).toHaveCount(0);
    await quizAction(page, 'ready');
  }
  await expect(host.locator('.quiz-count')).toContainText('1 / 5');
  await host.locator('[data-action="online-finish"]').click();
  await host.locator('[data-action="online-confirm-finish"]').click();
  await expect(partner.locator('.couples-recap > li')).toHaveCount(5);
});

test('an interrupted finish retries on reconnect and preserves the same recap', async ({ browser }) => {
  let interrupted = false;
  const { host, partner } = await startLivePair(browser, {
    beforeCreate: page => page.routeWebSocket('**/ws/*', client => {
      const server = client.connectToServer();
      client.onMessage(message => {
        if (!interrupted && JSON.parse(message).type === 'end') {
          interrupted = true;
          return Promise.all([client.close({ code: 1001 }), server.close({ code: 1001 })]);
        }
        server.send(message);
      });
    }),
  });
  await submitLiteRound(host, partner);
  await host.locator('[data-action="online-finish"]').click();
  await host.locator('[data-action="online-confirm-finish"]').click();
  for (const page of [host, partner]) {
    await expect(page.locator('.couples-recap')).toContainText('わたしはこの意見に賛成の気持ち');
    await expect(page.getByText('1問、話しました。')).toBeVisible();
  }
  expect(interrupted).toBe(true);
});

test('opinion editing closes at partner submission, whitespace is ignored and skipping resets both drafts', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser);
  const thought = host.getByRole('textbox', { name: 'あなたの意見' });
  await thought.fill('お茶　');
  await host.locator('[data-action="online-submit-entry"]').click();
  const status = host.locator('.couples-writing-status');
  await expect(status).toContainText('送信済み');
  await expect(status).not.toContainText('変更あり');
  await thought.fill('コーヒー');
  await expect(status).toContainText('変更あり');
  await partner.locator('#couples-thought').fill('紅茶');
  await partner.locator('[data-action="online-submit-entry"]').click();
  await expect(host.locator('.online-own-note')).toContainText('お茶');
  await expect(host.locator('main')).not.toContainText('コーヒー');
  await host.getByRole('textbox', { name: '相手の考えの予想' }).fill('ミルク ');
  await host.locator('[data-action="online-submit-prediction"]').click();
  await expect(host.locator('.couples-prediction-status')).toContainText('送信済み');
  await expect(host.locator('.couples-prediction-status')).not.toContainText('変更あり');
  const skip = partner.getByRole('button', { name: 'この問いを飛ばす' });
  const warning = partner.getByRole('dialog', { name: 'この質問を飛ばしますか？' });
  await partner.locator('#couples-prediction').fill('レモン');
  await skip.click();
  await warning.getByRole('button', { name: '戻る' }).click();
  await expect(partner.locator('#couples-prediction')).toHaveValue('レモン');
  await expect(host.locator('.couples-prediction-status')).toContainText('送信済み');
  await skip.click();
  await warning.getByRole('button', { name: '飛ばす' }).click();
  for (const page of [host, partner]) await expect(page.locator('#couples-thought')).toHaveValue('');
});

test('a report stays on the original question when the other seat skips, without sharing either draft', async ({ browser }) => {
  const { host, partner } = await startLivePair(browser);
  const sent = [];
  await host.route('**/api/report-question', route => {
    const request = route.request();
    sent.push({ data: request.postDataJSON(), referrer: request.headers().referer, auth: request.headers().authorization });
    return route.fulfill({ json: { ok: true }, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  const questionId = await host.locator('#question-card').getAttribute('data-question-id');
  await host.locator('#couples-thought').fill('非公開の回答');
  await host.getByRole('button', { name: '問いを報告' }).click();
  const dialog = host.getByRole('dialog', { name: '問いを報告' });
  await dialog.getByLabel('不適切な表現').check();
  await dialog.getByRole('textbox').fill('確認をお願いします');
  await dialog.getByRole('checkbox').check();
  await expect(partner.locator('body')).not.toContainText(/非公開の回答|確認をお願いします/);
  await partner.getByRole('button', { name: 'この問いを飛ばす' }).click();
  await partner.getByRole('dialog').getByRole('button', { name: '飛ばす' }).click();
  await expect(host.locator('#couples-thought')).toHaveValue('');
  await expect(host.locator('#question-card')).not.toHaveAttribute('data-question-id', questionId);
  await dialog.getByRole('button', { name: '報告を送信' }).click();
  await expect(dialog.getByRole('status')).toContainText('報告を送信しました');
  expect(sent).toEqual([{ data: {
    series: 'couples', questionId, part: 'main', reason: 'inappropriate', note: '確認をお願いします', turnstileToken: '',
  }, referrer: undefined, auth: undefined }]);
});
