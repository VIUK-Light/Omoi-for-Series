const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });

test.beforeEach(async ({ page }) => {
  // Exercise the narrow header with the system's Japanese fallback font.
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(() => { Math.random = () => 0.99999; });
});

async function start(page, series, intensity, style = 'deep-dive') {
  await page.goto('/' + series + '/');
  if (series === 'couples') await page.locator(`[data-game="${intensity}"]`).click();
  if (series === 'couples') await page.locator('.choice-guide button').press('Enter');
  if (series !== 'self-care') await page.locator('[data-action="choose-offline"]').click();
  await expect(page.locator('header .wordmark')).toBeVisible();
  await expect(page.locator('.site-copyright')).toHaveText('© 2026-2027 VIUK-Light');
  if (series !== 'couples') await page.locator(`[data-intensity="${intensity}"]`).click();
  if (series !== 'couples' || intensity !== 'deep') await page.locator(`[data-style="${style}"]`).click();
  await page.locator('[data-action="start"]').click();
  if (series === 'adults' && intensity === 'deep') await page.locator('[data-action="confirm-deep"]').click();
  await expect(page.locator('#main-question')).toBeVisible();
}

for (const [series, intensity, style] of [
  ['couples', 'lite', 'normal'],
  ['couples', 'deep', 'deep-dive'],
  ['adults', 'lite', 'normal'],
  ['adults', 'deep', 'deep-dive'],
  ['self-care', 'lite', 'normal'],
  ['self-care', 'deep', 'deep-dive'],
]) {
  test(`${series} ${intensity}: one offline round ends after every eligible card, including on replay`, async ({ page }) => {
    const { filterQuestions } = await import('../shared/question-engine.mjs');
    const data = require(`../shared/questions/${series}.json`);
    const ids = filterQuestions(data.questions ?? data, { intensity }).map(q => q.id).sort();
    const action = name => page.locator(`[data-action="${name}"]`);
    await start(page, series, intensity, style);
    for (let round = 0; round < 2; round++) {
      // Exercise the real buttons without waiting for a frame between every card.
      const seen = await page.evaluate(count => {
        const drawn = [];
        for (let i = 0; i < count; i++) {
          drawn.push(document.querySelector('#question-card').dataset.questionId);
          if (i === count - 1) break;
          document.querySelector('[data-action="next"]').click();
          document.querySelector('.action-confirm .primary-button')?.click();
        }
        return drawn;
      }, ids.length);
      expect(seen.sort()).toEqual(ids);
      if (round === 0) await page.reload();
      if (style === 'deep-dive') {
        await action('next').click();
        await page.getByRole('dialog').getByRole('button', { name: '戻る' }).click();
        await action('reveal').click();
        while (await action('advance-discussion').count()) await action('advance-discussion').click();
        await action('revisit').click();
        await action('reveal').click();
      }
      await expect(action('next')).toHaveText('終了する');
      await action('next').click();
      await expect(page.locator('#question-card')).toHaveCount(0);
      await expect(page.locator('.finish-content')).toContainText(`カードを${ids.length}枚表示しました。`);
      if (round === 0) {
        await action('again').click();
        if (series === 'adults' && intensity === 'deep') await action('confirm-deep').click();
      }
    }
  });
}

