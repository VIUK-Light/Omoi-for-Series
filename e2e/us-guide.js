const { expect } = require('@playwright/test');

async function skipGuide(...pages) {
  await Promise.all(pages.map(page => page.locator('dialog[open] [data-action="intro-skip"]').click()));
}

async function readGuide(page) {
  const modal = page.getByRole('dialog', { name: '遊び方' });
  await expect(modal).toBeVisible();
  expect(await modal.evaluate(el => el.matches(':modal'))).toBe(true);
  const underlying = await page.locator('main').elementHandle();
  await expect(page.locator('main')).not.toContainText(/(心理戦|協力戦|理解度)・(スマホ1台|各自のスマホ|一つの端末|各自の端末|Omoi Live)/);
  const card = page.locator('.us-rule-card');
  const next = page.locator('[data-action="intro-next"]');
  const titles = new Set();
  for (const step of [1, 2, 3]) {
    await expect(card).toHaveCount(1);
    await expect(card.locator('.us-rule-meta span')).toHaveText(`遊び方 ${step} / 3`);
    await expect(card.locator('.us-rule-example')).toBeVisible();
    expect(await underlying.evaluate(el => el.isConnected)).toBe(true);
    await expect(card.locator('[data-action="intro-next"]')).toBeInViewport({ ratio: 1 });
    titles.add(await card.locator('h2').innerText());
    if (step === 2) {
      await page.locator('[data-action="intro-prev"]').click();
      await expect(card.locator('.us-rule-meta span')).toContainText('1 / 3');
      await next.press('Enter');
      await expect(card.locator('h2')).toBeFocused();
    }
    await next.click();
  }
  expect(titles.size).toBe(3);
  await expect(card).toHaveCount(0);
}

module.exports = { readGuide, skipGuide };
