async function finishHomeGuide(page) {
  const modal = page.locator('#welcome');
  await modal.getByRole('button', { name: '次へ' }).click();
  await modal.getByRole('button', { name: 'つかってみる' }).click();
}

// Isolated origins and blocked storage can show the first-visit dialog.
async function finishSeriesGuideIfOpen(page) {
  const modal = page.locator('#welcome.series-welcome:modal');
  if (!await modal.isVisible()) return;
  const next = modal.getByRole('button', { name: '次へ' });
  while (await next.isVisible()) await next.click();
  await modal.getByRole('button', { name: 'つかってみる' }).click();
}

module.exports = { finishHomeGuide, finishSeriesGuideIfOpen };
