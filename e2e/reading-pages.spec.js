const { test, expect } = require('@playwright/test');

const pages = {
  couples: '/couples/questions/',
  'long-distance': '/couples/long-distance/',
  quiz: '/couples/quiz/',
  topics: '/couples/topics/',
  us: '/us/party-games/',
  discord: '/us/discord/',
  family: '/us/family/',
  friends: '/us/friends/',
  'self-care': '/self-care/questions/',
  adults: '/adults/communication/',
};
const questionLists = [
  pages.couples,
  pages['long-distance'],
  pages.quiz,
  pages.topics,
  pages.family,
  pages.friends,
  pages['self-care'],
  pages.adults,
];
const productCta = {
  [pages.couples]: '/couples/',
  [pages['long-distance']]: '/couples/',
  [pages.quiz]: '/couples/',
  [pages.topics]: '/couples/',
  [pages.us]: '/us/',
  [pages.discord]: '/us/',
  [pages.family]: '/us/?deck=family',
  [pages.friends]: '/us/?deck=friends',
  [pages['self-care']]: '/self-care/',
  [pages.adults]: '/adults/',
};
const promoSel = '.list-product, .self-product, .adults-product, .reading-promo, .family-play, .friends-play, .discord-play, .party-play';
const productName = {
  [pages.couples]: 'Omoi for Couples',
  [pages['long-distance']]: 'Omoi for Couples',
  [pages.quiz]: 'Omoi for Couples',
  [pages.topics]: 'Omoi for Couples',
  [pages.us]: 'Omoi for Us',
  [pages.discord]: 'Omoi for Us',
  [pages.family]: 'Omoi for Us',
  [pages.friends]: 'Omoi for Us',
  [pages['self-care']]: 'Omoi for Self-Care',
  [pages.adults]: 'Omoi for Adults',
};

