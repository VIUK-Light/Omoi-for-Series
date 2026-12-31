import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, joinRoom, startGame, handleMessage as dispatch, viewFor, registerVoiceKey } from '../src/online-game.mjs';

function handleMessage(room, id, message, ...args) {
  return dispatch(room, id, { gameNumber: room.gameNumber, step: room.game?.step ?? 0, ...message }, ...args);
}

const cards = ['family', 'friends'].flatMap(audience => Array.from({ length: 8 }, (_, index) => ({
  id: `${audience}-${index}`, audience, prompt: `${audience}の問い${index}`, condition: `追加条件${index}`,
  options: [{ id: '1', text: 'そう' }, { id: '2', text: 'ちがう' }],
})));
const fixed = () => .99;

function makeRoom(count = 3) {
  const room = createRoom({ code: 'ABC234', maxPlayers: 6 });
  const ids = [];
  for (let index = 0; index < count; index++) ids.push(joinRoom(room, `人${index + 1}`).playerId);
  return { room, ids };
}
function started(count = 3, rounds = 1, audience = 'family') {
  const { room, ids } = makeRoom(count);
  const start = startGame(room, ids[0], { audience, rounds }, cards, fixed);
  assert.equal(start.changed, true);
  return { room, ids };
}
// Turn start: the main player picks the first of the five candidates.
function picked({ room, ids }, mainIndex = 0) {
  const candidates = room.game.candidates;
  assert.equal(candidates.length, 5);
  return handleMessage(room, ids[mainIndex], { type: 'pick', questionId: candidates[0] }, cards, fixed);
}
function answered({ room, ids }, mainIndex = 0, choice = '1', reason = '本音の理由') {
  const result = handleMessage(room, ids[mainIndex], { type: 'answer', choice, reason }, cards, fixed);
  if (room.game.screen === 'ask') skipAsk(room);
  return result;
}
// The group asked and answered out loud.
function skipAsk(room, deck = cards) {
  const { ask } = room.game;
  const id = ask.question === null ? ask.askerId : viewFor(room, ask.askerId, deck).main.id;
  assert.ok(handleMessage(room, id, { type: 'ask-skip' }, deck, fixed).changed);
}
function guessed({ room, ids }, guesserIndex, choice = '2', reason = 'こう考えているはず') {
  return handleMessage(room, ids[guesserIndex], { type: 'guess', choice, reason }, cards, fixed);
}
function revealed({ room, ids }, mainIndex = 0) {
  return handleMessage(room, ids[mainIndex], { type: 'reveal' }, cards, fixed);
}
function advanced({ room, ids }, mainIndex = 0) {
  return handleMessage(room, ids[mainIndex], { type: 'advance' }, cards, fixed);
}
// One complete turn with explicit guesses per player id.
function played({ room, ids }, mainIndex, predictions) {
  picked({ room, ids }, mainIndex);
  answered({ room, ids }, mainIndex);
  for (let index = 0; index < ids.length; index++) {
    if (index === mainIndex) continue;
    const prediction = predictions?.[ids[index]] ?? { choice: '2', reason: 'こう考えているはず' };
    guessed({ room, ids }, index, prediction.choice, prediction.reason);
  }
  revealed({ room, ids }, mainIndex);
  return viewFor(room, ids[mainIndex], cards);
}

test('joining seats players in order, makes the first joiner host, and validates names and capacity', () => {
  const room = createRoom({ code: 'ABC234', maxPlayers: 3 });
  assert.equal(joinRoom(room, 'あ').playerId, 'p1');
  assert.equal(joinRoom(room, ' い  ').playerId, 'p2');
  assert.equal(room.players[1].name, 'い');
  assert.equal(room.hostId, 'p1');
  for (const name of ['', '   ', 'あ'.repeat(17)]) assert.throws(() => joinRoom(room, name), /(名前を|16文字)/u);
  assert.throws(() => joinRoom(room, 'あ'), /使われて/u);
  assert.equal(joinRoom(room, 'う').playerId, 'p3');
  assert.throws(() => joinRoom(room, 'え'), /満席/u);
});

