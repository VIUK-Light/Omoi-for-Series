const games = {
  couples: {
    lite: { title: "ふたりの話", lines: ["お互いのことを、", "一問ずつ話そう。"] },
    deep: { title: "恋の相談室", lines: ["誰かの恋の悩みに、", "ふたりならどう答える？"] },
    quiz: { title: "ふたりクイズ", lines: ["おとりにご用心。", "本音を３択で当てよう。"] },
  },
  adults: {
    lite: { title: "ふたりの好み", lines: ["性の好みや誘い方を、", "ふたりで話そう。"] },
    deep: { title: "心の奥の話", lines: ["性癖や妄想、嫉妬も。", "話せるところから。"] },
  },
  "self-care": {
    lite: { title: "今日の自分", lines: ["日常を振り返って、", "今の気分を確かめよう。"] },
    deep: { title: "心の奥を探る", lines: ["気持ちや価値観に、", "ゆっくり向き合おう。"] },
  },
};

function illustration(audience, value) {
  const src = new URL(`./art/${audience}-${value}.svg`, import.meta.url);
  return `<img src="${src}" alt="" width="200" height="160">`;
}

export function seriesPreview(audience) {
  const items = Object.entries(games[audience]).map(([value, game]) =>
    `<li>${illustration(audience, value)}<strong>${game.title}</strong>${value === "quiz" ? "<small>Omoi Live 限定</small>" : ""}</li>`);
  return `<ul class="series-preview" aria-label="遊べるゲーム">${items.join("")}</ul>`;
}

export function seriesCover(audience, mode, selected) {
  const game = games[audience][mode.value];
  return `<button type="button" class="choice-card series-cover${selected ? " is-selected" : ""}"
    data-intensity="${mode.value}" aria-pressed="${selected}" title="${mode.description}">
    ${illustration(audience, mode.value)}
    <span class="choice-copy">
      <b>${mode.value === "quiz" ? "Omoi Live 限定" : mode.name}</b>
      <strong>${game.title}</strong>
      <small>${game.lines.join("<br>")}</small>
    </span>
    <span class="choice-mark" aria-hidden="true"></span>
  </button>`;
}