test.describe('JavaScriptを使わない場合', () => {
  test.use({ javaScriptEnabled: false });
  test('各シリーズの使い方から対応する特集へ移れる', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 650 });
    for (const series of ['couples', 'us', 'adults', 'self-care']) {
      await page.goto(`/${series}/howto.html`);
      const links = page.getByRole('navigation', { name: '関連する特集' }).getByRole('link');
      const expected = Object.values(pages).filter(path => path.startsWith(`/${series}/`));
      const hrefs = await links.evaluateAll(items => items.map(link => link.getAttribute('href')));
      expect(hrefs.sort(), series).toEqual(expected.sort());
      expect(await page.evaluate(() => document.documentElement.scrollWidth), series).toBe(320);
    }
  });


  test('Couplesの話題20選で、場面別の会話例を開いて一覧に戻れる', async ({ page }) => {
    await page.goto(pages.topics);
    const scenes = page.getByRole('navigation', { name: '会話例' });
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 750 });
      for (const name of ['LINE', 'デート', '沈黙']) {
        await scenes.getByRole('link', { name }).click();
        const example = page.locator('.topic-examples section:target');
        await expect(example.locator('h3')).toContainText(name);
        await expect(example.locator('h3')).toBeInViewport();
        await expect(example.locator('dt')).toHaveText(['あなた', '彼女', 'あなた']);
        await expect(example.locator('dd')).toHaveText([/？$/, /.+/, /？$/]);
      }
      await page.getByRole('link', { name: '20の話題から選ぶ' }).click();
      await expect(page.locator('#toc-title')).toBeInViewport();
      await expect(page.locator('#group-1 h2')).toBeInViewport();
    }
    for (const href of [pages.couples, pages['long-distance'], '/couples/']) {
      await expect(page.locator(`main a[href="${href}"]`)).toHaveCount(1);
    }
  });

  test('質問と画面の説明を読める', async ({ page }) => {
    for (const path of questionLists) {
      await page.goto(path);
      const items = path === pages.quiz ? page.locator('li[data-quiz]') : page.locator('li[data-id]');
      await expect(items).toHaveCount(20);
      await expect(items.last()).toBeVisible();
      await expect(page.locator('#main-question')).toHaveCount(0);
      await expect(page.getByRole('button')).toHaveCount(0);
    }

    await page.goto(pages.us);
    await expect(page.getByRole('heading', { name: 'ひとりじめ' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ぴったり半分' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'なんて答える？' })).toBeVisible();
    await expect(page.locator('[data-try-game]')).toHaveCount(0);

    await page.goto(pages.discord);
    await expect(page.getByRole('heading', { name: 'ひとりじめ' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ぴったり半分' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'なんて答える？' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'こんなゲームが、Omoi for Usでできる' })).toBeVisible();
    await expect(page.locator('.discord-play')).toContainText('ひとりが部屋を作る');
  });
});

test('Couples: 一覧の問いはカード操作なしで読める', async ({ page }) => {
  await page.goto(pages.couples);
  await expect(page.locator('li[data-id] .q')).toHaveCount(20);
  await expect(page.locator('#main-question')).toHaveCount(0);
  await expect(page.locator('[data-reader]')).toHaveCount(0);
  await expect(page.getByRole('button')).toHaveCount(0);
});

test('Self-Care: 答えを求めず、Omoi Liveへ誘導しない', async ({ page }) => {
  await page.goto(pages['self-care']);
  await expect(page.getByRole('main').locator('input, textarea')).toHaveCount(0);
  await expect(page.getByRole('main')).not.toContainText('Omoi Live');
  await expect(page.locator('#main-question')).toHaveCount(0);
  await expect(page.locator('[data-reader]')).toHaveCount(0);
  const stored = () => page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  const storedBefore = await stored();
  await expect(page.locator('li[data-id] .q')).toHaveCount(20);
  await expect(page).toHaveURL(new RegExp(`${pages['self-care']}$`));
  expect(await stored()).toBe(storedBefore);
});

test('Self-Care: 問いをURLに残さない', async ({ page }) => {
  const path = pages['self-care'];
  await page.goto(path);
  const linked = page.locator('li[data-id]').nth(3);
  const id = await linked.getAttribute('data-id');
  await expect(page.locator(`#q-${id} .q`)).toBeVisible();
  await expect(page.locator('li[data-id] a')).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await page.goto(`${path}#q-${id}`);
  await expect(page.locator(`#q-${id}`)).toBeVisible();
  await page.goto(path);
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
});

test('Adults: 大人向けと同意、飛ばしてよいことを先に書き、Deepの問いは並べない', async ({ page }) => {
  await page.goto(pages.adults);
  const lead = page.locator('main').locator('h1, p, li, aside').first();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('main')).toContainText('大人向け');
  await expect(page.locator('main')).toContainText('同意');
  await expect(page.locator('main')).toContainText('飛ば');
  await expect(page.locator('li[data-id]')).toHaveCount(20);
  const ids = await page.locator('li[data-id]').evaluateAll(items => items.map(item => item.dataset.id));
  expect(ids.every(id => id.includes('-lite-'))).toBe(true);
  expect(ids.some(id => id.includes('-deep-'))).toBe(false);
  await expect(page.locator('main a[href="/adults/"]')).toHaveCount(1);
  const lastLink = page.locator('main a[href="/adults/"]');
  const promo = page.locator('.adults-product, .reading-promo').last();
  await expect(promo.locator('a[href="/adults/"]')).toHaveCount(1);
  expect(await lastLink.evaluate(el => Boolean(el.closest('.adults-product, .reading-promo')))).toBe(true);
  await expect(lead).toBeVisible();
});

test('FamilyとFriends: 製品データの問いを載せ、未承認の続きは出さない', async ({ page }) => {
  const family = require('../shared/questions/family.json');
  const friends = require('../shared/questions/friends.json');
  const familyFollow = require('../shared/followups/family.json');
  const friendsFollow = require('../shared/followups/friends.json');
  for (const [path, source, follow] of [
    [pages.family, family, familyFollow],
    [pages.friends, friends, friendsFollow],
  ]) {
    await page.goto(path);
    const items = await page.locator('li[data-id]').evaluateAll(nodes =>
      nodes.map(node => ({ id: node.dataset.id, text: node.querySelector('.q').textContent })));
    expect(items).toHaveLength(20);
    const byId = new Map(source.map(question => [question.id, question.text]));
    for (const item of items) expect(item.text, item.id).toBe(byId.get(item.id));
    await expect(page.locator('.follow')).toHaveCount(0);
    const body = await page.locator('main').innerText();
    for (const pending of Object.values(follow.questions)) expect(body).not.toContain(pending);
  }
});

test('Party games: 5つの遊び方を先に読み、開始は最後の案内から本編へ進める', async ({ page }) => {
  await page.goto(pages.us);
  await expect(page.locator('[data-try-game]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'ひとりじめ' })).toBeVisible();
  await expect(page.locator('.party-play a[href="/us/"]')).toHaveCount(1);
  await page.locator('.party-play a[href="/us/"]').click();
  await expect(page).toHaveURL(/\/us\/$/);
  await expect(page.locator('[data-action="choose-offline"], [data-game], .us-brand').first()).toBeVisible();
});

test('Discord: 通話中の遊び方を先に書き、部屋の案内は最後にある', async ({ page }) => {
  await page.goto(pages.discord);
  const games = page.locator('.discord-game');
  await expect(games).toHaveCount(5);
  const promo = page.locator('.discord-play');
  await expect(promo).toBeVisible();
  expect(await games.last().evaluate((el, promoSel) => {
    const promo = document.querySelector(promoSel);
    return Boolean(promo) && Boolean(el.compareDocumentPosition(promo) & Node.DOCUMENT_POSITION_FOLLOWING);
  }, '.discord-play')).toBe(true);
  await expect(promo.locator('a[href="/us/"]')).toHaveCount(1);
});

test('Party gamesとDiscord: H1の直後に5つのゲームがあり、人数などの案内は一覧のあと', async ({ page }) => {
  const follows = (earlier, later) => earlier.evaluate((el, laterSel) => {
    const laterEl = document.querySelector(laterSel);
    return Boolean(laterEl) && Boolean(el.compareDocumentPosition(laterEl) & Node.DOCUMENT_POSITION_FOLLOWING);
  }, later);

  await page.goto(pages.us);
  await expect(page.locator('main h1')).toBeVisible();
  expect(await follows(page.locator('main h1'), '.party-index')).toBe(true);
  expect(await follows(page.locator('.party-index'), '.party-game')).toBe(true);
  expect(await follows(page.locator('.party-game').last(), '.party-lead')).toBe(true);
  expect(await follows(page.locator('.party-game').last(), '.party-facts')).toBe(true);
  expect(await follows(page.locator('.party-facts'), '.party-play')).toBe(true);
  await expect(page.locator('.party-play')).toContainText('無償');
  await expect(page.locator('.party-lead')).not.toContainText('遊び方から読めます');
  await expect(page.locator('.party-top .party-facts, .party-top .party-lead')).toHaveCount(0);

  await page.goto(pages.discord);
  expect(await follows(page.locator('main h1'), '.discord-index')).toBe(true);
  expect(await follows(page.locator('.discord-index'), '.discord-game')).toBe(true);
  await expect(page.locator('.discord-index li')).toHaveCount(5);
  await expect(page.locator('.discord-index strong')).toHaveText(['ひとりじめ', 'ぴったり半分', 'なんて答える？', 'まぎれもの', 'おしゃべり時計']);
  expect(await follows(page.locator('.discord-game').last(), '.discord-lead')).toBe(true);
  expect(await follows(page.locator('.discord-game').last(), '.discord-facts')).toBe(true);
  expect(await follows(page.locator('.discord-facts'), '.discord-play')).toBe(true);
  await expect(page.locator('.discord-play')).toContainText('無償');
  await expect(page.locator('.discord-lead')).not.toContainText('まずは4つの遊び方から読めます');
  await expect(page.locator('.discord-top .discord-facts, .discord-top .discord-lead')).toHaveCount(0);
});

for (const colorScheme of ['light', 'dark']) {
  test(`特集ページは横にはみ出さず、押しやすい大きさを保つ (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const path of Object.values(pages)) {
      await page.goto(path);
      for (const width of [320, 390, 430, 768, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} ${width}`).toBe(width);
        const small = await page.locator('main a.reading-button:visible, header a:visible').evaluateAll(all =>
          all.filter(el => el.getBoundingClientRect().height < 44).map(el => el.getAttribute('href') || el.textContent));
        expect(small, `${path} ${width}`).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });
}

test('一覧ページは宣伝より先に話題と一覧を出し、製品への案内は最後にある', async ({ page }) => {
  for (const path of Object.values(pages)) {
    await page.goto(path);
    const heading = (await page.getByRole('heading', { level: 1 }).textContent()).trim();
    const lead = (await page.locator('main p').first().textContent()).trim();
    if (path === pages.us) expect(heading, path).toBe('友達や家族と遊べる質問型ゲーム - Omoi for Us');
    else if (path === pages.discord) expect(heading, path).toBe('離れた友達や家族とも遊べる質問型ゲーム - Omoi for Us');
    else expect(heading, path).not.toMatch(/Omoi|Omoi for|Self-Care|Adults|Couples/);
    expect(lead, path).not.toMatch(/Omoi|カードの使い方|Omoi Live/);
    const promo = page.locator(promoSel).last();
    await expect(promo).toBeVisible();
    const firstBlock = page.locator('main h1').first();
    expect(await firstBlock.evaluate((el, sel) => {
      const promo = document.querySelector(sel);
      return Boolean(promo) && Boolean(el.compareDocumentPosition(promo) & Node.DOCUMENT_POSITION_FOLLOWING);
    }, promoSel)).toBe(true);
    if (path === pages.quiz || path === pages.topics) {
      const list = page.locator('#list');
      const howto = page.locator('.list-howto');
      await expect(list).toBeVisible();
      await expect(howto).toBeVisible();
      expect(await list.evaluate(el => {
        const howto = document.querySelector('.list-howto');
        return Boolean(howto) && Boolean(el.compareDocumentPosition(howto) & Node.DOCUMENT_POSITION_FOLLOWING);
      }), path).toBe(true);
    }
    await expect(promo).toContainText('無償');
    await expect(promo).toContainText(productName[path]);
    await expect(promo).toContainText('もっとやりたい場合は');
    await expect(promo).toContainText('Webで無料');
    await expect(promo.locator('a[href="https://viuk-light.org/"]')).toHaveCount(1);
    await expect(promo.locator('img')).not.toHaveCount(0);
    expect(await promo.locator('img').first().evaluate(img => img.closest('main') && Boolean(img.closest('.list-product, .self-product, .adults-product, .family-play, .friends-play, .discord-play, .party-play')))).toBe(true);
    if (path === pages.family || path === pages.friends) {
      await expect(promo.locator('img')).toHaveAttribute('src', /predict-answer-light\.webp/);
    }
    if (path === pages.quiz) {
      await expect(promo).toContainText('Live限定');
      await expect(promo).toContainText('それぞれのスマホ');
    }
    if (path === pages['self-care'] || path === pages.adults) {
      await expect(promo.locator('img')).toHaveAttribute('src', /screens\/modes\.png/);
    }
    expect(heading + lead, path).not.toMatch(/無償|無料/);
    const href = productCta[path];
    const productLinks = page.locator(`main a[href="${href}"]`);
    const count = await productLinks.count();
    expect(count, path).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      expect(await productLinks.nth(i).evaluate((el, sel) => Boolean(el.closest(sel)), promoSel), path).toBe(true);
    }
  }
});

test('一覧の問いとゲーム名は大きく、最後の案内は目立つ', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const path of questionLists) {
      await page.goto(path);
      const size = await page.locator('.q').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      expect(size, `${path} ${width}`).toBeGreaterThanOrEqual(24);
    }
    await page.goto(pages.us);
    const gameName = await page.locator('.party-index strong').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    const prompt = await page.locator('.party-prompts .q').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    expect(gameName, `party-games ${width}`).toBeGreaterThanOrEqual(26);
    expect(prompt, `party-games prompt ${width}`).toBeGreaterThanOrEqual(24);
    await page.goto(pages.discord);
    const discordName = await page.locator('.discord-index strong').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    const discordPrompt = await page.locator('.discord-prompts li').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    expect(discordName, `discord ${width}`).toBeGreaterThanOrEqual(26);
    expect(discordPrompt, `discord prompt ${width}`).toBeGreaterThanOrEqual(24);
  }
  await page.goto(pages.couples);
  const promoHeading = await page.locator('.list-product h2').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const button = page.locator('.list-product .reading-button');
  const freeNotice = await page.locator('.list-product .promo-free').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  expect(promoHeading).toBeGreaterThanOrEqual(28);
  expect(freeNotice).toBeGreaterThanOrEqual(18);
  expect(await button.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(60);
  for (const width of [361, 375, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `couples promo ${width}`).toBe(width);
    const overflow = await button.evaluate(el => el.scrollWidth > el.clientWidth + 1);
    expect(overflow, `couples button ${width}`).toBe(false);
  }
});