test('only the host starts, and start requires two players, a valid kind and one of the 1/5/10 lengths', () => {
  const { room, ids } = makeRoom(1);
  const solo = startGame(room, ids[0], { audience: 'family', rounds: 1 }, cards, fixed);
  assert.equal(solo.changed, false);
  assert.match(solo.error, /2〜6人/u);
  assert.equal(room.game, null);
  const { room: full, ids: fullIds } = makeRoom(2);
  assert.equal(startGame(full, fullIds[1], { audience: 'family', rounds: 1 }, cards, fixed).changed, false, 'only the host starts');
  for (const [audience, rounds] of [['neighbors', 1], ['family', 3]]) {
    assert.equal(startGame(full, fullIds[0], { audience, rounds }, cards, fixed).changed, false);
  }
  assert.equal(startGame(full, fullIds[0], { audience: 'family', rounds: 5 }, cards, fixed).changed, true);
  assert.equal(full.game.rounds, 5);
  const { room: ten, ids: tenIds } = makeRoom(2);
  assert.equal(startGame(ten, tenIds[0], { audience: 'friends', rounds: 10 }, cards, fixed).changed, true);
  assert.equal(ten.game.rounds, 10);
  assert.equal(viewFor(ten, tenIds[0], cards).screen, 'pick');
  assert.throws(() => joinRoom(ten, '遅れてきた人'), /すでに始まって/u);
});

test('the five candidates reach the main player alone, and nobody else sees them', () => {
  const { room, ids } = started(3);
  const candidates = room.game.candidates;
  assert.equal(candidates.length, 5);
  assert.equal(new Set(candidates).size, 5);
  assert.ok(candidates.every(id => cards.some(card => card.id === id && card.audience === 'family')));
  const mainView = viewFor(room, ids[0], cards);
  assert.deepEqual(mainView.candidates.map(candidate => candidate.id), candidates);
  for (const id of [ids[1], ids[2]]) {
    const view = viewFor(room, id, cards);
    assert.equal(view.candidates, null, 'candidate prompts never reach other players');
  }
  // A wrong pick or a pick by another player is ignored.
  assert.equal(handleMessage(room, ids[1], { type: 'pick', questionId: candidates[0] }, cards, fixed).changed, false);
  assert.equal(handleMessage(room, ids[0], { type: 'pick', questionId: 'family-99' }, cards, fixed).changed, false);
  assert.equal(room.game.screen, 'pick');
});

test('the main player commits そう/ちがう with a required brief reason that stays hidden', () => {
  const { room, ids } = started(3);
  picked({ room, ids });
  assert.equal(viewFor(room, ids[0], cards).screen, 'answer');
  for (const msg of [{ choice: '1', reason: '' }, { choice: '1', reason: 'あ'.repeat(101) }, { choice: '9', reason: '理由' }, { choice: '2' }]) {
    assert.equal(handleMessage(room, ids[0], { type: 'answer', ...msg }, cards, fixed).changed, false);
  }
  assert.equal(handleMessage(room, ids[1], { type: 'answer', choice: '1', reason: '横取り' }, cards, fixed).changed, false);
  const answer = answered({ room, ids });
  assert.equal(answer.changed, true);
  assert.equal(room.game.screen, 'guess');
  assert.equal(room.game.answer, '1');
  assert.equal(room.game.mainReason, '本音の理由');
  // Before the reveal no view carries the choice or the reason — the main's
  // own view shows them only through ownAnswer, their own committed draft.
  for (const id of ids.slice(1)) {
    const view = viewFor(room, id, cards);
    assert.equal(view.answer, null);
    assert.equal(view.mainReason, null);
    assert.equal(view.card.prompt, cards.find(card => card.id === room.game.questionId).prompt);
    assert.deepEqual(view.card.options, [{ id: '1', text: 'そう' }, { id: '2', text: 'ちがう' }]);
    assert.ok(!JSON.stringify(view).includes('本音の理由'), 'the main reason stays on the server');
  }
  const mainView = viewFor(room, ids[0], cards);
  assert.deepEqual(mainView.ownAnswer, { choice: '1', reason: '本音の理由' });
  const guesser = viewFor(room, ids[1], cards);
  assert.ok(!JSON.stringify(guesser).includes('"answer":"1"'));
  assert.deepEqual(guesser.guesses.map(entry => entry.guessed), [false, false]);
});

