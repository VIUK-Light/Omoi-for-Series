const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 320, height: 650 }, reducedMotion: 'reduce' });

for (const series of ['couples', 'us', 'online']) {
  test(`${series}: a shared link opens the same room without the host's other URL parameters`, async ({ page: host, context }) => {
    await host.goto(`/${series}/?personal=hidden#private`);
    if (series !== 'online') await host.getByRole('button', { name: series === 'us' ? /Omoi Live/ : /各自の端末/ }).click();
    await host.getByRole('button', { name: /部屋を作る/ }).click();
    await host.getByPlaceholder('あなたの名前').fill('はな');
    await host.getByRole('button', { name: '部屋を作る' }).click();
    const code = await host.locator('.online-code').innerText();
    if (series !== 'couples') {
      await host.locator('[data-action="choose-game"][data-category="solo"]').click();
      await expect(host.getByRole('heading', { name: 'ひとりじめ' })).toBeVisible();
    }
    const button = host.getByRole('button', { name: '招待リンクを共有' });
    const input = host.getByRole('textbox', { name: '招待リンク' });
    await host.evaluate(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: async () => {
        throw new DOMException('Cancelled', 'AbortError');
      } });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async url => { window.copied = url; },
      } });
    });
    await button.click();
    expect(await host.evaluate(() => window.copied)).toBeUndefined();
    await expect(input).toBeHidden();

    await host.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
    await button.click();
    await expect(host.getByText('招待リンクをコピーしました')).toBeVisible();
    const url = await host.evaluate(() => window.copied);
    expect(url).toBe(new URL(`/${series}/?room=${code}`, host.url()).href);

    // A phone on plain HTTP may have neither browser API.
    await host.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await button.click();
    await expect(input).toHaveValue(url);
    expect(await input.evaluate(el => el.selectionEnd - el.selectionStart)).toBe(url.length);
    expect(await host.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    const guest = await context.newPage();
    await guest.goto(url);
    await expect(guest.locator('input[id$="online-code"]')).toHaveValue(code);
    await guest.getByPlaceholder('あなたの名前').fill('そら');
    await guest.getByRole('button', { name: '合流する' }).click();
    await expect(guest.locator('.online-code')).toHaveText(code);
    await expect(host.getByText('そら', { exact: true })).toBeVisible();
    if (series === 'couples') await expect(button).toHaveCount(0);
    else await expect(guest.getByRole('heading', { name: 'ひとりじめ' })).toBeVisible();
  });
}
