const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce', storageState: { cookies: [], origins: [] } });

const storyIds = ['dm', 'job', 'post', 'record'];
const storyButton = (page, id) => page.locator(`[data-story="${id}"]`);
const choice = (page, index) => page.locator(`[data-choice="${index}"]`);
const clue = (page, index) => page.locator(`[data-clue="${index}"]`);
const condition = (page, id) => page.locator(`[data-condition="${id}"]`);
const person = (page, id) => page.locator(`[data-person="${id}"]`);
const action = (page, name) => page.locator(`[data-action="${name}"]`);

function readingPath(page, id) {
  return [
    storyButton(page, id), action(page, 'read'), choice(page, 0), choice(page, 1),
    action(page, 'perspective'), action(page, 'answer'),
  ];
}

async function expectScreen(page, ...lines) {
  const main = page.locator('main');
  await expect(main.locator('h1')).toBeVisible();
  for (const line of lines) await expect(main).toContainText(line, { useInnerText: true });
  await expect(page).toHaveURL('/teens/');
}

async function expectScene(page, story, scene) {
  const main = page.locator('main');
  await expectScreen(page, scene.time);
  await expect(main.locator('p')).toContainText(scene.text.split('\n'), { useInnerText: true });
  if (scene.who) await expect(main).toContainText(scene.who, { useInnerText: true });
  await expect(main).not.toContainText(story.answer);
  await expect(main).not.toContainText(story.crime);
  const choices = scene.choices ?? [];
  await expect(main.locator('[data-choice]')).toHaveCount(choices.length);
  for (const [index, option] of choices.entries()) {
    await expect(choice(page, index)).toContainText(option.label);
  }
}

async function readEnding(page, story, ending) {
  await expectScene(page, story, ending);
  await expect(page.locator('main')).not.toContainText(ending.advice);
  await expect(action(page, 'answer')).toHaveCount(0);
  await action(page, 'perspective').click();
  await expectScene(page, story, ending.perspective);
  await expect(page.locator('[data-shift]')).toHaveCount(ending.replay?.length ?? 0);
  await expect(page.locator('main')).not.toContainText(ending.advice);
  await action(page, 'answer').click();
  await expectScreen(page, ending.advice, story.answer, story.crime, story.reason, story.reply, story.repair);
  const law = page.locator('main').getByRole('link', { name: story.law });
  await expect(law).toHaveAttribute('href', story.lawUrl);
  await expect(law).toHaveAttribute('rel', /\bnoreferrer\b/);
}

test('Teens: readers can check the topics separately from the spoiler-free covers', async ({ page }) => {
  const { stories } = await import('../teens/stories.mjs');
  await page.goto('/teens/');
  const topics = page.locator('details#topics');
  await expect(topics).toHaveJSProperty('open', false);
  for (const story of stories) {
    const cover = storyButton(page, story.id);
    await expect(cover).toContainText(story.title);
    await expect(cover).toContainText(story.teaser);
    await expect(cover).not.toContainText(story.topic);
  }
  await topics.locator('summary').click();
  await expect(topics).toHaveJSProperty('open', true);
  for (const story of stories) await expect(topics).toContainText(story.topic, { useInnerText: true });
});

