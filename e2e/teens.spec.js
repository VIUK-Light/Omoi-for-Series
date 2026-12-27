const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce', storageState: { cookies: [], origins: [] } });

const storyIds = ['dm', 'job', 'post', 'record', 'login', 'account', 'album', 'bike'];
const storyButton = (page, id) => page.locator(`[data-story="${id}"]`);
const choice = (page, index) => page.locator(`[data-choice="${index}"]`);
const reply = (page, index) => page.locator(`[data-reply="${index}"]`);
const difference = (page, id) => page.locator(`[data-difference="${id}"]`);
const person = (page, id) => page.locator(`[data-person="${id}"]`);
const action = (page, name) => page.locator(`[data-action="${name}"]`);

const roleButton = (page, role) => page.locator(`[data-role="${role}"]`);
const findRoute = (stories, id) => id === 'fan'
  ? stories.find(story => story.id === 'job').fan : stories.find(story => story.id === id);

function openingPath(page, id) {
  if (id === 'job' || id === 'fan') {
    return [storyButton(page, 'job'), roleButton(page, id === 'fan' ? 'fan' : 'performer')];
  }
  return [storyButton(page, id)];
}

function readingPath(page, id) {
  return [
    ...openingPath(page, id), action(page, 'read'), choice(page, 0), choice(page, 1),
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
  await expect(main).not.toContainText(story.reflection?.question ?? story.answer);
  if (story.crime) await expect(main).not.toContainText(story.crime);
  await expect(main.locator('details.background')).toHaveCount(0);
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
  await expect(page.locator('[data-shift]')).toHaveCount(0);
  const later = page.locator('main details.later');
  await expect(later).toHaveJSProperty('open', false);
  await expect(action(page, story.id === 'dm' ? 'epilogue' : 'answer')).toBeEnabled();
  await expect(later.locator('summary')).toContainText('一週間後を読む');
  await later.locator('summary').click();
  await expect(later).toHaveJSProperty('open', true);
  await expect(later).toContainText(ending.later, { useInnerText: true });
  await expect(page.locator('main')).not.toContainText(ending.advice);
  const main = page.locator('main');
  if (story.id === 'dm') {
    await expect(action(page, 'answer')).toHaveCount(0);
    await action(page, 'epilogue').click();
    await expectScreen(page, '六十年後', '別れたきり', '一生後悔した', 'BAD END');
    await expect(page.locator('main .law')).toHaveCount(0);
  }
  await expect(action(page, 'answer')).toHaveText(story.reflection ? 'この選択を振り返る' : 'こたえを見る');
  await action(page, 'answer').click();
  if (story.reflection) {
    const { question, context, example, nextStep } = story.reflection;
    await expectScreen(page, ending.advice, question, context, example, nextStep);
    await expect(main.locator('.law')).toHaveCount(0);
    await expect(main).not.toContainText('こたえ');
  } else {
    await expectScreen(page, ending.advice, story.answer, story.crime, story.reason, story.reply, story.repair);
    const law = main.getByRole('link', { name: story.law });
    await expect(law).toHaveAttribute('href', story.lawUrl);
    await expect(law).toHaveAttribute('rel', /\bnoreferrer\b/);
  }
  const background = main.locator('details.background');
  if (story.id === 'dm') {
    await expect(background).toHaveCount(0);
    return;
  }
  await expect(background).toHaveJSProperty('open', false);
  await background.locator('summary').click();
  await expect(background).toContainText(story.background.note, { useInnerText: true });
  for (const source of story.background.sources) {
    const link = background.getByRole('link', { name: source.name });
    await expect(link).toHaveAttribute('href', source.url);
    await expect(link).toHaveAttribute('rel', /\bnoreferrer\b/);
  }
}

test('Teens: readers can check the topics separately from the spoiler-free covers', async ({ page }) => {
  const { stories } = await import('../teens/stories.mjs');
  await page.goto('/teens/');
  const topics = page.locator('details#topics');
  await expect(topics).toHaveJSProperty('open', false);
  await expect(page.locator('[data-story]')).toHaveCount(storyIds.length);
  const labels = await page.locator('.play-type').allTextContents();
  expect(new Set(labels.filter(Boolean)).size).toBe(stories.length);
  for (const story of stories) {
    const cover = storyButton(page, story.id);
    await expect(cover).toBeVisible();
    await expect.poll(() => cover.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    await expect(cover).toContainText(story.title);
    await expect(cover).toContainText(story.teaser);
    await expect(cover).not.toContainText(story.topic);
  }
  await topics.locator('summary').click();
  await expect(topics).toHaveJSProperty('open', true);
  for (const story of stories) await expect(topics).toContainText(story.topic, { useInnerText: true });
});

// Try a plausible mistake, then reach the extra ending without leaving the scene.
const routes = {
  job: [['sora', 'friend', 'yuu', 'guess'], ['undo', 'fact']],
  fan: [['ticket', 'name', 'diary', 'three'], ['chat', 'name']],
  post: [['monitor'], ['next', 'host', 'aside', 'monitor']],
  record: [['stop'], ['earlier', 'stop'], ['earlier', 'stop']],
  login: [['focus', 'quote'], ['seat', 'sns']],
  account: [['swap', 'last', 'swap'], ['next', 'swap']],
  album: [['unfold', 'down', 'down'], ['desk']],
  bike: [['florist', 'mika', 'self', 'rain2'], ['umbrella', 'rain1']],
};

async function solveGame(page, id, game) {
  const check = action(page, 'check');
  const unlock = action(page, 'unlock');
  await expectScreen(page, game.title, game.submit);
  const board = page.locator('main .board');
  await expect(board).toBeVisible();
  const initial = await board.innerHTML();
  for (const moves of routes[id]) {
    await check.press('Enter');
    await expect(page.locator('main .feedback')).toHaveText(/\S/);
    await expect(unlock).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(game.resultTitle);
    for (const move of moves) {
      await board.locator(`[data-move="${move}"]`).press('Enter');
      await expect(board.locator('button:focus')).toHaveCount(1);
    }
  }
  const solved = await board.innerHTML();
  expect(solved).not.toEqual(initial);
  await action(page, 'skip').click();
  await expect(choice(page, 2)).toHaveCount(0);
  await action(page, 'investigate').click();
  expect(await board.innerHTML()).toEqual(solved);
  await check.click();
  await expectScreen(page, game.resultTitle, game.result);
  await action(page, 'back').click();
  expect(await board.innerHTML()).toEqual(solved);
  await check.click();
  await unlock.click();
}

for (const id of Object.keys(routes)) {
  test(`Teens ${id}: each ending and perspective precede the advice, retry returns to the first choice`, async ({ page }) => {
    const { stories } = await import('../teens/stories.mjs');
    const story = findRoute(stories, id);
    await page.goto('/teens/');
    for (const control of openingPath(page, id)) await control.click();
    await expectScene(page, story, story.opening);
    await action(page, 'read').click();
    await expectScene(page, story, story);

    for (const [first, branch] of story.choices.entries()) {
      for (const [second, ending] of branch.choices.entries()) {
        await test.step(`choices ${first + 1} → ${second + 1}`, async () => {
          await choice(page, first).click();
          await expectScene(page, story, branch);
          await expect(action(page, 'investigate')).toHaveCount(id === 'fan' ? 0 : 1);
          await choice(page, second).click();
          await readEnding(page, story, ending);
          await action(page, 'retry').click();
          await expectScene(page, story, story);
        });
      }
    }
  });

  test(`Teens ${id}: the story game unlocks a third choice for this visit`, async ({ page }) => {
    const { stories } = await import('../teens/stories.mjs');
    const { investigations } = await import('../teens/investigations.mjs');
    const { games } = await import('../teens/games/index.mjs');
    const story = findRoute(stories, id);
    const puzzle = investigations[id];
    const branch = puzzle.atFirstChoice ? story : story.choices[1];
    const unlocked = { ...branch, choices: [...branch.choices, puzzle.ending] };

    async function startBranch() {
      for (const control of openingPath(page, id)) await control.click();
      await action(page, 'read').click();
      if (!puzzle.atFirstChoice) await choice(page, 1).click();
      await expectScene(page, story, branch);
    }

    await page.goto('/teens/');
    await startBranch();
    await action(page, 'investigate').click();
    await solveGame(page, id, games[id]);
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

for (const first of ['job', 'fan']) {
  test(`Teens concert: play ${first} first, cross paths, then change just one ending`, async ({ page }) => {
    const { stories } = await import('../teens/stories.mjs');
    const { investigations } = await import('../teens/investigations.mjs');
    const { games } = await import('../teens/games/index.mjs');
    const second = first === 'job' ? 'fan' : 'job';
    const firstStory = findRoute(stories, first);
    const secondStory = findRoute(stories, second);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/teens/');
    await storyButton(page, 'job').click();
    await expectScreen(page, '演者のレンで遊ぶ', 'ファンのミナで遊ぶ');
    await expect(action(page, 'together')).toHaveCount(0);
    await roleButton(page, 'fan').press('Enter');
    await action(page, 'back').press('Enter');
    await expect(page.locator('main h1')).toBeFocused();
    await roleButton(page, first === 'job' ? 'performer' : 'fan').press('Enter');
    await expectScene(page, firstStory, firstStory.opening);
    for (const control of readingPath(page, first).slice(2)) await control.press('Enter');

    // Finding the game from a normal ending must return to the right decision.
    await action(page, 'search').click();
    await solveGame(page, first, games[first]);
    await expect(choice(page, 2)).toBeFocused();
    await choice(page, 2).click();
    await readEnding(page, firstStory, investigations[first].ending);
    const advance = action(page, 'continue');
    await expect(advance).toHaveText(second === 'fan' ? 'ファンのミナで遊ぶ' : '演者のレンで遊ぶ');
    await advance.click();
    await expectScene(page, secondStory, secondStory.opening);
    await action(page, 'read').click();
    await expectScene(page, secondStory, secondStory);
    await choice(page, 0).click();
    await expectScene(page, secondStory, secondStory.choices[0]);
    await choice(page, 0).click();
    const initial = secondStory.choices[0].choices[0];
    await readEnding(page, secondStory, initial);
    await expect(advance).toHaveText('ふたりが見ていた景色を読む');
    await advance.press('Enter');

    const firstView = page.locator(`[data-view="${first === 'job' ? 'fan' : 'performer'}"]`);
    const secondView = page.locator(`[data-view="${first === 'job' ? 'performer' : 'fan'}"]`);
    await expect(firstView).toContainText(investigations[first].ending.otherView);
    await expect(secondView).toContainText(initial.otherView);
    await action(page, 'choose').click();
    await expect(page.locator('[data-role] small')).toContainText(['読了', '読了']);
    await roleButton(page, first === 'job' ? 'performer' : 'fan').click();
    await action(page, 'read').click();
    if (first === 'job') await choice(page, 1).click();
    await expect(choice(page, 2)).toContainText('選択済み');
    await action(page, 'roles').click();
    await roleButton(page, second === 'job' ? 'performer' : 'fan').click();
    await action(page, 'read').click();
    await choice(page, 1).click();
    await choice(page, 1).click();
    await action(page, 'perspective').click();
    await action(page, 'answer').click();
    await advance.click();
    await expect(firstView).toContainText(investigations[first].ending.otherView);
    await expect(secondView).toContainText(secondStory.choices[1].choices[1].otherView);
    await expect(secondView).not.toContainText(initial.otherView);
    await action(page, 'back').click();
    await action(page, 'together').click();
    await expect(secondView).toContainText(secondStory.choices[1].choices[1].otherView);
    await action(page, 'menu').click();
    await expect(storyButton(page, 'job')).toBeFocused();
    await storyButton(page, 'job').click();
    await expect(page.locator('main')).not.toContainText('読了');
    await expect(action(page, 'together')).toHaveCount(0);
  });
}

test('Teens: a game can be found from a normal ending, restarted, or left to play another story', async ({ page }) => {
  await page.goto('/teens/');
  for (const control of readingPath(page, 'login')) await control.click();
  await action(page, 'search').click();
  const focus = page.locator('[data-move="focus"]');
  await focus.click();
  await page.locator('[data-move="quote"]').click();
  await page.locator('[data-move="seat"]').click();
  const seat = page.locator('[data-move="seat"]');
  await page.locator('#help').click();
  await page.keyboard.press('Escape');
  await expect(seat).toHaveAttribute('aria-pressed', 'false');
  await action(page, 'reset').click();
  await expect(focus).toBeVisible();
  await expect(seat).toHaveCount(0);
  await focus.click();
  await action(page, 'menu').click();
  await storyButton(page, 'login').click();
  await action(page, 'read').click();
  await choice(page, 0).click();
  await action(page, 'investigate').click();
  await expect(focus).toBeVisible();
});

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
  const statistics = guide.locator('details').filter({ hasText: /54\.8/ });
  await expect(statistics).toHaveJSProperty('open', false);
  await expect(guide.getByText(/54\.8/)).toBeHidden();
  await statistics.locator('summary').click();
  await expect(guide.getByText(/54\.8/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
  await expectSaturday(page, story, saturday);
});

test('Teens: all screens including the role picker allow an immediate exit', async ({ page }) => {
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
  for (const control of [...readingPath(page, 'post').slice(0, 3), action(page, 'investigate'),
    ...routes.post.flat().map(move => page.locator(`[data-move="${move}"]`)), action(page, 'check'),
    action(page, 'unlock'), choice(page, 2), action(page, 'perspective'), action(page, 'answer')]) {
    await control.click();
    expect(await state()).toEqual(before);
  }
  await expect(action(page, 'retry')).toBeVisible();
  for (const control of [action(page, 'menu'), ...readingPath(page, 'fan'), action(page, 'continue'),
    ...readingPath(page, 'job').slice(2), action(page, 'continue')]) {
    await control.click();
    expect(await state()).toEqual(before);
  }
  await expect(page.locator('[data-view]')).toHaveCount(2);
  expect(sent).toEqual([]);
  await page.reload();
  await expect(page.locator('[data-story]')).toHaveCount(storyIds.length);
  await expect(action(page, 'retry')).toHaveCount(0);
});

test('Teens: keyboard readers can revisit each scene and ask for help from an answer', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/teens/');
  const { stories } = await import('../teens/stories.mjs');
  const story = stories.find(item => item.id === 'bike');
  const cover = storyButton(page, story.id);
  await cover.focus();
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
  await expect(cover).toBeInViewport({ ratio: 1 });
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

async function expectBeforeReveal(page, ...lines) {
  await expectScreen(page, ...lines);
  await expect(page.locator('main')).not.toContainText(/児童ポルノ|提供|犯罪|法律|違法|処罰/);
  await expect(page.locator('.totals')).toHaveCount(0);
}

async function expectSaturday(page, story, scene) {
  await expectScene(page, story, scene);
  await expectBeforeReveal(page);
  await expect(action(page, 'investigate')).toHaveCount(0);
}

async function openMessages(page, story, puzzle, first, response = first) {
  await choice(page, first).click();
  await expectSaturday(page, story, { ...story.choices[first], choices: [] });
  await expectBeforeReveal(page, '半年記念日', '別れよう');
  await action(page, 'night').click();
  const { night, morning } = puzzle;
  await expectBeforeReveal(page, night.time, ...night.text.split('\n'), 'AV', '陸にさえバレなければ');
  await action(page, 'month').click();
  await expectBeforeReveal(page, '一か月後', '七か月記念日', 'カレンダー');
  await expectBeforeReveal(page, morning.time, ...morning.text.split('\n'));
  await expect(page.locator('[data-reply]')).toHaveCount(2);
  for (const [index, option] of morning.replies.entries()) {
    await expect(reply(page, index)).toContainText(option.label);
  }
  await reply(page, response).click();
  await expectBeforeReveal(page, ...morning.replies[response].response.split('\n'), morning.concern, ...morning.thought.split('\n'));
  await expect(page.locator('main .post')).toHaveCount(0);
  await expect(action(page, 'respond')).toHaveText(morning.answer + 'と返す');
  await action(page, 'respond').click();
  await expectBeforeReveal(page, morning.answer, ...morning.followUp.split('\n'), ...puzzle.caseText.split('\n'));
  await action(page, 'investigate').click();
  await expectBeforeReveal(page, puzzle.question, puzzle.lead);
  await expect(page.locator('[data-choice]')).toHaveCount(0);
  await expect(page.locator('[data-difference]')).toHaveCount(4);
  for (const item of puzzle.differences) await expect(difference(page, item.id)).toContainText(item.label);
}

async function expectCall(page, puzzle) {
  await expectScreen(page, '陸からの電話', ...puzzle.call.split('\n'), '犯罪', '真帆もだよ', 'もう付き合えない');
  await expect(page.locator('main')).not.toContainText(/児童ポルノ|提供/);
  await expect(page.locator('.totals, [data-choice]')).toHaveCount(0);
}

async function expectDmChoices(page, puzzle, choices) {
  await expectCall(page, puzzle);
  await page.locator('[data-doubt]').first().click();
  await expectScreen(page, ...puzzle.discovery.split('\n'), '犯罪', '児童ポルノ', '提供');
  await expect(page.locator('.totals dd')).toHaveText(['0件', '2件', '1件']);
  await expect(page.locator('[data-choice]')).toHaveCount(choices.length);
  for (const [index, option] of choices.entries()) {
    await expect(choice(page, index)).toContainText(option.label);
  }
}

async function compare(page, puzzle, id) {
  const item = puzzle.differences.find(option => option.id === id);
  const button = difference(page, id);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-difference][aria-pressed="true"]')).toHaveCount(1);
  await expectBeforeReveal(page, ...item.quote.split('\n'), ...item.thought.split('\n'));
}

async function expectSentence(page, puzzle, pairs) {
  await expectBeforeReveal(page, ...puzzle.lastLine.split('\n'));
  await expect(page.locator('[data-person]')).toHaveCount(3);
  await expect(page.locator('[data-pair]')).toHaveCount(pairs.length);
  for (const pair of pairs) await expect(page.locator(`[data-pair="${pair}"]`)).toBeVisible();
}

async function addPair(page, from, to) {
  await person(page, from).click();
  await person(page, to).click();
}

async function expectFeedback(page, puzzle, pairs) {
  await expect(page.locator('main .hint')).toHaveText(/\S/);
  await expectSentence(page, puzzle, pairs);
}

test('Teens dm: two distinct comparisons are needed and all four keep the discovery hidden', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  await openMessages(page, story, puzzle, 1);
  const connect = action(page, 'connect');
  await expect(connect).toBeDisabled();
  for (let i = 0; i < 2; i++) {
    await compare(page, puzzle, 'consent');
    await expect(connect).toBeDisabled();
  }
  for (const id of ['age', 'forward', 'money']) {
    await compare(page, puzzle, id);
    await expect(connect).toBeEnabled();
  }
  await connect.click();
  await expectSentence(page, puzzle, []);
  await addPair(page, 'アオ', 'ミオ');
  await addPair(page, 'ミオ', 'アオ');
  await action(page, 'reveal').click();
  for (const item of puzzle.differences) {
    await expectCall(page, puzzle);
    const doubt = page.locator(`[data-doubt="${item.id}"]`);
    await expect(doubt).toContainText(item.label);
    await doubt.click();
    await expectScreen(page, item.label, item.response, '児童ポルノ', '提供');
    await action(page, 'back').click();
  }
  await action(page, 'back').click();
  await action(page, 'back').click();
  await expectBeforeReveal(page, puzzle.question, puzzle.lead);
  await expect(connect).toBeEnabled();
});

test('Teens dm: help preserves the four ordinary endings without revealing the new reply', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  for (const [first, branch] of story.choices.entries()) {
    for (const [second, ending] of branch.choices.entries()) {
      await test.step(`choices ${first + 1} → help → ${second + 1}`, async () => {
        await openMessages(page, story, puzzle, first, second);
        await compare(page, puzzle, 'forward');
        await compare(page, puzzle, 'age');
        await action(page, 'connect').click();
        await expectSentence(page, puzzle, []);
        await action(page, 'reveal').click();
        await expectFeedback(page, puzzle, []);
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

test('Teens dm: both directions matter, notifications and duplicate pairs do not count', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  await openMessages(page, story, puzzle, 0);
  await compare(page, puzzle, 'money');
  await compare(page, puzzle, 'consent');
  const connect = action(page, 'connect');
  const reveal = action(page, 'reveal');
  const assist = action(page, 'assist');
  await connect.click();
  await expectSentence(page, puzzle, []);
  await expect(assist).toBeHidden();
  await addPair(page, 'ミオ', '陸');
  await expectFeedback(page, puzzle, []);
  await expect(assist).toBeHidden();
  const first = ['ミオ-アオ'];
  const both = [...first, 'アオ-ミオ'];
  await addPair(page, 'ミオ', 'アオ');
  await expectSentence(page, puzzle, first);
  await addPair(page, 'ミオ', 'アオ');
  await expectFeedback(page, puzzle, first);
  await expect(assist).toBeHidden();
  await reveal.click();
  await expectFeedback(page, puzzle, first);
  await assist.click();
  await expectDmChoices(page, puzzle, story.choices[0].choices);
  await action(page, 'back').click();
  await expectCall(page, puzzle);
  await action(page, 'back').click();
  await expectSentence(page, puzzle, first);
  await action(page, 'back').click();
  await expectBeforeReveal(page, puzzle.question);
  await expect(connect).toBeEnabled();
  await connect.click();
  await expectSentence(page, puzzle, first);
  await addPair(page, 'アオ', 'ミオ');
  await expectSentence(page, puzzle, both);
  await reveal.click();

  await expect(page.locator('[data-doubt]')).toHaveCount(2);
  await expect(page.locator('[data-doubt="forward"], [data-doubt="age"]')).toHaveCount(0);
  const unlocked = branch => [...branch.choices, puzzle.ending];
  await expectDmChoices(page, puzzle, unlocked(story.choices[0]));
  await action(page, 'back').click();
  await expectCall(page, puzzle);
  await action(page, 'back').click();
  await expectSentence(page, puzzle, both);
  await reveal.click();
  await expectCall(page, puzzle);
  await page.locator('[data-doubt]').first().click();
  await choice(page, 2).click();
  await readEnding(page, story, puzzle.ending);

  await action(page, 'retry').click();
  await openMessages(page, story, puzzle, 1);
  await expect(connect).toBeEnabled();
  await connect.click();
  await expectSentence(page, puzzle, both);
  await reveal.click();
  await expectDmChoices(page, puzzle, unlocked(story.choices[1]));
  await action(page, 'menu').click();
  await startDm(page);
  await openMessages(page, story, puzzle, 0);
  await expect(connect).toBeDisabled();
  await compare(page, puzzle, 'forward');
  await compare(page, puzzle, 'consent');
  await connect.click();
  await expectSentence(page, puzzle, []);
  await expect(assist).toBeHidden();
  await reveal.click();
  await assist.click();
  await expectDmChoices(page, puzzle, story.choices[0].choices);
});

test('Teens dm: keyboard users reach the epilogue without rewinding or leaving a trace', async ({ page }) => {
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
  for (const id of ['age', 'money']) await difference(page, id).press('Enter');
  await action(page, 'connect').press('Enter');
  for (const id of ['アオ', 'ミオ', 'ミオ', 'アオ']) await person(page, id).press('Enter');
  await expectSentence(page, puzzle, ['アオ-ミオ', 'ミオ-アオ']);
  await action(page, 'reveal').press('Enter');
  await expectCall(page, puzzle);
  await page.locator('[data-doubt="money"]').press('Enter');
  await choice(page, 2).press('Enter');
  await action(page, 'perspective').press('Enter');
  await expect(page.locator('[data-shift]')).toHaveCount(0);
  await action(page, 'epilogue').press('Enter');
  const { epilogue } = puzzle;
  await expectScreen(page, epilogue.title, epilogue.time, ...epilogue.text.split('\n'), 'BAD END');
  await action(page, 'answer').press('Enter');
  await expectScreen(page, ending.advice, story.answer);
  await action(page, 'back').press('Enter');
  await expectScreen(page, 'BAD END');
  await action(page, 'back').press('Enter');
  await expectScreen(page, ending.perspective.who, ending.perspective.time);
  expect(await snapshot()).toEqual(before);
  expect(sent).toEqual([]);
});
