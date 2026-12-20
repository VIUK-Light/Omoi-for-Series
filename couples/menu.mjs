const games = {
  lite: { title: "ふたりの話", art: "cups" },
  deep: { title: "恋の相談室", art: "letter" },
  quiz: { title: "ふたりクイズ", art: "cards" },
};

export function couplesPage(screen, content, { heading, action = "back-to-mode", label = "戻る" } = {}) {
  const control = action
    ? `<button class="text-button" type="button" data-action="${action}">${label}</button>`
    : '<a class="text-button text-link" href="howto.html" data-series-guide aria-haspopup="dialog">使い方</a>';
  return `<div class="site-shell couples-menu">
    <header class="site-header">
      <a class="wordmark" href="../" aria-label="Omoi for Couples シリーズ一覧"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Couples</span></a>
      ${control}
    </header>
    <main class="couples-${screen}">
      ${heading ? `<div class="couples-heading">${heading}</div>` : ""}
      ${content}
    </main>
  </div>`;
}

function illustration(art) {
  return `<img class="couples-art" src="../shared/art/couples-${art}.webp" alt="">`;
}

export function gameHeading(value, { waiting = false } = {}) {
  const game = games[value] ?? games.lite;
  return `${illustration(waiting ? "waiting" : game.art)}<h1 tabindex="-1">${game.title}</h1>`;
}

export function gameMenu(current) {
  const rows = Object.entries(games).map(([value, game]) => {
    const attrs = current
      ? `data-online-intensity="${value}" aria-pressed="${current === value}"`
      : `data-action="choose-game" data-game="${value}"`;
    return `<button class="couples-row" type="button" ${attrs}>
      ${illustration(game.art)}
      <span><strong>${game.title}</strong></span>
    </button>`;
  });
  return couplesPage("games", `
    <h1 tabindex="-1">${current ? "ゲームを変更" : "ふたりで、何を話す？"}</h1>
    <div class="couples-list">${rows.join("")}</div>
    ${current ? "" : `<div class="couples-menu-links">
      <button class="couples-link" type="button" data-action="live-join">招待コードで合流</button>
      <a class="couples-link" href="../">シリーズ選択へ戻る</a>
    </div>`}
  `, { action: current ? "online-back" : null });
}

export function deviceMenu(value) {
  return couplesPage("devices", `
    <p id="device-prompt">どの端末で遊ぶ？</p>
    <div class="couples-list" role="group" aria-labelledby="device-prompt">
      <button class="couples-row" type="button" data-action="choose-live">
        <span><strong>Omoi Live</strong><small>それぞれの端末で遊ぶ</small></span>
      </button>
      <button class="couples-row" type="button" data-action="choose-offline">
        <span><strong>この端末</strong><small>1台をふたりで使う</small></span>
      </button>
    </div>
  `, { heading: gameHeading(value), action: "back-to-games" });
}
