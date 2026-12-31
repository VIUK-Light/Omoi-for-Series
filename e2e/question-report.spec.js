const { test, expect } = require('@playwright/test');
const { skipGuide } = require('./us-guide');

test.use({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });

const report = page => page.getByRole('button', { name: '問いを報告' });
const action = (page, name) => page.locator(`[data-action="${name}"]`);
const cors = { 'Access-Control-Allow-Origin': '*' };

test('reporting a follow-up requires consent and retries with the same note and a new token', async ({ page }) => {
  const sent = [];
  await page.route('**/api/config', route => route.fulfill({
    headers: cors, json: { turnstileEnabled: true, turnstileSiteKey: 'test' },
  }));
  await page.addInitScript(() => {
    window.turnstile = {
      render(slot, options) {
        if (options.action !== 'report-question' || options.size !== 'compact') throw new Error('wrong widget');
        this.ready = options.callback;
        this.ready('first');
        return 'report';
      },
      reset() { this.ready('second'); },
      remove() { this.ready = null; },
    };
  });
  await page.route('**/api/report-question', route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ headers: cors, status: sent.length === 1 ? 503 : 200, json: { ok: sent.length > 1 } });
  });
  await page.goto('/self-care/');
  await expect(report(page)).toHaveCount(0);
  await action(page, 'start').click();
  const questionId = await page.locator('#question-card').getAttribute('data-question-id');
  await action(page, 'reveal').click();
  await report(page).click();
  const dialog = page.getByRole('dialog', { name: '問いを報告' });
  const follow = await page.locator('#follow-up-question').textContent();
  await expect(dialog.locator('.report-excerpt')).toHaveText(follow.replaceAll('\n', ''));
  const submit = dialog.getByRole('button', { name: '報告を送信' });
  await dialog.getByLabel('誤字・脱字').check();
  await dialog.getByRole('textbox').fill('補足です');
  await expect(submit).toBeDisabled();
  await dialog.getByRole('checkbox').check();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await submit.click();
  await expect(dialog.getByRole('status')).toContainText('送信に失敗');
  await expect(submit).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByRole('textbox')).toHaveValue('補足です');
  await submit.click();
  await expect(dialog.getByRole('status')).toContainText('報告を送信しました');
  await expect(submit).toBeHidden();
  expect(sent).toEqual(['first', 'second'].map(turnstileToken => ({
    series: 'self-care', questionId, part: 'follow-up', reason: 'typo', note: '補足です', turnstileToken,
  })));
  await page.keyboard.press('Escape');
  await expect(report(page)).toBeFocused();
  await expect(page.locator('#question-card')).toHaveAttribute('aria-labelledby', 'follow-up-question');
  await report(page).click();
  await expect(dialog.getByRole('textbox')).toHaveValue('');
  await expect(dialog.getByRole('checkbox')).not.toBeChecked();
});

test('a failed check stays closed to submission and can be retried or dismissed without advancing', async ({ page }) => {
  await page.goto('/adults/');
  await action(page, 'choose-offline').click();
  await action(page, 'start').click();
  const question = await page.locator('#main-question').textContent();
  await page.route('**/api/config', route => route.abort(), { times: 1 });
  await report(page).click();
  const dialog = page.locator('.question-report');
  await expect(dialog.getByRole('status')).toContainText('確認ができません');
  await dialog.getByLabel('その他').check();
  await dialog.getByRole('checkbox').check();
  const submit = dialog.getByRole('button', { name: '報告を送信' });
  await expect(submit).toBeDisabled();
  await dialog.getByText('確認をやり直す').click();
  await expect(submit).toBeEnabled();
  await dialog.getByText('閉じる').click();
  await expect(page.locator('#main-question')).toHaveText(question);
});

test('Couples distinguishes the letter, common opening and numbered prompts', async ({ page }) => {
  await page.goto('/couples/');
  await page.locator('[data-game="deep"]').click();
  await page.locator('.choice-guide button').press('Enter');
  await action(page, 'choose-offline').click();
  await action(page, 'start').click();
  await expect(report(page)).toHaveAttribute('data-report-part', 'main');
  await action(page, 'reveal').click();
  await expect(report(page)).toHaveAttribute('data-report-part', 'follow-up');
  await action(page, 'advance-discussion').click();
  await expect(report(page)).toHaveAttribute('data-report-part', 'extra-1');
  await action(page, 'revisit').click();
  await expect(report(page)).toHaveAttribute('data-report-part', 'main');
});

test('Us leaves the private handoff blank and distinguishes the extra condition from the answer', async ({ page }) => {
  await page.goto('/us/?deck=everyone');
  await action(page, 'choose-offline').click();
  await page.locator('[data-action="choose-game"][data-category="predict"]').click();
  await page.locator('[data-deck="everyone"]').click();
  await page.locator('[data-people="2"]').click();
  await page.locator('[data-rounds="1"]').click();
  await action(page, 'start').click();
  await skipGuide(page);
  await expect(report(page)).toHaveAttribute('data-report-id', /^us-everyone-/);
  await page.locator('[data-choice="2"]').click();
  await expect(report(page)).toHaveCount(0);
  await action(page, 'receive').click();
  await page.locator('[data-prediction="1"]').click();
  await expect(report(page)).toHaveAttribute('data-report-part', 'main');
  await action(page, 'toggle-condition').click();
  await expect(report(page)).toHaveAttribute('data-report-part', 'condition');
  await page.keyboard.press('Shift+Tab');
  await expect(report(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.report-excerpt')).toHaveText(await page.locator('.us-condition-copy').textContent());
});
