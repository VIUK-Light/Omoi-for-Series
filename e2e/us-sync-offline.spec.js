const { test, expect } = require('@playwright/test');
const { readGuide, skipGuide } = require('./us-guide');

const action = (page, name) => page.locator(`[data-action="${name}"]`);
const pick = (page, choice) => page.locator(`[data-sync-choice="${choice}"]`);

for (const category of ['solo', 'split']) {
  test(`${category}: hand off privately, lock one pick, reveal, score and replay`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/us/');
    await action(page, 'choose-offline').click();
    const cover = page.locator(`[data-action="choose-game"][data-category="${category}"]`);
    const color = await cover.evaluate(button => getComputedStyle(button.closest('.us-game-item')).backgroundColor);
    const art = await cover.locator('img').getAttribute('src');
    await cover.click();
    await expect(action(page, 'sync-submit')).toHaveCount(0);
    await expect(page.locator('.us-game-heading img')).toHaveAttribute('src', art);
    await page.locator('[data-count="2"]').click();
    await action(page, 'sync-start').click();
    for (let round = 0; round < 5; round++) {
      let firstOrder;
      for (let player = 0; player < 2; player++) {
        await expect(action(page, 'sync-submit')).toHaveCount(0);
        await action(page, 'sync-ready').click();
        if (!round && !player) {
          await readGuide(page);
          await expect(page.locator('.us-play')).toHaveCSS('background-color', color);
          await expect(page.locator('.us-play img')).toHaveAttribute('src', art);
          await expect(action(page, 'sync-submit').last()).toBeInViewport({ ratio: 1 });
        }
        const options = action(page, 'sync-submit');
        if (!player) firstOrder = await options.allTextContents();
        else await expect(options).toHaveText(firstOrder);
        await expect(page.locator('[data-sync-choice][aria-pressed="true"]')).toHaveCount(0);
        await expect(action(page, 'sync-submit')).toHaveCount(category === 'solo' ? 3 : 2);
        if (category === 'split') await expect(page.locator('.us-goal')).toHaveCount(player);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        // A duplicate dispatch on the previous DOM element can't vote for the next person.
        await pick(page, player).evaluate(button => { button.click(); button.click(); });
        await expect(action(page, 'sync-submit')).toHaveCount(0);
        await expect(page.locator('.us-tally')).toHaveCount(0);
        if (!round && !player) await expect(page.locator('.us-turn-art img')).toHaveAttribute('src', art + '#private');
      }
      if (!round) {
        await page.getByRole('button', { name: 'ゲームメニュー' }).click();
        await expect(page.locator('.us-progress')).toContainText('1 / 5 回目');
        await expect(page.locator('.us-progress')).not.toContainText('点');
        await page.keyboard.press('Escape');
      }
      await action(page, 'sync-reveal').click();
      await expect(page.locator('.us-tally li')).toHaveCount(2);
      if (!round) await expect(page.locator('.us-play img')).toHaveAttribute('src', art + '#reveal');
      if (category === 'solo') await expect(page.locator('.us-tally strong').first()).toContainText(`計${3 * (round + 1)}点`);
      else await expect(page.locator('h1')).toContainText('ぴったり');
      await action(page, 'sync-next').click();
    }
    if (category === 'solo') {
      await expect(page.locator('.us-goal')).toContainText('1番の勝ち');
      await expect(page.locator('.us-tally strong')).toHaveText(['15点', '10点']);
    } else await expect(page.locator('.us-result')).toContainText('満点');
    await expect(page.getByRole('button', { name: '次のゲームを選ぶ' })).toBeVisible();
    await action(page, 'sync-again').click();
    await action(page, 'sync-ready').click();
    await skipGuide(page);
    await pick(page, 0).click();
    await expect(page.locator('.us-progress')).toContainText('1 / 5');
    await page.getByRole('button', { name: 'ゲームメニュー' }).click();
    await action(page, 'finish').click();
    await action(page, 'cancel-finish').click();
    await expect(action(page, 'sync-ready')).toBeVisible();
    await page.getByRole('button', { name: 'ゲームメニュー' }).click();
    await action(page, 'finish').click();
    await action(page, 'confirm-finish').click();
    await expect(action(page, 'choose-game')).toHaveCount(4);
    await expect(page.locator('.us-modes, .us-tally')).toHaveCount(0);
  });
}

test('six people can tie, and shared-device votes never survive a reload', async ({ page }) => {
  await page.goto('/us/');
  await action(page, 'choose-offline').click();
  await page.locator('[data-action="choose-game"][data-category="solo"]').click();
  await page.locator('[data-count="6"]').click();
  await action(page, 'sync-start').click();
  for (let i = 0; i < 6; i++) {
    await expect(action(page, 'sync-ready')).toContainText(`${i + 1}番`);
    await action(page, 'sync-ready').click();
    if (i === 0) await skipGuide(page);
    await expect(action(page, 'sync-submit').nth(1)).toHaveAttribute('data-sync-choice', '1');
    await pick(page, 1).click();
  }
  await action(page, 'sync-reveal').click();
  await expect(page.locator('h1')).toHaveText('全員かぶった！');
  await expect(page.locator('.us-tally li')).toHaveCount(6);
  await page.reload();
  await expect(action(page, 'choose-game')).toHaveCount(4);
  await expect(page.locator('.us-modes, .us-tally')).toHaveCount(0);
  await page.locator('[data-action="choose-game"][data-category="split"]').click();
  await expect(page.locator('[data-action="sync-count"][data-count="6"]')).toHaveAttribute('aria-pressed', 'true');
});

