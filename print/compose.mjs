// Loaded on demand. The pack and the library are generated with the edition.
import { PDFDocument, StandardFonts, rgb } from './files/pdf-lib.mjs';

export async function loadPack(hash) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error('印刷用データを確認できません。');
  const response = await fetch('./files/cards/' + hash + '.pdf');
  if (!response.ok) throw new Error('印刷用データを読み込めません。');
  const bytes = await response.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  if (Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('') !== hash) {
    throw new Error('印刷用データが更新されています。');
  }
  return PDFDocument.load(bytes);
}

const mm = 72 / 25.4;

export async function composePDF(source, deck, available, sheets) {
  // The first page holds the grid and guide. Next come the numbered cards
  // in slot order (no gaps), then a writable blank for the 8-card format.
  const long = deck.size === 2;
  const byNumber = new Map(available.map((card, i) => [card.number, i + 1]));
  if (source.getPageCount() !== 1 + available.length + (long ? 0 : 1)) {
    throw new Error('印刷用カードの数が一致しません。');
  }
  const indexes = sheets.map(sheet => sheet.map(card =>
    card ? byNumber.get(card.number) : long ? null : available.length + 1));
  const ids = [...new Set(indexes.flat().filter(i => i !== null))];
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Omoi for ${deck.name} ｜ ${deck.title}`);
  const frame = source.getPage(0);
  const { width, height } = frame.getSize();
  const cols = long ? 1 : 3;
  const w = 189 * mm / cols, h = (long ? 132 : 88) * mm;
  const left = 10.5 * mm, top = height - 16.5 * mm;
  // Leave the frame's hairlines uncovered even with subpixel print rounding.
  const box = { left: left + mm, bottom: top - h + mm, right: left + w - mm, top: top - mm };
  const [base, ...pieces] = await pdf.embedPages([frame, ...ids.map(i => source.getPage(i))],
    [undefined, ...ids.map(() => box)]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const [i, sheet] of indexes.entries()) {
    const page = pdf.addPage([width, height]);
    page.drawPage(base);
    const label = (i + 1) + ' / ' + indexes.length;
    page.drawText(label, { x: width - left - font.widthOfTextAtSize(label, 9), y: height - 31.5,
      size: 9, font, color: rgb(1/3, 1/3, 1/3) });
    sheet.forEach((id, slot) => {
      if (id === null) return;
      page.drawPage(pieces[ids.indexOf(id)], {
        x: box.left + (slot % cols) * w, y: box.bottom - Math.floor(slot / cols) * h,
      });
    });
  }
  return new Blob([await pdf.save({ useObjectStreams: false })], { type: 'application/pdf' });
}
