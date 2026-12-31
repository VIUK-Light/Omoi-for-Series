const { test, expect } = require('@playwright/test');

test.use({ reducedMotion: 'reduce', storageState: { cookies: [], origins: [] } });

const storyIds = ['dm', 'call', 'record', 'print', 'ticket', 'bank'];
const catalog = import('../teens/library.mjs');

const storyButton = (page, id) => page.locator(`[data-story="${id}"]`);
const choice = (page, index) => page.locator(`[data-choice="${index}"]`);
const action = (page, name) => page.locator(`[data-action="${name}"]`);

const findRoute = (stories, id) => stories.find(story => story.id === id);

function readingPath(page, id) {
  return [
    storyButton(page, id), action(page, 'read'), choice(page, 0), choice(page, 1),
    action(page, 'perspective'), ...(id === 'record' ? [action(page, 'epilogue')] : []), action(page, 'answer'),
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
  if (story.id !== 'dm') await expect(main.locator('section > svg.scene-art')).toBeVisible();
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

async function expectPicture(picture, expected) {
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((svg, markup) => {
    const template = document.createElement('template');
    template.innerHTML = markup;
    return svg.isEqualNode(template.content.firstElementChild);
  }, expected)).toBe(true);
}

async function readEnding(page, story, ending, branch) {
  await expectScene(page, story, ending);
  if (story.showReply && ending.title) {
    await expect(page.locator('h1')).toHaveText(ending.title);
    await expect(page.locator('.outgoing')).toHaveText(ending.label);
  }
  await expect(page.locator('main')).not.toContainText(ending.advice);
  await expect(action(page, 'answer')).toHaveCount(0);
  await action(page, 'perspective').click();
  await expectScene(page, story, ending.perspective);
  await expect(page.locator('[data-shift]')).toHaveCount(0);
  const later = page.locator('main details.later');
  await expect(later).toHaveJSProperty('open', false);
  await expect(action(page, story.epilogue ? 'epilogue' : 'answer')).toBeEnabled();
  await expect(later.locator('summary')).toContainText('一週間後を読む');
  if (story.id === 'record') await expect(later.locator('small')).toHaveText('2月23日　僕の視点');
  await later.locator('summary').click();
  await expect(later).toHaveJSProperty('open', true);
  if (ending.laterTitle) await expect(later.locator('h2')).toHaveText(ending.laterTitle);
  const { episodeArt, investigations } = await catalog;
  const art = episodeArt(story, investigations[story.id]);
  await expectPicture(later.locator('svg.scene-art'), art.later(ending));
  await expect(later).toContainText(ending.later, { useInnerText: true });
  if (story.id === 'record' && ending === story.choices[0].choices[0]) {
    await expect(later).toContainText('その先の人の名前、聞いて');
    await expect(later).toContainText('こっちから圭に聞くね');
  }
  await expect(page.locator('main')).not.toContainText(ending.advice);
  const main = page.locator('main');
  if (story.epilogue) {
    await expect(action(page, 'answer')).toHaveCount(0);
    await action(page, 'epilogue').click();
    await expectScene(page, story, story.epilogue);
    await expectPicture(page.locator('main section > svg.scene-art'), art.epilogue);
    if (story.id === 'record') {
      const visit = ending === story.choices[1].choices[1]
        ? /^春にファミレスで聞かれてから一週間後、父と警察署に行った。/
        : /^あのあと、春はお姉さんと警察に相談した。/;
      await expect(main.locator('.prose > p').first()).toHaveText(visit);
      await expectScreen(page, '僕宛ての封筒', '家庭裁判所', '調査官と面接する日時',
        '紙を受け取った父が、カレンダーに丸をつけた。', '僕は圭にしか送ってないのに', 'あなたには失望した……');
      await expect(main).not.toContainText('逮捕');
      await expect(main.locator('.chat-messages p')).toHaveText([
        '圭：お前んとこにも届いた？', '僕：何が？', '圭：家庭裁判所のやつ',
        '僕：……うん', '圭：俺んちにも来た。親に全部バレた',
        '僕：そういえば、お前が動画送ったやつは？',
        '圭：部活のグループに流したやつ？',
        '僕：うん',
        '圭：あいつも警察に呼ばれたって。学校にも知られて、最近は部活にも来てないらしい',
        '僕：動画は？',
        '圭：グループからは消したって',
        '僕：保存したやつも全員消したの？',
        '圭：知らん',
      ]);
      await expect(main.locator('.chat-draft')).toHaveText('未送信だから誰にも見せんなって言ったじゃん');
      await expect(main.locator('.closing-chat > p').last()).toHaveText('春も、僕に同じことを言っていた。');
    }
  }
  await expect(action(page, 'answer')).toHaveText(story.reflection ? 'この選択を振り返る' : 'こたえを見る');
  await action(page, 'answer').click();
  await expectPicture(main.locator('section > svg.scene-art'), art.answer(ending));
  if (story.reflection) {
    const { question, context, example, nextStep } = story.reflection;
    await expectScreen(page, ending.advice, question, context, ending.example ?? example, nextStep);
    await expect(main.locator('.later-summary')).toHaveCount(0);
    await expect(main.locator('.law')).toHaveCount(0);
    await expect(main).not.toContainText('こたえ');
  } else {
    await expect(main.locator('h1')).toHaveText(ending.answer ?? story.answer);
    await expectScreen(page, ending.advice, story.crime, story.reason, story.repair);
    await expect(main).not.toContainText('こんなふうに伝える');
    await expect(main.locator('blockquote')).toHaveCount(0);
    const law = main.getByRole('link', { name: story.law });
    await expect(law).toHaveAttribute('href', story.lawUrl);
    await expect(law).toHaveAttribute('rel', /\bnoreferrer\b/);
  }
  const background = main.locator('details.background');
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
  const { stories } = await catalog;
  await page.goto('/teens/');
  const topics = page.locator('details#topics');
  await expect(topics).toHaveJSProperty('open', false);
  await expect(page.locator('[data-story]')).toHaveCount(storyIds.length);
  expect(await page.locator('[data-story]').evaluateAll(covers => covers.map(c => c.dataset.story))).toEqual(storyIds);
  expect(stories.map(story => story.number)).toEqual([1, 2, 3, 4, 5, 6]);
  const labels = await page.locator('.play-type').allTextContents();
  expect(new Set(labels.filter(Boolean)).size).toBe(stories.length);
  for (const story of stories) {
    const cover = storyButton(page, story.id);
    await expect(cover).toBeVisible();
    await expect.poll(() => cover.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    await expect(cover.locator('.play-type')).toContainText('第' + story.number + '話');
    await expect(cover).toContainText(story.title);
    await expect(cover).toContainText(story.teaser);
    await expect(cover).not.toContainText(story.topic);
  }
  await topics.locator('summary').click();
  await expect(topics).toHaveJSProperty('open', true);
  await expect(topics.locator('dd')).toHaveText(stories.map(story => story.topic));
  await expect(topics.locator('dt')).toHaveText(stories.map(story => '第' + story.number + '話　' + story.title));
});

// Try a plausible mistake, then reach the extra ending without leaving the scene.
const routes = {
  print: [['flip-0', 'flip-1'], ['flip-2']],
  record: [['stop'], ['earlier', 'stop'], ['earlier', 'stop']],
  call: [['sat', 'sun'], ['mon']],
  ticket: [['guess-0-0', 'guess-1-1'], ['guess-2-0']],
  bank: [['sort-0-0', 'sort-1-1'], ['sort-2-2']],
};

async function solveGame(page, id, game) {
  const check = action(page, 'check');
  const unlock = action(page, 'unlock');
  const { stories, investigations, episodeArt } = await catalog;
  const art = episodeArt(findRoute(stories, id), investigations[id]);
  const picture = page.locator('main section > svg.scene-art');
  await expectScreen(page, game.title, game.submit);
  await expectPicture(picture, art.game);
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
  await expectPicture(picture, art.result);
  await action(page, 'back').click();
  await expectPicture(picture, art.game);
  expect(await board.innerHTML()).toEqual(solved);
  await check.click();
  await expectPicture(picture, art.result);
  await unlock.click();
}

for (const id of Object.keys(routes)) {
  test(`Teens ${id}: each ending and perspective precede the advice, retry returns to the first choice`, async ({ page }) => {
    const { stories, investigations } = await catalog;
    const story = findRoute(stories, id);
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
          await expect(action(page, 'investigate')).toHaveCount(investigations[id].atFirstChoice ? 0 : 1);
          await choice(page, second).click();
          await readEnding(page, story, ending, branch);
          await action(page, 'retry').click();
          await expectScene(page, story, story);
        });
      }
    }
  });

  test(`Teens ${id}: the story game unlocks a third choice for this visit`, async ({ page }) => {
    const { stories, investigations, games } = await catalog;
    const story = findRoute(stories, id);
    const puzzle = investigations[id];
    const branch = puzzle.atFirstChoice ? story : story.choices[1];
    const unlocked = { ...branch, choices: [...branch.choices, puzzle.ending] };

    async function startBranch() {
      await storyButton(page, id).click();
      await action(page, 'read').click();
      if (!puzzle.atFirstChoice) await choice(page, 1).click();
      await expectScene(page, story, branch);
      if (id === 'ticket') await expect(action(page, 'investigate')).toContainText(games[id].lead);
    }

    await page.goto('/teens/');
    await startBranch();
    await action(page, 'investigate').click();
    await solveGame(page, id, games[id]);
    await expectScene(page, story, unlocked);
    if (id === 'ticket') await expect(action(page, 'investigate')).toHaveText(games[id].replayLabel);
    await choice(page, 2).click();
    await expectScene(page, story, puzzle.ending);
    await action(page, 'back').click();
    await expectScene(page, story, unlocked);
    await choice(page, 2).click();
    await readEnding(page, story, puzzle.ending, puzzle.atFirstChoice ? undefined : branch);
    if (id === 'ticket') {
      await action(page, 'search').click();
      await expect(page.locator('main .board')).toBeVisible();
      await expect(page.locator('main')).not.toContainText(games[id].lead);
      await action(page, 'back').click();
    }
    await action(page, 'menu').click();
    await startBranch();
  });
}

