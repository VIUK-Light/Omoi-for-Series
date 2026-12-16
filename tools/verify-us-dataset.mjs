#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertGameDataset } from '../us/deck.mjs';
import { US_CONTRACT } from './series-contracts.mjs';
import { SYNC_CARDS, SYNC_HAND_SIZE } from '../shared/us-sync-cards.mjs';
import { MEETING_THEMES } from '../us/meeting-themes.mjs';

const root = resolve(fileURLToPath(import.meta.url), '../..');
const read = path => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const normalize = text => text.normalize('NFKC').replace(/[\s\p{P}\p{S}]+/gu, '');

export function validateUsDataset(data, manifest, originals = { family: read('shared/questions/family.json'), friends: read('shared/questions/friends.json') }) {
  const issues = [];
  const fail = message => issues.push(message);
  try { assertGameDataset(data); } catch (error) { return [error.message]; }
  const release = manifest?.series?.us;
  if (!release || !['published', 'unpublished'].includes(release.status) || release.questionFile !== 'us.json' || data.publicationStatus !== release.status) fail('Usの公開設定が一致しません。');
  if (release?.status === 'unpublished' && (release.developmentPreview !== true || release.draftPreview !== true)) fail('Usの開発プレビュー設定を確認してください。');
  if (release?.status === 'published' && data.questions.some(question => question.reviewStatus !== 'approved')) fail('Usは未承認の改稿データを公開できません。');
  if (data.source?.kind !== 'codex' || data.source.stage !== 'editorial-adaptation' || !/^[a-f0-9]{40}$/.test(data.source.basedOnCommit || '')
      || !/^\d{4}-\d{2}-\d{2}$/.test(data.source.generatedAt || '')) fail('Usの改稿元・作成元の記録を確認してください。');
  if (data.questions.length !== US_CONTRACT.adapted) fail(`Usの改稿は${US_CONTRACT.adapted}問必要です（現在${data.questions.length}問）。`);
  const origins = new Set();
  const texts = new Map();
  const conditions = new Map();
  for (const question of data.questions) {
    const original = originals[question.audience]?.find(card => card.id === question.origin?.id);
    const key = `${question.audience}/${question.origin?.id}`;
    if (!original || question.origin?.series !== question.audience || question.origin?.textSha256 !== digest(original?.text || '')) fail(`${question.id}: 元質問との対応・ハッシュが一致しません。`);
    if (origins.has(key)) fail(`${question.id}: 元質問の対応が重複しています。`);
    origins.add(key);
    if (original && (question.level !== original.level || question.category !== original.category)) fail(`${question.id}: 元のLevel・カテゴリが一致しません。`);
    const text = normalize(question.prompt);
    if (texts.has(text)) fail(`${question.id}: 問いが${texts.get(text)}と重複しています。`);
    texts.set(text, question.id);
    const condition = normalize(question.condition);
    if (conditions.has(condition)) fail(`${question.id}: 条件変更が${conditions.get(condition)}と重複しています。`);
    conditions.set(condition, question.id);
    if ([...question.prompt].length > 100 || question.options.some(option => [...option.text].length > 32) || [...question.condition].length > 120) fail(`${question.id}: スマホ表示用の文面が長すぎます。`);
    if (normalize(question.prompt) === condition) fail(`${question.id}: 条件変更が問いと同じです。`);
  }
  for (const [series, count] of [['family', US_CONTRACT.family], ['friends', US_CONTRACT.friends]]) {
    if (data.questions.filter(question => question.audience === series).length !== count) fail(`${series}: 改稿後の件数が${count}問ではありません。`);
    for (const original of originals[series]) if (!origins.has(`${series}/${original.id}`)) fail(`${series}/${original.id}: 改稿がありません。`);
  }
  return issues;
}

