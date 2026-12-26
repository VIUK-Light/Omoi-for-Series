import { TEENS_STORY_IDS } from './series-contracts.mjs';
import { investigations } from '../teens/investigations.mjs';

const DM_CONDITIONS = new Map([
  ['age', true], ['content', true], ['forward', false],
  ['consent', false], ['money', false], ['delivery', true],
]);
const DM_SENDS = [
  ['first', 'ミオ', 'アオ'],
  ['second', 'ミオ', 'アオ'],
  ['ao', 'アオ', 'ミオ'],
];
const DM_REPLAY_ORDER = ['notice', 'ao', 'second', 'first'];

export function validateTeensStories(stories, manifest, cases = investigations) {
  const issues = [];
  const release = manifest?.series?.teens;
  if (release?.status !== 'published' || release.storyFile !== 'teens/stories.mjs'
      || release.draftPreview !== false || Object.hasOwn(release, 'questionFile')) {
    issues.push('ストーリーの公開設定が不正です。');
  }
  if (!Array.isArray(stories) || stories.length !== TEENS_STORY_IDS.length) {
    return [...issues, `全${TEENS_STORY_IDS.length}話が必要です。`];
  }

  function requireText(record, path, keys) {
    for (const key of keys) {
      if (typeof record?.[key] !== 'string' || !record[key].trim()) {
        issues.push(`${path}.${key} に文章が必要です。`);
      }
    }
  }

  function choicesFor(scene, path) {
    const choices = scene?.choices;
    if (!Array.isArray(choices) || choices.length !== 2) {
      issues.push(`${path} に選択肢が2つ必要です。`);
      return [];
    }
    if (String(choices[0]?.label).trim() === String(choices[1]?.label).trim()) {
      issues.push(`${path} の選択肢が重複しています。`);
    }
    return choices.entries();
  }

  function checkEnding(ending, path) {
    requireText(ending, path, ['label', 'time', 'text', 'advice']);
    requireText(ending?.perspective, `${path}.perspective`, ['who', 'time', 'text']);
  }

  function checkConditions(conditions, path) {
    if (!Array.isArray(conditions) || conditions.length !== DM_CONDITIONS.size) {
      issues.push(`${path} に条件が${DM_CONDITIONS.size}件必要です。`);
      return;
    }
    const remaining = new Map(DM_CONDITIONS);
    for (const [index, condition] of conditions.entries()) {
      const field = `${path}[${index}]`;
      requireText(condition, field, ['title', 'thought', 'label', 'example', 'explanation']);
      if (!Array.isArray(condition?.facts) || !condition.facts.length
          || condition.facts.some(id => !DM_CONDITIONS.has(id))) {
        issues.push(`${field}.facts に例に当てはまる条件が必要です。`);
      }
      if (!remaining.delete(condition?.id)) {
        issues.push(`${field}.id は未定義または重複しています。`);
      } else if (condition.required !== DM_CONDITIONS.get(condition.id)) {
        issues.push(`${field}.required が設定と一致しません。`);
      }
      if (typeof condition?.initial !== 'boolean') issues.push(`${field}.initial に真偽値が必要です。`);
    }
    if (!conditions.some(item => item?.initial === true)) {
      issues.push(`${path} の初期状態では少なくとも1件の条件を選んでください。`);
    }
    if (conditions.every(item => item?.initial === item?.required)) {
      issues.push(`${path} の初期状態が正解と同じです。`);
    }
  }

  function checkSends(sends, path) {
    if (!Array.isArray(sends) || sends.length !== DM_SENDS.length) {
      issues.push(`${path} に送信記録が${DM_SENDS.length}件必要です。`);
      return;
    }
    for (const [index, [id, sender, recipient]] of DM_SENDS.entries()) {
      const send = sends[index];
      const field = `${path}[${index}]`;
      if (send?.id !== id) issues.push(`${field}.id は ${id} です。`);
      if (send?.sender !== sender) issues.push(`${field}.sender は${sender}です。`);
      if (send?.recipient !== recipient) issues.push(`${field}.recipient は${recipient}です。`);
    }
  }

  function checkInvestigation(id) {
    const path = `investigations.${id}`;
    const puzzle = cases?.[id];
    if (!puzzle) {
      issues.push(`${path} の調査データがありません。`);
      return;
    }
    requireText(puzzle, path, ['question', 'lead', 'discovery']);
    const { clues, pair } = puzzle;
    if (id === 'dm') {
      requireText(puzzle.morning, `${path}.morning`, ['time', 'text']);
      checkConditions(puzzle.conditions, `${path}.conditions`);
      checkSends(puzzle.sends, `${path}.sends`);
      for (const key of ['clues', 'memories', 'pair', 'hint']) {
        if (Object.hasOwn(puzzle, key)) issues.push(`${path}.${key} はDMでは使用しません。`);
      }
    } else {
      if (!Array.isArray(clues) || clues.length !== 5) {
        issues.push(`${path}.clues に手がかりが5つ必要です。`);
      } else {
        for (const [index, clue] of clues.entries()) {
          requireText(clue, `${path}.clues[${index}]`, ['source', 'time', 'text']);
        }
      }
      requireText(puzzle, path, ['hint']);
      if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]
          || ![...pair].every(index => Number.isInteger(index) && index >= 0 && index < 5)) {
        issues.push(`${path}.pair には0〜4の異なる整数を2つ指定してください。`);
      }
    }
    checkEnding(puzzle.ending, `${path}.ending`);
    const replay = puzzle.ending?.replay;
    if (id === 'dm' || replay !== undefined) {
      const count = id === 'dm' ? DM_REPLAY_ORDER.length : 2;
      if (!Array.isArray(replay) || replay.length !== count) {
        issues.push(`${path}.ending.replay に時刻を変えた場面が${count}つ必要です。`);
      } else {
        for (const [index, moment] of replay.entries()) {
          const field = `${path}.ending.replay[${index}]`;
          requireText(moment, field, ['label', 'who', 'time', 'text', 'advice']);
          if (id !== 'dm') continue;
          if (moment?.before !== DM_REPLAY_ORDER[index]) issues.push(`${field}.before は ${DM_REPLAY_ORDER[index]} です。`);
          if (moment && Object.hasOwn(moment, 'exchanged')) issues.push(`${field}.exchanged はDMでは使用しません。`);
        }
      }
    }
  }

  for (const id of Object.keys(cases ?? {})) {
    if (!TEENS_STORY_IDS.includes(id)) issues.push(`investigations.${id} に対応する物語がありません。`);
  }
  for (const [index, id] of TEENS_STORY_IDS.entries()) {
    checkInvestigation(id);
    const story = stories[index];
    if (story?.id !== id) issues.push(`第${index + 1}話のIDは ${id} です。`);
    requireText(story, id, ['title', 'teaser', 'topic', 'time', 'text', 'answer', 'crime', 'reason', 'law', 'lawUrl', 'repair', 'reply']);
    requireText(story?.opening, `${id}.opening`, ['time', 'text', 'action']);
    const notice = story?.opening?.notification;
    if (notice) {
      requireText(notice, `${id}.opening.notification`, ['sender']);
      if (!Number.isInteger(notice.paragraph) || !String(story.opening.text).split('\n')[notice.paragraph]) {
        issues.push(`${id}.opening.notification.paragraph に通知の段落番号が必要です。`);
      }
    }
    if (typeof story?.lawUrl === 'string' && !/^https:\/\/laws\.e-gov\.go\.jp\/law\/[A-Za-z0-9]+(?:#[\w-]+)?$/.test(story.lawUrl)) {
      issues.push(`${id}.lawUrl にはe-Gov法令検索の法令ページを指定してください。`);
    }
    for (const [first, branch] of choicesFor(story, id)) {
      const path = `${id}.choices[${first}]`;
      requireText(branch, path, ['label', 'time', 'text']);
      for (const [second, ending] of choicesFor(branch, path)) {
        checkEnding(ending, `${path}.choices[${second}]`);
      }
    }
  }
  return issues;
}
