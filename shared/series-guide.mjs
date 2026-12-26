import { termsLink } from "./series-menu.mjs?v=terms-1";

// Keep the current card, form controls and any private drafts in the page.
// The standalone guide is also the source for the in-app guide.
export function installSeriesGuide(app) {
  const dialog = document.createElement("dialog");
  dialog.className = "series-guide";
  dialog.setAttribute("aria-labelledby", "series-guide-title");
  dialog.setAttribute("closedby", "any");
  dialog.innerHTML = `<form method="dialog" class="series-guide-header">
    <h1 id="series-guide-title">使い方</h1>
    <span class="header-actions">${termsLink}<button type="submit" class="text-button" autofocus>戻る</button></span>
  </form>
  <article class="howto-content" tabindex="0"></article>`;
  const content = dialog.querySelector("article");
  let opener;
  let returning = false;

  async function loadGuide() {
    content.innerHTML = '<p role="status">読み込んでいます…</p>';
    try {
      const response = await fetch("howto.html", { cache: "no-cache" });
      if (!response.ok) throw new Error();
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const guide = page.querySelector(".howto-content");
      if (!guide?.querySelector(".howto-steps")) throw new Error();
      // The dialog has its own heading and return control. The page's start
      // link would navigate away and lose the session.
      guide.querySelectorAll("h1, .howto-start").forEach(node => node.remove());
      content.replaceChildren(...guide.children);
    } catch {
      content.innerHTML = `<p role="alert">使い方を読み込めませんでした。</p>
        <button class="secondary-button" type="button">もう一度読み込む</button>`;
      content.querySelector("button").addEventListener("click", loadGuide);
    }
  }

  function open(link) {
    if (dialog.open) return;
    opener = link;
    document.body.append(dialog);
    dialog.showModal();
    content.scrollTop = 0;
    if (!content.childElementCount) loadGuide();
  }

  app.addEventListener("click", event => {
    const link = event.target.closest("a[data-series-guide]");
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Browser Back should close the guide, just like the visible return button.
    try {
      if (!history.state?.seriesGuide) history.pushState({ ...history.state, seriesGuide: true }, "");
    } catch { /* Keep the guide usable if history changes are blocked. */ }
    open(link);
  });

  // Keep the guide open until Back has actually completed. A history.back()
  // queued after close could otherwise interrupt an immediate reload.
  function requestReturn(event) {
    event.preventDefault();
    if (returning) return;
    if (!history.state?.seriesGuide) return dialog.close();
    returning = true;
    history.back();
  }
  dialog.addEventListener("submit", requestReturn);
  dialog.addEventListener("cancel", requestReturn);
  window.addEventListener("popstate", event => {
    returning = false;
    const link = app.querySelector("a[data-series-guide]");
    if (event.state?.seriesGuide && link) open(link);
    else dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    dialog.remove();
    opener?.focus({ preventScroll: true });
  });
  return () => {
    const link = app.querySelector("a[data-series-guide]");
    if (history.state?.seriesGuide && link) open(link);
  };
}
