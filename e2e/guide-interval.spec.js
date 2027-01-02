const { test, expect } = require('@playwright/test');

test.use({ storageState: { cookies: [], origins: [] }, reducedMotion: 'reduce' });

test('the hub and each series show their guide again 24 hours after completion', async ({ page }) => {
  const start = Date.parse('2027-01-02T03:00:00Z');
  await page.clock.setFixedTime(start);
  await page.goto('/');
  const modal = page.locator('#welcome:modal');
  await modal.getByRole('button', { name: '次へ' }).click();
  await modal.getByRole('button', { name: 'つかってみる' }).click();

  await page.goto('/self-care/');
  for (let step = 0; step < 3; step++) await modal.getByRole('button', { name: '次へ' }).click();
  await modal.getByRole('button', { name: 'つかってみる' }).click();
  await page.goto('/couples/');
  await expect(modal).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/self-care/');
  await expect(modal).toHaveCount(0);

  await page.clock.setFixedTime(start + 24 * 60 * 60 * 1000 - 1);
  await page.reload();
  await expect(modal).toHaveCount(0);
  await page.goto('/');
  await expect(modal).toHaveCount(0);

  await page.clock.setFixedTime(start + 24 * 60 * 60 * 1000);
  await page.reload();
  await expect(modal).toBeVisible();
  await page.goto('/self-care/');
  await expect(modal).toBeVisible();
});

test('legacy records and unfinished guides do not suppress the next visit', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('omoi-for-series:welcome-seen:self-care')) {
      localStorage.setItem('omoi-for-series:welcome-seen:self-care', '1');
    }
  });
  await page.goto('/self-care/');
  const modal = page.locator('#welcome:modal');
  await expect(modal).toBeVisible();
  await modal.getByRole('button', { name: '次へ' }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(modal.locator('#welcome-progress')).toHaveText('1 / 4');
});