test('Teens record: replaying the unlocked ending follows the current first choice', async ({ page }) => {
  const id = 'record';
  const firstReply = '店には入らないで。今日は帰って';
  const secondReply = '春に直接連絡しないで';
  const { games } = await catalog;
  await page.goto('/teens/');
  await storyButton(page, id).click();
  await action(page, 'read').click();
  for (const first of [0, 1]) {
    await choice(page, first).click();
    if (first === 0) {
      await action(page, 'investigate').click();
      await solveGame(page, id, games[id]);
    }
    // The same unlocked button leads to a different reply after switching branches.
    await expect(choice(page, 2).locator('small')).toHaveText('新しい選択肢');
    await choice(page, 2).click();
    const scene = page.locator('main .prose');
    if (id === 'record') {
      await expect(scene).toContainText('今日、圭から、友達に転送したって聞いた');
      await expect(scene.getByText('窓の外で、圭が自転車の向きを変えた。')).toHaveCount(first === 0 ? 1 : 0);
    }
    if (first === 0) {
      await expect(scene).toContainText(firstReply);
      await expect(scene).not.toContainText(secondReply);
      await action(page, 'perspective').click();
      if (id === 'record') await action(page, 'epilogue').click();
      await action(page, 'answer').click();
      await action(page, 'retry').click();
    } else {
      await expect(scene).not.toContainText(firstReply);
      await expect(scene).toContainText(secondReply);
      await action(page, 'back').click();
      await expect(choice(page, 2).locator('small')).toHaveText('選択済み');
      await action(page, 'back').click();
      await choice(page, 0).click();
      await expect(choice(page, 2).locator('small')).toHaveText('選択済み');
    }
  }
});