test('guessers send the choice plus what the main must be thinking; only the reveal opens it all', () => {
  const { room, ids } = started(3);
  picked({ room, ids });
  answered({ room, ids }, 0, '2', '私にはあてはまらないから');
  assert.equal(handleMessage(room, ids[0], { type: 'guess', choice: '1', reason: 'x' }, cards, fixed).changed, false, 'the main never guesses');
  assert.equal(guessed({ room, ids }, 1, '2', 'きっと違うと思う').announce, '');
  assert.equal(handleMessage(room, ids[2], { type: 'guess', choice: '1', reason: 'x'.repeat(101) }, cards, fixed).changed, false, 'over-long predictions are rejected');
  assert.equal(guessed({ room, ids }, 2, '1', 'あてはまりそう').announce, '全員の予想がそろいました。主役が答えを公開します。');
  const reveal = revealed({ room, ids });
  assert.equal(reveal.changed, true);
  const score = viewFor(room, ids[0], cards);
  assert.equal(score.screen, 'score');
  assert.equal(score.answer, '2');
  assert.equal(score.mainReason, '私にはあてはまらないから');
  assert.deepEqual(score.correctIds, [ids[1]]);
  const serialized = JSON.stringify(score);
  assert.ok(serialized.includes('きっと違うと思う'), 'guess reasons are part of the reveal');
  assert.ok(serialized.includes('私にはあてはまらないから'));
  const advance = advanced({ room, ids });
  assert.deepEqual(room.game.completedTurns[0], { playerId: ids[0], questionId: room.game.completedTurns[0].questionId, answer: '2', mainReason: '私にはあてはまらないから', correctIds: [ids[1]] });
  assert.equal(room.game.screen, 'pick');
  assert.equal(room.game.candidates.length, 5);
  assert.equal(viewFor(room, ids[0], cards).main.id, ids[1]);
  assert.equal(room.guesses['0'], undefined);
});

const say = (room, id, type, text) => handleMessage(room, id, { type, text }, cards, fixed);
const onlyAnswer = (session, mainIndex = 0) => {
  picked(session, mainIndex);
  const { room, ids } = session;
  assert.ok(handleMessage(room, ids[mainIndex], { type: 'answer', choice: '1', reason: '本音の理由' }, cards, fixed).changed);
};

test('one guesser asks, only the main replies, and the answer stays on the server throughout', () => {
  const session = started(3);
  const { room, ids: [main, asker, other] } = session;
  onlyAnswer(session);
  const view = id => viewFor(room, id, cards);
  assert.equal(view(other).screen, 'ask');
  assert.deepEqual(view(other).ask, { askerId: asker, askerName: '人2', question: null, reply: null });
  assert.equal(guessed(session, 2, '1').changed, false, 'nobody predicts before the question');
  for (const id of [main, other]) assert.equal(say(room, id, 'ask', 'いつ？').changed, false);
  for (const text of ['', '  ', 'あ'.repeat(101), 5, undefined]) assert.equal(say(room, asker, 'ask', text).changed, false);
  assert.equal(say(room, main, 'reply', 'まだ').changed, false);
  assert.ok(say(room, asker, 'ask', ' 最近いつあった？ ').changed);
  assert.equal(say(room, asker, 'ask', '二度目').changed, false);
  assert.equal(view(other).screen, 'ask');
  assert.equal(view(other).ask.question, '最近いつあった？');
  for (const id of [asker, other]) assert.equal(say(room, id, 'reply', '代わりに').changed, false);
  assert.equal(say(room, asker, 'ask-skip').changed, false);
  for (const id of [asker, other]) assert.ok(!JSON.stringify(view(id)).includes('本音の理由') && view(id).answer === null);
  assert.deepEqual(view(main).ownAnswer, { choice: '1', reason: '本音の理由' });
  assert.ok(say(room, main, 'reply', 'きのうかも').changed);
  assert.equal(view(other).screen, 'guess');
  assert.equal(view(other).ask.reply, 'きのうかも');
  assert.equal(say(room, main, 'reply', '訂正').changed, false);
  guessed(session, 1, '1'); guessed(session, 2, '2');
  revealed(session);
  assert.equal(view(asker).ask.question, '最近いつあった？');
  advanced(session);
  assert.equal(room.game.ask, null);
  assert.ok(!JSON.stringify(room).includes('きのうかも'), 'the conversation is not kept for the review');
});

