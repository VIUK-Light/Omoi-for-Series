import { TEENS_STORY_IDS } from './series-contracts.mjs';
import { investigations } from '../teens/investigations.mjs';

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

  function checkMessages(clues, path) {
    const relevant = { ミオ: 0, アオ: 0 };
    for (const [index, clue] of clues.entries()) {
      const field = `${path}.clues[${index}]`;
      requireText(clue, field, ['time', 'text']);
      if (!['ミオ', 'アオ'].includes(clue?.sender)) {
        issues.push(`${field}.sender にはミオかアオを指定してください。`);
      } else if (clue.relevant === true) {
        relevant[clue.sender]++;
      }
      if (typeof clue?.relevant !== 'boolean') issues.push(`${field}.relevant に真偽値が必要です。`);
      if (clue && Object.hasOwn(clue, 'source')) issues.push(`${field}.source はDMでは使用しません。`);
    }
    if (relevant.ミオ !== 2 || relevant.アオ !== 1) {
      issues.push(`${path}.clues のうち、ミオの2件とアオの1件を relevant にしてください。`);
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
    if (!Array.isArray(clues) || clues.length !== 5) {
      issues.push(`${path}.clues に手がかりが5つ必要です。`);
    } else if (id === 'dm') {
      checkMessages(clues, path);
    } else {
      for (const [index, clue] of clues.entries()) {
        requireText(clue, `${path}.clues[${index}]`, ['source', 'time', 'text']);
      }
    }
    if (id === 'dm') {
      requireText(puzzle.morning, `${path}.morning`, ['time', 'text']);
      for (const key of ['pair', 'hint']) {
        if (Object.hasOwn(puzzle, key)) issues.push(`${path}.${key} はDMでは使用しません。`);
      }
    } else {
      requireText(puzzle, path, ['hint']);
      if (!Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]
          || ![...pair].every(index => Number.isInteger(index) && index >= 0 && index < 5)) {
        issues.push(`${path}.pair には0〜4の異なる整数を2つ指定してください。`);
      }
    }
    checkEnding(puzzle.ending, `${path}.ending`);
    const replay = puzzle.ending?.replay;
    if (id === 'dm' || replay !== undefined) {
      if (!Array.isArray(replay) || replay.length !== 2) {
        issues.push(`${path}.ending.replay に時刻を変えた場面が2つ必要です。`);
      } else {
        for (const [index, moment] of replay.entries()) {
          requireText(moment, `${path}.ending.replay[${index}]`, ['label', 'who', 'time', 'text', 'advice']);
          if (id === 'dm' && typeof moment?.exchanged !== 'boolean') {
            issues.push(`${path}.ending.replay[${index}].exchanged に画像のやり取りの有無が必要です。`);
          }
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
