import { chooseSessionQuestions } from '../shared/question-engine.mjs';

// Work with the numbered cards of the current edition only. A draw is made
// once per button press, never when navigating, enlarging or printing pages.
export function drawSheet(deck, available, usedIds) {
  return chooseSessionQuestions(available, deck.size, usedIds);
}

export function selectedSheets(deck, available, ids) {
  const cards = new Map(available.map(card => [card.id, card]));
  const sheets = [];
  let i = 0;
  for (const id of new Set(ids)) {
    if (!cards.has(id)) throw new Error('対象外のカードが含まれています。');
    if (i % deck.size === 0) sheets.push(Array(deck.size).fill(null));
    sheets.at(-1)[i++ % deck.size] = cards.get(id);
  }
  return sheets;
}

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s‐‑−-]/gu, '');
const plain = text => text.replace(/\n(?!・)/gu, '');
const element = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};

function cardRow(card, long) {
  const row = document.createElement('div');
  row.className = 'pick-item';
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.value = card.id;
  const copy = document.createElement('span');
  copy.append(element('small', card.number), element('b', plain(card.paragraphs[0])));
  if (!long) copy.append(element('span', plain(card.prompts[0])));
  label.append(input, copy);
  row.append(label);
  if (long) {
    const details = document.createElement('details');
    details.append(element('summary', '相談文と問いを読む'));
    const body = element('p', card.paragraphs.map(plain).join('\n\n'));
    const prompts = document.createElement('ol');
    for (const text of card.prompts) prompts.append(element('li', plain(text)));
    details.append(body, prompts);
    row.append(details);
  }
  const text = normalize([card.number, ...card.paragraphs, ...card.prompts].join(' '));
  return { row, input, text };
}

// The draft is private to this dialog. Cancelling keeps the preview and
// download untouched, including the order of an earlier random draw.
export function openPicker({ deck, available, picked }, apply) {
  const dialog = document.querySelector('#picker');
  const get = selector => dialog.querySelector(selector);
  const list = get('#pick-list');
  const search = get('#search');
  const only = get('#only-picked');
  const clear = get('#clear-pick');
  const confirm = get('#apply-pick');
  const draft = new Set(picked);
  const long = deck.size === 2;
  const rows = new Map(available.map(card => [card.id, cardRow(card, long)]));
  const empty = element('p', '');
  empty.className = 'no-cards';
  dialog.dataset.audience = deck.series;
  get('#picker-deck').textContent = deck.name + '　' + deck.title
    + (deck.exclude ? '（性的な話題を除く）' : '') + '　' + available.length + (long ? '件' : '枚');
  search.value = '';
  only.checked = false;

  function refresh() {
    const term = normalize(search.value);
    let found = 0;
    for (const { row, input, text } of rows.values()) {
      input.checked = draft.has(input.value);
      row.hidden = (only.checked && !input.checked) || !text.includes(term);
      if (!row.hidden) found++;
    }
    empty.hidden = found > 0;
    empty.textContent = only.checked && !draft.size ? '選択中のカードはありません。' : '該当するカードはありません。';
    confirm.disabled = clear.disabled = draft.size === 0;
    const count = draft.size + (long ? '件' : '枚') + 'を選択';
    get('#picked-count').replaceChildren(element('span', count),
      element('span', 'A4 ' + Math.ceil(draft.size / deck.size) + '枚'));
  }
  search.oninput = () => {
    refresh();
    list.scrollTop = 0;
  };
  // In the selected view show the same order as the printed sheets.
  function showList() {
    const ids = only.checked ? draft : rows.keys();
    list.replaceChildren(...Array.from(ids, id => rows.get(id).row), empty);
    refresh();
    list.scrollTop = 0;
  }
  only.onchange = showList;
  list.onchange = ({ target }) => {
    if (target.checked) draft.add(target.value);
    else draft.delete(target.value);
    refresh();
  };
  clear.onclick = () => {
    draft.clear();
    only.checked = false;
    showList();
  };
  get('#cancel-pick').onclick = () => dialog.close();
  confirm.onclick = () => {
    if (!draft.size) return;
    dialog.close();
    apply([...draft]);
  };
  dialog.onclose = () => {
    if (dialog.open) return;
    list.replaceChildren();
    search.value = '';
    search.oninput = only.onchange = list.onchange = confirm.onclick = clear.onclick = dialog.onclose = null;
  };
  showList();
  dialog.showModal();
}
