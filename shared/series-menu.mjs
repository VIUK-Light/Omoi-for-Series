// Keep the current game or invitation open, without passing its URL to the new tab.
export const termsLink = '<a class="terms-link" href="../terms.html" target="_blank" rel="noopener noreferrer" title="新しいタブで開く">利用規約</a>';
export const seriesReturn = `<div class="series-return"><a href="../">シリーズ選択へ戻る</a>${termsLink}</div>`;

function illustration(audience, value) {
  const src = new URL(`./art/${audience}-${value}.svg`, import.meta.url);
  return `<img src="${src}" alt="" width="200" height="160">`;
}

export function seriesPreview(audience, modes) {
  const items = modes.map(({ value, name }) =>
    `<li>${illustration(audience, value)}<strong>${name}</strong></li>`);
  return `<ul class="series-preview" aria-label="遊べるゲーム">${items.join("")}</ul>`;
}

export function seriesCover(audience, mode, selected) {
  return `<button type="button" class="choice-card series-cover${selected ? " is-selected" : ""}"
    data-intensity="${mode.value}" aria-pressed="${selected}" title="${mode.description}">
    ${illustration(audience, mode.value)}
    <span class="choice-copy"><strong>${mode.name}</strong></span>
    <span class="choice-mark" aria-hidden="true"></span>
  </button>`;
}