test('Teens ticket: returning after card three hides the answered question without unlocking a choice', async ({ page }) => {
  const { games } = await catalog;
  await page.goto('/teens/');
  await storyButton(page, 'ticket').click();
  await action(page, 'read').click();
  const investigate = action(page, 'investigate');
  await investigate.click();
  await page.locator('[data-move="guess-0-1"]').click();
  await action(page, 'skip').click();
  await expect(investigate).toContainText(games.ticket.lead);

  await investigate.click();
  await page.locator('[data-move="guess-2-0"]').click();
  await expect(page.locator('main')).toContainText('誰も言っていない。');
  await action(page, 'skip').click();
  await expect(investigate).toHaveText('三つの言葉を見返す');
  await expect(choice(page, 2)).toHaveCount(0);

  await investigate.click();
  await page.locator('[data-move="guess-1-0"]').click();
  await action(page, 'check').click();
  await expect(page.locator('main h1')).toHaveText(games.ticket.resultTitle);
  await action(page, 'back').click();
  await action(page, 'back').click();
  await expect(investigate).toHaveText(games.ticket.replayLabel);
  await expect(choice(page, 2)).toHaveCount(0);

  await investigate.click();
  await action(page, 'reset').click();
  await action(page, 'skip').click();
  await expect(investigate).toContainText(games.ticket.lead);
});

