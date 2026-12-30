const { test, expect } = require('@playwright/test');

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });

test('サイトマップの全ページに初期HTMLの説明とパンくずがあり、トップから3回以内にたどれる', async ({ page, request }) => {
  test.slow(); // クロール対象の全ページを同じブラウザーで確認する。
  const site = 'https://omoi-for.viuk-light.org';
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  expect(urls).toContain(site + '/');
  expect(new Set(urls).size).toBe(urls.length);
  await page.route('https://**/*', route => route.abort());
  const links = new Map();
  const titles = new Set();
  const descriptions = new Set();

  for (const url of urls) {
    const { origin, pathname } = new URL(url);
    expect(origin).toBe(site);
    expect((await page.goto(pathname)).ok(), pathname).toBe(true);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
    await expect(page.locator('meta[name="robots"][content*="noindex" i]')).toHaveCount(0);
    await expect(page.locator('h1:visible')).toHaveCount(1);
    await expect(page.locator('h1:visible')).not.toContainText('読み込んでいます');
    if (['/couples/', '/us/', '/adults/', '/self-care/', '/teens/'].includes(pathname)) {
      await expect(page.locator('main')).toContainText(/質問|通話|物語|ストーリー/);
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      await expect(page.locator('main [role="status"]')).toBeHidden();
    }
    if (['/couples/quiz/', '/couples/topics/'].includes(pathname)) {
      await expect(page.locator('a[href="/us/party-games/"]')).toContainText('5つの遊び方');
    }
    const title = await page.title();
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(title, pathname).toBeTruthy();
    expect(description, pathname).toBeTruthy();
    titles.add(title);
    descriptions.add(description);
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    const node = type => data['@graph'].find(item => item['@type'] === type);
    expect(node('WebPage'), pathname).toMatchObject({ name: title, description, url, inLanguage: 'ja' });
    if (pathname === '/') {
      expect(node('WebSite')).toMatchObject({ url, name: 'Omoi for Series' });
    } else {
      const items = node('BreadcrumbList').itemListElement;
      const parent = new URL(pathname.endsWith('/') ? '../' : './', url).href;
      const expected = parent === site + '/' ? [parent, url] : [site + '/', parent, url];
      expect(items.map(item => item.item), pathname).toEqual(expected);
      items.forEach(({ position, name, item }, i) => {
        expect(urls).toContain(item);
        expect(position).toBe(i + 1);
        expect(name.trim()).toBeTruthy();
      });
    }
    const targets = await page.locator('a[href]:visible').evaluateAll(anchors =>
      anchors.filter(a => a.origin === location.origin).map(a => a.pathname));
    links.set(pathname, targets);
  }

  expect(titles.size).toBe(urls.length);
  expect(descriptions.size).toBe(urls.length);
  const reached = new Set(['/']);
  for (let depth = 0; depth < 3; depth++) {
    for (const path of [...reached]) {
      for (const next of links.get(path) ?? []) reached.add(next);
    }
  }
  expect([...links.keys()].filter(path => !reached.has(path))).toEqual([]);
});
