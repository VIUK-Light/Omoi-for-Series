import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stories } from '../teens/stories.mjs';
import { investigations } from '../teens/investigations.mjs';
import { mahoScenes, rikuScenes } from '../teens/discovery.mjs';

const [story] = stories;
const { dm } = investigations;

test('The first answer can end the relationship before the new account', () => {
  assert.equal(mahoScenes(story, dm).length, 1);
  for (const first of story.choices.slice(0, 3)) {
    const scenes = mahoScenes(story, dm, first);
    assert.equal(scenes.at(-1).key, 'second');
    assert.ok(scenes.at(-1).text.includes(first.reminder));
  }
  const first = story.choices[3];
  const scenes = mahoScenes(story, dm, first);
  assert.match(scenes[1].text, /別れよう/);
  assert.ok(!scenes.some(scene => scene.key === 'second'));
  assert.ok(scenes.find(scene => scene.key === 'account').text.includes(dm.account.apart));
  assert.ok(rikuScenes(dm, first).includes(dm.riku.apart));
});

test('All 13 paths reveal the legal issue in the right order and end without reconciliation', () => {
  let n = 0;
  for (const first of story.choices) {
    for (const second of first.breakup ? [undefined] : dm.second.choices) {
      const scenes = mahoScenes(story, dm, first, second);
      const last = second ?? first;
      assert.equal(scenes.filter(scene => scene.text.includes('別れよう')).length, 1);
      const post = scenes.find(scene => scene.key === 'post');
      assert.equal(post.text, last.warned ? dm.post.warned : dm.post.unaware);
      const early = scenes.slice(0, scenes.indexOf(post)).filter(scene => /犯罪/.test(scene.text));
      assert.equal(early.length, last.warned ? 1 : 0);
      assert.deepEqual(scenes.slice(-3).map(scene => scene.key), ['regret', 'talk', 'end']);
      assert.ok(scenes.at(-1).text.includes(last.label));
      assert.match(scenes.at(-1).text, /別れたきり/);
      assert.match(scenes.at(-1).text, /一生後悔した/);
      const riku = rikuScenes(dm, first, second);
      assert.ok(riku[1].text.includes(first.label));
      assert.ok(riku[1].text.includes(first.perspective));
      assert.equal(riku.includes(dm.riku.proof), !first.breakup);
      if (second) assert.ok(riku.at(-2).text.includes(second.label));
      assert.equal(riku.at(-1), dm.riku.last);
      n++;
    }
  }
  assert.equal(n, 13);
});

test('Changing the first answer discards any later confession', () => {
  const first = story.choices[3];
  const old = dm.second.choices[3];
  assert.deepEqual(mahoScenes(story, dm, first, old), mahoScenes(story, dm, first));
  assert.deepEqual(rikuScenes(dm, first, old), rikuScenes(dm, first));
});