test('the asker rotates each round and either side can move on when they talked instead', () => {
  const session = started(3, 5);
  const { room, ids } = session;
  const askers = [];
  for (let turn = 0; turn < 6; turn++) {
    onlyAnswer(session, turn % 3);
    const { askerId } = room.game.ask;
    assert.notEqual(askerId, ids[turn % 3]);
    askers.push(askerId);
    if (turn % 2) {
      say(room, askerId, 'ask', '今日もした？');
      assert.ok(say(room, ids[turn % 3], 'ask-skip').changed);
      assert.equal(viewFor(room, askerId, cards).ask.reply, null);
    } else skipAsk(room);
    assert.equal(room.game.screen, 'guess');
    for (const id of ids) if (id !== ids[turn % 3]) handleMessage(room, id, { type: 'guess-pass' }, cards, fixed);
    revealed(session, turn % 3); advanced(session, turn % 3);
  }
  for (let i = 0; i < 3; i++) assert.notEqual(askers[i], askers[i + 3]);
});

test('a missing asker hands the question over, but a question already asked stays', () => {
  for (const already of [false, true]) {
    const session = started(4);
    const { room, ids: [main, asker, next] } = session;
    onlyAnswer(session);
    if (already) say(room, asker, 'ask', 'いつもそう？');
    assert.ok(handleMessage(room, main, disconnected(room, asker), cards, fixed).changed);
    const v = viewFor(room, main, cards);
    assert.equal(v.screen, 'ask');
    assert.equal(v.ask.question, already ? 'いつもそう？' : null);
    if (already) assert.ok(say(room, main, 'reply', 'どうかな').changed);
    else {
      assert.equal(v.ask.askerId, next);
      assert.ok(say(room, next, 'ask', 'いつもそう？').changed);
    }
  }
  const session = started(3);
  onlyAnswer(session);
  say(session.room, session.ids[1], 'ask', '消える質問');
  assert.ok(handleMessage(session.room, session.ids[0], { type: 'pass' }, cards, fixed).changed);
  assert.equal(session.room.game.screen, 'pick');
  assert.ok(!JSON.stringify(session.room).includes('消える質問'));
});

test('passing redraws the candidates for the same main, is main-only, and returns the turn voice keys', () => {
  const { room, ids } = started(3);
  picked({ room, ids });
  answered({ room, ids }, 0, '1', '理由');
  const key = registerVoiceKey(room, ids[1]).key;
  guessed({ room, ids }, 1, '1', '');
  handleMessage(room, ids[1], { type: 'guess', choice: '1', voiceKey: key }, cards, fixed);
  // 予想中でも他の人がパスしてはならない。
  assert.equal(handleMessage(room, ids[1], { type: 'pass' }, cards, fixed).changed, false);
  assert.equal(handleMessage(room, ids[2], { type: 'pass' }, cards, fixed).changed, false);
  assert.equal(room.game.screen, 'guess');
  const before = [...room.game.candidates];
  const pass = handleMessage(room, ids[0], { type: 'pass' }, cards, fixed);
  assert.equal(pass.changed, true);
  assert.deepEqual(pass.voiceKeys, [key]);
  assert.equal(pass.announce, '同じ主役で、新しい候補を引きました。');
  assert.equal(room.game.screen, 'pick');
  assert.equal(room.game.answer, null);
  assert.equal(room.game.mainReason, null);
  assert.equal(room.game.completedTurns.length, 0);
});

