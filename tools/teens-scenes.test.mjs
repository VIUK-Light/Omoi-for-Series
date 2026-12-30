import assert from 'node:assert/strict';
import test from 'node:test';
import { stories } from '../teens/stories.mjs';
import { investigations } from '../teens/investigations.mjs';
import { episodeArt, encore } from '../teens/scenes/episodes.mjs';
import { snapshots } from '../teens/scenes/call.mjs';

function checkDrawing(svg) {
  assert.match(svg, /^<svg class="scene-art" viewBox="0 0 640 200" aria-hidden="true"/);
  assert.doesNotMatch(svg, /undefined|NaN|<image|<script|https?:/i);
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, ref] of svg.matchAll(/(?:url\(#|href="#)([^")]+)/g)) {
    assert.ok(ids.includes(ref), 'Missing local SVG reference ' + ref);
  }
}

test('Teens concert has its own shared closing illustration', () => checkDrawing(encore));

test('The three calls have distinct illustrations inside the log', () => {
  assert.equal(new Set(Object.values(snapshots)).size, 3);
  for (const day of ['sat', 'sun', 'mon']) {
    assert.ok(snapshots[day]);
    assert.doesNotMatch(snapshots[day], /undefined|NaN|<image|<script|https?:/i);
  }
});

test('The Sunday chat and Wataru’s draft follow the speakers, and his phone shows the map', () => {
  const story = stories.find(s => s.id === 'call');
  const art = episodeArt(story, investigations.call);
  const tenMinutes = story.choices[1].choices[0];
  // The speech bubbles have a white incoming fill and a mint outgoing fill.
  const bubbles = svg => [...svg.matchAll(/<rect x="(-?\d+)"[^>]*height="17" rx="6" fill="(#[a-f0-9]+)"/g)]
    .map(([, x, fill]) => ({ x: Number(x), fill }));
  const sunday = bubbles(snapshots.sun);
  assert.deepEqual(sunday.map(b => b.fill), ['#fff1df', '#85ebe2', '#fff1df']);
  assert.ok(sunday[0].x < sunday[1].x && sunday[1].x > sunday[2].x);
  const draft = bubbles(art.perspective(tenMinutes));
  assert.deepEqual(draft.map(b => b.fill), ['#fff1df', '#85ebe2']);
  assert.ok(draft[0].x < draft[1].x);
  for (const drawing of [art.perspective(tenMinutes), art.answer(tenMinutes)]) {
    assert.match(drawing, /rx="15" fill="#509abb"/);
  }
});

test('The album magnifier reuses the class photo marked by the teacher', () => {
  const story = stories.find(story => story.id === 'album');
  const art = episodeArt(story, investigations.album);
  const [, print] = art.result.match(/<g id="classPrint">(.+?)<\/g>\s*<clipPath/s);
  assert.ok(art.decision().includes(print));
  assert.ok(art.decision(story.choices[0]).includes(print));
  assert.ok(!art.opening.includes(print));
});

for (const story of stories.slice(1).flatMap(s => s.fan ? [s, s.fan] : [s])) {
  test('Teens ' + story.id + ' illustrates each ending, its follow-up and reflection including the unlock', () => {
    const puzzle = investigations[story.id];
    const art = episodeArt(story, puzzle);
    const endings = [...story.choices.flatMap(branch => branch.choices), puzzle.ending];
    const drawings = [art.opening, art.decision(), ...story.choices.map(art.decision),
      art.game, art.result, ...endings.map(art.outcome), ...endings.map(art.perspective),
      ...endings.map(art.later), ...endings.map(art.answer)];
    if (story.epilogue) drawings.push(art.epilogue);
    drawings.forEach(checkDrawing);
    assert.equal(new Set(drawings).size, drawings.length);
    // A collapsed <details> still contributes its IDs to the document.
    for (const ending of endings) checkDrawing(art.perspective(ending) + art.later(ending));
  });
}
