const { test, expect } = require('@playwright/test');
const { LIVE_PROTOCOL } = require('../shared/live-spec.mjs');

test.use({ viewport: { width: 320, height: 650 }, reducedMotion: 'reduce' });

async function openRoomForm(page, series) {
  if (series === 'couples') {
    await page.getByRole('button', { name: /恋の相談室/ }).click();
    await page.locator('.choice-guide button').press('Enter');
    await page.getByRole('button', { name: /Omoi Live/ }).click();
    return;
  }
  if (series !== 'online') await page.getByRole('button', { name: /Omoi Live/ }).click();
  await page.getByRole('button', { name: /部屋を作る/ }).click();
}

for (const series of ['couples', 'us', 'online']) {
  test(`${series}: a shared link opens the same room without the host's other URL parameters`, async ({ page: host, context }) => {
    // The Playwright Worker runs locally. Simulate only the external widget,
    // never the room API, so both creator and guest use the real room state.
    const requests = [];
    context.on('request', request => {
      if (request.method() !== 'POST') return;
      const path = new URL(request.url()).pathname;
      if (path.startsWith('/api/room/')) requests.push([path, request.postDataJSON().turnstileToken]);
    });
    await context.route('**/api/config', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), turnstileEnabled: true } });
    });
    await context.addInitScript(() => {
      window.turnstile = {
        render(element, { callback, action }) { callback('widget-' + action); return action; },
        reset() {},
      };
    });
    await host.goto(`/${series}/?personal=hidden#private`);
    await openRoomForm(host, series);
    await host.getByPlaceholder('あなたの名前').fill('はな');
    const created = host.waitForResponse(r => r.url().endsWith('/api/room/create') && r.request().method() === 'POST');
    await host.getByRole('button', { name: '部屋を作る' }).click();
    expect((await created).status()).toBe(200);
    await expect(host.locator('.online-code')).toHaveText(/^[A-Z2-9]{6}$/);
    expect(requests).toEqual([['/api/room/create', 'widget-create-room']]);
    const code = await host.locator('.online-code').innerText();
    if (series !== 'couples') {
      await host.locator('[data-action="choose-game"][data-category="solo"]').click();
      await expect(host.getByRole('heading', { name: 'ひとりじめ' })).toBeVisible();
    }
    const button = host.getByRole('button', { name: '招待リンクを共有' });
    const input = host.getByRole('textbox', { name: '招待リンク' });
    await host.evaluate(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { window.shared = data; } });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async url => { window.copied = url; },
      } });
    });
    const expected = new URL(`/${series}/invite/?room=${code}`, host.url()).href;
    await button.click();
    expect(await host.evaluate(() => window.shared)).toEqual({
      title: `Omoi for ${series === 'couples' ? 'Couples' : 'Us'}｜ルームへの招待`, url: expected,
    });
    await host.evaluate(() => Object.defineProperty(navigator, 'share', { value: async () => {
      throw new DOMException('Cancelled', 'AbortError');
    } }));
    await button.click();
    expect(await host.evaluate(() => window.copied)).toBeUndefined();
    await expect(input).toBeHidden();

    await host.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
    await button.click();
    await expect(host.getByText('招待リンクをコピーしました')).toBeVisible();
    const url = await host.evaluate(() => window.copied);
    expect(url).toBe(expected);

    if (series === 'couples') {
      await host.getByRole('button', { name: 'ルームコードをコピー' }).click();
      await expect(host.getByText('ルームコードをコピーしました')).toBeVisible();
      expect(await host.evaluate(() => window.copied)).toBe(code);
    }

    // A phone on plain HTTP may have neither browser API.
    await host.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    if (series === 'couples') {
      await host.getByRole('button', { name: 'ルームコードをコピー' }).click();
      expect(await host.evaluate(() => getSelection().toString())).toBe(code);
    }
    await button.click();
    await expect(input).toHaveValue(url);
    expect(await input.evaluate(el => el.selectionEnd - el.selectionStart)).toBe(url.length);
    expect(await host.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    const guest = await context.newPage();
    await guest.goto(url);
    await expect(guest).toHaveURL(`/${series}/?room=${code}`);
    await expect(guest.locator('input[id$="online-code"]')).toHaveValue(code);
    await guest.getByPlaceholder('あなたの名前').fill('そら');
    await guest.getByRole('button', { name: '合流する' }).click();
    await expect(guest.locator('.online-code')).toHaveText(code);
    await expect(host.getByText('そら', { exact: true })).toBeVisible();
    expect(requests).toEqual([['/api/room/create', 'widget-create-room'], ['/api/room/join', 'widget-join-room']]);
    if (series === 'couples') {
      await expect(button).toHaveCount(0);
      const guide = guest.getByRole('dialog', { name: '恋の相談室' });
      await expect(guide).toContainText('相手の答えを予想');
      await guide.getByRole('button', { name: '次へ' }).click();
      await guest.reload();
      await expect(guest.getByRole('button', { name: 'この設定で遊ぶ' })).toBeVisible();
      await expect(guide).toHaveCount(0);
    } else {
      await expect(guest.getByRole('heading', { name: 'ひとりじめ' })).toBeVisible();
      await host.locator('[data-action="sync-start"]').click();
      await expect(guest.getByRole('dialog', { name: '遊び方' })).toContainText('ひとつだけ選ぼう');
    }
  });
}

