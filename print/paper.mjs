const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const cardText = '.paper-question p, .paper-extra p, .letter-copy p, .letter-copy li, .letter-prompts p > span';

// WebKit and Chromium can choose different Japanese line breaks. For a matching
// PDF, reuse its measured line lengths with the current approved text only.
export function applyPrintLines(root, lineLengths) {
  if (!lineLengths) return;
  for (const card of root.querySelectorAll('.paper-card, .paper-letter')) {
    const lengths = lineLengths[card.querySelector('.paper-head span')?.textContent];
    if (!Array.isArray(lengths)) continue;
    const fields = card.querySelectorAll(cardText);
    if (fields.length !== lengths.length) continue;
    fields.forEach((field, i) => {
      const chars = [...field.textContent.replaceAll('\n', '')];
      const sizes = lengths[i];
      if (!Array.isArray(sizes) || !sizes.every(n => Number.isSafeInteger(n) && n > 0) ||
          sizes.reduce((total, n) => total + n, 0) !== chars.length) return;
      const lines = document.createDocumentFragment();
      let start = 0;
      for (const size of sizes) {
        if (start) lines.append(document.createElement('br'));
        lines.append(chars.slice(start, start + size).join(''));
        start += size;
      }
      field.replaceChildren(lines);
      field.classList.add('paper-lines');
    });
  }
}

function head(deck, number) {
  return `<div class="paper-head"><b>Omoi for <em>${deck.name}</em></b><span>${number}</span></div>`;
}

function guide(deck) {
  const solo = deck.series === 'self-care';
  const intro = solo ? '今の自分に聞いてみよう。' : '上の問いから交互に話そう。';
  const more = solo ? '下の問いは、<br>もう少し考えたいときに。' : '話が弾んだら、<br>下の問いもどうぞ。';
  const note = deck.series === 'adults' ? '大人向け。<br>ふたりが話したい範囲で。'
    : solo ? 'つらいときは、ここでおしまい。' : '答えにくいときは、パスしてOK。';
  return `<div class="paper-card paper-guide">
    ${head(deck, deck.title)}
    <b class="guide-title">遊び方</b>
    <p>1枚引いて、<br>${intro}<br>${more}</p><p>${note}</p>
    <div class="paper-qr"><img src="qr.svg" alt=""><span>次のカードも<br>印刷する</span></div>
  </div>`;
}

function shortText(text) {
  // Keep って with the preceding phrase. Split longer quotes at a natural pause.
  const lines = text.replace(/\n(って、?)(?=[\p{L}\p{N}])/gu, '$1\n')
    .replace(/(相手から|「今日、|「好きなら)(?=[^」\n]+」って)/gu, '$1\n');
  // Move the break back a phrase when the mobile copy leaves a short ending.
  return escape(lines
    .replace(/\n(どんな)(タイミングが)\n(?=いい？$)/u, '$1\n$2')
    .replace(/(.)(ことって|つけるのは)\n(?=(?:ある|いつ)？$)/u, '$1\n$2'));
}

function question(deck, card) {
  if (!card) return `<div class="paper-card paper-blank">${head(deck, '自由に書こう')}</div>`;
  return `<div class="paper-card">
    ${head(deck, card.number)}
    <div class="paper-question"><p>${shortText(card.paragraphs.join(''))}</p></div>
    <div class="paper-extra"><p>${shortText(card.prompts[0])}</p></div>
  </div>`;
}

// The same two letters have different card numbers in the filtered edition.
const compactLetterIds = new Set([
  'editorial-couples-episode-134',
  'editorial-couples-episode-155',
]);

// Phrase wrapping can still strand a question ending or start a line with っ.
function letterText(text) {
  const keep = /(?:じゃない)?でしょうか。|相手に|そもそも|ああいう|今日|この前|寝ちゃう|\p{L}[！？]?」って/gu;
  return escape(text).replace(keep, '<span class="keep">$&</span>');
}

function letterParagraph(text) {
  // Reflow desktop line wraps, keeping bullets at the start of their own lines.
  const lines = text.split(/\n(?=・)/).map(line => letterText(line.replaceAll('\n', '')));
  const prose = text.startsWith('・') ? '' : `<p>${lines.shift()}</p>`;
  if (!lines.length) return prose;
  return `${prose}<ul>${lines.map(line => `<li>${line}</li>`).join('')}</ul>`;
}

function letter(deck, card) {
  if (!card) return '<div class="paper-letter paper-blank"></div>';
  const compact = compactLetterIds.has(card.id) ? ' letter-copy-compact' : '';
  return `<div class="paper-letter">
    <div class="letter-front">
      ${head(deck, card.number)}
      <div class="letter-copy${compact}">${card.paragraphs.map(letterParagraph).join('')}</div>
    </div>
    <div class="letter-back">
      ${head(deck, '恋の相談室')}
      <div class="letter-prompts">
        ${card.prompts.map((p, i) => `<p><b>${i + 1}</b><span>${letterText(p)}</span></p>`).join('')}
      </div>
      <div class="letter-note">ひとりずつ、相談への返事を考えよう。<br>答えにくいときは、パスしてOK。</div>
    </div>
  </div>`;
}

// Used by both Chromium's PDF export and the browser print dialog.
export function paperMarkup(deck, edition, sheets, changes = false) {
  const long = deck.size === 2;
  const caption = deck.exclude ? '（性的な話題を除く）' : deck.series === 'adults' ? '（大人向け）' : '';
  const version = changes ? `第${edition.version - 1}版からの変更分` : '';
  const instructions = long ? '実線で切り、点線で山折り' : '実線に沿って切り取ってください';
  return sheets.map((sheet, index) => `
    <section class="paper-sheet" data-series="${deck.series}">
      <div class="paper-rim"><strong>Omoi for ${deck.name}　${deck.title}${caption}</strong>
        <span>${version}　 第${edition.version}版　${index + 1} / ${sheets.length}</span></div>
      <div class="paper-grid ${long ? 'paper-fold' : ''}">
        ${long ? sheet.map(card => letter(deck, card)).join('') : sheet.map(card => question(deck, card)).join('') + guide(deck)}
      </div>
      <div class="paper-rim paper-credits"><span>A4・片面・100%　${instructions}</span>
        <span>個人で遊ぶための印刷用　再配布・販売不可　© VIUK-Light</span></div>
    </section>`).join('');
}
