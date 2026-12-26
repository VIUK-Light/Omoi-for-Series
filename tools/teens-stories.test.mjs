import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stories } from '../teens/stories.mjs';
import { investigations } from '../teens/investigations.mjs';
import { reviews } from '../teens/reviews.mjs';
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

test('Teens DM needs a case, two distinct replies and four differences in any order', () => {
  const edited = structuredClone(investigations);
  const { morning, differences } = edited.dm;
  differences.reverse();
  assert.deepEqual(validateTeensStories(stories, manifest, edited), []);
  morning.replies[1].label = ` ${morning.replies[0].label} `;
  delete morning.replies[0].response;
  delete edited.dm.caseText;
  edited.dm.lastLine = ' ';
  differences[0].id = 'unknown';
  differences[1].id = differences[2].id;
  differences[1].label = ' ';
  delete differences[2].quote;
  delete differences[3].thought;
  delete differences[3].response;
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['morning.replies[1].label', 'morning.replies[0].response', 'caseText', 'lastLine',
    'differences[0].id', 'differences[2].id', 'differences[1].label', 'differences[2].quote', 'differences[3].thought', 'differences[3].response']) {
    assert.ok(errors.includes(`investigations.dm.${field}`), errors);
  }
});

test('Teens DM saves the legal reveal until after the comparisons', () => {
  const edited = structuredClone(stories);
  const story = edited[0];
  story.opening.text += '違法';
  story.text += '法律';
  story.choices[0].label += '処罰';
  story.choices[1].text += '児童ポルノ';
  const cases = structuredClone(investigations);
  const { dm } = cases;
  dm.morning.text += '提供';
  dm.morning.replies[0].label += '犯罪';
  dm.morning.replies[1].response += '法律';
  for (const key of ['question', 'lead', 'caseText', 'lastLine']) dm[key] += '犯罪';
  for (const key of ['label', 'quote', 'thought']) dm.differences[0][key] += '児童ポルノ';
  const errors = validateTeensStories(edited, manifest, cases);
  for (const field of ['opening.text', 'text', 'choices[0].label', 'choices[1].text']) {
    assert.ok(errors.some(issue => issue.startsWith(`dm.${field} `)), errors);
  }
  for (const field of ['morning.text', 'morning.replies[0].label', 'morning.replies[1].response',
    'question', 'lead', 'caseText', 'lastLine', 'differences[0].label', 'differences[0].quote', 'differences[0].thought']) {
    assert.ok(errors.some(issue => issue.startsWith(`investigations.dm.${field} `)), errors);
  }
});

test('Teens DM names the offense and explains provision in the reveal', () => {
  for (const call of ['気をつけてね', '児童ポルノの提供は犯罪']) {
    const edited = structuredClone(investigations);
    edited.dm.call = call;
    const errors = validateTeensStories(stories, manifest, edited);
    assert.ok(errors.some(issue => issue.startsWith('investigations.dm.call ')), errors);
  }
  for (const term of ['犯罪', '児童ポルノ', '提供']) {
    const edited = structuredClone(investigations);
    edited.dm.discovery = edited.dm.discovery.replaceAll(term, '');
    const errors = validateTeensStories(stories, manifest, edited);
    assert.ok(errors.some(issue => issue.startsWith('investigations.dm.discovery ') && issue.includes(term)), errors);
  }
});

test('Teens DM validates the morning, both directions of the exchange and rejects the old puzzles', () => {
  const edited = structuredClone(investigations);
  const { dm } = edited;
  delete dm.morning;
  dm.pair = [2, 3];
  dm.hint = '旧ヒント';
  dm.conditions = [];
  dm.clues = [];
  dm.memories = [];
  dm.sends[0].id = 'second';
  dm.sends[1].recipient = '陸';
  dm.sends[2].sender = 'ミオ';
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['morning.time', 'morning.text', 'pair', 'hint', 'conditions', 'clues', 'memories',
    'sends[0].id', 'sends[1].recipient', 'sends[2].sender']) {
    assert.ok(errors.includes(`investigations.dm.${field}`), errors);
  }
});

test('Teens DM rejects missing replies, differences, sends and replay points', () => {
  const edited = structuredClone(investigations);
  edited.dm.morning.replies.pop();
  edited.dm.differences.pop();
  edited.dm.sends.pop();
  edited.dm.ending.replay.pop();
  const errors = validateTeensStories(stories, manifest, edited);
  for (const field of ['morning.replies', 'differences', 'sends', 'ending.replay']) {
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

test('Eight illustrated stories each have five distinct follow-ups one week later', () => {
  assert.equal(stories.length, 8);
  const followUps = new Set();
  for (const story of stories) {
    const cover = new URL(`../teens/covers/${story.id}.svg`, import.meta.url);
    assert.match(readFileSync(cover, 'utf8'), /<svg .*viewBox="0 0 320 180"/);
    const endings = [...story.choices.flatMap(branch => branch.choices), investigations[story.id].ending];
    for (const ending of endings) followUps.add(ending.later);
  }
  assert.equal(followUps.size, 40);
  const edited = structuredClone(stories);
  delete edited[4].choices[0].choices[1].later;
  edited[7].choices[1].choices[0].later = investigations.bike.ending.later;
  const errors = validateTeensStories(edited, manifest).join('\n');
  assert.match(errors, /login.*later/);
  assert.match(errors, /bike.*later.*重複/);
});

test('The unlocked reply requires a valid review for each pair investigation', () => {
  const edited = structuredClone(reviews);
  delete edited.job;
  edited.post.rows[0].answer = 0;
  edited.record.options[1] = edited.record.options[0];
  edited.login.rows[2].answer = edited.login.options.length;
  edited.account.rows = [];
  for (const row of edited.album.rows) row.answer = false;
  delete edited.bike.rows[0].hint;
  const errors = validateTeensStories(stories, manifest, investigations, edited).join('\n');
  for (const field of ['job.mode', 'post.rows[0].answer', 'record.options', 'login.rows[2].answer',
    'account.rows', 'album.rows', 'bike.rows[0].hint']) {
    assert.ok(errors.includes(`reviews.${field}`), errors);
  }
});