for (const id of storyIds.filter(id => id !== 'dm')) {
  test(`Teens ${id}: each ending and perspective precede the advice, retry returns to the first choice`, async ({ page }) => {
    const { stories } = await import('../teens/stories.mjs');
    const story = stories.find(item => item.id === id);
    await page.goto('/teens/');
    await storyButton(page, id).click();
    await expectScene(page, story, story.opening);
    await action(page, 'read').click();
    await expectScene(page, story, story);

    for (const [first, branch] of story.choices.entries()) {
      for (const [second, ending] of branch.choices.entries()) {
        await test.step(`choices ${first + 1} → ${second + 1}`, async () => {
          await choice(page, first).click();
          await expectScene(page, story, branch);
          await expect(action(page, 'investigate')).toBeVisible();
          await choice(page, second).click();
          await readEnding(page, story, ending);
          await action(page, 'retry').click();
          await expectScene(page, story, story);
        });
      }
    }
  });

  test(`Teens ${id}: connecting clues unlocks a third choice until the reader leaves the story`, async ({ page }) => {
    const { stories } = await import('../teens/stories.mjs');
    const { investigations } = await import('../teens/investigations.mjs');
    const story = stories.find(item => item.id === id);
    const puzzle = investigations[id];
    const branch = story.choices[1];
    const unlocked = { ...branch, choices: [...branch.choices, puzzle.ending] };

    async function startBranch() {
      await storyButton(page, id).click();
      await action(page, 'read').click();
      await choice(page, 1).click();
      await expectScene(page, story, branch);
    }

    await page.goto('/teens/');
    await startBranch();
    await action(page, 'investigate').click();
    await expectScreen(page, puzzle.lead);
    await expect(page.locator('main h1')).toContainText(puzzle.question);
    await expect(page.locator('[data-clue]')).toHaveCount(5);
    for (const [index, item] of puzzle.clues.entries()) {
      const button = clue(page, index);
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      for (const part of [item.source, item.time, item.text]) await expect(button).toContainText(part);
    }

    const connect = action(page, 'connect');
    const unlock = action(page, 'unlock');
    const [first, second] = puzzle.pair;
    const other = puzzle.clues.findIndex((_, index) => !puzzle.pair.includes(index));
    await expect(connect).toBeDisabled();
    await clue(page, second).click();
    await expect(clue(page, second)).toHaveAttribute('aria-pressed', 'true');
    await expect(connect).toBeDisabled();
    await clue(page, other).click();
    await expect(connect).toBeEnabled();
    await clue(page, other).click();
    await expect(clue(page, other)).toHaveAttribute('aria-pressed', 'false');
    await expect(connect).toBeDisabled();
    await clue(page, other).click();
    await connect.click();
    await expectScreen(page, puzzle.hint);
    await expect(unlock).toBeHidden();
    await expect(page.locator('main')).not.toContainText(puzzle.discovery);

    // Correct the failed attempt, then submit the matching clues in reverse order.
    await clue(page, other).click();
    await clue(page, first).click();
    await connect.click();
    await expectScreen(page, puzzle.discovery);
    await unlock.click();
    await expectScene(page, story, unlocked);
    await choice(page, 2).click();
    await expectScene(page, story, puzzle.ending);
    await action(page, 'back').click();
    await expectScene(page, story, unlocked);
    await choice(page, 2).click();
    await readEnding(page, story, puzzle.ending);
    await action(page, 'menu').click();
    await startBranch();
  });
}

test('Teens: support is available before reading and both dialogs preserve the current decision', async ({ page }) => {
  const { stories } = await import('../teens/stories.mjs');
  const story = stories.find(item => item.id === 'dm');
  const saturday = { ...story.choices[1], choices: [] };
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
  await action(page, 'read').click();
  await choice(page, 1).click();
  await checkSupport();
  await expectSaturday(page, story, saturday);
  await page.getByRole('link', { name: '使い方' }).click();
  const guide = page.getByRole('dialog', { name: '使い方' });
  await expect(guide.locator('.howto-steps')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
  await expectSaturday(page, story, saturday);
});

test('Teens: all six screens allow an immediate exit', async ({ page }) => {
  await page.goto('/teens/');
  const controls = readingPath(page, 'job');
  for (let count = 1; count <= controls.length; count++) {
    for (const control of controls.slice(0, count)) await control.click();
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
  for (const control of readingPath(page, 'post')) {
    await control.click();
    expect(await state()).toEqual(before);
  }
  await expect(action(page, 'retry')).toBeVisible();
  expect(sent).toEqual([]);
  await page.reload();
  await expect(page.locator('[data-story]')).toHaveCount(storyIds.length);
  await expect(action(page, 'retry')).toHaveCount(0);
});

test('Teens: keyboard readers can revisit each scene and ask for help from an answer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/teens/');
  const { stories } = await import('../teens/stories.mjs');
  const story = stories.find(item => item.id === 'record');
  const cover = storyButton(page, story.id);
  await expect(cover).toBeInViewport({ ratio: 1 });
  for (const control of readingPath(page, story.id)) await control.press('Enter');
  const support = action(page, 'support');
  await support.press('Enter');
  const dialog = page.locator('#support');
  await expect(dialog.getByRole('link', { name: '#8891' })).toHaveAttribute('href', 'tel:%238891');
  await dialog.getByRole('button', { name: '閉じる' }).press('Enter');
  await expect(support).toBeFocused();
  const branch = story.choices[0];
  const ending = branch.choices[1];
  for (const scene of [ending.perspective, ending, branch, story, story.opening]) {
    await action(page, 'back').press('Enter');
    await expectScene(page, story, scene);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  }
  await action(page, 'read').press('Enter');
  await choice(page, 0).press('Enter');
  await choice(page, 0).press('Enter');
  await expectScene(page, story, branch.choices[0]);
  await action(page, 'menu').press('Enter');
  await expect(cover).toBeFocused();
});