test('Teens ticket: the legal answer also preserves a skipped week and a change of reply', async ({ page }) => {
  const { stories } = await catalog;
  const story = findRoute(stories, 'ticket');
  await page.goto('/teens/');
  await storyButton(page, story.id).click();
  await action(page, 'read').click();
  await choice(page, 1).click();
  await choice(page, 0).click();
  await action(page, 'perspective').click();
  await action(page, 'answer').click();
  const summary = page.locator('main .later-summary');
  await expect(summary).toContainText(story.choices[1].choices[0].laterSummary);
  await expectScreen(page, '受け子', '110番', '#9110');
  await action(page, 'later').click();
  await expect(page.locator('details.later')).toHaveJSProperty('open', true);
  await action(page, 'answer').click();
  await expect(summary).toHaveCount(0);
  await action(page, 'rechoose').click();
  await choice(page, 1).click();
  await action(page, 'perspective').click();
  await action(page, 'answer').click();
  await expect(summary).toContainText(story.choices[1].choices[1].laterSummary);
  await expect(summary).not.toContainText('直樹');
  await expectScreen(page, '振り返った結末　2 / 5');
});

test('Teens print: only reading a reflection marks it complete, even for the third reply', async ({ page }) => {
  const { stories, investigations, games } = await catalog;
  const story = findRoute(stories, 'print');
  await page.goto('/teens/');
  await storyButton(page, story.id).click();
  await action(page, 'read').click();

  await choice(page, 0).click();
  await action(page, 'back').click();
  await expect(choice(page, 0).locator('small')).toHaveText('選択済み');
  await choice(page, 0).click();
  await choice(page, 0).click();
  await action(page, 'back').click();
  await expect(choice(page, 0).locator('small')).toHaveCount(0);
  await choice(page, 0).click();

  const summary = page.locator('.later-summary');
  async function skipWeek(ending, count) {
    await action(page, 'perspective').click();
    await action(page, 'answer').click();
    await expect(summary.locator('strong')).toHaveText('一週間後　莉子の視点');
    await expect(summary).toContainText(ending.laterSummary);
    await expect(page.locator('.review-count')).toHaveText(`振り返った結末　${count} / 5`);
  }
  await skipWeek(story.choices[0].choices[0], 1);
  await action(page, 'later').click();
  await expect(page.locator('details.later')).toHaveJSProperty('open', true);
  await action(page, 'answer').click();
  await expect(summary).toHaveCount(0);
  await action(page, 'rechoose').click();
  await expect(choice(page, 0).locator('small')).toHaveText('振り返り済み');
  await action(page, 'back').click();

  await action(page, 'investigate').click();
  await solveGame(page, story.id, games.print);
  await choice(page, 2).click();
  await action(page, 'back').click();
  await expect(choice(page, 2).locator('small')).toHaveText('新しい選択肢');
  await choice(page, 2).click();
  await skipWeek(investigations.print.ending, 2);
  await action(page, 'retry').click();
  await expect(choice(page, 2).locator('small')).toHaveText('振り返り済み');
});

test('Teens record: the family court letter appears even without opening the optional follow-up', async ({ page }) => {
  await page.goto('/teens/');
  await storyButton(page, 'record').click();
  await expectScreen(page, '二人とも十四歳', 'いいよ。でも、見るのは二人だけだよ', '自慢したかった', '圭に動画を送った');
  await action(page, 'read').click();
  await expectScreen(page, '部活のグループに流した');
  await choice(page, 0).click();
  await choice(page, 1).click();
  await action(page, 'perspective').click();
  await expectScreen(page, '圭の視点', '小学校のときの友達に動画を送った');
  await expect(page.locator('details.later')).toHaveJSProperty('open', false);
  await action(page, 'epilogue').click();
  await expectScreen(page, '僕宛ての封筒', '家庭裁判所', 'その日の夜、圭からLINEが来た。', 'あいつも警察に呼ばれたって', 'そこまで打って、消した。');
  await action(page, 'answer').click();
  await expectScreen(page, '第2条・第7条第2項、第6項', '「撮っていいよ」', '二人は14歳');
  await action(page, 'back').click();
  await expectScreen(page, '僕宛ての封筒', '家庭裁判所');
  await action(page, 'back').click();
  await expectScreen(page, '圭の視点');
});

