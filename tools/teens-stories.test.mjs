import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stories } from '../teens/stories.mjs';
import { investigations } from '../teens/investigations.mjs';
import { validateTeensStories } from './verify-teens-stories.mjs';

const manifest = JSON.parse(readFileSync(new URL('../shared/series-manifest.json', import.meta.url), 'utf8'));

test('Teens publishes standalone stories with two choices at each decision and help after every ending', () => {
  assert.deepEqual(validateTeensStories(stories, manifest), []);
  const invalid = structuredClone(manifest);
  invalid.series.teens.questionFile = 'teens.json';
  assert.match(validateTeensStories(stories, invalid).join('\n'), /公開設定/);
});

test('Teens catches missing topics, ambiguous choices and incomplete branches', () => {
  const edited = structuredClone(stories);
  edited[0].id = edited[1].id;
  edited[1].choices[0].choices.pop();
  const choices = edited[2].choices[1].choices;
  choices[0].label = choices[1].label;
  choices[1].perspective.text = '  ';
  delete choices[1].advice;
  delete edited[2].repair;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['ID', 'job.choices[0]', '重複', 'post.choices[1].choices[1].perspective.text', 'advice', 'repair']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens needs a teaser and a timestamped passage for each scene, including the other perspective', () => {
  const edited = structuredClone(stories);
  const [story] = edited;
  delete story.teaser;
  delete story.opening;
  story.time = 2100;
  story.text = '\n ';
  const branch = story.choices[1];
  delete branch.time;
  delete branch.text;
  const ending = branch.choices[0];
  delete ending.text;
  delete ending.time;
  delete ending.perspective.time;
  delete ending.perspective.who;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['teaser', 'opening.time', 'opening.text', 'time', 'text', 'choices[1].time',
    'choices[1].text', 'choices[1].choices[0].text', 'choices[1].choices[0].time',
    'choices[1].choices[0].perspective.time', 'choices[1].choices[0].perspective.who']) {
    assert.ok(errors.includes(`${story.id}.${field}`), errors);
  }
});

test('Teens requires the offense, law and a direct e-Gov law link for each answer', () => {
  const edited = structuredClone(stories);
  delete edited[0].crime;
  edited[1].law = ' ';
  delete edited[2].lawUrl;
  edited[3].lawUrl = 'https://laws.e-gov.go.jp.example.org/law/140AC0000000045';
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['dm.crime', 'job.law', 'post.lawUrl', 'record.lawUrl']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens requires a complete investigation and hidden ending for exactly the published stories', () => {
  const edited = structuredClone(investigations);
  edited.unknown = edited.dm;
  delete edited.dm;
  edited.job.clues.pop();
  delete edited.post.clues[4].source;
  delete edited.post.discovery;
  edited.record.hint = ' ';
  delete edited.record.ending.perspective.time;
  delete edited.record.ending.advice;
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['unknown', 'dm', 'job.clues', 'post.clues[4].source', 'post.discovery',
    'record.hint', 'record.ending.perspective.time', 'record.ending.advice']) {
    assert.ok(errors.includes(`investigations.${field}`), errors);
  }
});

test('Teens paired investigations must identify two distinct clues using zero-based indexes', () => {
  for (const id of ['job', 'post', 'record']) {
    const edited = structuredClone(investigations);
    for (const pair of [null, [0], [1, 2, 3], [3, 3], [-1, 1], [1, 5], [1, 2.5], ['1', 3]]) {
      edited[id].pair = pair;
      const errors = validateTeensStories(stories, manifest, edited);
      assert.ok(errors.some(issue => issue.includes(`investigations.${id}.pair`)), `${id}: ${pair}`);
    }
    edited[id].pair = [4, 0];
    assert.deepEqual(validateTeensStories(stories, manifest, edited), []);
  }
});

test('Teens DM validates the six editable conditions independently of their display order', () => {
  const edited = structuredClone(investigations);
  const { conditions } = edited.dm;
  conditions.reverse();
  assert.deepEqual(validateTeensStories(stories, manifest, edited), []);
  const required = conditions.filter(condition => condition.required).map(condition => condition.id);
  assert.deepEqual(required.sort(), ['age', 'content', 'delivery']);

  conditions[0].id = 'unknown';
  conditions[1].id = conditions[2].id;
  delete conditions[2].label;
  delete conditions[2].facts;
  conditions[3].facts = ['missing'];
  delete conditions[4].thought;
  delete conditions[4].title;
  conditions[3].example = ' ';
  delete conditions[4].explanation;
  conditions[5].required = !conditions[5].required;
  conditions[5].initial = 'true';
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['[0].id', '[2].id', '[2].label', '[2].facts', '[3].facts', '[3].example',
    '[4].title', '[4].thought', '[4].explanation', '[5].required', '[5].initial']) {
    assert.ok(errors.includes(`investigations.dm.conditions${field}`), errors);
  }
});

test('Teens DM must begin with a nonempty hypothesis that still needs revision', () => {
  const edited = structuredClone(investigations);
  for (const initial of [() => false, condition => condition.required]) {
    for (const condition of edited.dm.conditions) condition.initial = initial(condition);
    const errors = validateTeensStories(stories, manifest, edited);
    assert.ok(errors.some(issue => issue.startsWith('investigations.dm.conditions ')), errors);
  }
});

test('Teens DM validates the morning, both directions of the exchange and rejects the old puzzles', () => {
  const edited = structuredClone(investigations);
  const { dm } = edited;
  delete dm.morning;
  dm.pair = [2, 3];
  dm.hint = '旧ヒント';
  dm.clues = [];
  dm.memories = [];
  dm.sends[0].id = 'second';
  dm.sends[1].recipient = '陸';
  dm.sends[2].sender = 'ミオ';
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['morning.time', 'morning.text', 'pair', 'hint', 'clues', 'memories',
    'sends[0].id', 'sends[1].recipient', 'sends[2].sender']) {
    assert.ok(errors.includes(`investigations.dm.${field}`), errors);
  }
});

test('Teens DM rejects missing conditions, sends and replay points', () => {
  const edited = structuredClone(investigations);
  edited.dm.conditions.pop();
  edited.dm.sends.pop();
  edited.dm.ending.replay.pop();
  const errors = validateTeensStories(stories, manifest, edited);
  for (const field of ['conditions', 'sends', 'ending.replay']) {
    assert.ok(errors.some(issue => issue.startsWith(`investigations.dm.${field} `)), errors);
  }
});

test('Teens checks the first notification and each alternate timeline', () => {
  const edited = structuredClone(stories);
  const puzzles = structuredClone(investigations);
  edited[0].opening.notification.paragraph = 100;
  delete edited[0].opening.action;
  delete puzzles.dm.ending.replay[0].advice;
  puzzles.dm.ending.replay[1].exchanged = true;
  puzzles.dm.ending.replay[2].before = 'first';
  delete puzzles.dm.ending.replay[3].before;
  const errors = validateTeensStories(edited, manifest, puzzles).join('\n');
  for (const key of ['notification.paragraph', 'opening.action', 'replay[0].advice', 'replay[1].exchanged',
    'replay[2].before', 'replay[3].before']) {
    assert.ok(errors.includes(key), errors);
  }
});
