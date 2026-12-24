async function finishHomeGuide(page) {
  const modal = page.locator('#welcome');
  await modal.getByRole('button', { name: '次へ' }).click();
  await modal.getByRole('button', { name: 'つかってみる' }).click();
}

module.exports = { finishHomeGuide };