test('an older endless session resumes within its current round', async ({ page }) => {
  const { filterQuestions } = await import('../shared/question-engine.mjs');
  const pool = filterQuestions(require('../shared/questions/couples.json'), { intensity: 'lite' });
  await start(page, 'couples', 'lite', 'normal');
  await page.evaluate(ids => {
    const key = 'omoi-for-couples:screen:v1';
    const saved = JSON.parse(sessionStorage.getItem(key));
    // The old draw kept the previous round's last card at the front of the history.
    saved.questionsAsked = ids.length + 2;
    saved.usedIds = [ids.at(-1), ids[0], ids[1]];
    saved.questionId = ids[1];
    sessionStorage.setItem(key, JSON.stringify(saved));
  }, pool.map(q => q.id));
  await page.reload();
  await expect(page.locator('.progress')).toHaveText('質問 2');
  await expect(page.locator('#question-card')).toHaveAttribute('data-question-id', pool[1].id);
  await page.locator('[data-action="next"]').click();
  await expect(page.locator('#question-card')).toHaveAttribute('data-question-id', pool[2].id);
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem('omoi-for-couples:screen:v1')));
  expect(saved.usedIds).toEqual(pool.slice(0, 3).map(q => q.id));

  // One card before the second round ends, the old draw retained only the current ID.
  await page.evaluate(count => {
    const key = 'omoi-for-couples:screen:v1';
    const saved = JSON.parse(sessionStorage.getItem(key));
    saved.questionsAsked = count * 2 - 1;
    saved.usedIds = [saved.questionId];
    sessionStorage.setItem(key, JSON.stringify(saved));
  }, pool.length);
  await page.reload();
  await expect(page.locator('.progress')).toHaveText(`質問 ${pool.length - 1}`);
  await page.locator('[data-action="next"]').click();
  await expect(page.locator('#question-card')).not.toHaveAttribute('data-question-id', saved.questionId);
  await expect(page.locator('.progress')).toHaveText(`質問 ${pool.length}`);
  await page.reload();
  await expect(page.locator('[data-action="next"]')).toHaveText('終了する');
  await page.locator('[data-action="next"]').click();
  await expect(page.locator('.finish-content')).toContainText(`カードを${pool.length}枚表示しました。`);
});