async function startDm(page) {
  const { stories } = await import('../teens/stories.mjs');
  const { investigations } = await import('../teens/investigations.mjs');
  const story = stories.find(item => item.id === 'dm');
  await storyButton(page, story.id).click();
  await expectSaturday(page, story, story.opening);
  await action(page, 'read').click();
  await expectSaturday(page, story, story);
  return { story, puzzle: investigations.dm };
}

async function expectSaturday(page, story, scene) {
  await expectScene(page, story, scene);
  await expect(page.locator('main')).not.toContainText(/児童ポルノ|犯罪|法律|違法|処罰/);
  await expect(action(page, 'investigate')).toHaveCount(0);
}

async function openMessages(page, story, puzzle, first) {
  await choice(page, first).click();
  // The second decision belongs after Sunday's discovery, not the reconciliation.
  await expectSaturday(page, story, { ...story.choices[first], choices: [] });
  await action(page, 'night').click();
  await expectScreen(page, puzzle.morning.time, ...puzzle.morning.text.split('\n'), '児童ポルノ', '提供');
  await expect(page.locator('[data-choice]')).toHaveCount(0);
  await action(page, 'investigate').click();
  await expectScreen(page, puzzle.question, puzzle.lead);
  await expect(page.locator('[data-choice]')).toHaveCount(0);
}

async function expectDmChoices(page, puzzle, choices) {
  await expectScreen(page, ...puzzle.discovery.split('\n'));
  await expect(page.locator('.totals dd')).toHaveText(['0件', '2件', '1件']);
  await expect(page.locator('[data-choice]')).toHaveCount(choices.length);
  for (const [index, option] of choices.entries()) {
    await expect(choice(page, index)).toContainText(option.label);
  }
}

async function expectRule(page, puzzle, flag) {
  await expect(page.locator('[data-condition]')).toHaveCount(6);
  for (const item of puzzle.conditions) {
    const button = condition(page, item.id);
    await expect(button).toContainText(item.label);
    await expect(button).toHaveAttribute('aria-pressed', String(item[flag]));
  }
}

async function submitIncorrectDm(page, puzzle, candidates = puzzle.conditions.filter(item => item.initial !== item.required)) {
  await action(page, 'connect').click();
  const hint = page.locator('main .hint');
  await expect(hint).toBeVisible();
  const text = await hint.textContent();
  expect(candidates.some(item => text.includes(item.example) && text.includes(item.explanation))).toBe(true);
  await expect(action(page, 'assist')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(puzzle.discovery.split('\n')[0]);
  await expect(page.locator('[data-person], [data-choice]')).toHaveCount(0);
}

test('Teens dm: help explains the messages and keeps all four ordinary endings available', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  for (const [first, branch] of story.choices.entries()) {
    for (const [second, ending] of branch.choices.entries()) {
      await test.step(`choices ${first + 1} → help → ${second + 1}`, async () => {
        await openMessages(page, story, puzzle, first);
        await submitIncorrectDm(page, puzzle);
        await action(page, 'assist').click();
        await expectDmChoices(page, puzzle, branch.choices);
        await choice(page, second).click();
        await readEnding(page, story, ending);
        await action(page, 'retry').click();
        await expectSaturday(page, story, story);
      });
    }
  }
});

async function correctInitialRule(page, puzzle, keyboard = false) {
  for (const item of puzzle.conditions) {
    if (item.initial === item.required) continue;
    const button = condition(page, item.id);
    if (keyboard) await button.press('Enter');
    else await button.click();
  }
  await expectRule(page, puzzle, 'required');
}

async function expectPeople(page, selected) {
  await expect(page.locator('[data-person]')).toHaveCount(3);
  for (const id of ['a', 'b', 'c']) {
    await expect(person(page, id)).toHaveAttribute('aria-pressed', String(selected.includes(id)));
  }
  await expect(page.locator('[data-choice], .totals')).toHaveCount(0);
}

test('Teens dm: changing a condition tests the draft against the corresponding counterexample', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  await openMessages(page, story, puzzle, 1);
  await expectRule(page, puzzle, 'initial');
  await expect(action(page, 'assist')).toBeHidden();
  await expect(page.locator('main')).not.toContainText(story.answer);
  await submitIncorrectDm(page, puzzle);
  const classPhoto = page.locator('[data-example="content"]');
  await expect(classPhoto).toHaveAccessibleName('集合写真、不一致');
  await correctInitialRule(page, puzzle);
  await expect(classPhoto).toHaveAccessibleName('集合写真、一致');

  // A rule can miss a necessary condition or add a restriction that does not apply.
  for (const item of puzzle.conditions) {
    const button = condition(page, item.id);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', String(!item.required));
    await submitIncorrectDm(page, puzzle, [item]);
    await button.click();
  }
  await classPhoto.click();
  await expect(page.locator('.comparison dd')).toHaveText(['含めない', '当たらない']);
  await condition(page, 'content').click();
  await expect(page.locator('.comparison dd')).toHaveText(['含める', '当たらない']);
  await condition(page, 'content').click();
  await action(page, 'connect').click();
  await expectPeople(page, []);
});

