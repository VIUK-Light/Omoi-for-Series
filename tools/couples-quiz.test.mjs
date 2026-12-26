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
  room.players.forEach(p => { p.online = true; });
  const view = id => viewFor(room, id);
  const send = (id, type, fields = {}) => handleMessage(room, id, {
    type: 'quiz-' + type, match: view(id).match, turn: room.game.turn, ...fields,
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
  assert.equal(view(host).total, 10);
  for (let i = 0; i < 10; i++) {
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
  assert.equal(prompts.size, 10);
  assert.equal(view(host).screen, 'quiz-results');
  assert.equal(view(partner).rounds.length, 10);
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
  send(host, 'select', { selected: true });
  assert.ok(send(host, 'length', { total: 5 }));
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
  assert.ok(view(host).quizSelected);
  assert.equal(view(partner).total, 5);
  assert.ok(send(host, 'select', { selected: false }));
  const { version } = view(partner).settings;
  assert.ok(handleMessage(room, partner, { type: 'confirm-settings', ready: true, version }).changed);
  assert.ok(handleMessage(room, host, { type: 'set-question', questionId: 'editorial-couples-fit-001', version }).changed);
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

test('the quiz covers 100 prompts with individual follow-ups and ten distinct suggestions', () => {
  const cards = THEMES.flatMap(([, items]) => items);
  assert.equal(THEMES.length, 10);
  assert.equal(new Set(THEMES.map(([theme]) => theme)).size, 10);
  assert.ok(THEMES.every(([, items]) => items.length === 10));
  assert.equal(new Set(cards.map(([prompt]) => prompt)).size, 100);
  assert.equal(new Set(cards.map(([, followUp]) => followUp)).size, 100);
  for (const [prompt, followUp, ...options] of cards) {
    assert.ok(prompt.endsWith('？') && followUp.endsWith('？'), prompt);
    assert.equal(options.length, 10);
    assert.ok(options.every(s => s.trim() && s === s.trim() && s.length <= 40));
    assert.equal(new Set(options.map(s => s.normalize('NFKC').toLowerCase().replace(/\s/g, ''))).size, 10);
  }
});

test('only the host can change the shared length in a quiz lobby, never after starting', () => {
  const { room, host, partner, view, send } = pair();
  assert.ok(!send(host, 'length', { total: 5 }));
  send(host, 'select', { selected: true });
  assert.deepEqual(view(host).lengths, [5, 10, 20]);
  assert.equal(view(partner).total, 10);
  for (const total of [0, 1, 6, 21, 1e6, '20', [5], null, false, 10]) {
    assert.ok(!send(host, 'length', { total }));
  }
  assert.ok(!send(partner, 'length', { total: 5 }));
  assert.ok(!send(host, 'length', { total: 5, match: 0 }));
  assert.ok(send(host, 'length', { total: 20 }));
  assert.equal(viewFor(structuredClone(room), partner).total, 20);
  assert.ok(send(host, 'start'));
  assert.ok(!send(host, 'length', { total: 5 }));
  assert.equal(view(host).total, 20);
  assert.equal(view(partner).total, 20);
});

test('mixed match lengths exhaust every card before reuse, even when a match crosses the boundary', () => {
  const { room, host, partner, view, send, ready } = pair();
  const seen = new Set();
  let previous = [];
  for (const total of [5, 10, 20, 20, 20, 10, 10, 20]) {
    if (previous.length !== total) {
      if (previous.length) {
        assert.ok(send(host, 'lobby'));
        assert.equal(view(host).total, previous.length);
      } else assert.ok(send(host, 'select', { selected: true }));
      if (view(host).total !== total) assert.ok(send(host, 'length', { total }));
      assert.ok(send(host, 'start'));
    } else {
      assert.ok(send(host, 'again'));
    }
    assert.equal(view(partner).total, total);
    assert.deepEqual(view(host).points, { [host]: 0, [partner]: 0 });
    ready();
    const prompts = [], themes = [];
    for (let i = 0; i < total; i++) {
      const { theme, prompt, suggestions, turn } = view(host);
      const other = view(partner);
      assert.equal(turn, i);
      assert.equal(other.turn, i);
      assert.equal(other.theme, theme);
      assert.equal(other.prompt, prompt);
      assert.ok(!previous.includes(prompt) && !prompts.includes(prompt));
      if (seen.size < 100) assert.ok(!seen.has(prompt));
      seen.add(prompt);
      prompts.push(prompt);
      themes.push(theme);
      assert.equal(suggestions.length, 5);
      assert.equal(other.suggestions.length, 5);
      assert.equal(new Set([...suggestions, ...other.suggestions]).size, 10);
      assert.ok(send(host, 'submit', { choices: suggestions.slice(0, 3) }));
      assert.ok(send(partner, 'submit', { choices: other.suggestions.slice(2) }));
      if (i === 9) assert.deepEqual(viewFor(structuredClone(room), partner), view(partner));
      assert.ok(send(host, 'guess', { index: view(host).options.indexOf(other.suggestions[2]) }));
      assert.ok(send(partner, 'guess', { index: view(partner).options.indexOf(suggestions[1]) }));
      assert.ok(view(host).followUp);
      assert.equal(view(host).screen, 'quiz-revealed');
      assert.ok(send(host, 'next'));
    }
    assert.equal(new Set(themes.slice(0, 10)).size, Math.min(total, 10));
    if (total === 20) assert.equal(new Set(themes.slice(10)).size, 10);
    for (const id of [host, partner]) {
      assert.equal(view(id).screen, 'quiz-results');
      assert.deepEqual(view(id).rounds.map(r => r.quizPrompt), prompts);
      assert.deepEqual(view(id).points, { [host]: total * 3, [partner]: 0 });
    }
    previous = prompts;
  }
  assert.equal(seen.size, 100);
});

test('an existing five-question room keeps its original cards and end point', () => {
  const { room, host, partner, view, send, ready } = pair();
  send(host, 'start');
  room.game.deck = [0, 6, 12, 18, 24];
  ready();
  for (let i = 0; i < 5; i++) {
    assert.equal(view(host).prompt, THEMES[i][1][0][0]);
    assert.equal(view(partner).total, 5);
    send(host, 'submit', { choices: a });
    send(partner, 'submit', { choices: b });
    send(host, 'guess', { index: 0 });
    send(partner, 'guess', { index: 0 });
    send(host, 'next');
  }
  assert.equal(view(partner).screen, 'quiz-results');
  assert.equal(view(host).rounds.length, 5);
  assert.ok(send(host, 'again'));
  assert.equal(view(partner).total, 5);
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
