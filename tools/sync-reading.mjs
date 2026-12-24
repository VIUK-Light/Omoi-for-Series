// 特集ページに載せる質問を、製品の質問データから静的なHTMLへ書き出す。
//   node tools/sync-reading.mjs          データとページの差を確認する
//   node tools/sync-reading.mjs --write  ページを更新する
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { THEMES } from '../src/couples-quiz-deck.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const write = process.argv.includes('--write');

const couplesFollow = (() => {
  const { reviewStatus, questions } = JSON.parse(read('shared/followups/couples.json'));
  assert.equal(reviewStatus, 'approved');
  return q => questions[q.id];
})();

const quizCards = THEMES.flatMap(([theme, cards], themeIndex) =>
  cards.map((card, cardIndex) => ({
    id: `${themeIndex}-${cardIndex}`,
    theme,
    text: card[0],
    follow: card[1],
    hints: card.slice(2),
  })));
const quizById = new Map(quizCards.map(card => [card.id, card]));
const quizByText = new Map(quizCards.map(card => [card.text, card]));

const pages = [
  {
    path: 'couples/questions/index.html',
    dataset: 'shared/questions/couples.json',
    follow: couplesFollow,
  },
  {
    path: 'couples/long-distance/index.html',
    dataset: 'shared/questions/couples.json',
    follow: couplesFollow,
    lite: true,
  },
  {
    path: 'couples/topics/index.html',
    dataset: 'shared/questions/couples.json',
    follow: couplesFollow,
    lite: true,
  },
  {
    path: 'couples/quiz/index.html',
    quiz: true,
    follow: q => q.follow,
  },
  { path: 'self-care/questions/index.html', dataset: 'shared/questions/self-care.json', follow: q => q.followUp },
  {
    path: 'adults/communication/index.html',
    dataset: 'shared/questions/adults.json',
    follow: q => q.followUp,
    liteIntensity: true,
  },
  { path: 'us/family/index.html', dataset: 'shared/questions/family.json', pendingFollow: 'shared/followups/family.json' },
  { path: 'us/friends/index.html', dataset: 'shared/questions/friends.json', pendingFollow: 'shared/followups/friends.json' },
  { path: 'us/discord/index.html', prompts: 'shared/questions/us-everyone.json' },
  { path: 'us/party-games/index.html', prompts: 'shared/questions/us-everyone.json' },
];

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');
const unescape = text => text.replaceAll('&lt;', '<').replaceAll('&gt;', '>')
  .replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&amp;', '&');
const plain = text => unescape(String(text ?? '')).replaceAll('\n', '').trim();

export function inner(html, className) {
  const match = html.match(new RegExp(`<(span|p) class="${className}"[^>]*>([\\s\\S]*?)</\\1>`));
  return match ? match[2] : null;
}

export function replaceInner(html, className, text) {
  const slot = new RegExp(`(<(span|p) class="${className}"[^>]*>)[\\s\\S]*?(</\\2>)`);
  if (!slot.test(html)) return html;
  return html.replace(slot, (_, open, _tag, close) => open + text + close);
}

function itemId(item) {
  return item.match(/data-(?:id|quiz)="([^"]+)"/)[1];
}

function loadQuestions(page) {
  if (page.quiz) return quizById;
  if (!page.dataset) return new Map();
  const source = JSON.parse(read(page.dataset));
  return new Map((source.questions ?? source).map(q => [q.id, q]));
}

function questionText(page, q) {
  return page.textKey ? q[page.textKey] : (q.text ?? q.prompt);
}

function resolveQuestion(page, questions, id, itemHtml) {
  if (page.quiz) {
    return questions.get(id) || quizByText.get(plain(inner(itemHtml, 'q') || ''));
  }
  return questions.get(id);
}

function assertLite(page, q, id) {
  if (page.lite) {
    const lite = q.intensity ? q.intensity === 'lite' : Number(q.level) <= 2;
    assert(lite, `${page.path}: ${id} は lite ではありません`);
  }
  if (page.liteIntensity) {
    assert.equal(q.intensity, 'lite', `${page.path}: ${id} は Deep です`);
    assert.equal(q.reviewStatus, 'approved', `${page.path}: ${id} は未承認です`);
  }
}

function pendingFollowTexts(path) {
  if (!path) return new Set();
  const data = JSON.parse(read(path));
  assert.notEqual(data.reviewStatus, 'approved', path + ' は承認済みなので pending 扱いにしないでください');
  return new Set(Object.values(data.questions || {}).map(text => plain(text)));
}

const itemPattern = /<li\b[^>]*data-(?:id|quiz)="[^"]+"[^>]*>[\s\S]*?(?=<li\b[^>]*data-(?:id|quiz)=|<\/(?:ol|ul)>)/g;

function listedItems(html) {
  return [...html.matchAll(itemPattern)].map(match => match[0]);
}

