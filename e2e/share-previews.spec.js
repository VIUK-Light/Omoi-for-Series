const { test, expect } = require('@playwright/test');

// Preview crawlers read the initial HTML, before the game or invite script runs.
test.use({ javaScriptEnabled: false });

test('shared pages expose matching Open Graph and X cards without JavaScript', async ({ page, request }) => {
  const site = 'https://omoi-for.viuk-light.org';
  const previews = {
    series: ['/', '/howto.html'],
    print: ['/print/'],
    couples: ['/couples/', '/couples/howto.html'],
    us: ['/us/', '/us/howto.html', '/family/', '/family/howto.html', '/friends/', '/friends/howto.html'],
    adults: ['/adults/', '/adults/howto.html'],
    'self-care': ['/self-care/', '/self-care/howto.html'],
    teens: ['/teens/', '/teens/howto.html'],
    online: ['/online/'],
    'couples-invite': ['/couples/invite/'],
    // 質問一覧は、共有した先で話題がわかるようページごとの画像を使う。
    'reading/couples-questions': ['/couples/questions/'],
    'reading/couples-long-distance': ['/couples/long-distance/'],
    'reading/couples-quiz': ['/couples/quiz/'],
    'reading/couples-topics': ['/couples/topics/'],
    'reading/us-party-games': ['/us/party-games/'],
    'reading/us-discord': ['/us/discord/'],
    'reading/us-family': ['/us/family/'],
    'reading/us-friends': ['/us/friends/'],
    'reading/adults-communication': ['/adults/communication/'],
    'reading/self-care-questions': ['/self-care/questions/'],
    'us-invite': ['/us/invite/', '/online/invite/'],
  };

  for (const [image, paths] of Object.entries(previews)) {
    const file = `/shared/og/${image}.png`;
    const response = await request.get(file);
    expect(response.headers()['content-type'], file).toBe('image/png');
    const png = await response.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([1200, 630]);

    for (const path of paths) {
      const invite = path.endsWith('/invite/');
      await page.goto(invite ? path + '?room=AB23CD' : path);
      const meta = await page.locator('head meta[content]').evaluateAll(tags =>
        Object.fromEntries(tags.map(tag => [tag.getAttribute('property') || tag.name, tag.content])));
      const canonical = /^\/(friends|family)\//.test(path) ? '/us/' : path;
      expect(meta['og:url'], path).toBe(site + canonical);
      expect(meta['twitter:card'], path).toBe('summary_large_image');
      expect(meta['og:image'].split('?')[0], path).toBe(site + file);
      expect([meta['og:image:width'], meta['og:image:height']], path).toEqual(['1200', '630']);
      for (const field of ['title', 'description', 'image', 'image:alt']) {
        expect(meta['og:' + field], path).toBeTruthy();
        expect(meta['twitter:' + field], path).toBe(meta['og:' + field]);
      }
      if (invite) {
        expect(meta['og:title']).toContain('招待');
        expect(meta.robots).toBe('noindex');
        expect(JSON.stringify(meta)).not.toContain('AB23CD');
      }
    }
  }
});
