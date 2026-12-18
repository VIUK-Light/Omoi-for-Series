import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/couples-game.mjs';
import { THEMES } from '../src/couples-quiz-deck.mjs';

const a = ['本音 A', 'おとり1', 'おとり2'];
const b = ['本音 B', '別の答え', 'もうひとつ'];
function pair() {
  const room = createRoom({ code: 'ABC123' });
  const host = joinRoom(room, 'はる').playerId;
  const partner = joinRoom(room, 'ゆう').playerId;
  const view = id => viewFor(room, id);
  const send = (id, type, fields = {}) => handleMessage(room, id, {
    type: 'quiz-' + type, match: room.quizMatch, turn: room.game.turn, ...fields,
  }).changed;
  function ready() {
    assert.ok(send(host, 'ready'));
    assert.equal(view(host).screen, 'quiz-ready');
    assert.ok(send(partner, 'ready'));
    assert.equal(view(host).screen, 'quiz-writing');
  }
  return { room, host, partner, view, send, ready };
}

test('quiz requires a pair, host start and both ready; incomplete or repeated options stay private', () => {
  const solo = createRoom();
  const { playerId } = joinRoom(solo, 'ひとり');
  assert.equal(handleMessage(solo, playerId, { type: 'quiz-start' }).changed, false);
  const { room, host, partner, view, send, ready } = pair();
  assert.ok(!send(partner, 'start'));
  assert.ok(send(host, 'start'));
  assert.ok(!send(host, 'submit', { choices: a }));
  const first = view(partner).prompt;
  assert.ok(first);
  assert.equal(view(host).ready, false);
  ready();
  assert.equal(view(host).prompt, first);
  assert.equal(view(host).followUp, undefined);
  const hand = view(partner).suggestions;
  assert.deepEqual(viewFor(structuredClone(room), partner).suggestions, hand);
  assert.ok(!view(host).suggestions.some(s => hand.includes(s)));
  assert.equal(handleMessage(room, host, { type: 'set-question', questionId: 'lite' }).changed, false);
  for (const choices of [null, [], ['a', 'b'], ['a', 1, 'c'], ['a', 'b', ' '], ['a', ' Ａ ', 'c'], ['a', 'b', 'x'.repeat(41)]]) {
    assert.ok(!send(host, 'submit', { choices }));
  }
  assert.ok(send(host, 'submit', { choices: a }));
  assert.ok(!send(host, 'submit', { choices: b }));
  assert.equal(view(host).submitted, true);
  assert.doesNotMatch(JSON.stringify(view(partner)), /本音 A|おとり1|おとり2/);
  assert.ok(send(partner, 'submit', { choices: b }));
  assert.deepEqual(new Set(view(host).options), new Set(b));
  assert.deepEqual(viewFor(structuredClone(room), partner).options, view(partner).options);
  assert.doesNotMatch(JSON.stringify(view(partner)), /"truth"|"decoy"|本音 B|"correct"|"pickedDecoy"/);
  assert.ok(!send(partner, 'guess', { index: 3 }));
  assert.ok(send(host, 'guess', { index: 0 }));
  assert.ok(!send(host, 'guess', { index: 1 }));
  assert.equal(view(partner).guess, null);
  assert.equal(view(partner).entries, undefined);
  assert.deepEqual(view(partner).points, { [host]: 0, [partner]: 0 });
  assert.ok(handleMessage(room, partner, { type: 'end' }).changed);
  assert.deepEqual(view(host).rounds, []);
  assert.doesNotMatch(JSON.stringify(view(host)), /本音 B|おとり1/);
});

test('earn both bonuses, then rematch with fresh prompts, clean scores and no stale submissions', () => {
  const { host, partner, view, send, ready } = pair();
  send(host, 'start');
  ready();
  const prompts = new Set();
  for (let i = 0; i < 5; i++) {
    const { prompt, suggestions, turn } = view(host);
    assert.equal(turn, i);
    assert.equal(new Set(suggestions).size, 5);
    prompts.add(prompt);
    assert.ok(!send(host, 'submit', { turn: i - 1, choices: a }));
    send(host, 'submit', { choices: a });
    send(partner, 'submit', { choices: b });
    send(host, 'guess', { index: view(host).options.indexOf(b[0]) });
    assert.ok(!send(host, 'next'));
    send(partner, 'guess', { index: view(partner).options.indexOf(a[1]) });
    assert.ok(!send(partner, 'guess', { index: 0 }));
    assert.equal(view(host).points[host], (i + 1) * 3);
    assert.equal(view(host).points[partner], 0);
    assert.ok(!send(partner, 'next'));
    assert.ok(send(host, 'next'));
  }
  assert.equal(prompts.size, 5);
  assert.equal(view(host).screen, 'quiz-results');
  assert.equal(view(partner).rounds.length, 5);
  assert.ok(!send(partner, 'again'));
  assert.ok(send(host, 'again'));
  ready();
  assert.ok(!prompts.has(view(host).prompt));
  assert.ok(!send(host, 'submit', { choices: a, match: 1 }));
  send(host, 'submit', { choices: a });
  send(partner, 'submit', { choices: b });
  send(host, 'guess', { index: view(host).options.indexOf(b[1]) });
  send(partner, 'guess', { index: view(partner).options.indexOf(a[1]) });
  assert.deepEqual(view(partner).points, { [host]: 1, [partner]: 1 });
});

