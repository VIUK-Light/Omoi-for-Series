const { test, expect } = require('@playwright/test');
const { readGuide, skipGuide } = require('./us-guide');

const action = (page, name) => page.locator(`[data-action="${name}"]`);
const pick = (page, choice) => page.locator(`[data-sync-choice="${choice}"]`);

// Everybody looks at the phone while the declarations go in, one person at a time.
async function declare(page, choices) {
  for (const [i, choice] of choices.entries()) {
    await expect(page.locator('.us-goal')).toHaveText(`${i + 1}番の人は、どれを宣言した？`);
    await page.locator(`[data-action="sync-declare"][data-sync-choice="${choice}"]`).click();
  }
  await expect(action(page, 'sync-declare')).toHaveCount(0);
  await action(page, 'sync-hide').click();
}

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
    const opened = async () => {
      await readGuide(page);
      await expect(page.locator('.us-play')).toHaveCSS('background-color', color);
      await expect(page.locator('.us-play img')).toHaveAttribute('src', art);
      await expect(page.locator('[data-sync-choice]').last()).toBeInViewport({ ratio: 1 });
    };
    if (category === 'solo') await opened();
    const rounds = category === 'solo' ? 5 : 10;
    for (let round = 0; round < rounds; round++) {
      let firstOrder;
      // 1番 keeps their word, 2番 bluffs.
      if (category === 'solo') await declare(page, [0, 0]);
      for (let player = 0; player < 2; player++) {
        await expect(action(page, 'sync-submit')).toHaveCount(0);
        await action(page, 'sync-ready').click();
        if (!round && !player && category === 'split') await opened();
        if (!round && !player) {
          await expect(page.locator('.report-button')).toHaveAttribute('data-report-part', category);
          await expect(action(page, 'sync-submit').last()).toBeInViewport({ ratio: 1 });
        }
        if (category === 'solo') await expect(page.locator('.us-option small')).toHaveText('宣言　1番・2番');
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
        await expect(page.locator('.us-progress')).toContainText(category === 'solo' ? '1 / 5 回目' : '1 回目');
        await expect(page.locator('.us-progress')).not.toContainText('点');
        await page.keyboard.press('Escape');
      }
      await action(page, 'sync-reveal').click();
      await expect(page.locator('.us-tally li')).toHaveCount(2);
      if (!round) await expect(page.locator('.us-play img')).toHaveAttribute('src', art + '#reveal');
      if (category === 'solo') await expect(page.locator('.us-tally strong').first()).toContainText(`計${4 * (round + 1)}点`);
      else {
        await expect(page.locator('h1')).toContainText('ぴったり');
        await expect(page.locator('.us-hearts')).toContainText(`成功${round + 1}回`);
      }
      await action(page, 'sync-next').click();
    }
    if (category === 'solo') {
      await expect(page.locator('.us-goal')).toContainText('1番の勝ち');
      await expect(page.locator('.us-tally strong')).toHaveText(['20点', '10点']);
    } else await expect(page.locator('.us-result')).toContainText('全部ぴったりで完走！');
    await expect(page.getByRole('button', { name: '次のゲームを選ぶ' })).toBeVisible();
    await action(page, 'sync-again').click();
    if (category === 'solo') {
      await skipGuide(page);
      await declare(page, [2, 1]);
      await action(page, 'sync-ready').click();
    } else {
      await action(page, 'sync-ready').click();
      await skipGuide(page);
    }
    await pick(page, 0).click();
    await expect(page.locator('.us-progress')).toContainText(category === 'solo' ? '1 / 5' : '1 回目');
    await page.getByRole('button', { name: 'ゲームメニュー' }).click();
    await action(page, 'finish').click();
    await action(page, 'cancel-finish').click();
    await expect(action(page, 'sync-ready')).toBeVisible();
    await page.getByRole('button', { name: 'ゲームメニュー' }).click();
    await action(page, 'finish').click();
    await action(page, 'confirm-finish').click();
    await expect(action(page, 'choose-game')).toHaveCount(5);
    await expect(page.locator('.us-modes, .us-tally')).toHaveCount(0);
  });
}

