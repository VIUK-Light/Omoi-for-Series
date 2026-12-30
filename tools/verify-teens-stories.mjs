import { TEENS_STORY_IDS, TEENS_RELEASE_ORDER } from './series-contracts.mjs';
import { investigations, games } from '../src/teens/catalog.mjs';

// The fan plays a second route under the same cover.
const ROUTE_IDS = [...TEENS_STORY_IDS, 'fan'];
const REFLECTION_STORIES = new Set(['job', 'fan', 'print', 'call', 'account', 'ticket', 'bike', 'listener']);
const DM_SPOILERS = /児童ポルノ|提供|犯罪|違法|法律|処罰/;

export function validateTeensStories(stories, manifest, cases = investigations, activities = games) {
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

  function choicesFor(scene, path, count = 2) {
    const choices = scene?.choices;
    if (!Array.isArray(choices) || choices.length !== count) {
      issues.push(`${path} に選択肢が${count}つ必要です。`);
      return [];
    }
    if (new Set(choices.map(item => String(item?.label).trim())).size !== count) {
      issues.push(`${path} の選択肢が重複しています。`);
    }
    return choices.entries();
  }

  const laterScenes = new Set();
  const otherViews = new Set();
  function checkEnding(ending, path, id) {
    if (['print', 'ticket', 'listener'].includes(id)) {
      requireText(ending, path, ['title', 'laterTitle', 'laterSummary']);
    }
    if (id === 'job' || id === 'fan') {
      requireText(ending, path, ['otherView']);
      if (typeof ending?.otherView === 'string') {
        const view = ending.otherView.trim();
        if (otherViews.has(view)) issues.push(`${path}.otherView が別の結末と重複しています。`);
        otherViews.add(view);
      }
    }
    requireText(ending, path, ['label', 'time', 'text', 'advice', 'later']);
    requireText(ending?.perspective, `${path}.perspective`, ['who', 'time', 'text']);
    if (typeof ending?.later === 'string') {
      const key = ending.later.trim();
      if (laterScenes.has(key)) issues.push(`${path}.later が別の結末と重複しています。`);
      laterScenes.add(key);
    }
  }

  function checkGame(id) {
    const path = `games.${id}`;
    const game = activities?.[id];
    requireText(game, path, ['title', 'lead', 'action', 'submit', 'resultTitle', 'result']);
    checkBeforeReveal(game, path, ['title', 'lead', 'action', 'submit']);
    for (const fn of ['create', 'render', 'move', 'check']) {
      if (typeof game?.[fn] !== 'function') issues.push(`${path}.${fn} がありません。`);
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
    const fields = ['title', 'time', 'text'];
    for (const key of ['account', 'escalation', 'second', 'epilogue']) {
      const keys = key === 'second' ? [...fields, 'question'] : fields;
      requireText(puzzle[key], `${path}.${key}`, keys);
      checkBeforeReveal(puzzle[key], `${path}.${key}`, keys);
    }
    for (const [i, choice] of choicesFor(puzzle.second, path + '.second', 4)) {
      const field = `${path}.second.choices[${i}]`;
      const keys = ['label', 'text', 'perspective', 'regret'];
      requireText(choice, field, keys);
      checkBeforeReveal(choice, field, keys);
      if (!String(choice?.text).includes('別れよう')) issues.push(field + '.text で別れを伝えてください。');
    }
    if (!String(puzzle.epilogue?.text).includes('{regret}')) {
      issues.push(path + '.epilogue.text に返事に応じた後悔が必要です。');
    }
    for (const key of ['opening', 'first', 'search', 'proof', 'station', 'apart', 'last']) {
      checkBeforeReveal(puzzle.riku?.[key], `${path}.riku.${key}`, fields);
      requireText(puzzle.riku?.[key], `${path}.riku.${key}`, fields);
    }
    requireText(puzzle, path, ['advice']);
  }

  function checkInvestigation(id) {
    const path = `investigations.${id}`;
    const puzzle = cases?.[id];
    if (!puzzle) {
      issues.push(`${path} の調査データがありません。`);
      return;
    }
    if (id === 'dm') {
      checkDmScenes(puzzle, path);
      return;
    }
    checkGame(id);
    if (Boolean(puzzle.atFirstChoice) !== ['fan', 'print', 'call', 'account', 'ticket', 'listener'].includes(id)) {
      issues.push(`${path}.atFirstChoice が物語の分岐位置と一致しません。`);
    }
    checkEnding(puzzle.ending, `${path}.ending`, id);
  }

  const usedGames = new Set();
  for (const [id, game] of Object.entries(activities ?? {})) {
    if (id === 'dm' || !ROUTE_IDS.includes(id)) issues.push(`games.${id} に対応する物語がありません。`);
    if (usedGames.has(game)) issues.push(`games.${id} は他の話と同じゲームです。`);
    usedGames.add(game);
  }
  for (const id of Object.keys(cases ?? {})) {
    if (!ROUTE_IDS.includes(id)) issues.push(`investigations.${id} に対応する物語がありません。`);
  }
  for (const [index, id] of ROUTE_IDS.entries()) {
    checkInvestigation(id);
    const story = id === 'fan' ? stories[TEENS_STORY_IDS.indexOf('job')]?.fan : stories[index];
    const route = id === 'fan' ? '第2話のファン側' : `第${index + 1}話`;
    if (id !== 'fan' && story?.number !== index + 1) issues.push(route + 'の話数が不正です。');
    if (story?.id !== id) issues.push(`${route}のIDは ${id} です。`);
    requireText(story, id, ['title', 'time', 'text']);
    if (id !== 'fan') requireText(story, id, ['teaser', 'topic']);
    if (id === 'record' || id === 'fan') requireText(story?.epilogue, id + '.epilogue', ['title', 'time', 'text']);
    if (id !== 'job' && story?.fan) issues.push(`${id} にファンの視点は設定できません。`);
    if (REFLECTION_STORIES.has(id)) {
      requireText(story?.reflection, id + '.reflection', ['question', 'context', 'example', 'nextStep']);
      if (['crime', 'law', 'lawUrl', 'answer', 'reason', 'repair'].some(field => story?.[field] !== undefined)) {
        issues.push(id + ' の振り返りに法律の解説や正解は設定できません。');
      }
    } else {
      requireText(story, id, ['answer', 'crime', 'reason', 'law', 'lawUrl', 'repair']);
      if (story?.reflection !== undefined) issues.push(id + ' の法律の解説が振り返りで隠れています。');
    }
    if (id !== 'dm') {
      const path = id + '.background';
      requireText(story?.background, path, ['note']);
      const sources = story?.background?.sources;
      if (!Array.isArray(sources) || !sources.length) {
        issues.push(path + '.sources に参考資料が必要です。');
      } else {
        for (const [i, source] of sources.entries()) {
          const field = path + '.sources[' + i + ']';
          requireText(source, field, ['name', 'url']);
          if (!URL.canParse(source?.url) || !/^https:\/\/[^\s<>"']+$/.test(source?.url)) {
            issues.push(field + '.url に参考資料のHTTPSリンクが必要です。');
          }
        }
      }
    }
    requireText(story?.opening, `${id}.opening`, ['time', 'text', 'action']);
    if (id === 'dm') {
      requireText(story?.opening, id + '.opening', ['title']);
      for (const term of ['児童ポルノ', '提供']) {
        if (!String(story?.crime).includes(term)) issues.push('dm.crime に「' + term + '」が必要です。');
      }
      if (!String(story?.answer).includes('犯罪')) issues.push('dm.answer に警告が必要です。');
      checkBeforeReveal(story?.opening, `${id}.opening`, ['title', 'time', 'text', 'action']);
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
    for (const [first, branch] of choicesFor(story, id, id === 'dm' ? 4 : 2)) {
      const path = `${id}.choices[${first}]`;
      requireText(branch, path, ['label', 'time', 'text']);
      if (id === 'dm') {
        requireText(branch, path, ['perspective', first === 3 ? 'regret' : 'reminder']);
        if (first === 3) requireText(branch?.supportExample, path + '.supportExample', ['heading', 'text']);
        checkBeforeReveal(branch, path, ['label', 'time', 'text', 'reminder', 'regret', 'perspective']);
        if (Boolean(branch?.breakup) !== (first === 3) || String(branch?.text).includes('別れよう') !== (first === 3)) {
          issues.push(path + '.breakup は最初の④だけです。');
        }
        continue;
      }
      for (const [second, ending] of choicesFor(branch, path)) {
        checkEnding(ending, `${path}.choices[${second}]`, id);
      }
    }
  }
  return issues;
}

// Check the public modules separately so held episodes cannot leak into the shelf.
export function validateTeensRelease({ stories, investigations, games }) {
  const expected = TEENS_RELEASE_ORDER.map(number => TEENS_STORY_IDS[number - 1]);
  const issues = [];
  for (const [i, id] of expected.entries()) {
    const story = stories[i];
    if (story?.number !== TEENS_RELEASE_ORDER[i] || story.id !== id || !story.playType?.trim()) {
      issues.push(`配信順の${i + 1}番目は第${TEENS_RELEASE_ORDER[i]}話（${id}）です。`);
    }
  }
  if (stories.length !== expected.length) issues.push('配信する話数が一致しません。');
  for (const [name, entries] of Object.entries({ investigations, games })) {
    const keys = expected.filter(id => name !== 'games' || id !== 'dm');
    if (Object.keys(entries).length !== keys.length || !keys.every(id => entries[id])) {
      issues.push(name + ' に配信対象外または不足のある話が含まれています。');
    }
  }
  return issues;
}
