import assert from 'node:assert/strict';
import test from 'node:test';

test('特集ページの質問が質問データと一致する', () => import('./sync-reading.mjs'));

test('続きの質問はclassのあとに属性があっても同期する', async () => {
  const { inner, replaceInner } = await import('./sync-reading.mjs');
  const html = '<span class="follow" lang="ja">古い問い</span>';
  assert.equal(inner(html, 'follow'), '古い問い');
  assert.equal(replaceInner(html, 'follow', '新しい問い'), '<span class="follow" lang="ja">新しい問い</span>');
});
