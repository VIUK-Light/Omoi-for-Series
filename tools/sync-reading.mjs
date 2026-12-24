// 特集ページに載せる質問を、製品の質問データから静的なHTMLへ書き出す。
//   node tools/sync-reading.mjs          データとページの差を確認する
//   node tools/sync-reading.mjs --write  ページを更新する
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

const pages = [
  {
    path: 'couples/questions/index.html', dataset: 'shared/questions/couples.json',
    // 続きの質問は、本編の「深掘り」と同じデータを使う。
    follow: (() => {
      const { reviewStatus, questions } = JSON.parse(read('shared/followups/couples.json'));
      assert.equal(reviewStatus, 'approved');
      return q => questions[q.id];
    })(),
  },
  { path: 'self-care/questions/index.html', dataset: 'shared/questions/self-care.json', follow: q => q.followUp },
];

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

for (const { path, dataset, follow } of pages) {
  const source = JSON.parse(read(dataset));
  const questions = new Map((source.questions ?? source).map(q => [q.id, q]));
  const html = read(path);
  const seen = [];
  const words = id => {
    const q = questions.get(id);
    assert(q, '掲載する質問を確認してください: ' + id);
    const more = follow(q);
    assert(more, '続きの質問を確認してください: ' + id);
    return { text: escape(q.text.replaceAll('\n', '')), more: escape(more.replaceAll('\n', '')) };
  };
  let updated = html.replace(/<li [^>]*data-id="([^"]+)"[^>]*>[\s\S]*?<\/li>/g, (_, id) => {
    assert(!seen.includes(id), '重複した質問: ' + id);
    seen.push(id);
    const { text, more } = words(id);
    return `<li id="q-${id}" data-id="${id}"><a href="#q-${id}" data-number="${seen.length}">` +
      `<span class="q">${text}</span><span class="follow">${more}</span></a></li>`;
  });
  assert.equal(seen.length, 20, path);
  // 最初の1枚もHTMLに入れておき、読み込み直後から読めるようにする。
  const first = words(seen[0]);
  for (const [id, text] of [['main-question', first.text], ['follow-up-question', first.more]]) {
    const slot = new RegExp(`(<p id="${id}"[^>]*>)[^<]*(</p>)`);
    assert(slot.test(updated), `${path}: #${id}`);
    updated = updated.replace(slot, (_, open, close) => open + text + close);
  }
  if (process.argv.includes('--write')) writeFileSync(new URL(path, root), updated);
  else assert(updated === html, path + ' の質問を --write で更新してください');
  console.log(path, seen.length);
}