function listedPrompt(item) {
  const marked = inner(item, 'q');
  if (marked != null) return marked;
  const match = item.match(/<li\b[^>]*>([^<]*)<\/li>/);
  return match ? match[1] : '';
}

function checkGamePrompts(page, html) {
  const source = JSON.parse(read(page.prompts));
  const byId = new Map((source.questions ?? source).map(q => [q.id, q]));
  for (const item of listedItems(html)) {
    const id = itemId(item);
    if (!id.startsWith('us-everyone-')) continue;
    const q = byId.get(id);
    assert(q, `${page.path}: 掲載する質問を確認してください: ${id}`);
    const listed = plain(listedPrompt(item));
    assert.equal(listed, plain(q.prompt), `${page.path}: ${id} の文が製品データと違います`);
  }
}

// 一覧の構造化データは、書き出したあとの本文から作る。本文と別に質問を持たない。
function withItemList(page, html) {
  const url = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  const entries = page.prompts
    ? [...html.matchAll(/<h2 id="(\w+)-title">([^<]+)<\/h2>\s*<p class="rule">/g)].map(([, id, name]) => ({ id, name }))
    : listedItems(html).map(item => ({ id: item.match(/<li id="([^"]+)"/)[1], name: plain(listedPrompt(item)) }));
  assert.equal(entries.length, page.prompts ? 3 : 20, `${page.path}: 構造化データの件数を確認してください`);
  const slot = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/;
  const data = JSON.parse(html.match(slot)[2]);
  const list = {
    '@type': 'ItemList',
    '@id': `${url}#list`,
    name: plain(html.match(/<h1>([^<]+)/)[1]),
    numberOfItems: entries.length,
    itemListElement: entries.map(({ id, name }, i) => ({ '@type': 'ListItem', position: i + 1, name, url: `${url}#${id}` })),
  };
  data['@graph'] = [...data['@graph'].filter(node => node['@type'] !== 'ItemList'), list];
  data['@graph'].find(node => node['@type'] === 'WebPage').mainEntity = { '@id': list['@id'] };
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  return html.replace(slot, (_, open, _old, close) => open + json + close);
}

function save(page, file, html, updated) {
  if (write) writeFileSync(file, updated);
  else assert.equal(updated, html, page.path + ' の質問を --write で更新してください');
}

let checked = 0;
const missing = [];
for (const page of pages) {
  const file = new URL(page.path, root);
  if (!existsSync(file)) {
    console.log(page.path, 'missing');
    missing.push(page.path);
    continue;
  }

  const html = read(page.path);
  if (page.prompts) {
    checkGamePrompts(page, html);
    save(page, file, html, withItemList(page, html));
    console.log(page.path, 'layout');
    checked += 1;
    continue;
  }
  if (!page.dataset && !page.quiz) {
    console.log(page.path, 'layout');
    checked += 1;
    continue;
  }

  const questions = loadQuestions(page);
  const pending = pendingFollowTexts(page.pendingFollow);
  const seen = [];
  let updated = html.replace(itemPattern, item => {
    const id = itemId(item);
    assert(!seen.includes(id), '重複した質問: ' + id);
    seen.push(id);
    const q = resolveQuestion(page, questions, id, item);
    assert(q, '掲載する質問を確認してください: ' + id);
    assertLite(page, q, id);
    const text = escape(plain(questionText(page, q)));
    let next = replaceInner(item, 'q', text);
    const followHtml = inner(item, 'follow');
    if (page.pendingFollow) {
      assert.equal(followHtml, null, `${page.path}: 未承認の続きの質問は載せないでください`);
      assert(!pending.has(plain(inner(item, 'q') || '')), `${page.path}: 未承認の続きの質問が本文にあります`);
      for (const pendingText of pending) {
        assert(!html.includes(pendingText), `${page.path}: 未承認の続きの質問が本文にあります`);
      }
    } else if (page.follow) {
      const more = page.follow(q);
      assert(more, '続きの質問を確認してください: ' + id);
      assert(followHtml != null, `${page.path}: ${id} の続きの質問を同期できません`);
      next = replaceInner(next, 'follow', escape(plain(more)));
    }
    if (page.quiz) {
      const hintsBlock = item.match(/<ul class="hints">([\s\S]*)/);
      const hints = hintsBlock
        ? [...hintsBlock[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(hint => plain(hint[1]))
        : [];
      assert.deepEqual(hints, q.hints.map(plain), `${page.path}: ${id} の候補がデッキと違います`);
    }
    return next;
  });

  assert.equal(seen.length, 20, page.path);

  save(page, file, html, withItemList(page, updated));
  console.log(page.path, seen.length || 'ok');
  checked += 1;
}

assert(checked > 0, '確認できる特集ページがありません');
if (missing.length && process.argv.includes('--require-all')) {
  assert.fail('未作成の特集ページ: ' + missing.join(', '));
}
