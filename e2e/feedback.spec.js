const { test, expect } = require('@playwright/test');

for (const series of ['couples','self-care']) {
  test('optional feedback after ' + series, async ({ page }) => {
    const sent = [];
    const headers = { 'Access-Control-Allow-Origin':'*' };
    await page.route('**/api/config', route => route.fulfill({headers,json:{turnstileEnabled:false}}));
    await page.route('**/api/feedback', route => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({headers,json:{ok:true}});
    });
    await page.goto('/' + series + '/' + (series === 'couples' ? '?from=ninja' : ''));
    if (series === 'couples') {
      await page.locator('[data-game=lite]').click();
      await page.locator('.choice-guide button').first().press('Enter');
      await page.getByRole('button', {name:/この端末/}).click();
    }
    await page.locator('[data-action=start]').click();
    await page.locator('[data-action=finish]').click();
    await page.locator('.action-confirm .primary-button').click();
    const open = page.locator('[data-feedback]');
    await open.click();
    const dialog = page.locator('.feedback');
    await dialog.getByText('楽しい',{exact:true}).click();
    await expect(dialog.locator('[type=submit]')).toBeDisabled();
    await dialog.getByRole('checkbox').check();
    await expect(dialog.locator('[type=submit]')).toBeEnabled();
    expect(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth)).toBe(true);
    await dialog.locator('[type=submit]').click();
    await expect(dialog.getByRole('status')).toContainText('ありがとう');
    await dialog.getByText('閉じる').click();
    await expect(open).toBeDisabled();
    expect(sent).toEqual([{id:expect.any(String),series,source:series==='couples'?'ninja':'other',rating:4,again:null,recommend:null,note:'',turnstileToken:''}]);
  });
}
