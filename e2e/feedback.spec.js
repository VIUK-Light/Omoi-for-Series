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
    const card = page.locator('.feedback-card');
    const skip = card.getByRole('button', {name:'スキップ'});
    await expect(card.locator('.feedback-optional')).toHaveText('任意');
    await expect(skip).toBeInViewport();
    await expect(card.locator('[data-feedback]')).toHaveCount(5);
    if (series === 'self-care') {
      await skip.click();
      await expect(card).toHaveCount(0);
      expect(sent).toEqual([]);
      await page.locator('.feedback-link').click();
    } else await card.getByText('楽しい',{exact:true}).click();
    const dialog = page.locator('.feedback');
    if (series === 'self-care') await dialog.getByText('楽しい',{exact:true}).click();
    await expect(dialog.locator('[name=rating][value="4"]')).toBeChecked();
    await expect(dialog.locator('[type=submit]')).toBeDisabled();
    const consent = dialog.getByRole('checkbox', { name: '送信に同意します', exact: true });
    await expect(consent).toHaveAccessibleDescription(series === 'couples' ? /リンク種別（忍者広告）/ : /リンク種別（その他）/);
    await consent.check();
    await expect(dialog.locator('[type=submit]')).toBeEnabled();
    expect(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth)).toBe(true);
    await dialog.locator('[type=submit]').click();
    await expect(dialog.getByRole('status')).toContainText('ありがとう');
    await dialog.getByText('閉じる').click();
    await expect(page.locator('.feedback-thanks')).toBeVisible();
    expect(sent).toEqual([{id:expect.any(String),series,source:series==='couples'?'ninja':'other',rating:4,again:null,recommend:null,note:'',turnstileToken:''}]);
  });
}

test('first result is expanded, later results sample once per game', async ({page}) => {
  for (const [roll, expanded] of [[0.9,true],[0.2,false],[0.19,true]]) {
    await page.goto('/self-care/');
    await page.locator('[data-action=start]').click();
    await page.locator('[data-action=finish]').click();
    await page.evaluate(value => { Math.random = () => value; }, roll);
    await page.locator('.action-confirm .primary-button').click();
    await expect(page.locator(expanded ? '.feedback-card' : '.feedback-link')).toBeVisible();
    if (expanded) await page.locator('[data-feedback-skip]').click();
    await expect(page.locator('.feedback-link')).toBeVisible();
  }
});