test('only the host finishes, continues or restarts, and continue adds one round', () => {
  const { room, ids } = started(3);
  assert.equal(handleMessage(room, ids[1], { type: 'finish' }, cards, fixed).changed, false);
  assert.equal(handleMessage(room, ids[0], { type: 'finish' }, cards, fixed).changed, true);
  assert.equal(room.game.screen, 'results');
  assert.equal(room.game.endedEarly, true);
  assert.equal(handleMessage(room, ids[0], { type: 'continue' }, cards, fixed).changed, false, 'an early finish cannot continue');
  const { room: full, ids: fullIds } = started(2, 1);
  const key = registerVoiceKey(full, fullIds[1]).key;
  played({ room: full, ids: fullIds }, 0, { [fullIds[1]]: { choice: '2', reason: '' } });
  advanced({ room: full, ids: fullIds }, 0);
  played({ room: full, ids: fullIds }, 1, { [fullIds[0]]: { choice: '1', reason: '' } });
  advanced({ room: full, ids: fullIds }, 1);
  assert.equal(viewFor(full, fullIds[0], cards).screen, 'results');
  assert.equal(handleMessage(full, fullIds[1], { type: 'again' }, cards, fixed).changed, false);
  const restart = handleMessage(full, fullIds[0], { type: 'again' }, cards, fixed);
  assert.equal(restart.changed, true);
  assert.equal(viewFor(full, fullIds[0], cards).gameNumber, 2);
  assert.deepEqual(full.game.completedTurns, []);
  assert.equal(full.game.screen, 'pick');
  assert.deepEqual(full.players.map(player => player.name), ['人1', '人2']);
  assert.equal(full.audience, 'family');
  const { room: continued, ids: continuedIds } = started(2, 1);
  played({ room: continued, ids: continuedIds }, 0, { [continuedIds[1]]: { choice: '2', reason: '' } });
  advanced({ room: continued, ids: continuedIds }, 0);
  played({ room: continued, ids: continuedIds }, 1, { [continuedIds[0]]: { choice: '2', reason: '' } });
  advanced({ room: continued, ids: continuedIds }, 1);
  assert.equal(handleMessage(continued, continuedIds[1], { type: 'continue' }, continuedIds.length ? cards : cards, fixed).changed, false);
  assert.equal(handleMessage(continued, continuedIds[0], { type: 'continue' }, cards, fixed).changed, true);
  assert.equal(continued.game.rounds, 2);
  assert.equal(continued.game.screen, 'pick');
  assert.equal(continued.game.completedTurns.length, 2);
});

test('views restore a returning player mid-turn and results carry the review data', () => {
  const { room, ids } = started(3);
  picked({ room, ids }, 0);
  answered({ room, ids }, 0, '1', 'ほぼ毎日話すべき');
  guessed({ room, ids }, 1, '1', '仲がいいから');
  const mainRestored = viewFor(room, ids[0], cards);
  assert.deepEqual(mainRestored.ownAnswer, { choice: '1', reason: 'ほぼ毎日話すべき' });
  const guesserRestored = viewFor(room, ids[2], cards);
  assert.equal(guesserRestored.ownGuess, null);
  assert.deepEqual(guesserRestored.guesses.map(entry => entry.guessed), [true, false]);
  assert.equal(revealed({ room, ids }).changed, false);
  assert.equal(guessed({ room, ids }, 1, '2').changed, false);
  assert.equal(handleMessage(room, ids[2], { type: 'guess-pass' }, cards).changed, true);
  assert.equal(guessed({ room, ids }, 2, '1').changed, false);
  assert.equal(revealed({ room, ids }, 0).changed, true);
  assert.equal(advanced({ room, ids }, 2).changed, false);
  advanced({ room, ids }, 0);
  // Turn 2: the second player mains, everyone answers and reveals.
  picked({ room, ids }, 1);
  answered({ room, ids }, 1, '2', '距離が大事');
  guessed({ room, ids }, 0, '1', 'もっと話すはず');
  guessed({ room, ids }, 2, '2', '同じ意見のはず');
  revealed({ room, ids }, 1);
  advanced({ room, ids }, 1);
  picked({ room, ids }, 2);
  answered({ room, ids }, 2, '1', 'なんでも話せる');
  guessed({ room, ids }, 0, '1', '気軽な関係');
  guessed({ room, ids }, 1, '1', 'なんでも話す');
  revealed({ room, ids }, 2);
  advanced({ room, ids }, 2);
  const results = viewFor(room, ids[2], cards);
  assert.equal(results.screen, 'results');
  assert.equal(results.completedCount, 3);
  assert.deepEqual(results.completedTurns.map(turn => turn.playerId), [ids[0], ids[1], ids[2]]);
  assert.deepEqual(results.completedTurns.map(turn => turn.correctIds.length), [1, 1, 2]);
  assert.ok(results.completedTurns.every(turn => turn.mainReason && turn.answer));
  assert.equal(results.card, null);
  assert.equal(results.candidates, null);
  const lobbyView = viewFor(makeRoom(2).room, 'p1', cards);
  assert.equal(lobbyView.screen, 'lobby');
});

test('voice keys are registered per room and follow the room-scoped format', () => {
  const { room, ids } = makeRoom(2);
  const key = registerVoiceKey(room, ids[0]).key;
  assert.match(key, /^voice\/ABC234\/p1\/[\w-]+\.webm$/u);
  assert.deepEqual(room.voiceKeys, [key]);
  assert.throws(() => registerVoiceKey(room, 'p9'), /参加していません/u);
});

