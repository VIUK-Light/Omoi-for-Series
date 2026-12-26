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
  const { clues, question, lead, discovery, ending } = investigations.dm;
  assert.deepEqual(clues.filter(clue => clue.relevant).map(clue => clue.sender).sort(), ['アオ', 'ミオ', 'ミオ']);
  assert.equal(clues.filter(clue => clue.relevant === false).length, 2);
  const investigation = [question, lead, ...clues.map(clue => clue.text), discovery, ending.advice].join('\n');
  assert.doesNotMatch(investigation, /通話履歴|着信|寝落ち|アオが断ったとき|写真は無理かも|写真を送るまで返事/);
});

test('Teens DM validates the morning scene and each message, including distractors', () => {
  const edited = structuredClone(investigations);
  const { dm } = edited;
  delete dm.morning;
  dm.pair = [2, 3];
  dm.hint = '旧ヒント';
  dm.clues[0].source = '通話履歴';
  dm.clues[1].sender = '陸';
  dm.clues[2].time = ' ';
  delete dm.clues[3].text;
  dm.clues.find(clue => !clue.relevant).relevant = 'false';
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['morning.time', 'morning.text', 'pair', 'hint', 'clues[0].source',
    'clues[1].sender', 'clues[2].time', 'clues[3].text']) {
    assert.ok(errors.includes(`investigations.dm.${field}`), errors);
  }
  assert.match(errors, /investigations\.dm\.clues\[\d\]\.relevant/);
});

test('Teens DM requires two relevant messages from Mio and one from Ao regardless of order', () => {
  const edited = structuredClone(investigations);
  const { clues } = edited.dm;
  clues.reverse();
  assert.deepEqual(validateTeensStories(stories, manifest, edited), []);
  const ao = clues.find(clue => clue.sender === 'アオ' && clue.relevant);
  ao.sender = 'ミオ';
  assert.match(validateTeensStories(stories, manifest, edited).join('\n'), /investigations\.dm\.clues/);
  ao.sender = 'アオ';
  ao.relevant = false;
  assert.match(validateTeensStories(stories, manifest, edited).join('\n'), /investigations\.dm\.clues/);
});

test('Teens checks the first notification and each alternate timeline', () => {
  const edited = structuredClone(stories);
  const puzzles = structuredClone(investigations);
  edited[0].opening.notification.paragraph = 100;
  delete edited[0].opening.action;
  delete puzzles.dm.ending.replay[0].advice;
  delete puzzles.dm.ending.replay[1].exchanged;
  const errors = validateTeensStories(edited, manifest, puzzles).join('\n');
  for (const key of ['notification.paragraph', 'opening.action', 'replay[0].advice', 'replay[1].exchanged']) {
    assert.ok(errors.includes(key), errors);
  }
  puzzles.dm.ending.replay.pop();
  assert.match(validateTeensStories(stories, manifest, puzzles).join('\n'), /replay/);
});
