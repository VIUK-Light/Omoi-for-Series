import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stories } from '../teens/stories.mjs';
import { investigations } from '../teens/investigations.mjs';
import { mahoScenes, rikuScenes } from '../teens/discovery.mjs';
import { illustration } from '../teens/scenes/index.mjs';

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
  assert.deepEqual(scenes.map(s => s.key), ['first', 'reply', 'end']);
  assert.ok(rikuScenes(dm, first).includes(dm.riku.apart));
});

test('All 13 paths close on the breakup night and reserve the warning for the answer', () => {
  let n = 0;
  for (const first of story.choices) {
    for (const second of first.breakup ? [undefined] : dm.second.choices) {
      const scenes = mahoScenes(story, dm, first, second);
      const last = second ?? first;
      assert.equal(scenes.filter(scene => scene.text.includes('別れよう')).length, 1);
      assert.deepEqual(scenes.slice(-2).map(s => s.key), [first.breakup ? 'reply' : 'breakup', 'end']);
      assert.ok(scenes.at(-1).text.includes(last.regret));
      assert.match(scenes.at(-1).text, /私は泣いた。$/);
      const riku = rikuScenes(dm, first, second);
      for (const scene of [...scenes, ...riku]) {
        assert.doesNotMatch(scene.text, /犯罪|児童ポルノ|保健室|六十年後/);
      }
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

test('Maho and Riku recall the same DM, and Riku owns up to sending it at the gate', () => {
  const { escalation, second, riku } = dm;
  const request = '「顔見せて？」';
  assert.ok(escalation.text.includes(request));
  assert.ok(riku.search.text.endsWith(request));
  assert.match(riku.search.text, /ユーザーネーム.*真帆の名前と誕生日.*フォロー.*RT.*監視.*確信/s);
  assert.match(riku.proof.text, /真帆だった。.*俺も同じようなこと/s);
  for (const scene of [second, riku.station]) {
    assert.match(scene.text, /あれ、俺なんだ.*試すようなことして、ごめん.*DM一覧/s);
  }
  assert.match(riku.station.text, /DM一覧.*何人分も.*三回目/s);
  assert.match(second.choices[1].label, /裸の写真は送ってない/);
  assert.doesNotMatch(JSON.stringify(dm), /中学の同級生|そいつから聞いた|LINEのアイコン/);
});

test('Changing the first answer discards any later confession', () => {
  const first = story.choices[3];
  const old = dm.second.choices[3];
  assert.deepEqual(mahoScenes(story, dm, first, old), mahoScenes(story, dm, first));
  assert.deepEqual(rikuScenes(dm, first, old), rikuScenes(dm, first));
});

test('The station meeting stays outside the gates and only follows the three continuing routes', () => {
  const { second, riku } = dm;
  assert.match(second.time, /改札前/);
  assert.match(riku.station.time, /改札前/);
  const spoken = text => text.split('\n').filter(line => line.startsWith('「') && line.endsWith('」'));
  assert.deepEqual(spoken(riku.station.text), spoken(second.text));
  for (const first of story.choices) {
    for (const choice of first.breakup ? [undefined] : second.choices) {
      const maho = mahoScenes(story, dm, first, choice);
      const rikuPath = rikuScenes(dm, first, choice);
      const all = [...maho, ...rikuPath].map(s => [s.title, s.time, s.text].join('\n')).join('\n');
      assert.doesNotMatch(all, /ホーム|改札を通った/);
      assert.equal(all.includes('改札の手前'), !first.breakup);
      if (choice) {
        const breakup = maho.find(scene => scene.key === 'breakup');
        assert.equal(breakup.time, choice === second.choices[1] ? '始発のころ　改札前' : second.time);
        if (choice === second.choices[1]) assert.match(breakup.text, /始発の時間になった。.*発車ベル/s);
      }
    }
  }
});

test('Both viewpoints illustrate all 13 paths with self-contained, distinct scenes', () => {
  const frames = new Map();
  for (const [i, first] of story.choices.entries()) {
    for (const [j, second] of (first.breakup ? [undefined] : dm.second.choices).entries()) {
      const keys = ['opening', ...mahoScenes(story, dm, first, second).map(s => s.key),
        'mahoAnswer', ...rikuScenes(dm, first, second).map(s => s.art), 'rikuAnswer'];
      for (const key of keys) {
        const svg = illustration(key, i, second ? j : undefined);
        if (first.breakup) assert.equal(illustration(key, i, 3), svg, key);
        if (!frames.has(key)) frames.set(key, new Set());
        frames.get(key).add(svg);
      }
    }
  }
  const sizes = { reply: 4, account: 1, escalation: 1, second: 3, breakup: 12,
    end: 13, mahoAnswer: 13, rikuFirst: 4, station: 12, last: 13, rikuAnswer: 13 };
  for (const [key, count] of Object.entries(sizes)) assert.equal(frames.get(key).size, count, key);
  const drawings = [...frames.values()].flatMap(set => [...set]);
  assert.equal(new Set(drawings).size, drawings.length);
  for (const svg of drawings) {
    assert.match(svg, /<svg .*aria-hidden="true".*<path/s);
    assert.doesNotMatch(svg, /undefined|NaN|<image|<script|href="(?!#)|url\((?!#)/);
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, ref] of svg.matchAll(/(?:url\(#|href="#)([^")]+)/g)) {
      assert.ok(ids.includes(ref), 'Missing local SVG reference ' + ref);
    }
  }
});
