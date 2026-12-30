const { finishSeriesGuideIfOpen } = require('./home-guide');
const { test, expect } = require('@playwright/test');
const { questions } = require('../shared/questions/adults.json');
const { questions: copies } = require('../shared/display-copy/adults.json');
const { LIVE_PROTOCOL } = require('../shared/live-spec.mjs');

const seatKey = 'omoi-for-adults:online:v1';
const action = (page, name) => page.locator(`[data-action="${name}"]`);
const answer = page => page.getByRole('textbox', { name: /あなたの答え|詳細（任意）/ });
const choices = page => page.getByRole('radio');
const draft = page => page.evaluate(() => sessionStorage.getItem('omoi-for-adults:draft:v1'));
const card = page => page.locator('#question-card');
const seat = page => page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), seatKey);

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

async function expectPrompt(page, id, field = 'text') {
  const heading = field === 'text' ? 'main-question' : 'follow-up-question';
  const variant = page.viewportSize().width <= 640 ? 'mobile' : 'desktop';
  await expect(card(page)).toHaveAttribute('data-question-id', id);
  await expect(card(page)).toHaveAttribute('aria-labelledby', heading);
  await expect(card(page)).not.toContainText('内容の話題');
  const { width, height } = await card(page).boundingBox();
  expect(width).toBeLessThanOrEqual(340);
  expect(height).toBeGreaterThanOrEqual(width * 88 / 63 - 1);
  await expect(page.locator('#' + heading)).toHaveJSProperty('textContent', copies[id][field][variant]);
}

for (const level of ['lite', 'deep']) {
  for (const style of ['normal', 'deep-dive']) {
    test(`One device uses the Adults display copy for ${level} / ${style}`, async ({ page }) => {
      await page.goto('/adults/');
      await action(page, 'choose-offline').click();
      const lite = page.locator('[data-intensity="lite"]');
      await expect(lite).toHaveText('Lite');
      await expect(lite).toHaveAttribute('title', '性の好みや誘い方');
      await page.locator(`[data-intensity="${level}"]`).click();
      await page.locator(`[data-style="${style}"]`).click();
      await action(page, 'start').click();
      if (level === 'deep') {
        await expect(page.locator('header .wordmark')).toHaveText('Omoi for Adults');
        await expect(page.locator('.deep-warning-card .card-series-name')).toHaveText('Adults');
        await action(page, 'confirm-deep').click();
      }
      const id = await card(page).getAttribute('data-question-id');
      expect(questions.find(q => q.id === id).intensity).toBe(level);
      await expectPrompt(page, id);
      await page.setViewportSize({ width: 1024, height: 768 });
      await expectPrompt(page, id);
      if (style === 'deep-dive') {
        await action(page, 'reveal').click();
        await expectPrompt(page, id, 'followUp');
        await page.setViewportSize({ width: 320, height: 650 });
        await expectPrompt(page, id, 'followUp');
      }
      await action(page, 'next').click();
      await expect(card(page)).not.toHaveAttribute('data-question-id', id);
    });
  }
}

async function create(host, { level = 'lite', style = 'normal' } = {}) {
  await host.goto('/adults/');
  await expect(host.getByRole('heading', { name: '大人向けの話題' })).toBeVisible();
  await action(host, 'choose-live').click();
  await expect(host.locator('.wordmark')).toHaveText('Omoi for Adults Live');
  await action(host, 'live-create').click();
  await expect(host.getByText('ふたりクイズ')).toHaveCount(0);
  await host.getByLabel('あなたの名前').fill('はる');
  await host.locator(`[data-intensity="${level}"]`).click();
  await host.locator(`[data-style="${style}"]`).click();
  await expect(host.getByLabel('あなたの名前')).toHaveValue('はる');
  await action(host, 'start-live-create').click();
  const code = await host.locator('.online-code').innerText();
  expect(code).toMatch(/^[A-Z2-9]{6}$/);
  await expect(host).toHaveURL(`/adults/?room=${code}`);
  await expect(card(host)).toHaveCount(0);
  return code;
}