test('a depleted pool refills the candidates from played questions', () => {
  const { room, ids } = started(2, 10);
  const familyIds = cards.filter(card => card.audience === 'family').map(card => card.id);
  // Play every family question twice over; the draw must never run out.
  for (let turn = 0; turn < familyIds.length + 1; turn++) {
    assert.equal(room.game.candidates.length, 5);
    picked({ room, ids }, turn % 2);
    answered({ room, ids }, turn % 2, '1', '理由');
    guessed({ room, ids }, (turn + 1) % 2, '1', '予想');
    revealed({ room, ids }, turn % 2);
    advanced({ room, ids }, turn % 2);
  }
  assert.ok(room.game.completedTurns.length >= familyIds.length);
});

test('voice drafts belong to the recording player and are all removed when the turn ends', () => {
  const { room, ids } = started(3);
  picked({ room, ids });
  answered({ room, ids }, 0, '2', '気分で選ぶ');
  const voiceKey = registerVoiceKey(room, ids[1]).key;
  const replacement = registerVoiceKey(room, ids[1]).key;
  const draft = registerVoiceKey(room, ids[2]).key;
  const send = (playerId, key) => handleMessage(room, playerId, { type: 'guess', choice: '1', voiceKey: key }, cards);
  assert.equal(send(ids[2], voiceKey).changed, false);
  assert.equal(send(ids[1], voiceKey).changed, true);
  assert.equal(send(ids[1], replacement).changed, false);
  guessed({ room, ids }, 2);
  assert.ok(viewFor(room, ids[0], cards).guesses.every(guess => !guess.voiceKey));
  handleMessage(room, ids[0], { type: 'reveal' }, cards);
  assert.equal(viewFor(room, ids[0], cards).guesses[0].voiceKey, voiceKey);
  const done = handleMessage(room, ids[0], { type: 'advance' }, cards);
  assert.deepEqual(done.voiceKeys, [voiceKey, replacement, draft]);
  assert.deepEqual(room.guesses, {});
});

test('after predict the host can take all seats to another game and back with the same settings', () => {
  const session = started(2, 1, 'friends');
  const { room, ids: [host, guest] } = session;
  room.players.forEach(player => { player.online = true; });
  const send = (type, extra = {}) => handleMessage(room, host, { type, ...extra }, cards, fixed);
  const view = () => viewFor(room, guest, cards);
  const { players, gameNumber } = view();
  assert.equal(send('lobby').changed, false);
  for (const index of [0, 1]) {
    played(session, index);
    advanced(session, index);
  }
  assert.equal(view().completedCount, 2);
  assert.equal(handleMessage(room, guest, { type: 'lobby' }, cards).changed, false);
  assert.equal(send('lobby', { gameNumber }).changed, true);
  assert.equal(room.code, 'ABC234');
  assert.equal(room.hostId, host);
  assert.equal(room.game, null);
  assert.deepEqual(view().players, players);
  assert.equal(view().category, null);
  assert.ok(!JSON.stringify(room).includes('本音の理由'));
  send('select-game', { category: 'solo' });
  send('sync-start');
  assert.equal(view().screen, 'sync-declare');
  assert.equal(view().gameNumber, gameNumber + 1);
  send('sync-finish', { match: view().match, turnIndex: 0 });
  send('lobby');
  send('select-game', { category: 'predict' });
  const { audience, rounds } = view();
  assert.equal(audience, 'friends');
  assert.equal(rounds, 1);
  assert.equal(send('start', { audience, rounds }).changed, true);
  assert.equal(view().screen, 'pick');
  assert.equal(view().completedCount, 0);
  assert.equal(send('finish', { gameNumber }).changed, false);
});

test('a room saved before game selection can finish early and drop its recordings and guesses', () => {
  const session = started(2);
  const { room, ids: [host, guest] } = session;
  delete room.gameNumber;
  delete room.category;
  assert.equal(viewFor(room, host, cards).category, 'predict');
  picked(session);
  answered(session);
  guessed(session, 1);
  const draft = registerVoiceKey(room, guest).key;
  handleMessage(room, host, { type: 'finish' }, cards);
  const reset = handleMessage(room, host, { type: 'lobby' }, cards);
  assert.deepEqual(reset.voiceKeys, [draft]);
  assert.deepEqual(room.voiceKeys, []);
  assert.deepEqual(room.guesses, {});
  assert.equal(viewFor(room, guest, cards).screen, 'lobby');
});

