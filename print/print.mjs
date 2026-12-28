import { series, decks, readSeries, deckCards, editionFor, sheetsFor, pdfName, cardNumber, validEdition } from './decks.mjs?v=3';
import { applyPrintLines, paperMarkup } from './paper.mjs?v=5';
import { drawSheet, openPicker, selectedSheets } from './picker.mjs';

const $ = selector => document.querySelector(selector);
const studio = $('.studio');
const paper = $('#paper');
const thumbnail = $('#thumbnail');
const dialog = $('dialog[aria-labelledby="preview-title"]');
const download = $('#download');
const choose = $('#choose');
const random = $('#random');
const page = $('#page');
let current, index, sheets, request = 0;

const choice = (name, value, label, checked) => `<label>
  <input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}><span>${label}</span>
</label>`;
const param = new URLSearchParams(location.search).get('series');
const initial = series.find(s => s.id === param) ?? series[0];
$('#series').innerHTML = series.map(s => choice('series', s.id,
  `${s.name}<small>${s.description}</small>`, s === initial)).join('');
const selected = name => $(`input[name="${name}"]:checked`).value;

async function read(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error('カードを読み込めません。');
  return response.json();
}

function chooseSeries() {
  const id = selected('series');
  studio.dataset.audience = id;
  $('#adults').hidden = id !== 'adults';
  $('#modes').innerHTML = decks.filter(d => d.series === id && !d.exclude)
    .map(d => choice('mode', d.mode, d.title, d.mode === 'lite')).join('');
  $('#exclude').checked = true;
  history.replaceState(null, '', '?series=' + id);
  loadDeck();
}

function showControls(visible) {
  for (const section of [$('#controls'), $('#proof'), $('#output')]) section.hidden = !visible;
}

async function loadDeck() {
  const token = ++request;
  const id = selected('series'), mode = selected('mode');
  const long = id === 'couples' && mode === 'deep';
  $('.filter').hidden = !long;
  const deck = decks.find(d => d.series === id && d.mode === mode && !!d.exclude === (long && $('#exclude').checked));
  resetDownload();
  current = null;
  showControls(false);
  $('#state').hidden = false;
  $('#state').textContent = 'カードを準備しています。';
  paper.replaceChildren();
  thumbnail.replaceChildren();
  $('#enlarged').replaceChildren();
  try {
    const [questions, catalog] = await Promise.all([
      readSeries(id, key => read('../shared/' + key + '.json')),
      read('files/catalog.json').catch(() => null),
    ]);
    if (token !== request) return;
    const cards = deckCards(deck, questions);
    const state = catalog?.schema === 1 && catalog.decks?.[deck.key];
    const prior = validEdition(state) ? state : undefined;
    // Static checkouts can print directly. Never offer a cached PDF if its
    // contents no longer match the published questions and topic filter.
    const edition = crypto.subtle ? await editionFor(cards, prior) : {
      version: 1, slots: cards.map(({ id }, i) => ({ id, number: i + 1 })), changed: [], removed: [],
    };
    if (token !== request) return;
    if (!cards.length) {
      $('#state').textContent = edition.removed.length
        ? 'この種類のカードはすべて取り下げました。お手元のカードを外してください。'
        : '現在、印刷できるカードがありません。';
      return;
    }
    const built = edition === prior;
    const all = sheetsFor(deck, cards, edition);
    current = {
      deck, cards, edition, built, all, available: all.flat().filter(Boolean), picked: [],
      lineLengths: built ? catalog.lineLengths : null, pack: built ? catalog.packs?.[deck.key] : null,
    };
    $('#state').hidden = true;
    showControls(true);
    $('[value="page"]').checked = true;
    $('[value="changes"]').parentElement.hidden = !edition.changed.length;
    const update = $('#update');
    update.hidden = !edition.removed.length && !edition.changed.length;
    update.textContent = `第${edition.version - 1}版からの変更　追加・修正 ${edition.changed.length}枚`;
    if (edition.removed.length) {
      update.textContent += `。次のカードを外してください。${edition.removed.map(n => cardNumber(deck, n)).join('、')}`;
    }
    $('.caption').textContent = long ? '1枚の用紙に相談2件まで。切って半分に折ります。'
      : '質問カードは1枚の用紙に8枚まで。遊び方付きです。';
    setRange();
  } catch (error) {
    if (token !== request) return;
    showControls(false);
    $('#state').hidden = false;
    $('#state').textContent = 'カードを準備できませんでした。ページを再読み込みしてください。';
    console.error(error);
  }
}

function resetDownload() {
  if (download.protocol === 'blob:') URL.revokeObjectURL(download.href);
  download.removeAttribute('href');
  download.removeAttribute('download');
  download.querySelector('span').textContent = 'PDFを保存';
}

