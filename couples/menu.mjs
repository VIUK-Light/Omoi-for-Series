import { seriesReturn } from "../shared/series-menu.mjs?v=terms-1";
import { topicFilterButton } from "./topic-filter.mjs?v=series-6";

const games = {
  lite: { title: "ふたりの話", art: "cups" },
  deep: { title: "恋の相談室", art: "letter" },
  quiz: { title: "ふたりクイズ", art: "cards" },
};

export function couplesWordmark({ live = false } = {}) {
  const suffix = live ? ' <span class="brand-live">Live</span>' : "";
  return `<a class="wordmark" href="../" aria-label="Omoi for Couples${live ? " Live" : ""} シリーズ一覧"><span class="brand-prefix">Omoi for</span> <span class="brand-target">Couples</span>${suffix}</a>`;
}

export function couplesPage(screen, content, { heading, action = "back-to-mode", label = "戻る", live = false } = {}) {
  const control = action
    ? `<button class="text-button" type="button" data-action="${action}">${label}</button>`
    : '<a class="text-button text-link" href="howto.html" data-series-guide aria-haspopup="dialog">使い方</a>';
  return `<div class="site-shell couples-menu">
    <header class="site-header">
      ${couplesWordmark({ live })}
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
  function gameButton(value) {
    const game = games[value];
    const attrs = current
      ? `data-online-intensity="${value}" aria-pressed="${current === value}"`
      : `data-action="choose-game" data-game="${value}"`;
    return `<button class="couples-row" type="button" ${attrs}>
      ${illustration(game.art)}
      <span>
        <strong>${game.title}</strong>
        ${value === "quiz" && !current ? '<span class="couples-live-only">Live 限定</span>' : ""}
      </span>
    </button>`;
  }
  return couplesPage("games", `
    <h1 id="game-prompt" tabindex="-1">${current ? "選び直す" : "今日はどれにする？"}</h1>
    <div class="couples-list" role="group" aria-labelledby="game-prompt">
      <div role="group" aria-labelledby="talk-prompt">
        <h2 id="talk-prompt">質問や相談に答える</h2>
        <div class="couples-options">
          ${gameButton("lite")}
          ${gameButton("deep")}
        </div>
      </div>
      <div role="group" aria-labelledby="quiz-prompt">
        <h2 id="quiz-prompt">3択で本音を当てる</h2>
        <div class="couples-options">${gameButton("quiz")}</div>
      </div>
    </div>
    ${current ? "" : `
      <button class="couples-join" type="button" data-action="live-join">招待コードで合流</button>
      ${seriesReturn}
    `}
  `, { action: current ? "online-back" : null, live: Boolean(current) });
}

export function deviceMenu(value) {
  return couplesPage("devices", `
    ${value === "deep" ? topicFilterButton() : ""}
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
