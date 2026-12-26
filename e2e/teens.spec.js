const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce', storageState: { cookies: [], origins: [] } });

const storyIds = ['dm', 'job', 'post', 'record'];
const storyButton = (page, id) => page.locator(`[data-story="${id}"]`);
const choice = (page, index) => page.locator(`[data-choice="${index}"]`);
const action = (page, name) => page.locator(`[data-action="${name}"]`);

async function expectScreen(page, ...lines) {
  const main = page.locator('main');
  await expect(main.locator('h1')).toBeVisible();
  for (const line of lines) await expect(main).toContainText(line, { useInnerText: true });
  await expect(page).toHaveURL('/teens/');
}

async function expectDecision(page, scene) {
  await expectScreen(page, scene.intro ?? scene.scene, scene.message, scene.prompt);
  await expect(page.locator('[data-choice]')).toHaveCount(2);
  for (const [index, option] of scene.choices.entries()) {
    await expect(choice(page, index)).toContainText(option.label);
  }
}

for (const id of storyIds) {
  test(`Teens ${id}: each path shows its own outcome and can be replayed from the start`, async ({ page }) => {
    const { stories } = await import('../teens/stories.mjs');
    const story = stories.find(item => item.id === id);
    await page.goto('/teens/');
    await expect(storyButton(page, id)).toContainText(story.title);
    await storyButton(page, id).click();
    await expectDecision(page, story);

    for (const [first, branch] of story.choices.entries()) {
      for (const [second, ending] of branch.choices.entries()) {
        await test.step(`choices ${first + 1} → ${second + 1}`, async () => {
          await choice(page, first).click();
          await expectDecision(page, branch);
          await choice(page, second).click();
          await expectScreen(page, ending.result, ending.perspective.who, ending.perspective.text, ending.advice);
          await expect(page.locator('[data-choice]')).toHaveCount(0);
          await action(page, 'answer').click();
          await expectScreen(page, story.answer, story.crime, story.reason, story.reply, story.repair);
          const law = page.locator('main').getByRole('link', { name: story.law });
          await expect(law).toHaveAttribute('href', story.lawUrl);
          await expect(law).toHaveAttribute('rel', /\bnoreferrer\b/);
          await action(page, 'retry').click();
          await expectDecision(page, story);
        });
      }
    }
  });
}

test('Teens: support is available before reading and both dialogs preserve the current decision', async ({ page }) => {
  const { stories } = await import('../teens/stories.mjs');
  const story = stories[0];
  await page.goto('/teens/');
  const support = page.locator('dialog#support');
  async function checkSupport() {
    await page.locator('#help').click();
    await expect(support).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(support).toBeHidden();
  }
  await checkSupport();
  await storyButton(page, story.id).click();
  await choice(page, 1).click();
  await checkSupport();
  await expectDecision(page, story.choices[1]);
  await page.getByRole('link', { name: '使い方' }).click();
  const guide = page.getByRole('dialog', { name: '使い方' });
  await expect(guide.locator('.howto-steps')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
  await expectDecision(page, story.choices[1]);
});

test('Teens: either decision, the outcome and the answer all allow an immediate exit', async ({ page }) => {
  await page.goto('/teens/');
  for (const steps of [0, 1, 2, 3]) {
    await storyButton(page, 'job').click();
    if (steps >= 1) await choice(page, 0).click();
    if (steps >= 2) await choice(page, 1).click();
    if (steps >= 3) await action(page, 'answer').click();
    await action(page, 'menu').click();
    await expect(page.locator('[data-story]')).toHaveCount(storyIds.length);
  }
});

test('Teens: choices stay off the network and out of storage, history and the URL', async ({ page }) => {
  const state = () => page.evaluate(() => ({
    url: location.href, history: history.state, entries: history.length,
    local: { ...localStorage }, session: { ...sessionStorage }, cookies: document.cookie,
  }));
  await page.goto('/teens/');
  await expect(storyButton(page, 'post')).toBeVisible();
  const before = await state();
  const sent = [];
  page.on('request', request => {
    if (request.method() !== 'GET' || !['font', 'image', 'stylesheet'].includes(request.resourceType())) {
      sent.push(request.url());
    }
  });
  page.on('websocket', socket => sent.push(socket.url()));
  for (const control of [storyButton(page, 'post'), choice(page, 1), choice(page, 0), action(page, 'answer')]) {
    await control.click();
    expect(await state()).toEqual(before);
  }
  await expect(action(page, 'retry')).toBeVisible();
  expect(sent).toEqual([]);
  await page.reload();
  await expect(page.locator('[data-story]')).toHaveCount(storyIds.length);
  await expect(action(page, 'retry')).toHaveCount(0);
});

test('Teens: keyboard readers can revisit the turning point and ask for help from an answer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/teens/');
  const { stories } = await import('../teens/stories.mjs');
  const story = stories.find(item => item.id === 'record');
  const cover = storyButton(page, story.id);
  await expect(cover).toBeInViewport({ ratio: 1 });
  await cover.press('Enter');
  await choice(page, 0).press('Enter');
  await choice(page, 1).press('Enter');
  await action(page, 'answer').press('Enter');
  const support = action(page, 'support');
  await support.press('Enter');
  const dialog = page.locator('#support');
  await expect(dialog.getByRole('link', { name: '#8891' })).toHaveAttribute('href', 'tel:%238891');
  await dialog.getByRole('button', { name: '閉じる' }).press('Enter');
  await expect(support).toBeFocused();
  await action(page, 'back').press('Enter');
  await expectScreen(page, story.choices[0].choices[1].result);
  await action(page, 'back').press('Enter');
  await expectDecision(page, story.choices[0]);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await choice(page, 0).press('Enter');
  await expectScreen(page, story.choices[0].choices[0].result);
  await action(page, 'menu').press('Enter');
  await expect(cover).toBeFocused();
});