async function join(guest, code, invite = false) {
  await guest.setViewportSize({ width: 320, height: 650 });
  await guest.emulateMedia({ colorScheme: 'dark' });
  if (invite) {
    await guest.goto(typeof invite === 'string' ? invite : `/adults/?room=${code}`);
    await expect(guest.getByLabel('ルームコード')).toHaveValue(code);
  } else {
    await guest.goto('/adults/');
    await action(guest, 'choose-live').click();
    await action(guest, 'live-join').click();
    await guest.getByLabel('ルームコード').fill(code.toLowerCase());
  }
  await guest.getByLabel('あなたの名前').fill('あき');
  const submit = action(guest, 'start-live-join');
  await expect(submit).toBeEnabled();
  await expect(submit).toBeInViewport({ ratio: 1 });
  const [joined] = await Promise.all([
    guest.waitForResponse(response => response.url().endsWith('/api/room/join') && response.request().method() === 'POST'),
    submit.click(),
  ]);
  expect(joined.ok()).toBeTruthy();
  await expect(action(guest, 'online-ready')).toBeEnabled();
  await expect(guest.locator('main')).toContainText('はるさんと話しますか？');
}

async function ready(a, b) {
  await action(a, 'online-ready').click();
  await expect(action(a, 'online-ready')).toHaveText('準備を取り消す');
  await expect(card(a)).toHaveCount(0);
  await expect(card(b)).toHaveCount(0);
  await action(b, 'online-ready').click();
  for (const page of [a, b]) await expect(answer(page)).toBeEditable();
  const id = await card(a).getAttribute('data-question-id');
  for (const page of [a, b]) await expectPrompt(page, id);
  return questions.find(q => q.id === id);
}

async function selectIfNeeded(page) {
  if (await choices(page).count()) await choices(page).first().check();
}

async function submit(page, text) {
  await selectIfNeeded(page);
  await answer(page).fill(text);
  await action(page, 'online-submit-entry').click();
}

async function finish(page, other) {
  await action(page, 'online-finish').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await action(page, 'online-finish').click();
  await action(page, 'online-confirm-finish').click();
  for (const p of [page, other]) {
    await expect(p.getByRole('heading', { name: 'おつかれさま' })).toBeVisible();
    await expect(p).toHaveURL('/adults/');
    expect(await seat(p)).toBeNull();
    await action(p, 'online-reset').click();
    await expect(action(p, 'choose-live')).toBeVisible();
  }
}

test('Deep invite shows the partner and topic settings, keeps answers hidden on reload and opens the same follow-up', async ({ page: host, context }) => {
  const guest = await context.newPage();
  const code = await create(host, { level: 'deep', style: 'deep-dive' });
  await host.evaluate(() => {
    history.replaceState(null, '', location.href + '&private=hidden#secret');
    Object.defineProperty(navigator, 'share', { value: async data => { window.invite = data; } });
  });
  await host.getByRole('button', { name: '招待リンクを共有' }).click();
  const invite = await host.evaluate(() => window.invite);
  expect(invite).toEqual({ title: 'Omoi for Adults', url: new URL(`/adults/?room=${code}`, host.url()).href });
  await join(guest, code, invite.url);
  await expect(guest.locator('main')).toContainText('ふたりの同意でパスできます');
  await expect(host.locator('main')).toContainText('Deep · 深掘り（追加の質問あり）');
  await host.evaluate(() => history.replaceState(null, '', window.invite.url));
  const q = await ready(host, guest);
  expect(q.intensity).toBe('deep');
  await submit(host, '非公開のメッセージ');
  await expect(guest.locator('.adults-status')).toContainText('相手は送信済み');
  const before = await seat(host);
  expect(JSON.stringify(before)).not.toContain('非公開');
  expect(host.url()).not.toContain(before.playerId);
  const guestSeat = await seat(guest);
  const url = `http://127.0.0.1:8790/api/room/view?roomId=${code}&liveProtocol=${LIVE_PROTOCOL}`;
  const response = await guest.request.get(url, { headers: { Authorization: `Bearer ${guestSeat.playerId}` } });
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['cache-control']).toContain('no-store');
  const payload = await response.text();
  for (const hidden of ['非公開', before.playerId, guestSeat.playerId]) expect(payload).not.toContain(hidden);
  expect((await guest.request.get(url + '&playerId=p1')).ok()).toBeFalsy();
  await host.reload();
  await expect(answer(host)).toHaveValue('非公開のメッセージ');
  expect(await seat(host)).toEqual(before);
  await submit(guest, '一緒に話したい');
  for (const page of [host, guest]) {
    await expect(page.locator('.couples-entry-text')).toHaveText(['非公開のメッセージ', '一緒に話したい']);
    await expect(action(page, 'online-next')).toHaveText('深掘りへ');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize().width);
  }
  await action(guest, 'online-next').click();
  await expect(action(guest, 'online-next')).toHaveText('準備を取り消す');
  await expect(host.locator('.couples-compare')).toBeVisible();
  await action(host, 'online-next').click();
  for (const page of [host, guest]) {
    await expectPrompt(page, q.id, 'followUp');
    await expect(page.locator('.question-card-back')).toHaveAttribute('aria-hidden', 'false');
    await expect(answer(page)).toHaveValue('');
  }
  await submit(guest, '途中で終えても消す');
  await expect(host.locator('.adults-status')).toContainText('相手は送信済み');
  await finish(host, guest);
  const ended = await guest.request.get(url, { headers: { Authorization: `Bearer ${guestSeat.playerId}` } });
  expect(await ended.text()).not.toMatch(/途中で終えても消す|非公開のメッセージ/);
});