test('six people can tie, and shared-device votes never survive a reload', async ({ page }) => {
  await page.goto('/us/');
  await action(page, 'choose-offline').click();
  await page.locator('[data-action="choose-game"][data-category="solo"]').click();
  await page.locator('[data-count="6"]').click();
  await action(page, 'sync-start').click();
  await skipGuide(page);
  // A wrong tap can be entered again, even after the last person.
  await expect(action(page, 'sync-redeclare')).toHaveCount(0);
  await action(page, 'sync-declare').nth(3).click();
  await action(page, 'sync-redeclare').click();
  for (let i = 0; i < 6; i++) await action(page, 'sync-declare').first().click();
  await action(page, 'sync-redeclare').click();
  await declare(page, [0, 0, 1, 1, 2, 3]);
  for (let i = 0; i < 6; i++) {
    await expect(action(page, 'sync-ready')).toContainText(`${i + 1}番`);
    await action(page, 'sync-ready').click();
    await expect(page.locator('.us-option small')).toHaveText(['宣言　1番・2番', '宣言　3番・4番', '宣言　5番', '宣言　6番']);
    await expect(action(page, 'sync-submit').nth(1)).toHaveAttribute('data-sync-choice', '1');
    await pick(page, 1).click();
  }
  await action(page, 'sync-reveal').click();
  await expect(page.locator('h1')).toHaveText('全員かぶった！');
  await expect(page.locator('.us-tally li')).toHaveCount(6);
  await expect(page.locator('.us-tally li').nth(2)).toContainText('宣言どおり');
  await expect(page.locator('.us-tally li').nth(5)).toContainText('宣言は「');
  await page.reload();
  await expect(action(page, 'choose-game')).toHaveCount(5);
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
  await skipGuide(page);
  for (let round = 0; round < 5; round++) {
    await declare(page, [1, 2]);
    for (let player = 0; player < 2; player++) {
      await action(page, 'sync-ready').click();
      await pick(page, player).click();
    }
    await action(page, 'sync-reveal').click();
    await action(page, 'sync-next').click();
  }
  await page.getByRole('button', { name: '次のゲームを選ぶ' }).click();
  await expect(action(page, 'choose-game')).toHaveCount(5);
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

test('split ends when the hearts run out and keeps the best record for a replay', async ({ page }) => {
  await page.goto('/us/');
  await action(page, 'choose-offline').click();
  await page.locator('[data-action="choose-game"][data-category="split"]').click();
  await page.locator('[data-count="2"]').click();
  await action(page, 'sync-start').click();
  const play = async (first, hits) => {
    for (const [round, hit] of hits.entries()) {
      for (const player of [0, 1]) {
        await action(page, 'sync-ready').click();
        if (first && !round && !player) await skipGuide(page);
        await pick(page, hit ? player : 0).click();
      }
      await action(page, 'sync-reveal').click();
      const left = 3 - hits.slice(0, round + 1).filter(ok => !ok).length;
      await expect(page.locator('.us-hearts [role="img"]')).toHaveAttribute('aria-label', `ハート 残り${left}つ`);
      await expect(page.locator('.us-hearts [role="img"]')).toHaveText('♥'.repeat(left) + '♡'.repeat(3 - left));
      await action(page, 'sync-next').click();
    }
  };
  await play(true, [true, false, false, false]);
  await expect(page.locator('.us-result')).toHaveText(/ハートがなくなった！\s*1 回成功\s*この回数が、今の最高記録/);
  await action(page, 'sync-again').click();
  await play(true, [true, false, true, false, false]);
  await expect(page.locator('.us-result')).toContainText('最高記録を更新！');
  await action(page, 'sync-again').click();
  await play(true, [false, false, false]);
  await expect(page.locator('.us-result')).toContainText('最高記録は2回');
});

test('odd: hides who had the other question until the group settles on one person', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/us/');
  await action(page, 'choose-offline').click();
  // A pair can play the other games; this one needs a third person.
  await page.locator('[data-action="choose-game"][data-category="solo"]').click();
  await page.locator('[data-count="2"]').click();
  await action(page, 'sync-start').click();
  await skipGuide(page);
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

// Starts a clock game on this device. The page's own clock is under the test's control.
async function clockGame(page, count) {
  // Real time between assertions must not run out the 700 ms tap guard.
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  await page.goto('/us/');
  await action(page, 'choose-offline').click();
  await page.locator('[data-action="choose-game"][data-category="clock"]').click();
  await page.locator(`[data-count="${count}"]`).click();
  await action(page, 'sync-start').click();
}
const target = async page => Number((await page.locator('.us-clock-goal strong').textContent()).replace('秒', ''));

test('clock: one screen for everyone, a hidden count, a bell and five rounds of points', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await clockGame(page, 3);
  await readGuide(page);
  const targets = new Set();
  const press = action(page, 'sync-press');
  for (let round = 0; round < 5; round++) {
    const seconds = await target(page);
    targets.add(seconds);
    await expect(press).toHaveCount(0);
    await action(page, 'sync-clock').click();
    await expect(page.locator('[data-countdown]')).toHaveText('3');
    await expect(press.first()).toBeDisabled();
    await page.clock.runFor(3000);
    await expect(page.locator('[data-countdown]')).toHaveCount(0);
    await expect(press).toHaveCount(3);
    await expect(press.last()).toBeInViewport({ ratio: 1 });
    // 1番 is three seconds early, 2番 one second early.
    await page.clock.runFor((seconds - 3) * 1000);
    await press.nth(0).click();
    await expect(press.nth(0)).toBeDisabled();
    await expect(press.nth(0)).toHaveText('1番押した');
    // Who pressed is public. How long it took isn't, and nothing counts.
    await expect(page.locator('.us-tally')).toHaveCount(0);
    expect(await page.locator('main').innerText()).not.toMatch(/残り|[0-9]\.[0-9]秒/);
    await page.clock.runFor(2000);
    await press.nth(1).click();
    if (round) {
      // Nobody waits for the bell once everyone has pressed.
      await press.nth(2).click();
      await expect(page.locator('.us-tally')).toContainText('＋3点');
    } else {
      await page.clock.runFor(1100);
      await expect(page.locator('h1')).toHaveText('ボーン！');
      const rows = page.locator('.us-tally li');
      await expect(rows).toHaveCount(3);
      await expect(rows.nth(0)).toContainText('2番');
      await expect(rows.nth(0)).toContainText('＋3点');
      await expect(rows.nth(1)).toContainText('1番');
      await expect(rows.nth(1)).toContainText('＋2点');
      await expect(rows.nth(2)).toContainText('間に合わず');
    }
    // A finger going for the clock can't skip the result.
    await action(page, 'sync-next').evaluate(button => button.click());
    await expect(page.locator('.us-tally li')).toHaveCount(3);
    await page.clock.runFor(1000);
    await action(page, 'sync-next').click();
  }
  expect(targets.size).toBe(5);
  await expect(page.locator('.us-goal')).toContainText('2番の勝ち');
  await expect(page.locator('.us-tally strong')).toHaveText(['15点', '12点', '10点']);
  await page.getByRole('button', { name: '次のゲームを選ぶ' }).click();
  await page.locator('[data-action="choose-game"][data-category="split"]').click();
  await expect(page.locator('[data-count="3"]')).toHaveAttribute('aria-pressed', 'true');
});

test('clock: leaving the page restarts the round, and the bell can be turned off', async ({ page }) => {
  await clockGame(page, 2);
  await skipGuide(page);
  const prompt = await page.locator('h1').innerText();
  const seconds = await target(page);
  await action(page, 'sync-clock').click();
  await page.clock.runFor(8000);
  await action(page, 'sync-press').first().click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('main')).toContainText('最初から計り直します');
  expect(await page.locator('h1').innerText()).toBe(prompt);
  expect(await target(page)).toBe(seconds);
  await page.clock.runFor(60_000);
  await expect(page.locator('.us-tally')).toHaveCount(0);

  await page.getByRole('button', { name: 'ゲームメニュー' }).click();
  const bell = on => page.locator(`[data-action="set-bell"][data-bell="${on}"]`);
  await expect(bell('on')).toHaveAttribute('aria-pressed', 'true');
  await bell('off').click();
  await expect(bell('off')).toHaveAttribute('aria-pressed', 'true');
  await expect(bell('on')).toHaveAttribute('aria-pressed', 'false');
  // The test clock also replaces `performance`, so the page can't tell this was a reload.
  await page.reload();
  await action(page, 'choose-offline').click();
  await page.locator('[data-action="choose-game"][data-category="clock"]').click();
  await page.locator('[data-count="2"]').click();
  await action(page, 'sync-start').click();
  await skipGuide(page);
  await page.getByRole('button', { name: 'ゲームメニュー' }).click();
  await expect(bell('off')).toHaveAttribute('aria-pressed', 'true');
});