test('invite URLs keep the series directory even without a trailing slash', async ({ page }) => {
  await page.goto('/');
  const links = await page.evaluate(async () => {
    const { mountRoomInvite } = await import('/shared/room-invite.mjs');
    function link(entry, path) {
      history.replaceState(null, '', entry + '?private=yes#hidden');
      const container = document.createElement('div');
      container.innerHTML = '<div data-room-invite></div>';
      mountRoomInvite(container, 'AB23CD', { path });
      return container.querySelector('input').value;
    }
    return [
      link('/couples', 'invite/'),
      link('/nested/us/index.html', 'invite/'),
      link('/nested/online/', 'invite/'),
      link('/adults'),
    ];
  });
  const expected = ['/couples/invite/', '/nested/us/invite/', '/nested/online/invite/', '/adults'];
  expect(links).toEqual(expected.map(path => new URL(path + '?room=AB23CD', page.url()).href));
});

test('an invite forwards only a valid room code to its own series', async ({ page }) => {
  await page.goto('/us/invite/?room=ab23cd&api=untrusted#private');
  await expect(page).toHaveURL('/us/?room=AB23CD');
  await expect(page.locator('input[id$="online-code"]')).toHaveValue('AB23CD');
  await page.goto('/couples/invite/?room=bad');
  await expect(page.getByRole('link', { name: 'Omoi for Couples' })).toHaveAttribute('href', '../');
  await expect(page).toHaveURL('/couples/invite/?room=bad');
});

for (const series of ['couples', 'adults', 'us']) {
  test(series + ': retry verification after a failed widget load without losing the name or submitting an expired token', async ({ page }) => {
    await page.route('**/api/config', route => route.fulfill({
      json: { liveProtocol: LIVE_PROTOCOL, turnstileEnabled: true, turnstileSiteKey: 'test' },
    }));
    let scripts = 0;
    await page.route('https://challenges.cloudflare.com/turnstile/**', route => {
      if (++scripts === 1) return route.abort();
      return route.fulfill({ contentType: 'application/javascript', body: `
        window.turnstile = { render(el, options) {
          window.widget = options;
          options.callback('verified');
          return 1;
        } };
      ` });
    });
    await page.goto('/' + series + '/');
    await openRoomForm(page, series);
    const submit = page.getByRole('button', { name: '部屋を作る' });
    const retry = page.getByRole('button', { name: 'もう一度試す' });
    const name = page.getByPlaceholder('あなたの名前');
    await expect(retry).toBeVisible();
    await expect(submit).toBeDisabled();
    await name.fill('はな');
    await retry.click();
    await expect(submit).toBeEnabled();
    expect(scripts).toBe(2);
    await page.evaluate(() => {
      window.widget['expired-callback']();
      window.widget.callback('stale');
    });
    await expect(submit).toBeDisabled();
    await retry.click();
    await expect(submit).toBeEnabled();
    await expect(name).toHaveValue('はな');
  });
}

for (const series of ['couples', 'adults', 'us']) {
  test(series + ': an older Worker blocks room creation until the configuration is compatible', async ({ page }) => {
    let compatible = false;
    await page.route('**/api/config', route => route.fulfill({
      json: { turnstileEnabled: false, ...(compatible ? { liveProtocol: LIVE_PROTOCOL } : {}) },
    }));
    await page.goto('/' + series + '/');
    await openRoomForm(page, series);
    const submit = page.getByRole('button', { name: '部屋を作る' });
    const name = page.getByPlaceholder('あなたの名前');
    await expect(page.getByRole('alert')).toContainText('Omoi Liveを更新中です');
    await expect(submit).toBeDisabled();
    await name.fill('はな');
    compatible = true;
    await page.getByRole('button', { name: 'もう一度試す' }).click();
    await expect(submit).toBeEnabled();
    await expect(name).toHaveValue('はな');
  });
}

for (const series of ['couples', 'adults', 'us']) {
  test(series + ': cancelling a slow create returns to the same name', async ({ page }) => {
    await page.route('**/api/room/create', () => {});
    await page.goto('/' + series + '/');
    await openRoomForm(page, series);
    await page.getByLabel('あなたの名前').fill('ゆう');
    await page.getByRole('button', { name: '部屋を作る' }).click();
    await page.getByRole('button', { name: 'キャンセル' }).click();
    await expect(page.getByLabel('あなたの名前')).toHaveValue('ゆう');
    await expect(page.getByRole('button', { name: '部屋を作る' })).toBeEnabled();
  });
}
