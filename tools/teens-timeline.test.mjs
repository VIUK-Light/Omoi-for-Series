import { test } from 'node:test';
import assert from 'node:assert/strict';
import { investigations } from '../teens/investigations.mjs';
import { matchMemories, shuffleTimeline, pastSends } from '../teens/timeline.mjs';

const { clues, memories, ending } = investigations.dm;

function* arrangements(cards) {
  if (!cards.length) yield [];
  for (const card of cards) {
    for (const rest of arrangements(cards.filter(other => other !== card))) {
      yield [card, ...rest];
    }
  }
}

test('The four memories have a unique solution, and each is needed to distinguish it', () => {
  const candidates = [...arrangements(clues)];
  assert.equal(candidates.length, 720);
  const results = candidates.map(cards => matchMemories(clues, cards));
  const rules = memories.map(memory => memory.rule);
  assert.deepEqual(new Set(rules), new Set(Object.keys(results[0])));
  const solutions = candidates.filter((_, i) => rules.every(rule => results[i][rule]));
  assert.deepEqual(solutions, [clues]);
  for (const rule of rules) {
    assert.ok(results.some(matches => !matches[rule]
      && rules.every(key => key === rule || matches[key])), rule);
  }
});

test('Timeline starts with six misplaced cards in a single cycle, leaving the original intact', () => {
  const original = clues.slice();
  for (let attempt = 0; attempt < 20; attempt++) {
    const cards = shuffleTimeline(clues);
    const visited = new Set();
    let slot = 0;
    while (!visited.has(slot)) {
      visited.add(slot);
      slot = clues.indexOf(cards[slot]);
    }
    assert.equal(slot, 0);
    assert.equal(visited.size, clues.length);
  }
  assert.deepEqual(clues, original);
});

test('Replays count only earlier sends between the two players, never the timetable or everyday pictures', () => {
  assert.deepEqual(ending.replay.map(moment => pastSends(clues, moment.before).map(card => card.id)), [
    ['first', 'second', 'ao'], ['first', 'second'], ['first'], [],
  ]);
});
