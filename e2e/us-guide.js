const { expect } = require('@playwright/test');

async function readGuide(page) {
  await expect(page.locator('main')).not.toContainText(/(心理戦|協力戦|理解度)・(スマホ1台|各自のスマホ|一つの端末|各自の端末)/);
  const card = page.locator('.us-rule-card');
  const next = page.locator('[data-action="intro-next"]');
  const titles = new Set();
  for (const step of [1, 2, 3]) {
    await expect(card).toHaveCount(1);
    await expect(page.locator('.us-guide')).toHaveAttribute('data-remaining', String(3 - step));
    await expect(card.locator('.us-rule-meta')).toHaveText(`遊び方 ${step} / 3`);
    await expect(card.locator('.us-rule-example')).toBeVisible();
    await expect(page.locator('[data-action="start"], [data-action="sync-start"], [data-action="live-create"], [data-deck]')).toHaveCount(0);
    titles.add(await card.locator('h2').innerText());
    if (step === 2) {
      await page.locator('[data-action="intro-prev"]').click();
      await expect(card.locator('.us-rule-meta')).toContainText('1 / 3');
      await next.press('Enter');
      await expect(card.locator('h2')).toBeFocused();
    }
    await next.click();
  }
  expect(titles.size).toBe(3);
  await expect(card).toHaveCount(0);
}

module.exports = { readGuide };
