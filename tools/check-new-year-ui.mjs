import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { RELEASE_AT } from './stage-new-year.mjs';
const browser = await chromium.launch();
try {
  const baseURL = 'http://127.0.0.1:4189';
  const clock = 'https://omoi-live.omoi-live.workers.dev/api/release';
  const render = async (t, width=390) => {
    const page = await browser.newPage({ baseURL, reducedMotion:'reduce', viewport:{width,height:844} });
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{ if(r.status()>=400 && !r.url().includes('8790'))errors.push([r.url(),r.status()]); });
    page.setDefaultTimeout(10000);
    await page.route(clock,r=>r.fulfill({json:{now:t(),releaseAt:RELEASE_AT},headers:{'Access-Control-Allow-Origin':'*'}}));
    return {page,errors};
  };
  for(const next of [false,true]){
    const {page,errors}=await render(()=>next?RELEASE_AT:RELEASE_AT-120000);
    await page.goto('/');
    await page.locator('a.couples').waitFor({state:'attached'});
    assert.equal(await page.locator('a.teens').count(),Number(next));
    await page.locator('#welcome-continue').click();
    await page.locator('#welcome-continue').click();
    await page.locator('a.couples').click();
    await page.getByRole('heading',{name:'今日はどれにする？'}).waitFor();
    const path = await page.locator('#game-module').getAttribute('src');
    assert.equal(path.includes('series-2026'),!next);
    if(next){
      await page.goto('/teens/');
      await page.locator('main').waitFor();
      await page.goto('/print/');
      await page.locator('main').waitFor();
      assert.ok((await page.request.get('/print/files/catalog.json')).ok());
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(next?'new site ok':'previous site ok');
  }
  let now=RELEASE_AT-1800;
  const {page,errors}=await render(()=>now,1280);
  await page.goto('/');
  await page.locator('a.couples').waitFor({state:'attached'});
  assert.equal(await page.locator('a.teens').count(),0);
  now=RELEASE_AT;
  await page.locator('a.teens').waitFor({state:'attached'});
  assert.deepEqual(errors,[]);
  await page.locator('#welcome-continue').click();
  await page.locator('#welcome-continue').click();
  await page.locator('#modeSwitch').click();
  assert.deepEqual(errors,[]);
  console.log('home switched automatically and new controls work');
} finally {
  await browser.close();
}
