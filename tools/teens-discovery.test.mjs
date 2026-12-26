import { test } from 'node:test';
import assert from 'node:assert/strict';
import { investigations } from '../teens/investigations.mjs';
import { counterexample, includesExample, checkPeople, pastSends } from '../teens/discovery.mjs';

const { conditions, sends, ending } = investigations.dm;
const expectedRule = new Set(['age', 'content', 'delivery']);

function* subsets(ids) {
  for (let mask = 0; mask < 2 ** ids.length; mask++) {
    yield new Set(ids.filter((_, i) => mask & (1 << i)));
  }
}

test('Every incorrect draft produces a genuine counterexample and can be repaired one condition at a time', () => {
  const ids = conditions.map(item => item.id);
  for (const item of conditions) {
    assert.ok(item.facts.every(fact => ids.includes(fact)));
    assert.equal(includesExample(expectedRule, item), !item.required);
  }
  for (const draft of subsets(ids)) {
    const tried = new Set();
    for (let example; (example = counterexample(conditions, draft));) {
      assert.notEqual(includesExample(draft, example), includesExample(expectedRule, example));
      assert.ok(!tried.has(example.id));
      tried.add(example.id);
      if (draft.has(example.id)) draft.delete(example.id);
      else draft.add(example.id);
    }
    assert.deepEqual(draft, expectedRule);
  }
});

test('Ao’s forwarding rule counts the class photo but misses the first private send', () => {
  const proposed = new Set(conditions.filter(item => item.initial).map(item => item.id));
  assert.deepEqual(proposed, new Set(['forward', 'delivery']));
  assert.equal(counterexample(conditions, proposed).id, 'content');
  assert.equal(includesExample(proposed, conditions.find(item => item.id === 'forward')), false);
  proposed.add('age');
  proposed.add('content');
  assert.equal(counterexample(conditions, proposed).id, 'forward');
});

test('The two original senders matter even though neither forwarded and C saw the notification', () => {
  for (const chosen of subsets(['a', 'b', 'c'])) {
    const feedback = checkPeople(sends, chosen);
    if (!feedback) assert.deepEqual(chosen, new Set(['a', 'b']));
    else assert.ok(chosen.has('c') || !chosen.has('b') || !chosen.has('a'));
  }
});

test('The four alternate outcomes retain only earlier sends', () => {
  assert.deepEqual(ending.replay.map(moment => pastSends(sends, moment.before).map(card => card.id)), [
    ['first', 'second', 'ao'], ['first', 'second'], ['first'], [],
  ]);
});