test('Lite preserves an active draft, supports withdrawal and pass, and advances once without a follow-up', async ({ page: host, context }) => {
  const guest = await context.newPage();
  const code = await create(host);
  await join(guest, code);
  await expect(host.locator('main')).toContainText('Lite · 通常（追加の質問なし）');
  const q = await ready(host, guest);
  expect(q.intensity).toBe('lite');
  await selectIfNeeded(guest);
  await answer(guest).fill('書きかけ');
  await answer(guest).evaluate(el => { el.dataset.composing = 'true'; });
  await submit(host, '取り消す文章');
  await expect(guest.locator('.adults-status')).toContainText('相手は送信済み');
  await expect(answer(guest)).toHaveAttribute('data-composing', 'true');
  await expect(answer(guest)).toHaveValue('書きかけ');
  await action(host, 'online-withdraw').click();
  await expect(answer(host)).toBeEditable();
  await expect(guest.locator('.adults-status')).not.toContainText('相手は送信済み');
  await submit(host, '再送信');
  await expect(guest.locator('.adults-status')).toContainText('相手は送信済み');
  await action(guest, 'online-pass').click();
  const request = host.getByRole('dialog', { name: 'この質問をパスしますか？' });
  await expect(request).toContainText('あきさん');
  await expect(action(guest, 'online-pass')).toHaveText('パスを取り消す');
  await expect(action(guest, 'online-submit-entry')).toBeDisabled();
  await expect(card(host)).toHaveAttribute('data-question-id', q.id);
  await action(guest, 'online-pass').click();
  await expect(request).toBeHidden();
  await expect(answer(host)).toHaveValue('再送信');
  await expect(answer(guest)).toHaveValue('書きかけ');
  await action(guest, 'online-pass').click();
  await action(host, 'online-cancel-pass').click();
  await expect(action(guest, 'online-submit-entry')).toBeEnabled();
  await expect(answer(guest)).toHaveAttribute('data-composing', 'true');
  await expect(answer(guest)).toHaveValue('書きかけ');
  await action(host, 'online-pass').click();
  await expect(action(guest, 'online-accept-pass')).toBeVisible();
  await host.reload();
  await expect(action(host, 'online-pass')).toHaveText('パスを取り消す');
  await expect(answer(host)).toHaveValue('再送信');
  await expect(answer(guest)).toHaveValue('書きかけ');
  await action(guest, 'online-accept-pass').click();
  await expect.poll(() => draft(guest)).toBeNull();
  for (const page of [host, guest]) {
    await expect(card(page)).not.toHaveAttribute('data-question-id', q.id);
    await expect(answer(page)).toHaveValue('');
    await expect(page.locator('.progress')).toHaveText('質問 2');
  }
  await submit(guest, '<b>そのまま</b>');
  await submit(host, '一緒に出かけたい');
  await expect(host.locator('.couples-entry-text').last()).toHaveText('<b>そのまま</b>');
  await expect(host.locator('.couples-entry-text b')).toHaveCount(0);
  for (const page of [host, guest]) {
    await expect(action(page, 'online-next')).toHaveText('次の質問へ');
    await action(page, 'online-next').click();
  }
  for (const page of [host, guest]) await expect(page.locator('.progress')).toHaveText('質問 3');
  await finish(guest, host);
});