function disconnected(room, ...absent) {
  for (const p of room.players) p.online = !absent.includes(p.id);
  return { type: 'recover-room', absent, gameNumber: room.gameNumber };
}

test('recovery needs the current host and exactly the seats still missing at confirmation', () => {
  const { room, ids: [a, b, c] } = started(3);
  const action = disconnected(room, c);
  assert.equal(viewFor(room, a, cards).canRecover, true);
  assert.equal(viewFor(room, b, cards).canRecover, false);
  assert.equal(handleMessage(room, b, action, cards).changed, false);
  assert.equal(handleMessage(room, a, { ...action, absent: [b] }, cards).changed, false);
  disconnected(room); // A reload completed while the prompt was open.
  assert.equal(handleMessage(room, a, action, cards).changed, false);
  assert.equal(room.players.length, 3);
  const takeover = disconnected(room, a);
  assert.equal(handleMessage(room, c, takeover, cards).changed, false);
  assert.equal(handleMessage(room, b, takeover, cards).changed, true);
  assert.equal(room.hostId, b);
  assert.equal(viewFor(room, b, cards).main.id, b);
  assert.equal(handleMessage(room, b, { type: 'finish', gameNumber: action.gameNumber }, cards).changed, false);
});

test('losing the main skips private answers, keeps the right candidates private and preserves the schedule', () => {
  const pair = started(4);
  const { room, ids: [a, b, c, d] } = pair;
  picked(pair); answered(pair);
  guessed(pair, 1, '1'); guessed(pair, 2, '1'); guessed(pair, 3, '1');
  revealed(pair); advanced(pair);
  picked(pair, 1); answered(pair, 1, '2', '公開前の回答');
  const key = registerVoiceKey(room, c).key;
  const result = handleMessage(room, a, disconnected(room, b), cards, fixed);
  assert.deepEqual(result.voiceKeys, [key]);
  assert.deepEqual(room.guesses, {});
  assert.ok(!JSON.stringify(room).includes('公開前の回答'));
  const restored = JSON.parse(JSON.stringify(room));
  assert.equal(viewFor(restored, a, cards).candidates, null);
  const view = viewFor(restored, c, cards);
  assert.equal(view.main.id, c);
  assert.equal(view.candidates.length, 5);
  assert.equal(view.totalTurns, 3);
  assert.equal(view.teamPoints, 3);
  assert.equal(view.maxPoints, 7); // 3 for the finished turn and 2 each for the next two.
  for (const id of [c, d]) {
    const send = (who, type, data = {}) => handleMessage(restored, who, { type, ...data }, cards, fixed);
    assert.ok(send(id, 'pick', { questionId: restored.game.candidates[0] }).changed);
    assert.ok(send(id, 'answer', { choice: '1', reason: '理由' }).changed);
    skipAsk(restored);
    for (const other of [a, c, d]) if (id !== other) send(other, 'guess', { choice: '1' });
    assert.ok(send(id, 'reveal').changed);
    assert.ok(send(id, 'advance').changed);
  }
  assert.equal(viewFor(restored, a, cards).teamPoints, 7);
  assert.ok(handleMessage(restored, a, { type: 'continue' }, cards).changed);
  const extra = viewFor(restored, a, cards);
  assert.equal(extra.round, 2);
  assert.equal(extra.main.id, a);
  assert.equal(extra.maxPoints, 13);
});

test('departing on a reveal counts that turn once and retains the name in the review', () => {
  const pair = started(3);
  const { room, ids: [a, b, c] } = pair;
  picked(pair); answered(pair);
  guessed(pair, 1, '1'); guessed(pair, 2, '1');
  revealed(pair);
  const confirm = disconnected(room, a);
  assert.ok(handleMessage(room, b, confirm, cards).changed);
  assert.ok(!handleMessage(room, b, confirm, cards).changed);
  const v = viewFor(room, b, cards);
  assert.equal(v.main.id, b);
  assert.equal(v.completedCount, 1);
  assert.equal(v.teamPoints, 2);
  assert.equal(v.maxPoints, 4);
  assert.ok(handleMessage(room, b, { type: 'finish' }, cards).changed);
  assert.equal(viewFor(room, c, cards).completedTurns[0].formerName, '人1');
});