function setDownload(ready) {
  download.hidden = !ready;
  $('#native').hidden = ready;
  $('#print span').textContent = ready ? '印刷する' : '印刷・PDF保存';
}

async function preparePDF(state, selection) {
  const { deck, available, edition, range, pages } = state;
  download.querySelector('span').textContent = 'PDFを準備中';
  try {
    const { loadPack, composePDF } = await import('./compose.mjs');
    if (pages !== current?.pages) return;
    state.source ??= loadPack(state.pack);
    const source = await state.source;
    if (pages !== current?.pages) return;
    const blob = await composePDF(source, deck, available, selection);
    if (pages !== current?.pages) return;
    download.download = pdfName(deck, edition, range);
    download.href = URL.createObjectURL(blob);
    download.querySelector('span').textContent = 'PDFを保存';
  } catch (error) {
    if (pages !== current?.pages) return;
    console.warn('PDFを準備できないため、ブラウザの印刷機能を使います。', error);
    state.source = null;
    setDownload(false);
  }
}

function setRange(range = selected('range')) {
  const { deck, edition, cards, all, available, picked } = current;
  const custom = range === 'selected' || range === 'random';
  const changes = range === 'changes';
  // Only "this page" and "all pages" share the same pagination.
  if (sheets !== all || custom || changes) index = 0;
  current.range = range;
  if (custom) {
    for (const radio of $('#range').querySelectorAll('input')) radio.checked = false;
  }
  choose.setAttribute('aria-pressed', range === 'selected');
  random.setAttribute('aria-pressed', range === 'random');
  choose.textContent = custom ? '選び直す' : 'カードを選ぶ';
  const count = Math.min(deck.size, available.length) + (deck.size === 2 ? '件' : '枚');
  random.textContent = range === 'random' ? 'もう一度引く' : 'おまかせで' + count;
  sheets = custom ? selectedSheets(deck, available, picked)
    : changes ? sheetsFor(deck, cards, edition, true) : all;
  resetDownload();
  setDownload(custom ? !!current.pack : current.built);
  const template = document.createElement('template');
  template.innerHTML = paperMarkup(deck, edition, sheets, changes);
  applyPrintLines(template.content, current.lineLengths);
  current.pages = [...template.content.children];
  page.replaceChildren(...sheets.map((_, i) => new Option(`${i + 1} / ${sheets.length}`, i)));
  showPage(index);
  if (custom && current.pack) preparePDF(current, sheets);
}

function fit() {
  const child = thumbnail.firstElementChild;
  if (child && child.offsetWidth) child.style.transform = `scale(${thumbnail.clientWidth / child.offsetWidth})`;
}
new ResizeObserver(fit).observe(thumbnail);

function showPage(i) {
  const { deck, edition, pages, built, range } = current;
  index = i;
  page.selectedIndex = i;
  $('#prev').disabled = i === 0;
  $('#next').disabled = i === sheets.length - 1;
  const one = range === 'page';
  const part = one ? 'p' + (i + 1) : range;
  const cards = (one ? sheets[i] : sheets.flat()).filter(Boolean).length;
  $('.summary').textContent = `${cards}${deck.size === 2 ? '件' : '枚'}　A4用紙 ${one ? 1 : sheets.length}枚・片面　 第${edition.version}版`;
  thumbnail.replaceChildren(pages[i].cloneNode(true));
  fit();
  if (built && range !== 'selected' && range !== 'random') {
    const file = pdfName(deck, edition, part);
    download.href = 'files/' + file;
    download.download = file;
  }
  paper.replaceChildren(...(one ? [pages[i]] : pages));
}

$('#series').onchange = chooseSeries;
$('#modes').onchange = $('#exclude').onchange = loadDeck;
$('#range').onchange = () => setRange();
function previewSelection(range, ids) {
  current.picked = ids;
  setRange(range);
  if (matchMedia('(max-width: 799px)').matches) $('.pick-actions').scrollIntoView({ block: 'start' });
}
choose.onclick = () => openPicker(current, ids => previewSelection('selected', ids));
random.onclick = () => {
  const { questions, usedIds } = drawSheet(current.deck, current.available, current.usedIds);
  current.usedIds = usedIds;
  previewSelection('random', questions.map(card => card.id));
};
page.onchange = () => showPage(page.selectedIndex);
$('#prev').onclick = () => showPage(index - 1);
$('#next').onclick = () => showPage(index + 1);
$('#print').onclick = async () => {
  const pages = current.pages;
  await Promise.all([...paper.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
  await document.fonts.ready;
  if (pages === current?.pages) window.print();
};
$('#zoom').onclick = () => {
  $('#enlarged').replaceChildren(current.pages[index].cloneNode(true));
  dialog.showModal();
  dialog.scrollTop = $('#enlarged').scrollLeft = 0;
};
$('#close').onclick = () => dialog.close();
$('.license a').onclick = () => { $('#license').open = true; };
chooseSeries();