for (const [level, style] of [['lite', 'deep-dive'], ['deep', 'normal']]) {
  test(`Adults Live shares the same card on desktop and mobile for ${level} / ${style}`, async ({ page: host, context }) => {
    await host.setViewportSize({ width: 1024, height: 768 });
    const guest = await context.newPage();
    await join(guest, await create(host, { level, style }), true);
    const q = await ready(host, guest);
    expect(q.intensity).toBe(level);
    await expect(guest.locator('header .wordmark')).toHaveText('Omoi for Adults Live');
    await expect(guest.locator('#question-card .card-series-name')).toHaveText(['Adults', 'Adults']);
    await submit(host, '自分の答え');
    await submit(guest, '相手の答え');
    for (const page of [host, guest]) await action(page, 'online-next').click();
    for (const page of [host, guest]) {
      await expect(answer(page)).toBeEditable();
      if (style === 'deep-dive') await expectPrompt(page, q.id, 'followUp');
      else await expect(card(page)).not.toHaveAttribute('data-question-id', q.id);
    }
    await finish(host, guest);
  });
}

test('A binary answer survives reload before and after submission, with details optional', async ({ page: host, context }) => {
  const guest = await context.newPage();
  await join(guest, await create(host, { style: 'deep-dive' }), true);
  await ready(host, guest);
  // A Lite room has both binary and written cards. Get the first binary
  // through the same two-person pass as a real pair.
  while (!(await choices(host).count())) {
    const id = await card(host).getAttribute('data-question-id');
    await answer(host).fill('自由記入の下書き');
    await host.reload();
    await expect(answer(host)).toHaveValue('自由記入の下書き');
    await action(host, 'online-pass').click();
    await action(guest, 'online-accept-pass').click();
    await expect(card(host)).not.toHaveAttribute('data-question-id', id);
    await expect(card(guest)).not.toHaveAttribute('data-question-id', id);
  }
  const id = await card(host).getAttribute('data-question-id');
  const option = await choices(host).last().inputValue();
  const send = action(host, 'online-submit-entry');
  await expect(choices(host)).toHaveCount(2);
  await answer(host).fill('詳細は相手にまだ見えない');
  await expect(send).toBeDisabled();
  await choices(host).first().check();
  await choices(host).last().check();
  await expect(choices(host).first()).not.toBeChecked();
  await host.reload();
  await expect(card(host)).toHaveAttribute('data-question-id', id);
  await expect(choices(host).last()).toBeChecked();
  await expect(answer(host)).toHaveValue('詳細は相手にまだ見えない');
  await expect(send).toBeEnabled();
  await send.click();
  await expect(action(host, 'online-withdraw')).toBeVisible();
  expect(await draft(host)).toBeNull();
  await expect(choices(guest).last()).not.toBeChecked();
  await expect(guest.locator('main')).not.toContainText('詳細は相手にまだ見えない');
  await action(host, 'online-withdraw').click();
  await expect(answer(host)).toBeEditable();
  await host.reload();
  await expect(choices(host).last()).toBeChecked();
  await expect(answer(host)).toHaveValue('詳細は相手にまだ見えない');
  await answer(host).fill('');
  await send.click();
  await expect(action(host, 'online-withdraw')).toBeVisible();
  await host.reload();
  await expect(action(host, 'online-withdraw')).toBeVisible();
  await expect(choices(host).last()).toBeChecked();
  await expect(choices(host).first()).toBeDisabled();
  await submit(guest, 'ひとこと');
  for (const page of [host, guest]) {
    await expect(page.locator('.adults-choice-answer').first()).toHaveText(option);
    await expect(page.locator('.couples-entry-text')).toHaveText(['ひとこと']);
    await action(page, 'online-next').click();
  }
  await expectPrompt(host, id, 'followUp');
  await expect(answer(host)).toHaveValue('');
  await expect(host.locator('input:checked')).toHaveCount(0);
  await answer(host).fill('深掘りの下書き');
  await host.reload();
  await expectPrompt(host, id, 'followUp');
  await expect(answer(host)).toHaveValue('深掘りの下書き');
  await finish(host, guest);
  expect(await draft(host)).toBeNull();
});

