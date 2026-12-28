import { series, decks, readSeries, deckCards, editionFor, sheetsFor, pdfName, cardNumber, validEdition } from './decks.mjs?v=2';
import { applyPrintLines, paperMarkup } from './paper.mjs?v=5';

const $ = selector => document.querySelector(selector);
const studio = $('.studio');
const paper = $('#paper');
const thumbnail = $('#thumbnail');
const dialog = $('dialog');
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
  current = null;
  showControls(false);
  $('#state').hidden = false;
  $('#state').textContent = 'カードを準備しています。';
  paper.replaceChildren();
  thumbnail.replaceChildren();
  $('#enlarged').replaceChildren();
  $('#download').removeAttribute('href');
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
    current = { deck, cards, edition, built, lineLengths: built ? catalog.lineLengths : null };
    $('#state').hidden = true;
    showControls(true);
    $('#download').hidden = !current.built;
    $('#native').hidden = current.built;
    $('#print span').textContent = current.built ? '印刷する' : '印刷・PDF保存';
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

function setRange() {
  const { deck, edition, cards } = current;
  const changes = selected('range') === 'changes';
  if (current.changes !== changes) index = 0;
  current.changes = changes;
  sheets = sheetsFor(deck, cards, edition, changes);
  const template = document.createElement('template');
  template.innerHTML = paperMarkup(deck, edition, sheets, changes);
  applyPrintLines(template.content, current.lineLengths);
  current.pages = [...template.content.children];
  page.replaceChildren(...sheets.map((_, i) => new Option(`${i + 1} / ${sheets.length}`, i)));
  showPage(index);
}

function fit() {
  const child = thumbnail.firstElementChild;
  if (child && child.offsetWidth) child.style.transform = `scale(${thumbnail.clientWidth / child.offsetWidth})`;
}
new ResizeObserver(fit).observe(thumbnail);

function showPage(i) {
  const { deck, edition, pages, built } = current;
  index = i;
  page.selectedIndex = i;
  $('#prev').disabled = i === 0;
  $('#next').disabled = i === sheets.length - 1;
  const one = selected('range') === 'page';
  const part = one ? 'p' + (i + 1) : selected('range');
  const cards = (one ? sheets[i] : sheets.flat()).filter(Boolean).length;
  $('.summary').textContent = `${cards}${deck.size === 2 ? '件' : '枚'}　A4用紙 ${one ? 1 : sheets.length}枚・片面　 第${edition.version}版`;
  thumbnail.replaceChildren(pages[i].cloneNode(true));
  fit();
  if (built) {
    const file = pdfName(deck, edition, part);
    $('#download').href = 'files/' + file;
    $('#download').download = file;
  }
  paper.replaceChildren(...(one ? [pages[i]] : pages));
}

$('#series').onchange = chooseSeries;
$('#modes').onchange = $('#exclude').onchange = loadDeck;
$('#range').onchange = setRange;
page.onchange = () => showPage(page.selectedIndex);
$('#prev').onclick = () => showPage(index - 1);
$('#next').onclick = () => showPage(index + 1);
$('#print').onclick = async () => {
  const token = request;
  await Promise.all([...paper.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
  await document.fonts.ready;
  if (token === request) window.print();
};
$('#zoom').onclick = () => {
  $('#enlarged').replaceChildren(current.pages[index].cloneNode(true));
  dialog.showModal();
  dialog.scrollTop = $('#enlarged').scrollLeft = 0;
};
$('#close').onclick = () => dialog.close();
$('.license a').onclick = () => { $('#license').open = true; };
chooseSeries();
