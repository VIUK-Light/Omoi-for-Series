// The same preference applies when switching devices/modes within this tab.
const key = 'omoi-for-us:large-text';
export let largeText = false;
try { largeText = sessionStorage.getItem(key) === 'true'; } catch { /* Use the default size. */ }

export function sessionTools(canFinish) {
  return `<footer class="us-session-tools">
    <div class="us-text-size" role="group" aria-label="文字サイズ">
      <button type="button" data-action="set-text-size" data-size="standard" aria-pressed="${!largeText}">標準</button>
      <button type="button" data-action="set-text-size" data-size="large" aria-pressed="${largeText}">大きめ</button>
    </div>
    ${canFinish ? '<button class="us-text-button" data-action="finish" type="button">ここで終える</button>' : ''}</footer>`;
}

export function setTextSize(app, size) {
  largeText = size === 'large';
  try { sessionStorage.setItem(key, String(largeText)); } catch { /* Keep the in-memory value. */ }
  // Keep focus, draft answers and the card in place.
  app.classList.toggle('us-large-text', largeText);
  for (const button of app.querySelectorAll('.us-text-size button')) {
    button.setAttribute('aria-pressed', String(button.dataset.size === size));
  }
}