test('Adults seats stay separate from Couples, stale invitations and ordinary navigation', async ({ page, context }) => {
  const code = await create(page);
  const partner = await context.newPage();
  await partner.goto(`/couples/?room=${code}`);
  await partner.getByLabel('あなたの名前').fill('別の人');
  await action(partner, 'start-live-join').click();
  await expect(partner.getByRole('alert')).toContainText('別のシリーズ');
  await expect(page.locator('.online-code')).toHaveText(code);
  await join(partner, code, true);
  await page.goto('/adults/');
  await expect(action(page, 'choose-offline')).toBeVisible();
  await page.reload();
  await expect(action(page, 'choose-offline')).toBeVisible();
  await page.goto('/adults/?room=ZZZZ99');
  await page.reload();
  await expect(page.getByLabel('ルームコード')).toHaveValue('ZZZZ99');
  await action(page, 'back-to-live-action').click();
  await expect(page).toHaveURL('/adults/');
  await action(partner, 'online-finish').click();
  await action(partner, 'online-confirm-finish').click();
  await expect(action(partner, 'online-reset')).toBeVisible();
});

test('Reconnect keeps a draft and retries a finish interrupted before delivery', async ({ page: host, context }) => {
  const guest = await context.newPage();
  let connection;
  let interruptFinish = true;
  await guest.routeWebSocket(/\/ws\//, client => {
    const server = client.connectToServer();
    const interrupt = () => Promise.all([client.close({ code: 1001 }), server.close({ code: 1001 })]);
    connection = { interrupt };
    client.onMessage(message => {
      if (interruptFinish && JSON.parse(message).type === 'end') {
        interruptFinish = false;
        return interrupt();
      }
      server.send(message);
    });
  });
  await join(guest, await create(host), true);
  await ready(guest, host);
  await selectIfNeeded(guest);
  await answer(guest).fill('消えない下書き');
  const original = connection;
  await original.interrupt();
  await expect.poll(() => connection !== original).toBe(true);
  await expect(host.locator('.adults-status')).not.toContainText('再接続');
  await expect(answer(guest)).toHaveValue('消えない下書き');
  await expect(action(guest, 'online-submit-entry')).toBeEnabled();
  await finish(guest, host);
  expect(interruptFinish).toBe(false);
});

// Exercise the real hostname checks without contacting the published site.
async function serveStaticSite(page, origin) {
  await page.route('https://**/*', route => route.abort());
  await page.route(origin + '/**', route => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: require('node:path').join(__dirname, '..', pathname, pathname.endsWith('/') ? 'index.html' : '') });
  });
}

test('The official Adults page offers Omoi Live and opens invitations using the official Worker', async ({ page }) => {
  const origin = 'https://omoi-for.viuk-light.org';
  await serveStaticSite(page, origin);
  await page.route('https://omoi-for-us-online.omoi-live.workers.dev/api/config', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': origin },
    json: { liveProtocol: LIVE_PROTOCOL, turnstileEnabled: false },
  }));
  await page.goto(origin + '/adults/');
  await expect(action(page, 'choose-offline')).toBeVisible();
  await finishSeriesGuideIfOpen(page);
  await page.getByRole('button', { name: /Omoi Live/ }).click();
  await expect(page.getByRole('heading', { name: 'Omoi Live' })).toBeVisible();
  await action(page, 'live-create').click();
  await expect(action(page, 'start-live-create')).toBeEnabled();
  await page.goto(origin + '/adults/?room=AB23CD&api=https://other.example');
  await expect(page.getByLabel('ルームコード')).toHaveValue('AB23CD');
  await expect(action(page, 'start-live-join')).toBeEnabled();
});

test('An unrelated static host keeps Adults offline, including the Deep warning', async ({ page }) => {
  await serveStaticSite(page, 'https://adults.example');
  await page.goto('https://adults.example/adults/?room=AB23CD');
  await expect(action(page, 'start')).toBeEnabled();
  await expect(action(page, 'choose-live')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'シリーズ選択へ戻る' })).toBeVisible();
  await finishSeriesGuideIfOpen(page);
  await page.locator('[data-intensity="deep"]').click();
  await action(page, 'start').click();
  await expect(page.locator('.deep-warning-card')).toBeVisible();
  await action(page, 'cancel-deep').click();
  await expect(action(page, 'start')).toBeVisible();
});