test('Teens dm: both senders must be identified and progress lasts only for this visit', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  await openMessages(page, story, puzzle, 1);
  await correctInitialRule(page, puzzle);
  await action(page, 'connect').click();
  await expectPeople(page, []);
  const reveal = action(page, 'reveal');
  await person(page, 'a').click();
  await reveal.click();
  await expect(page.locator('main .hint')).toHaveText(/\S/);
  await expectPeople(page, ['a']);
  await person(page, 'b').click();
  await person(page, 'c').click();
  await reveal.click();
  await expect(page.locator('main .hint')).toHaveText(/\S/);
  await expectPeople(page, ['a', 'b', 'c']);
  await person(page, 'c').click();
  await reveal.click();

  const unlocked = branch => [...branch.choices, puzzle.ending];
  await expectDmChoices(page, puzzle, unlocked(story.choices[1]));
  await expect(page.locator('.identities strong')).toHaveText(['ミオ', 'アオ', '陸']);
  await expect(page.locator('.unsent del')).toHaveText('じゃあ、私たちはゼロじゃん');
  await action(page, 'back').click();
  await expectPeople(page, ['a', 'b']);
  await action(page, 'back').click();
  await expectRule(page, puzzle, 'required');
  await action(page, 'connect').click();
  await expectPeople(page, ['a', 'b']);
  await reveal.click();
  await choice(page, 2).click();
  await readEnding(page, story, puzzle.ending);

  await action(page, 'retry').click();
  await openMessages(page, story, puzzle, 0);
  await expectRule(page, puzzle, 'required');
  await action(page, 'connect').click();
  await expectPeople(page, ['a', 'b']);
  await reveal.click();
  await expectDmChoices(page, puzzle, unlocked(story.choices[0]));
  await action(page, 'menu').click();
  await startDm(page);
  await openMessages(page, story, puzzle, 0);
  await expectRule(page, puzzle, 'initial');
  await submitIncorrectDm(page, puzzle);
  await action(page, 'assist').click();
  await expectDmChoices(page, puzzle, story.choices[0].choices);
  await action(page, 'back').click();
  await correctInitialRule(page, puzzle);
  await action(page, 'connect').click();
  await expectPeople(page, []);
});

test('Teens dm: keyboard users can compare four timelines without leaving a trace', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  const { ending } = puzzle;
  const snapshot = () => page.evaluate(() => ({
    url: location.href, history: history.state, entries: history.length,
    local: { ...localStorage }, session: { ...sessionStorage }, cookies: document.cookie,
  }));
  const before = await snapshot();
  const sent = [];
  page.on('request', req => sent.push(req.url()));
  page.on('websocket', socket => sent.push(socket.url()));
  await openMessages(page, story, puzzle, 0);
  await correctInitialRule(page, puzzle, true);
  await action(page, 'connect').press('Enter');
  await person(page, 'b').press('Enter');
  await person(page, 'a').press('Enter');
  await action(page, 'reveal').press('Enter');
  await choice(page, 2).press('Enter');
  await action(page, 'perspective').press('Enter');
  const totals = [
    ['0件', '2件', '1件'],
    ['0件', '2件', '0件'],
    ['0件', '1件', '0件'],
    ['0件', '0件', '0件'],
  ];
  await expect(page.locator('[data-shift]')).toHaveCount(totals.length);
  for (const [i, moment] of ending.replay.entries()) {
    const shift = page.locator(`[data-shift="${i}"]`);
    await expect(shift).toContainText(moment.label);
    await shift.press('Enter');
    await expectScreen(page, moment.who, moment.time, ...moment.text.split('\n'));
    await expect(page.locator('.totals dd')).toHaveText(totals[i]);
    await action(page, 'answer').press('Enter');
    await expectScreen(page, moment.advice);
    await action(page, 'back').press('Enter');
    await expectScreen(page, moment.time);
    await action(page, 'rewind').press('Enter');
    await expect(shift).toContainText('選択済み');
    await expect(shift.locator('.replay-result')).toContainText(`ミオ ${totals[i][1]} ／ アオ ${totals[i][2]}`);
    expect(await snapshot()).toEqual(before);
  }
  expect(sent).toEqual([]);
});
