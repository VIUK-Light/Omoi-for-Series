import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { stories, investigations, episodeArt } from '../teens/library.mjs';
import { ticket, ticketCover, stub, signedStub, phoneWithTicket, guitar, bass, earbud, pan } from '../teens/scenes/ticket.mjs';
import { print, cameraPhone, fringeOnly, photoPair, sodaSign } from '../teens/scenes/classmates.mjs';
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

test('The festival photos keep the same phone and the same fringe-only edit across scenes', () => {
  assert.ok(print.later[1].includes(cameraPhone));
  assert.ok(print.answer[1].includes(cameraPhone));
  // The editing screen and the photo beside it should match the later print.
  assert.equal(print.outcomes[2].split(fringeOnly).length - 1, 2);
  assert.equal(print.later[4].split(fringeOnly).length - 1, 1);
  assert.ok(!print.branches[1].includes(fringeOnly));
  const trimmed = svg => svg.match(/rx="31" ry="34"/g)?.length ?? 0;
  assert.equal(trimmed(print.branches[1]), 2); // One photo with both faces edited.
  assert.equal(trimmed(photoPair), 2);
  assert.equal(trimmed(fringeOnly), 0);
});

test('The covers match the edited festival photo and the drummer’s live ticket', () => {
  const cover = id => readFileSync(new URL(`../teens/covers/${id}.svg`, import.meta.url), 'utf8');
  assert.ok(print.choice.includes(photoPair));
  assert.ok(cover('print').includes(photoPair));
  assert.ok(print.choice.includes(sodaSign));
  assert.ok(cover('print').includes(sodaSign));
  assert.ok(cover('ticket').includes(ticketCover));
  assert.ok(phoneWithTicket.includes(stub));
  for (const frame of [ticketCover, ticket.opening, ticket.outcomes[4]]) {
    assert.ok(frame.includes(phoneWithTicket));
  }
  assert.ok(!ticket.result.includes(stub));
  assert.ok(ticket.later[4].includes(signedStub));
  assert.ok(ticket.answer[4].includes(signedStub));
  assert.equal(ticket.later.filter(svg => svg.includes(signedStub)).length, 1);
});

test('The ticket story distinguishes the two instruments and stays at the desk until Sota goes to the kitchen', () => {
  for (const frame of [ticket.game, ticket.snapshots[0]]) {
    assert.ok(frame.includes(guitar));
    assert.ok(!frame.includes(bass));
  }
  for (const frame of [ticket.perspectives[2], ticket.perspectives[4]]) {
    assert.ok(frame.includes(bass));
    assert.ok(!frame.includes(guitar));
  }
  assert.ok(ticket.branches[1].includes(earbud));
  assert.ok(!ticket.branches[1].includes(pan));
  assert.ok(ticket.outcomes[3].includes(pan));
  assert.ok(ticket.perspectives[3].includes(pan));
});

test('Each memory game has three separate images in addition to the game and its result', () => {
  for (const panels of [print, ticket]) {
    assert.equal(new Set([panels.game, panels.result, ...panels.snapshots]).size, 5);
  }
});

for (const story of stories.slice(1)) {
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
