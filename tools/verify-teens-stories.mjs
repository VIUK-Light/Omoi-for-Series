import { TEENS_STORY_IDS } from './series-contracts.mjs';

export function validateTeensStories(stories, manifest) {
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
    requireText(scene, path, ['message', 'prompt']);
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

  for (const [index, id] of TEENS_STORY_IDS.entries()) {
    const story = stories[index];
    if (story?.id !== id) issues.push(`第${index + 1}話のIDは ${id} です。`);
    requireText(story, id, ['title', 'topic', 'intro', 'answer', 'crime', 'reason', 'law', 'lawUrl', 'repair', 'reply']);
    if (typeof story?.lawUrl === 'string' && !/^https:\/\/laws\.e-gov\.go\.jp\/law\/[A-Za-z0-9]+(?:#[\w-]+)?$/.test(story.lawUrl)) {
      issues.push(`${id}.lawUrl にはe-Gov法令検索の法令ページを指定してください。`);
    }
    for (const [first, branch] of choicesFor(story, id)) {
      const path = `${id}.choices[${first}]`;
      requireText(branch, path, ['label', 'scene']);
      for (const [second, ending] of choicesFor(branch, path)) {
        const route = `${path}.choices[${second}]`;
        requireText(ending, route, ['label', 'result', 'advice']);
        requireText(ending?.perspective, `${route}.perspective`, ['who', 'text']);
      }
    }
  }
  return issues;
}