test('Teens call: the skipped week is identified and can be read from the reflection', async ({ page }) => {
  await page.goto('/teens/');
  for (const control of readingPath(page, 'call')) await control.click();
  await expect(page.locator('.later-summary strong')).toHaveText('一週間後　奈緒の視点');
  await action(page, 'later').click();
  await expect(page.locator('details.later')).toHaveJSProperty('open', true);
  await action(page, 'answer').click();
  await expect(page.locator('.later-summary')).toHaveCount(0);
});

test('Teens call: reopening a log entry preserves progress, reset and leaving the story clear it', async ({ page }) => {
  await page.goto('/teens/');
  for (const control of readingPath(page, 'call')) await control.click();
  await expect(page.locator('.later-summary')).toContainText('寝たふり');
  await action(page, 'search').click();
  await expectScreen(page, '先週の火曜　航に返事をする前', '「最近、いっつも奈緒からかけてくれるよね」');
  await expect(action(page, 'skip')).toHaveText('火曜の選択に戻る');
  await action(page, 'reset').click();
  await action(page, 'back').click();
  await expect(page.locator('.later-summary')).toContainText('寝たふり');
  await action(page, 'search').click();
  const monday = page.locator('[data-move="mon"]');
  const chat = page.locator('.call-chat');
  await monday.click();
  await expect(chat).toContainText('もういい');
  await monday.click();
  await expect(chat).toHaveCount(0);
  await expect(monday).toContainText('確認済み');
  await monday.click();
  await page.locator('#help').click();
  await page.keyboard.press('Escape');
  await expect(monday).toHaveAttribute('aria-expanded', 'true');
  await action(page, 'skip').click();
  await expectScreen(page, '火曜　午後9時52分');
  await expect(choice(page, 2)).toHaveCount(0);
  await action(page, 'investigate').click();
  await expect(page.locator('main')).not.toContainText('先週の火曜');
  await expect(chat).toContainText('もういい');
  await action(page, 'reset').click();
  await expect(monday).toContainText('発信');
  await expect(chat).toHaveCount(0);
  await monday.click();
  await action(page, 'menu').click();
  await storyButton(page, 'call').click();
  await action(page, 'read').click();
  await action(page, 'investigate').click();
  await expect(monday).toContainText('発信');
  await expect(chat).toHaveCount(0);
});

test('Teens call: back through a solved log restores the same reflection and read state', async ({ page }) => {
  await page.goto('/teens/');
  await storyButton(page, 'call').click();
  await action(page, 'read').click();
  await choice(page, 1).click();
  await choice(page, 0).click();
  await action(page, 'perspective').click();
  await page.locator('details.later summary').click();
  await action(page, 'answer').click();
  const reflection = await page.locator('main .answer').innerHTML();
  await action(page, 'search').click();
  for (const day of ['sun', 'mon', 'sat']) await page.locator(`[data-move="${day}"]`).click();
  await action(page, 'check').click();
  await action(page, 'back').click();
  await expectScreen(page, '私からかけた電話', '先週の火曜');
  await action(page, 'back').click();
  expect(await page.locator('main .answer').innerHTML()).toBe(reflection);
  await expect(page.locator('.later-summary')).toHaveCount(0);
  await action(page, 'search').click();
  await action(page, 'check').click();
  await action(page, 'unlock').click();
  await expect(choice(page, 2)).toBeFocused();
  await expect(choice(page, 2)).toContainText('昨日、なんで私からかけたか分かる？');
});

const supportContacts = [
  ['#9110', 'tel:%239110'],
  ['#8891', 'tel:%238891'],
  ['0120-0-78310', 'tel:0120078310'],
];