test('狭い画面でも質問リンクの余白は二重にならない', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [pages.couples, pages['long-distance'], pages.topics]) {
    await page.goto(path);
    const row = page.locator('.reading-list li:has(> a)').first();
    const link = row.locator('a');
    const [rowBox, linkBox, padding] = await Promise.all([
      row.boundingBox(),
      link.boundingBox(),
      row.evaluate(el => getComputedStyle(el).paddingTop),
    ]);
    expect(padding, path).toBe('0px');
    expect(linkBox.x, path).toBeCloseTo(rowBox.x, 0);
    expect(linkBox.width, path).toBeCloseTo(rowBox.width, 0);
  }
});

test('狭い画面では最後の案内の画面写しを縦に並べる', async ({ page }) => {
  const twoScreens = [pages.couples, pages.quiz, pages['long-distance'], pages.topics];
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of twoScreens) {
      await page.goto(path);
      const screens = page.locator('.promo-screens .reading-screen');
      await expect(screens).toHaveCount(2);
      const first = await screens.nth(0).boundingBox();
      const second = await screens.nth(1).boundingBox();
      expect(first, `${path} ${width}`).toBeTruthy();
      expect(second, `${path} ${width}`).toBeTruthy();
      expect(second.y, `${path} ${width}`).toBeGreaterThanOrEqual(first.y + first.height - 1);
      expect(first.width, `${path} ${width}`).toBeGreaterThanOrEqual(200);
      expect(second.width, `${path} ${width}`).toBeGreaterThanOrEqual(200);
      for (const img of await page.locator('.promo-screens img').all()) {
        await img.scrollIntoViewIfNeeded();
        await img.evaluate(el => el.decode());
        const crop = await img.evaluate(el => {
          const shown = el.getBoundingClientRect();
          const full = shown.width * el.naturalHeight / el.naturalWidth;
          return Math.round(full - shown.height);
        });
        expect(crop, `${path} ${width}`).toBeLessThanOrEqual(2);
      }
    }
  }
});

