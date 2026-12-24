// 特集ページの質問を1問ずつ読むための操作。
// 質問の本文はページのHTMLにある一覧から読み取り、答えは受け取らず、保存もしない。
import { updateQuestionCardSide } from './question-card.mjs';

const reader = document.querySelector('[data-reader]');
const part = name => reader.querySelector(`[data-part="${name}"]`);
const quiet = reader.dataset.reader === 'quiet';
const items = [...document.querySelectorAll('li[data-id]')].map(li => ({
  id: li.dataset.id,
  hash: `#${li.id}`,
  text: li.querySelector('.q').textContent.trim(),
  follow: li.querySelector('.follow').textContent.trim(),
  section: li.closest('section[id]'),
}));
const card = reader.querySelector('#question-card');
const main = reader.querySelector('#main-question');
const follow = reader.querySelector('#follow-up-question');
const status = part('status');
const today = new Date();
const daily = quiet
  ? items[Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 864e5) % items.length]
  : null;

let theme = '';
let current = items[0];
let seen = [];

const pool = () => items.filter(item => !theme || item.section.id === theme);

function openFollow(open) {
  if (card) updateQuestionCardSide(card, open);
  else follow.hidden = !open;
  const button = part('follow');
  button.setAttribute(card ? 'aria-pressed' : 'aria-expanded', String(open));
  button.textContent = open ? button.dataset.close : button.dataset.open;
}

function show(item, { announce = true } = {}) {
  current = item;
  main.textContent = item.text;
  follow.textContent = item.follow;
  openFollow(false);
  const heading = item.section.querySelector('h2').textContent;
  part('group').textContent = item === daily ? '今日の1問' : heading;
  if (part('count')) part('count').textContent = `${pool().indexOf(item) + 1} / ${pool().length}`;
  if (announce) {
    status.textContent = item.text;
    reader.classList.remove('is-changing');
    void reader.offsetWidth;
    reader.classList.add('is-changing');
  }
}

function step(offset) {
  const list = pool();
  show(list[(list.indexOf(current) + offset + list.length) % list.length]);
}

// 同じ質問が続かないように、ひと回りするまでは引いたものを避ける。
function draw() {
  let rest = pool().filter(item => item !== current && !seen.includes(item));
  if (!rest.length) { seen = []; rest = pool().filter(item => item !== current); }
  const next = rest[Math.floor(Math.random() * rest.length)];
  seen.push(next);
  show(next);
}

function setTheme(next) {
  theme = next;
  seen = [];
  for (const button of reader.querySelectorAll('[data-theme-id]')) {
    button.setAttribute('aria-pressed', String(button.dataset.themeId === theme));
  }
}

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    part('notice').textContent = message;
  } catch {
    part('notice').textContent = 'コピーできませんでした。文字を長押しして選んでください。';
  }
}

async function share() {
  const url = new URL(current.hash, location.href).href;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text: current.text, url }); }
    catch (error) { if (error.name !== 'AbortError') await copy(url, 'リンクをコピーしました'); }
  } else await copy(url, 'リンクをコピーしました');
}

// ひとりで考えるページでは、問いを切り替えたあとにURLへ問いを残さない。
function forgetHash() {
  if (quiet && location.hash) history.replaceState(null, '', `${location.pathname}${location.search}`);
}

function openFromList(hash, smooth) {
  const item = items.find(entry => entry.hash === hash);
  if (!item) return false;
  if (theme && item.section.id !== theme) setTheme('');
  show(item);
  reader.scrollIntoView({
    block: 'start',
    behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto',
  });
  main.focus({ preventScroll: true });
  return true;
}

reader.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (part('notice')) part('notice').textContent = '';
  if ('themeId' in button.dataset) {
    setTheme(button.dataset.themeId);
    show(pool()[0]);
    forgetHash();
    return;
  }
  switch (button.dataset.part) {
    case 'next': step(1); forgetHash(); break;
    case 'previous': step(-1); forgetHash(); break;
    case 'random': draw(); forgetHash(); break;
    case 'follow': {
      const open = card ? !card.classList.contains('is-revealed') : follow.hidden;
      openFollow(open);
      if (open) status.textContent = current.follow;
      break;
    }
    case 'copy': copy(current.text, '質問をコピーしました'); break;
    case 'share': share(); break;
  }
});

document.addEventListener('click', event => {
  const link = event.target.closest('li[data-id] a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (openFromList(link.hash, true)) {
    event.preventDefault();
    // ひとりで考えるページでは、選んだ問いをURLや履歴に残さない。
    if (!quiet) history.replaceState(null, '', link.hash);
    else forgetHash();
  }
});
addEventListener('hashchange', () => openFromList(location.hash, false));

if (!openFromList(location.hash, false) && daily) show(daily, { announce: false });