test('returning to a one-person lobby clears guesses and never recycles a departed seat', () => {
  const pair = started(2);
  const { room, ids: [a, b] } = pair;
  picked(pair); answered(pair);
  const result = handleMessage(room, a, disconnected(room, b), cards);
  assert.ok(result.changed);
  assert.equal(viewFor(room, a, cards).screen, 'lobby');
  assert.equal(room.game, null);
  assert.equal(room.category, null);
  const { playerId } = joinRoom(room, '新人');
  assert.notEqual(playerId, b);
  assert.equal(handleMessage(room, b, { type: 'select-game', category: 'solo' }, cards).changed, false);
  assert.equal(viewFor(room, playerId, cards).you.host, false);
});

test('both sync games can recover on host loss, reject stale votes and proceed in the same room', () => {
  for (const category of ['split', 'solo']) {
    const { room, ids: [a, b, c] } = makeRoom();
    room.category = category;
    handleMessage(room, a, { type: 'sync-start' }, cards, fixed);
    const pick = { type: category === 'solo' ? 'sync-declare' : 'sync-submit', choice: 0, turnIndex: 0, match: room.game.match };
    assert.ok(handleMessage(room, b, pick, cards).changed);
    assert.ok(handleMessage(room, b, disconnected(room, a), cards, fixed).changed);
    assert.equal(room.hostId, b);
    assert.equal(handleMessage(room, c, pick, cards).changed, false);
    assert.deepEqual(viewFor(room, c, cards).submittedIds, []);
    if (category === 'solo') {
      assert.deepEqual(viewFor(room, c, cards).declaredIds, []);
      for (const id of [b, c]) assert.ok(handleMessage(room, id, { ...pick, match: room.game.match }, cards).changed);
      pick.type = 'sync-submit';
    }
    for (const id of [b, c]) assert.ok(handleMessage(room, id, { ...pick, match: room.game.match }, cards).changed);
    assert.equal(viewFor(room, b, cards).screen, 'sync-reveal');
    assert.ok(handleMessage(room, b, { type: 'sync-next', match: room.game.match, turnIndex: 0 }, cards).changed);
    assert.equal(viewFor(room, c, cards).turnIndex, 1);
  }
});

test('a pass invalidates queued actions even when a small deck repeats the card', () => {
  const { room, ids: [host, guest] } = started(2);
  const deck = cards.slice(0, 1);
  const send = (id, type, fields) => handleMessage(room, id, { type, ...fields }, deck, fixed);
  const answer = () => {
    assert.ok(send(host, 'pick', { questionId: deck[0].id }).changed);
    assert.ok(send(host, 'answer', { choice: '1', reason: '今の理由' }).changed);
    skipAsk(room, deck);
  };
  answer();
  const step = viewFor(room, guest, deck).step;
  assert.ok(send(host, 'pass').changed);
  answer();
  assert.equal(send(guest, 'guess', { step, choice: '1', reason: '前の理由' }).changed, false);
  assert.equal(send(host, 'pass', { step }).changed, false);
  assert.equal(send(host, 'reveal').changed, false);
  assert.equal(viewFor(room, guest, deck).ownGuess, null);
  assert.ok(send(guest, 'guess', { choice: '2' }).changed);
  assert.ok(send(host, 'reveal').changed);
  assert.ok(send(host, 'finish').changed);
  assert.equal(viewFor(room, guest, deck).teamPoints, 0);
  assert.equal(room.game.completedTurns.length, 1);
});

test('a passed card stays out of the next five when there are alternatives', () => {
  const state = started(2);
  picked(state);
  const previous = state.room.game.questionId;
  handleMessage(state.room, state.ids[0], { type: 'pass' }, cards, fixed);
  assert.equal(state.room.game.candidates.length, 5);
  assert.ok(!state.room.game.candidates.includes(previous));
});

test('leaving the lobby frees the name but does not reuse the seat', () => {
  const { room, ids } = makeRoom(2);
  assert.ok(handleMessage(room, ids[1], { type: 'leave-lobby' }).changed);
  assert.notEqual(joinRoom(room, '人2').playerId, ids[1]);
  assert.ok(handleMessage(room, ids[0], { type: 'leave-lobby' }).changed);
  assert.equal(room.hostId, room.players[0].id);
});