test('一覧ページのヘッダーはVIUK-Lightのマークで、使い方と背景設定を出さない', async ({ page }) => {
  for (const path of Object.values(pages)) {
    await page.goto(path);
    const header = page.locator('header');
    await expect(header.locator('img')).toBeVisible();
    await expect(header).toContainText('VIUK-Light');
    await expect(header).not.toContainText('Omoi');
    await expect(header).not.toContainText('使い方');
    await expect(page.getByRole('link', { name: '使い方' })).toHaveCount(0);
    await expect(page.getByText('使い方', { exact: true })).toHaveCount(0);
    await expect(page.locator('#modeSwitch, [aria-label*="背景"], [aria-label*="ダーク"], [aria-label*="ライト"]')).toHaveCount(0);
  }
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Omoi for Series', exact: true })).toBeVisible();
  await expect(page.locator('#modeSwitch')).toHaveCount(1);
  await page.goto('/couples/');
  await expect(page.locator('header .brand-target, .wordmark, .brand-prefix').first()).toBeVisible();
  await page.goto('/us/');
  await expect(page.locator('.us-brand')).toContainText('Us');
  await page.goto('/self-care/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto('/adults/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('目次から各見出しへ移れ、構造化データは本文の問いと一致する', async ({ page }) => {
  for (const path of Object.values(pages)) {
    await page.goto(path);
    const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
    const listed = graph.find(node => node['@type'] === 'ItemList').itemListElement;
    const shown = path === pages.us || path === pages.discord
      ? await page.locator('.reading-game > h2').allTextContents()
      : await page.locator('.reading-list .q').allTextContents();
    expect(listed.map(item => item.name), path).toEqual(shown);
    for (const item of listed) await expect(page.locator(new URL(item.url).hash), item.url).toHaveCount(1);
    if (!questionLists.includes(path)) continue;
    const titles = await page.locator('.reading-list > section > h2').allTextContents();
    await expect(page.locator('.reading-toc a')).toHaveText(titles);
    await page.locator('.reading-toc a').last().click();
    await expect(page.locator('.reading-list > section').last().locator('h2')).toBeInViewport();
  }
});

test('PC幅ではヘッダーの印が見出しと同じ左端にそろう', async ({ page }) => {
  for (const width of [1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of Object.values(pages)) {
      await page.goto(path);
      const [brand, title] = await page.evaluate(() => ['.reading-brand', 'h1']
        .map(selector => document.querySelector(selector).getBoundingClientRect().left));
      expect(Math.abs(brand - title), `${path} ${width}`).toBeLessThanOrEqual(1);
    }
  }
});

test('シリーズのトップには特集へのリンクを並べない', async ({ page }) => {
  await page.goto('/');
  for (const path of Object.values(pages)) await expect(page.locator(`a[href="${path}"]`)).toHaveCount(0);
  await page.goto('/couples/');
  for (const path of [pages.couples, pages['long-distance'], pages.quiz, pages.topics]) {
    await expect(page.locator(`a[href="${path}"]`)).toHaveCount(0);
  }
  await page.goto('/us/');
  for (const path of [pages.us, pages.discord, pages.family, pages.friends]) {
    await expect(page.locator(`a[href="${path}"]`)).toHaveCount(0);
  }
  await page.goto('/self-care/');
  await expect(page.locator(`a[href="${pages['self-care']}"]`)).toHaveCount(0);
  await page.goto('/adults/');
  await expect(page.locator(`a[href="${pages.adults}"]`)).toHaveCount(0);
});
