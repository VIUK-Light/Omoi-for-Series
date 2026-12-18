import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, handleMessage, viewFor } from '../src/couples-game.mjs';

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
  ready();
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
  assert.doesNotMatch(JSON.stringify(view(partner)), /"truth"|本音 B|"correct"/);
  assert.ok(!send(partner, 'guess', { index: 3 }));
  assert.ok(send(host, 'guess', { index: 0 }));
  assert.ok(!send(host, 'guess', { index: 1 }));
  assert.equal(view(partner).guess, null);
  assert.ok(handleMessage(room, partner, { type: 'end' }).changed);
  assert.deepEqual(view(host).rounds, []);
  assert.doesNotMatch(JSON.stringify(view(host)), /本音 B|おとり1/);
});

test('five shuffled prompts, one point per correct guess and fresh rematch with no stale submissions', () => {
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
    assert.equal(view(host).points[host], i + 1);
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
  assert.equal(view(partner).points[host], 0);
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
  assert.deepEqual(view(partner).points, { [host]: 5, [partner]: 5 });
  assert.ok(!send(partner, 'lobby'));
  assert.ok(send(host, 'lobby'));
  assert.equal(view(partner).screen, 'waiting');
  assert.ok(handleMessage(room, host, { type: 'set-question', questionId: 'lite' }).changed);
  assert.equal(view(partner).screen, 'writing');
  assert.ok(handleMessage(room, host, { type: 'end' }).changed);
  assert.ok(!handleMessage(room, host, { type: 'end' }).changed);
  assert.equal(view(partner).rounds.length, 5);
});
