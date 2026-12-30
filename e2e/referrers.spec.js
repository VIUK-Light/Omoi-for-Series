const {test,expect}=require('@playwright/test');
for (const [path,landing] of [['/?ninja-uid=abc&req_id=xyz','series'],['/couples/?from=ninja','couples']]) {
  test('private campaign attribution '+landing,async ({page})=>{
    const site='https://omoi-for.viuk-light.org';
    const visits=[];
    await page.addInitScript(()=>{localStorage.setItem('omoi-for-series:welcome-seen:couples','1');localStorage.setItem('omoi-for-series:welcome-seen','1');});
    await page.route(site+'/**',async route=>{
      const response=await route.fetch({url:route.request().url().replace(site,'http://127.0.0.1:4174')});
      await route.fulfill({response});
    });
    await page.route('https://omoi-ad-referrers.omoi-live.workers.dev/**',route=>{
      visits.push([route.request().postData(),route.request().headers().referer]);
      return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':site}});
    });
    await page.goto(site+path+'&room=ABCDEF');
    await expect(page.getByText('同意する',{exact:true})).toHaveCount(0);
    await page.goto(site+path);
    await page.getByText('計測しない').click();
    await page.goto(site+path,{referer:'https://user.example.co.jp/private?query=secret'});
    await expect(page.getByText('同意する')).toBeInViewport();
    expect(visits).toEqual([]);
    await page.getByText('同意する').click();
    await expect.poll(()=>visits).toEqual([[landing+':example.co.jp',undefined]]);
    await page.reload();
    await expect(page.getByText('同意する')).toHaveCount(0);
  });
}
