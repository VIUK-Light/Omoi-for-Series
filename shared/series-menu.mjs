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
