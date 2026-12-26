import { test } from 'node:test';
import assert from 'node:assert/strict';
import { investigations } from '../teens/investigations.mjs';
import { findPair, missingPair, pastSends } from '../teens/discovery.mjs';

const { sends, ending } = investigations.dm;

test('Only the two directions of the private exchange can fill in the sentence', () => {
  const names = ['ミオ', '陸', 'アオ'];
  for (const sender of names) for (const recipient of names) {
    const { hint, match } = findPair(sends, [], sender, recipient);
    if (sender === recipient || [sender, recipient].includes('陸')) {
      assert.ok(hint && !match);
    } else {
      assert.equal(match.sender, sender);
      assert.equal(match.recipient, recipient);
      assert.equal(hint, undefined);
    }
  }
});

test('Both directions are needed in either order, regardless of the number of sends', () => {
  assert.match(missingPair(sends, []), /裏アカ/);
  for (const [first, second] of [[sends[0], sends[2]], [sends[2], sends[0]]]) {
    const { match } = findPair(sends, [], first.sender, first.recipient);
    const pairs = [match];
    assert.ok(missingPair(sends, pairs));
    assert.match(findPair(sends, pairs, first.sender, first.recipient).hint, /もう書いた/);
    pairs.push(findPair(sends, pairs, second.sender, second.recipient).match);
    assert.equal(missingPair(sends, pairs), '');
  }
  assert.ok(missingPair(sends, [sends[0], sends[1]]));
});

test('The four alternate outcomes retain only earlier sends', () => {
  assert.deepEqual(ending.replay.map(moment => pastSends(sends, moment.before).map(card => card.id)), [
    ['first', 'second', 'ao'], ['first', 'second'], ['first'], [],
  ]);
});
