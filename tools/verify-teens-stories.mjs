import { TEENS_STORY_IDS } from './series-contracts.mjs';
import { investigations } from '../teens/investigations.mjs';
import { reviews } from '../teens/reviews.mjs';

const DM_DIFFERENCES = ['forward', 'consent', 'money', 'age'];
const DM_SPOILERS = /児童ポルノ|提供|犯罪|違法|法律|処罰/;
const DM_SENDS = [
  ['first', 'ミオ', 'アオ'],
  ['second', 'ミオ', 'アオ'],
  ['ao', 'アオ', 'ミオ'],
];
const DM_REPLAY_ORDER = ['notice', 'ao', 'second', 'first'];

export function validateTeensStories(stories, manifest, cases = investigations, activities = reviews) {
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

  const laterScenes = new Set();
  function checkEnding(ending, path) {
    requireText(ending, path, ['label', 'time', 'text', 'advice', 'later']);
    requireText(ending?.perspective, `${path}.perspective`, ['who', 'time', 'text']);
    if (typeof ending?.later === 'string') {
      const key = ending.later.trim();
      if (laterScenes.has(key)) issues.push(`${path}.later が別の結末と重複しています。`);
      laterScenes.add(key);
    }
  }

  function checkReview(id) {
    const path = `reviews.${id}`;
    const review = activities?.[id];
    requireText(review, path, ['title', 'lead', 'result']);
    if (!['match', 'cut'].includes(review?.mode)) {
      issues.push(`${path}.mode は match または cut です。`);
      return;
    }
    const { mode, rows, options } = review;
    if (mode === 'match' && (!Array.isArray(options) || options.length < 2
        || options.some(item => typeof item !== 'string' || !item.trim())
        || new Set(options).size !== options.length)) {
      issues.push(`${path}.options に異なる選択肢が必要です。`);
      return;
    }
    if (!Array.isArray(rows) || rows.length < 2) {
      issues.push(`${path}.rows に複数の行が必要です。`);
      return;
    }
    for (const [i, row] of rows.entries()) {
      const field = `${path}.rows[${i}]`;
      requireText(row, field, ['text', 'hint']);
      if (mode === 'match' ? !Number.isInteger(row?.answer) || row.answer < 0 || row.answer >= options.length
        : typeof row?.answer !== 'boolean') {
        issues.push(`${field}.answer が不正です。`);
      }
    }
    if (mode === 'cut' && new Set(rows.map(row => row?.answer)).size < 2) {
      issues.push(`${path}.rows に消す行と残す行の両方が必要です。`);
    }
  }

  function checkBeforeReveal(record, path, keys) {
    for (const key of keys) {
      if (typeof record?.[key] === 'string' && DM_SPOILERS.test(record[key])) {
        issues.push(`${path}.${key} で先に法的な結論を明かさないでください。`);
      }
    }
  }

  function checkDmScenes(puzzle, path) {
    const { morning, differences, discovery } = puzzle;
    requireText(morning, `${path}.morning`, ['time', 'text']);
    checkBeforeReveal(morning, `${path}.morning`, ['time', 'text']);
    if (!Array.isArray(morning?.replies) || morning.replies.length !== 2) {
      issues.push(`${path}.morning.replies に返事が2つ必要です。`);
    } else {
      const labels = new Set();
      for (const [index, reply] of morning.replies.entries()) {
        const field = `${path}.morning.replies[${index}]`;
        requireText(reply, field, ['label', 'response']);
        checkBeforeReveal(reply, field, ['label', 'response']);
        const label = String(reply?.label).trim();
        if (labels.has(label)) issues.push(`${field}.label が重複しています。`);
        labels.add(label);
      }
    }
    requireText(puzzle, path, ['caseText', 'lastLine']);
    checkBeforeReveal(puzzle, path, ['question', 'lead', 'caseText', 'lastLine']);
    if (!Array.isArray(differences) || differences.length !== DM_DIFFERENCES.length) {
      issues.push(`${path}.differences に違いが${DM_DIFFERENCES.length}件必要です。`);
    } else {
      const remaining = new Set(DM_DIFFERENCES);
      for (const [index, difference] of differences.entries()) {
        const field = `${path}.differences[${index}]`;
        requireText(difference, field, ['label', 'quote', 'thought', 'response']);
        checkBeforeReveal(difference, field, ['label', 'quote', 'thought']);
        if (!remaining.delete(difference?.id)) issues.push(`${field}.id は未定義または重複しています。`);
      }
    }
    requireText(puzzle, path, ['call']);
    if (!/犯罪/.test(puzzle.call) || /児童ポルノ|提供/.test(puzzle.call)) {
      issues.push(`${path}.call では犯罪の可能性を伝え、法令名は次の場面で明かしてください。`);
    }
    for (const term of ['犯罪', '児童ポルノ', '提供']) {
      if (typeof discovery === 'string' && !discovery.includes(term)) {
        issues.push(`${path}.discovery で「${term}」に触れてください。`);
      }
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
      checkDmScenes(puzzle, path);
      checkSends(puzzle.sends, `${path}.sends`);
      for (const key of ['conditions', 'clues', 'memories', 'pair', 'hint']) {
        if (Object.hasOwn(puzzle, key)) issues.push(`${path}.${key} はDMでは使用しません。`);
      }
    } else {
      checkReview(id);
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
    if (id === 'dm') {
      checkBeforeReveal(story?.opening, `${id}.opening`, ['time', 'text', 'action']);
      checkBeforeReveal(story, id, ['title', 'teaser', 'topic', 'time', 'text']);
    }
    const notice = story?.opening?.notification;
    if (notice) {
      requireText(notice, `${id}.opening.notification`, ['sender']);
      if (id === 'dm') checkBeforeReveal(notice, `${id}.opening.notification`, ['sender']);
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
      if (id === 'dm') checkBeforeReveal(branch, path, ['label', 'time', 'text']);
      for (const [second, ending] of choicesFor(branch, path)) {
        checkEnding(ending, `${path}.choices[${second}]`);
      }
    }
  }
  return issues;
}
