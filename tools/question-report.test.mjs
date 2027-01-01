import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { workspaceReport, questionTurn, finishedQuestion } from '../src/question-report.mjs';
import { THEMES } from '../src/couples-quiz-deck.mjs';
import { SYNC_CARDS } from '../shared/us-sync-cards.mjs';
import couples from '../shared/questions/couples.json' with { type: 'json' };
import followUps from '../shared/followups/couples.json' with { type: 'json' };
import adults from '../shared/questions/adults.json' with { type: 'json' };
import selfCare from '../shared/questions/self-care.json' with { type: 'json' };
import us from '../shared/questions/us.json' with { type: 'json' };
import everyone from '../shared/questions/us-everyone.json' with { type: 'json' };

const report = { series: 'couples', questionId: 'editorial-couples-episode-011', part: 'extra-1', reason: 'typo', note: ' 補足 ' };
const url = 'https://live.test/api/report-question';
function post(env, data = report, origin = 'https://site.test') {
  return worker.fetch(new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1', Origin: origin },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  }), env);
}

test('every published Series question and side has a unique inbox code, including unranked games', () => {
  const codes = new Set();
  function check(series, questionId, ...parts) {
    for (const part of parts) {
      const item = workspaceReport({ series, questionId, part, reason: 'other' });
      assert.ok(item, [series, questionId, part].join('/'));
      assert.match(item.questionId, /^series_[A-Za-z0-9_-]{1,73}$/);
      assert.ok([2, 3, 4].includes(item.level));
      assert.ok(!codes.has(item.questionId), item.questionId);
      codes.add(item.questionId);
    }
  }
  for (const { id } of couples) {
    check('couples', id, 'main', 'follow-up');
    const prompts = followUps.discussionQuestions[id];
    if (prompts) check('couples', id, 'stance', ...prompts.slice(1).map((_, i) => 'extra-' + (i + 1)));
  }
  for (const data of [selfCare, adults, us, everyone]) {
    for (const card of data.questions.filter(q => q.reviewStatus === 'approved')) {
      check(data.series, card.id, 'main', card.condition ? 'condition' : 'follow-up');
    }
  }
  for (const { id } of SYNC_CARDS.filter(q => q.reviewStatus === 'approved')) check('us', id, 'solo', 'split');
  THEMES.forEach(([, cards], t) => cards.forEach((_, i) => check('couples', `quiz-${t}-${i}`, 'main', 'follow-up')));
  assert.ok(codes.has('series_self-care_self-care-joy-lite-l1-001_main_L1'));
  assert.ok(codes.has('series_couples_quiz-0-0_follow-up_NA'));
});

test('the report endpoint forwards only the validated target, reason and trimmed note', async () => {
  const received = [];
  const env = { QUESTION_REPORTS: { async submit(value) { received.push(value); return { ok: true, private: true }; } } };
  const response = await post(env, {
    ...report, question: '本文', name: '名前', answer: '回答', level: 2, sourceUrl: '?room=ABC234',
    roomId: 'ABC234', seatToken: 'private', turnstileToken: 'token',
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  const level = couples.find(q => q.id === report.questionId).level;
  assert.deepEqual(received, [{
    questionId: `series_couples_editorial-couples-episode-011_extra-1_L${level}`,
    level, reason: 'typo', note: '補足',
  }]);
});

test('invalid inputs, unknown cards, mismatched decks and nonexistent prompts never reach the inbox', async () => {
  for (const invalid of [null, '{', '[]', ' '.repeat(8192) + JSON.stringify(report),
    ...[{ series: 'adults' }, { questionId: 'waiting' }, { part: 'extra-3' }, { part: 'split' },
      { reason: 'unknown' }, { note: 123 }, { note: '\0' }, { note: 'あ'.repeat(501) }].map(change => ({ ...report, ...change }))]) {
    assert.equal((await post({}, invalid)).status, 400);
  }
  assert.equal((await worker.fetch(new Request(url), {})).status, 404);
});

test('production verifies origin, rate and the report-specific Turnstile action before submitting', async t => {
  const calls = [];
  const env = {
    ENVIRONMENT: 'production', TURNSTILE_HOSTNAMES: 'site.test', TURNSTILE_SECRET: 'secret', TURNSTILE_SITE_KEY: 'site',
    QUESTION_REPORTS: { submit() { calls.push('submit'); return { ok: true }; } },
  };
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    calls.push('verify');
    return Response.json({ success: true, hostname: 'site.test', action: body.get('response') });
  });
  const body = { ...report, turnstileToken: 'report-question' };
  assert.equal((await post(env, body, 'https://elsewhere.test')).status, 403);
  assert.equal((await post(env, body)).status, 503);
  env.REPORT_LIMIT = { limit: () => ({ success: false }) };
  assert.equal((await post(env, body)).status, 429);
  assert.deepEqual(calls, []);
  env.REPORT_LIMIT.limit = ({ key }) => { calls.push(key); return { success: true }; };
  assert.equal((await post(env, { ...report, turnstileToken: 'join-room' })).status, 403);
  assert.equal((await post(env, body)).status, 200);
  assert.deepEqual(calls, ['192.0.2.1', 'verify', '192.0.2.1', 'verify', 'submit']);
});

test('a missing, rejecting or unavailable private inbox never returns success or leaks details', async () => {
  for (const service of [undefined, { submit: () => ({ ok: false }) }, { submit() { throw new Error('private'); } }]) {
    const result = await post({ QUESTION_REPORTS: service });
    assert.equal(result.status, 503);
    assert.doesNotMatch(await result.text(), /private|補足/);
  }
});

test('only terminal actions on a known main question yield a three-field daily increment', () => {
  const turns = [
    ['couples', 'editorial-couples-episode-133', 2, 'predicting', 'submit-prediction', 'revealed', 'skip-consultation', 'writing'],
    ['us', 'us-family-001', 3, 'guess', 'reveal', 'score', 'pass', 'pick'],
    ['adults', 'adults-closeness-lite-l1-001', 4, 'writing', 'submit-entry', 'revealed', 'accept-pass', 'writing'],
  ];
  for (const [kind, code, productId, screen, reveal, next, pass, another] of turns) {
    const game = { screen, questionId: code, answers: { private: 'never send' } };
    const room = { kind, game, code: 'ABC234', players: [{ name: 'private' }] };
    const turn = questionTurn(room);
    assert.deepEqual(turn, { series: kind, code, screen });
    assert.deepEqual(finishedQuestion(turn, reveal, next), { productId, code, skipped: false });
    assert.deepEqual(finishedQuestion(turn, pass, another), { productId, code, skipped: true });
    assert.equal(finishedQuestion(turn, 'withdraw', screen), null);
    assert.equal(finishedQuestion(turn, reveal, screen), null);
    assert.equal(finishedQuestion({ ...turn, screen: next }, pass, another), null);
    assert.equal(questionTurn({ ...room, game: { ...game, followUp: true } }), null);
    assert.equal(questionTurn({ ...room, game: { ...game, questionId: 'arbitrary_text' } }), null);
  }
  assert.equal(questionTurn({ kind: 'couples', game: { questionId: 'quiz-0-0' } }), null);
  assert.equal(questionTurn({ game: { mode: 'sync', questionId: 'us-family-001' } }), null);
  assert.equal(questionTurn({ game: { screen: 'pick' } }), null);
  assert.equal(finishedQuestion(null, 'pass', 'pick'), null);
});
