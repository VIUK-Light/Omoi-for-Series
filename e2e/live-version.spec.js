const { test, expect } = require('@playwright/test');
const { LIVE_PROTOCOL } = require('../shared/live-spec.mjs');

const action = (page, name) => page.locator(`button[data-action="${name}"]`);
const update = page => page.getByText(/ページを再読み込みしてから参加してください/);

async function open(page, kind = 'create') {
  await page.goto('/us/');
  await action(page, 'choose-live').click();
  await action(page, 'live-' + kind).click();
  await page.getByPlaceholder('あなたの名前').fill('テスト');
  await expect(action(page, kind + '-room')).toBeEnabled();
}

test('a form opened before a version switch verifies config again before reserving a seat', async ({ page }) => {
  await open(page);
  let creates = 0;
  await page.route('**/api/room/create', route => {
    creates++;
    return route.abort();
  });
  await page.route('**/api/config', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: { liveProtocol: LIVE_PROTOCOL - 2, turnstileEnabled: false },
  }));
  await action(page, 'create-room').click();
  await expect(update(page)).toBeVisible();
  expect(creates).toBe(0);
});

test('the actual Worker refuses a stale create or join without reserving either seat', async ({ page: guest, context }) => {
  await open(guest);
  await guest.route('**/api/room/create', route => {
    const { liveProtocol, ...body } = route.request().postDataJSON();
    expect(liveProtocol).toBe(LIVE_PROTOCOL);
    return route.continue({ postData: JSON.stringify(body) });
  });
  const [rejected] = await Promise.all([
    guest.waitForResponse(r => r.url().endsWith('/api/room/create') && r.request().method() === 'POST'),
    action(guest, 'create-room').click(),
  ]);
  expect(rejected.status()).toBe(409);
  expect((await rejected.json()).code).toBe('live_protocol_mismatch');
  await expect(update(guest)).toBeVisible();
  const host = await context.newPage();
  await open(host);
  await action(host, 'create-room').click();
  const code = await host.locator('.online-code').innerText();
  const invite = '/us/?room=' + code;
  await guest.goto(invite);
  await guest.getByPlaceholder('あなたの名前').fill('テストB');
  await guest.route('**/api/room/join', route =>
    route.continue({ postData: JSON.stringify({ ...route.request().postDataJSON(), liveProtocol: LIVE_PROTOCOL - 2 }) }));
  const [joinRejected] = await Promise.all([
    guest.waitForResponse(r => r.url().endsWith('/api/room/join') && r.request().method() === 'POST'),
    action(guest, 'join-room').click(),
  ]);
  expect(joinRejected.status()).toBe(409);
  await expect(update(guest)).toBeVisible();
  await expect(host.locator('.online-players li')).toHaveCount(1);
  await guest.unroute('**/api/room/join');
  await guest.reload();
  await guest.getByPlaceholder('あなたの名前').fill('テストB');
  await action(guest, 'join-room').click();
  await expect(host.locator('.online-players li')).toHaveCount(2);
});

test('a rollback between config and create cannot open a socket with an old reply', async ({ page }) => {
  await open(page);
  const sockets = [];
  page.on('websocket', ws => sockets.push(ws.url()));
  await page.route('**/api/room/create', route => route.fulfill({
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: { roomId: 'ABC234', playerId: 'old-seat', seatToken: 'old-token' },
  }));
  await action(page, 'create-room').click();
  await expect(update(page)).toBeVisible();
  expect(sockets).toEqual([]);
});

test('a saved seat in an older room returns to the entry UI with an explicit notice after reload', async ({ page }) => {
  await open(page);
  await action(page, 'create-room').click();
  await expect(page.locator('.online-code')).toBeVisible();
  await page.route('**/api/room/view?**', route => route.fulfill({
    status: 409, headers: { 'Access-Control-Allow-Origin': '*' },
    json: { code: 'live_protocol_mismatch', error: 'このルームは前の版で作られたため続けられません。新しいルームを作ってください。' },
  }));
  await page.reload();
  await expect(page.getByText(/前の版で作られたため続けられません/)).toBeVisible();
  await expect(action(page, 'live-create')).toBeVisible();
  await expect(page.locator('.online-code')).toHaveCount(0);
});