test('quiz results can return to Lite, keep the revealed recap, and end only once', () => {
  const { room, host, partner, view, send, ready } = pair();
  send(host, 'start');
  ready();
  for (let i = 0; i < 5; i++) {
    send(host, 'submit', { choices: a });
    send(partner, 'submit', { choices: b });
    send(host, 'guess', { index: view(host).options.indexOf(b[0]) });
    send(partner, 'guess', { index: view(partner).options.indexOf(a[0]) });
    send(host, 'next');
  }
  assert.deepEqual(view(partner).points, { [host]: 10, [partner]: 10 });
  assert.ok(!send(partner, 'lobby'));
  assert.ok(send(host, 'lobby'));
  assert.equal(view(partner).screen, 'waiting');
  assert.ok(handleMessage(room, host, { type: 'set-question', questionId: 'lite' }).changed);
  assert.equal(view(partner).screen, 'writing');
  assert.ok(handleMessage(room, host, { type: 'end' }).changed);
  assert.ok(!handleMessage(room, host, { type: 'end' }).changed);
  assert.equal(view(partner).rounds.length, 5);
});

test('all nine guess combinations score once, with the decoy point going to its author', () => {
  for (const mine of [0, 1, 2]) for (const theirs of [0, 1, 2]) {
    const { host, partner, view, send, ready } = pair();
    send(host, 'start');
    ready();
    send(host, 'submit', { choices: a });
    send(partner, 'submit', { choices: b });
    const guess = (id, choice) => send(id, 'guess', { index: view(id).options.indexOf(choice), points: 99 });
    assert.ok(guess(partner, a[theirs]));
    assert.deepEqual(view(host).points, { [host]: 0, [partner]: 0 });
    assert.ok(guess(host, b[mine]));
    const outcome = view(host);
    assert.equal(outcome.screen, 'quiz-revealed');
    assert.ok(outcome.followUp);
    assert.deepEqual(outcome.points, {
      [host]: (mine === 0 ? 2 : 0) + (theirs === 1 ? 1 : 0),
      [partner]: (theirs === 0 ? 2 : 0) + (mine === 1 ? 1 : 0),
    });
    assert.equal(outcome.entries[0].pickedDecoy, mine === 1);
    assert.equal(outcome.entries[1].correct, theirs === 0);
    assert.ok(!send(host, 'guess', { index: 0 }));
    assert.deepEqual(view(partner).entries, outcome.entries);
  }
});

test('each game moves through five themes, exhausting every card before reuse', () => {
  const { host, partner, view, send, ready } = pair();
  const seen = new Set();
  assert.equal(THEMES.length, 5);
  for (let game = 0; game < 6; game++) {
    assert.ok(send(host, game ? 'again' : 'start'));
    ready();
    for (const [theme] of THEMES) {
      const { prompt, suggestions } = view(host);
      assert.equal(view(partner).theme, theme);
      assert.equal(view(partner).prompt, prompt);
      assert.ok(prompt && !seen.has(prompt));
      seen.add(prompt);
      assert.equal(suggestions.length, 5);
      const others = view(partner).suggestions;
      assert.equal(others.length, 5);
      assert.equal(new Set([...suggestions, ...others]).size, 10);
      assert.ok(suggestions.every(s => s && s.length <= 40));
      assert.ok(send(host, 'submit', { choices: suggestions.slice(0, 3) }));
      assert.ok(send(partner, 'submit', { choices: others.slice(2) }));
      send(host, 'guess', { index: 0 });
      send(partner, 'guess', { index: 2 });
      assert.ok(view(host).followUp);
      send(host, 'next');
    }
    assert.equal(view(partner).rounds.length, 5);
  }
  assert.equal(seen.size, 30);
  assert.ok(send(host, 'again'));
  assert.ok(seen.has(view(host).prompt));
});

test('both partners can practice as soon as they join a quiz room, only the host can switch modes', () => {
  const initial = createRoom({ category: 'quiz' });
  const owner = joinRoom(initial, 'かい').playerId;
  const guest = joinRoom(initial, 'はな').playerId;
  for (const id of [owner, guest]) {
    assert.equal(viewFor(initial, id).quizSelected, true);
    assert.equal(viewFor(initial, id).match, 1);
  }
  const { host, partner, send, view } = pair();
  assert.ok(!view(partner).quizSelected);
  assert.ok(!send(partner, 'select', { selected: true }));
  assert.ok(!send(host, 'select', { selected: 'yes' }));
  assert.ok(send(host, 'select', { selected: true }));
  assert.ok(view(partner).quizSelected);
  assert.ok(send(host, 'select', { selected: false }));
  assert.ok(!view(partner).quizSelected);
  assert.ok(send(host, 'select', { selected: true }));
  const intro = view(host).match;
  assert.ok(send(host, 'start'));
  assert.ok(!send(host, 'select', { selected: false }));
  assert.equal(view(partner).match, intro);
});