async function expectSupportContacts(scope) {
  for (const [name, href] of supportContacts) {
    const link = scope.getByRole('link', { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', href);
  }
}

async function openStaticSupport(page) {
  await page.locator('#help').press('Enter');
  await expect(page).toHaveURL('/teens/howto.html#support-contacts');
  const contacts = page.locator('#support-contacts');
  await expect(contacts).toBeInViewport();
  await expectSupportContacts(contacts);
}

test.describe('Teens: static support', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const module of ['teens', 'stories']) {
    test(`is reachable without the ${module} module before and after a successful visit`, async ({ page }) => {
      const unavailable = `**/teens/${module}.mjs*`;
      for (const warm of [false, true]) {
        if (warm) {
          await page.unroute(unavailable);
          await page.goto('/teens/');
          await expect(storyButton(page, 'dm')).toBeVisible();
        }
        await page.route(unavailable, route => route.abort());
        await page.goto('/teens/');
        await expect(page.locator('#startup-help')).toBeVisible({ timeout: 20000 });
        await openStaticSupport(page);
      }
    });
  }
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('is reachable without starting a story', async ({ page }) => {
      await page.goto('/teens/');
      await openStaticSupport(page);
    });
  });
});

test('Teens: support is available before reading and both dialogs preserve the current decision', async ({ page }) => {
  const { stories } = await catalog;
  const story = stories.find(item => item.id === 'dm');
  const saturday = { ...story.choices[1], choices: [] };
  await page.goto('/teens/');
  const support = page.locator('dialog#support');
  async function checkSupport() {
    await page.locator('#help').click();
    await expect(support).toBeVisible();
    await expectSupportContacts(support);
    await page.keyboard.press('Escape');
    await expect(support).toBeHidden();
    await expect(page.locator('#help')).toBeFocused();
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

test('Teens: all screens allow an immediate exit', async ({ page }) => {
  await page.goto('/teens/');
  const controls = readingPath(page, 'record');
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
  await expect(storyButton(page, 'print')).toBeVisible();
  const before = await state();
  const sent = [];
  page.on('request', request => {
    if (request.method() !== 'GET' || !['font', 'image', 'stylesheet'].includes(request.resourceType())) {
      sent.push(request.url());
    }
  });
  page.on('websocket', socket => sent.push(socket.url()));
  for (const control of [...readingPath(page, 'print').slice(0, 2), action(page, 'investigate'),
    ...routes.print.flat().map(move => page.locator(`[data-move="${move}"]`)), action(page, 'check'),
    action(page, 'unlock'), choice(page, 2), action(page, 'perspective'), action(page, 'answer')]) {
    await control.click();
    expect(await state()).toEqual(before);
  }
  await expect(action(page, 'retry')).toBeVisible();
  const followUp = readingPath(page, 'ticket');
  for (const control of [action(page, 'menu'), ...followUp]) {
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
  const { stories } = await catalog;
  const story = stories.find(item => item.id === 'ticket');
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
  const { stories, investigations } = await catalog;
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

for (const firstIndex of [0, 1, 2, 3]) {
  test('Teens dm: Riku follows Maho’s ending only, first reply ' + (firstIndex + 1), async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/teens/');
    const { story, puzzle } = await startDm(page);
    const { illustration } = await import('../teens/scenes/index.mjs');
    const first = story.choices[firstIndex];
    const advance = () => action(page, 'next').click();
    const main = page.locator('main');
    for (const secondIndex of first.breakup ? [null] : [0, 1, 2, 3]) {
      const checkPicture = key => expectPicture(main.locator('section > svg.scene-art'),
        illustration(key, firstIndex, secondIndex ?? undefined));
      await expect(action(page, 'riku')).toHaveCount(0);
      await expect(main.locator('[data-choice]')).toHaveCount(4);
      await choice(page, firstIndex).click();
      await expectBeforeReveal(page, first.label, ...first.text.split('\n'));
      await checkPicture('reply');
      await advance();
      const last = first.breakup ? first : puzzle.second.choices[secondIndex];
      if (!first.breakup) {
        await expectBeforeReveal(page, ...puzzle.account.text.split('\n'));
        await checkPicture('account');
        await advance();
        await expectBeforeReveal(page, ...puzzle.escalation.text.split('\n'));
        await checkPicture('escalation');
        await advance();
        await expectBeforeReveal(page, ...puzzle.second.text.split('\n'), first.reminder, puzzle.second.question);
        await checkPicture('second');
        await expect(main.locator('[data-choice]')).toHaveCount(4);
        await choice(page, secondIndex).click();
        await expectScreen(page, last.label, '別れよう');
        await checkPicture('breakup');
        await expectBeforeReveal(page);
        await advance();
      }
      await expectBeforeReveal(page, '別れた日の夜', last.regret, '一文字ずつ消した。', '私は泣いた。');
      await expect(main).not.toContainText(/BAD END|保健室|メモの一行/);
      await expect(action(page, 'next')).toHaveCount(0);
      await checkPicture('end');
      const checkSupport = async () => {
        await expect(main).not.toContainText('こんなふうに伝える');
        await expect(main.locator('h1')).toHaveText(first.answer ?? story.answer);
        await expectScreen(page, first.advice ?? puzzle.advice, story.crime, story.reason, story.repair);
        if (first.breakup) {
          await expect(main.locator('h1')).toContainText('陸はなぜ別れを決めた');
          await expect(main.locator('.law-note h2 + p')).toHaveText(first.advice);
        }
        await expect(main.locator('.fiction-note')).toHaveText('登場人物は架空です。');
        await expect(main.locator('blockquote')).toHaveCount(0);
        await expect(main).not.toContainText(/実体験|実話|脚色|もし自分の写真を送ってしまったら/);
      };
      await action(page, 'answer').click();
      await checkSupport();
      await action(page, 'back').click();
      await expect(action(page, 'riku')).toHaveText('陸の視点で、七か月記念日まで読む');
      await action(page, 'riku').click();
      await expectScreen(page, puzzle.riku.opening.title);
      await expect(main.locator('.eyebrow')).toHaveText('あの金曜の夜');
      await advance();
      await expectScreen(page, puzzle.riku.first.text.split('\n')[0], first.label, ...first.perspective.split('\n'));
      await checkPicture('rikuFirst');
      await advance();
      if (first.breakup) {
        await expectScreen(page, puzzle.riku.apart.title);
        await checkPicture('apart');
      } else {
        await expectScreen(page, puzzle.riku.search.title, ...puzzle.riku.search.text.split('\n'));
        await advance();
        await expectScreen(page, puzzle.riku.proof.title, ...puzzle.riku.proof.text.split('\n'));
        await advance();
        await expectScreen(page, ...puzzle.riku.station.text.split('\n'), last.label, ...last.perspective.split('\n'));
        await checkPicture('station');
      }
      await advance();
      await expectScreen(page, puzzle.riku.last.title, ...puzzle.riku.last.text.split('\n'));
      await checkPicture('last');
      await action(page, 'answer').click();
      await checkSupport();
      await checkPicture('rikuAnswer');
      await expect(main.locator('.law')).toHaveAttribute('href', story.lawUrl);
      await expect(action(page, 'search')).toHaveCount(0);
      await action(page, 'retry').click();
      await expectSaturday(page, story, story);
    }
  });
}

test('Teens dm: keyboard navigation keeps the two perspectives private and resets later choices', async ({ page }) => {
  await page.goto('/teens/');
  const { story, puzzle } = await startDm(page);
  const { illustration } = await import('../teens/scenes/index.mjs');
  const picture = page.locator('main section > svg.scene-art');
  const snapshot = () => page.evaluate(() => ({
    url: location.href, history: history.state, entries: history.length,
    local: { ...localStorage }, session: { ...sessionStorage }, cookies: document.cookie,
  }));
  const before = await snapshot();
  const sent = [];
  page.on('request', req => sent.push(req.url()));
  page.on('websocket', socket => sent.push(socket.url()));
  const press = key => action(page, key).press('Enter');
  await choice(page, 0).press('Enter');
  for (let i = 0; i < 3; i++) await press('next');
  await choice(page, 3).press('Enter');
  await expectBeforeReveal(page, '初めて、陸が泣いた。');
  await expectPicture(picture, illustration('breakup', 0, 3));
  await press('back');
  await choice(page, 1).press('Enter');
  await expectPicture(picture, illustration('breakup', 0, 1));
  await expectBeforeReveal(page, ...puzzle.second.choices[1].text.split('\n'));
  await press('next');
  await expectBeforeReveal(page, '私は泣いた。', puzzle.second.choices[1].regret);
  await press('riku');
  await press('back');
  await expectBeforeReveal(page, '私は泣いた。');
  await press('answer');
  await expectPicture(picture, illustration('mahoAnswer', 0, 1));
  await expectScreen(page, story.answer);
  await press('back');
  await expectBeforeReveal(page, '私は泣いた。');
  expect(await snapshot()).toEqual(before);
  expect(sent).toEqual([]);
  await press('menu');
  await storyButton(page, 'dm').press('Enter');
  await expectSaturday(page, story, story.opening);
  await expect(action(page, 'riku')).toHaveCount(0);
});