test('the same group goes from solo results to split or prediction setup without reselecting the device', async ({ page }) => {
  await page.goto('/us/');
  await action(page, 'choose-offline').click();
  await page.locator('[data-action="choose-game"][data-category="solo"]').click();
  await page.locator('[data-count="2"]').click();
  await action(page, 'sync-start').click();
  for (let round = 0; round < 5; round++) {
    for (let player = 0; player < 2; player++) {
      await action(page, 'sync-ready').click();
      if (round === 0 && player === 0) await skipGuide(page);
      await pick(page, player).click();
    }
    await action(page, 'sync-reveal').click();
    await action(page, 'sync-next').click();
  }
  await page.getByRole('button', { name: '次のゲームを選ぶ' }).click();
  await expect(action(page, 'choose-game')).toHaveCount(4);
  await expect(page.locator('.us-modes, .us-tally')).toHaveCount(0);
  await page.locator('[data-action="choose-game"][data-category="split"]').click();
  await expect(page.locator('[data-count="2"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /ゲームを選び直す/ }).click();
  await page.locator('[data-action="choose-game"][data-category="predict"]').click();
  await page.locator('[data-deck="friends"]').click();
  await expect(page.locator('[data-people="2"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-rounds="1"]').click();
  await action(page, 'start').click();
  await skipGuide(page);
  await expect(page.locator('.us-progress')).toContainText('1 / 2 人目');
  await expect(page.locator('.us-progress')).toContainText('0点');
});

test('odd: hides who had the other question until the group settles on one person', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/us/');
  await action(page, 'choose-offline').click();
  // A pair can play the other games; this one needs a third person.
  await page.locator('[data-action="choose-game"][data-category="solo"]').click();
  await page.locator('[data-count="2"]').click();
  await action(page, 'sync-start').click();
  await page.getByRole('button', { name: 'ゲームメニュー' }).click();
  await action(page, 'finish').click();
  await action(page, 'confirm-finish').click();
  await page.locator('[data-action="choose-game"][data-category="odd"]').click();
  await expect(action(page, 'sync-count')).toHaveText(['3人', '4人', '5人', '6人']);
  await expect(page.locator('[data-count="3"]')).toHaveAttribute('aria-pressed', 'true');
  await action(page, 'sync-start').click();
  const totals = [0, 0, 0];
  for (let round = 0; round < 5; round++) {
    const prompts = [];
    for (let player = 0; player < 3; player++) {
      await action(page, 'sync-ready').click();
      if (!round && !player) await readGuide(page);
      await expect(action(page, 'sync-submit')).toHaveCount(4);
      await expect(page.locator('main')).not.toContainText('まぎれもの');
      prompts.push((await page.locator('h1').textContent()).trim());
      await pick(page, player).click();
    }
    expect(new Set(prompts).size).toBe(2);
    const odd = prompts.findIndex(text => prompts.filter(other => other === text).length === 1);
    await action(page, 'sync-reveal').click();
    await expect(page.locator('h1')).toHaveText(prompts[(odd + 1) % 3]);
    await expect(page.locator('main')).not.toContainText(prompts[odd]);
    await expect(page.locator('.us-suspects button')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Backing out of the confirmation leaves the discussion open.
    const target = round === 0 ? page.locator(`[data-sync-target="p${odd + 1}"]`)
      : round === 1 ? page.locator('[data-sync-target=""]') : page.locator(`[data-sync-target="p${(odd + 1) % 3 + 1}"]`);
    await target.click();
    await page.locator('.action-confirm .secondary-button').click();
    await expect(page.locator('.us-questions')).toHaveCount(0);
    await target.click();
    await page.locator('.action-confirm .primary-button').click();
    const caught = round === 0;
    totals.forEach((_, i) => { totals[i] += caught ? Number(i !== odd) : i === odd ? 2 : 0; });
    await expect(page.locator('h1')).toHaveText(caught ? '見つけた！' : '逃げ切り！');
    await expect(page.locator('.us-questions dd')).toHaveText([prompts[(odd + 1) % 3], prompts[odd]]);
    await expect(page.locator('.us-tally li').nth(odd)).toContainText('まぎれもの');
    await expect(page.locator('.us-tally strong small')).toHaveText(totals.map(points => `計${points}点`));
    await action(page, 'sync-next').click();
  }
  await expect(page.locator('.us-tally strong')).toHaveText([...totals].sort((a, b) => b - a).map(points => `${points}点`));
  await action(page, 'sync-again').click();
  await expect(action(page, 'sync-ready')).toBeVisible();
});