export function validateEveryoneDataset(data, manifest, adapted) {
  const issues = [];
  try { assertGameDataset(data); } catch (error) { return [error.message]; }
  const release = manifest?.series?.us;
  if (release?.status !== data.publicationStatus) issues.push('だれとでもの公開設定が一致しません。');
  if (release?.status === 'published' && data.questions.some(q => q.reviewStatus !== 'approved')) issues.push('だれとでもの未承認データを公開できません。');
  if (data.source?.kind !== 'codex' || data.source.stage !== 'ai-initial-draft'
      || !/^\d{4}-\d{2}-\d{2}$/.test(data.source.generatedAt || '')) issues.push('だれとでもの作成記録を確認してください。');
  if (data.questions.length !== US_CONTRACT.everyone || adapted.questions.length + data.questions.length !== US_CONTRACT.total) {
    issues.push('だれとでも64問を含む全380問が必要です。');
  }

  const topics = ['食事', '休日', '旅', '時間の使い方', '小さな冒険', '人への気遣い', '思い出', '未来'];
  for (const topic of topics) {
    if (data.questions.filter(q => q.category === topic).length !== 8) issues.push(`${topic}は8問必要です。`);
  }
  const ids = new Set(adapted.questions.map(q => q.id));
  const texts = new Set(adapted.questions.flatMap(q => [normalize(q.prompt), normalize(q.condition)]));
  for (const q of data.questions) {
    if (q.audience !== 'everyone' || !/^us-everyone-\d{3}$/.test(q.id) || ids.has(q.id) || q.origin) {
      issues.push(`${q.id}: 新作のID・デッキ・出典を確認してください。`);
    }
    if (q.options.length !== 2 || q.options[0].text !== '賛成' || q.options[1].text !== '反対') {
      issues.push(`${q.id}: 賛成・反対の2択が必要です。`);
    }
    for (const value of [q.prompt, q.condition]) {
      const text = normalize(value);
      if (!text || texts.has(text) || [...value].length > 100) issues.push(`${q.id}: 問いか条件の重複・長さを確認してください。`);
      texts.add(text);
    }
  }
  return issues;
}

export function validateUsGames(manifest, cards = SYNC_CARDS, themes = MEETING_THEMES) {
  const issues = [];
  const distinct = (items, count) => Array.isArray(items) && items.length === count
    && items.every(value => typeof value === 'string' && normalize(value))
    && new Set(items.map(normalize)).size === count;
  const games = [...cards, ...themes];
  if (games.some(game => !['pending', 'approved'].includes(game.reviewStatus))) issues.push('カードと会議テーマにレビュー状態が必要です。');
  if (manifest?.series?.us?.status === 'published' && games.some(game => game.reviewStatus !== 'approved')) {
    issues.push('未承認のカード・会議テーマを公開できません。');
  }
  if (SYNC_HAND_SIZE !== 3 || ['id', 'prompt', 'followup'].some(key => !distinct(cards.map(card => card[key]), 12))
      || cards.some(card => !distinct(card.options, 6))) {
    issues.push('せーのでそろえるは裏面と6候補がある12枚から3枚ずつ引きます。');
  }
  if (!distinct(themes.map(theme => theme.id), 3) || !distinct(themes.map(theme => theme.title), 3)) {
    issues.push('もしも会議には3テーマが必要です。');
  }
  for (const theme of themes) {
    if (!distinct(theme.wishes, 4) || !Array.isArray(theme.fields) || !distinct(theme.fields.map(field => field?.key), 3)
        || theme.fields[2]?.key !== 'name' || theme.fields.some(field =>
          !distinct(field.ideas, 3) || field.ideas.some(idea => idea.length > 32))) {
      issues.push(`${theme.id}: 4つの希望と、名前を含む3項目それぞれに32文字以内の3候補が必要です。`);
    }
  }
  return issues;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = read('shared/questions/us.json');
  const manifest = read('shared/series-manifest.json');
  const issues = [
    ...validateUsDataset(data, manifest),
    ...validateEveryoneDataset(read('shared/questions/us-everyone.json'), manifest, data),
    ...validateUsGames(manifest),
  ];
  if (issues.length) { issues.forEach(issue => console.error(`FAIL: ${issue}`)); process.exitCode = 1; }
  else console.log('PASS: Us 全380問（だれとでも64・家族166・友人150）、同時選択12枚、会議3テーマ、公開ゲート');
}