for (const [series, name] of [['couples', 'Couples'], ['adults', 'Adults'], ['self-care', 'Self-Care']]) {
  test(series + ': the header keeps the full name and both card faces use the short name', async ({ page }) => {
    await start(page, series, 'lite');
    const header = page.locator('header');
    await expect(header.getByRole('link', { name: 'Omoi for ' + name, exact: true })).toHaveAttribute('href', '../');
    await expect(header.getByRole('link', { name: '使い方' })).toBeVisible();
    await expect(header.locator('.wordmark')).toHaveCSS('font-size', '15px');
    await expect(page.locator('.site-copyright')).toBeVisible();
    expect((await header.boundingBox()).height).toBeLessThan(60);
    await expect(header).toBeInViewport({ ratio: 1 });

    for (const action of ['reveal', 'next']) {
      const face = page.locator('.question-card-face[aria-hidden="false"]');
      await expect(face.locator('.card-series-name')).toHaveText(name);
      await expect(face).toBeInViewport({ ratio: 1 });
      const copy = face.getByRole('heading');
      const lines = await copy.evaluate(el => ({
        actual: Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)),
        authored: el.textContent.split('\n').length,
      }));
      expect(lines.authored).toBeGreaterThan(1);
      expect(lines.actual).toBe(lines.authored);
      await expect(page.locator(`[data-action="${action}"]`)).toBeInViewport({ ratio: 1 });
      if (action === 'reveal') await page.locator('[data-action="reveal"]').click();
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(header.locator('.wordmark')).toHaveCSS('font-size', '17px');
    expect((await page.locator('#question-card').boundingBox()).width).toBeLessThan(340);
    await page.locator('[data-action="finish"]').click();
    await page.getByRole('dialog').getByRole('button', { name: '終了する' }).click();
    await expect(header.locator('.wordmark')).toBeVisible();
    await expect(page.locator('.site-copyright a')).toHaveAttribute('href', 'https://viuk-light.org/');
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 1464, height: 762 }]) {
  test(`Couples Deep restores the consultation size after navigating prompts at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page, 'couples', 'deep');
    const action = name => page.locator(`[data-action="${name}"]`);
    await action('next').click();
    await page.getByRole('dialog').getByRole('button', { name: '飛ばす' }).click();
    const scenario = page.locator('.episode-scenario');
    const original = await scenario.textContent();
    const card = page.locator('#question-card');
    const { width, height } = await card.boundingBox();
    expect(width).toBe(Math.min(400, (await page.locator('.session-content').boundingBox()).width));
    if (viewport.width === 320) expect(height).toBeGreaterThan(viewport.height);
    const margins = await scenario.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const line = range.getClientRects()[0];
      const face = el.closest('.question-card-face').getBoundingClientRect();
      return { left: line.left - face.left, right: face.right - line.right };
    });
    expect(Math.abs(margins.left - margins.right)).toBeLessThan(1);

    await action('reveal').click();
    await action('advance-discussion').click();
    await expect(page.locator('#follow-up-question .question-line').first()).toBeVisible();
    await expect(action('revisit')).toBeInViewport({ ratio: 1 });
    const prompt = await card.boundingBox();
    expect(prompt.width).toBeLessThan(width);
    expect(prompt.height).toBeLessThan(height);

    for (let i = 0; i < 3; i++) {
      await action('previous-discussion').click();
      await action('advance-discussion').click();
      await action('revisit').click();
      await expect(scenario).toHaveText(original);
      expect(await card.boundingBox()).toMatchObject({ width, height });
      await action('reveal').click();
      expect(await card.boundingBox()).toMatchObject({ width: prompt.width, height: prompt.height });
    }
  });
}

test('Couples separates moving through prompts from changing consultations', async ({ page }) => {
  await start(page, 'couples', 'deep');
  const button = name => page.getByRole('button', { name, exact: true });
  const prompts = page.getByRole('group', { name: '問いの移動' });
  const episode = page.getByRole('group', { name: '相談の操作' });
  await button('さらに話す').click();
  await expect(button('前の問いへ')).toHaveCount(0);
  await expect(page.locator('#follow-up-progress')).toHaveText('はじめの問い');
  await button('次の問いへ').click();
  await expect(page.locator('#follow-up-progress')).toHaveText('追加の問い 1 / 2');
  const second = await page.locator('#follow-up-question').textContent();
  await expect(prompts.getByRole('button')).toHaveText(['前の問いへ', '次の問いへ']);
  await expect(episode.getByRole('button')).toHaveText(['相談を読み返す', '次の相談へ']);
  await expect(episode).toBeInViewport({ ratio: 1 });
  const row = await prompts.boundingBox();
  expect((await episode.boundingBox()).y).toBeGreaterThan(row.y + row.height);
  await button('次の相談へ').click();
  await page.getByRole('dialog').getByRole('button', { name: '戻る' }).click();
  await expect(page.locator('.progress')).toHaveText('相談 1');
  await expect(page.locator('#follow-up-question')).toHaveJSProperty('textContent', second);
  const review = button('相談を読み返す');
  expect((await review.boundingBox()).height).toBeGreaterThanOrEqual(48);
  await expect(review).toHaveCSS('font-size', '16px');
  await review.click();
  await button('さらに話す').click();
  await expect(page.locator('#follow-up-question')).toHaveJSProperty('textContent', second);
  await button('前の問いへ').click();
  await expect(button('前の問いへ')).toHaveCount(0);
  await button('次の問いへ').click();
  await button('次の問いへ').click();
  await expect(button('次の問いへ')).toHaveCount(0);
  await expect(button('次の相談へ')).toHaveCount(1);
  await button('次の相談へ').click();
  await expect(page.locator('.progress')).toHaveText('相談 2');
  await expect(button('さらに話す')).toBeVisible();
});

test('Deep dive returns to the same question and can be reopened', async ({ page }) => {
  await start(page, 'adults', 'lite');
  const card = page.locator('#question-card');
  const id = await card.getAttribute('data-question-id');
  const reveal = page.locator('[data-action="reveal"]');
  const back = page.getByRole('button', { name: '元の質問に戻る' });
  await reveal.click();
  await back.click();
  await expect(card).toHaveAttribute('aria-labelledby', 'main-question');
  await expect(card).toHaveAttribute('data-question-id', id);
  await expect(back).toHaveCount(0);
  await reveal.click();
  await expect(card).toHaveAttribute('aria-labelledby', 'follow-up-question');
  await page.locator('[data-action="next"]').click();
  await expect(card).not.toHaveAttribute('data-question-id', id);
});
