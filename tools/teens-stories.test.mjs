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

test('Teens DM follows both senders’ actions independently of call logs or pressure to reply', () => {
  const { clues, memories, question, lead, discovery, ending } = investigations.dm;
  assert.deepEqual(clues.filter(clue => clue.relevant).map(clue => clue.sender).sort(), ['アオ', 'ミオ', 'ミオ']);
  assert.deepEqual(clues.filter(clue => !clue.relevant).map(clue => clue.id), ['train', 'bread', 'sky']);
  const investigation = [question, lead, ...clues.map(clue => clue.text),
    ...memories.flatMap(memory => [memory.text, memory.hint]), discovery, ending.advice].join('\n');
  assert.doesNotMatch(investigation, /通話履歴|着信|寝落ち|アオが断ったとき|写真は無理かも|写真を送るまで返事/);
});

test('Teens DM validates the morning scene, the six records and the four memories', () => {
  const edited = structuredClone(investigations);
  const { dm } = edited;
  delete dm.morning;
  dm.pair = [2, 3];
  dm.hint = '旧ヒント';
  dm.clues[0].source = '通話履歴';
  dm.clues[1].sender = 'アオ';
  dm.clues[2].time = '木 07:60';
  delete dm.clues[3].text;
  dm.clues[4].id = 'first';
  dm.clues[5].relevant = false;
  delete dm.memories[0].who;
  dm.memories[1].text = ' ';
  delete dm.memories[2].hint;
  dm.memories[3].rule = dm.memories[0].rule;
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['morning.time', 'morning.text', 'pair', 'hint', 'clues[0].source',
    'clues[1].sender', 'clues[2].time', 'clues[3].text', 'clues[4].id', 'clues[5].relevant',
    'memories[0].who', 'memories[1].text', 'memories[2].hint', 'memories[3].rule']) {
    assert.ok(errors.includes(`investigations.dm.${field}`), errors);
  }
});

test('Teens DM rejects missing records, memories and replay points', () => {
  const edited = structuredClone(investigations);
  edited.dm.clues.pop();
  edited.dm.memories.pop();
  edited.dm.ending.replay.pop();
  const errors = validateTeensStories(stories, manifest, edited);
  for (const field of ['clues', 'memories', 'ending.replay']) {
    assert.ok(errors.some(issue => issue.startsWith(`investigations.dm.${field} `)), errors);
  }
});

test('Teens DM needs strictly increasing timestamps across days', () => {
  const edited = structuredClone(investigations);
  const { clues } = edited.dm;
  for (const time of [clues[1].time, clues[0].time, '月 23:59']) {
    clues[2].time = time;
    assert.match(validateTeensStories(stories, manifest, edited).join('\n'), /investigations\.dm\.clues\[2\]\.time/);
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
