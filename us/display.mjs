import { bellOn } from './clock.mjs?v=1';

// The same preference applies when switching devices/modes within this tab.
const key = 'omoi-for-us:large-text';
export let largeText = false;
try { largeText = sessionStorage.getItem(key) === 'true'; } catch { /* Use the default size. */ }

const menuIcon = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
  <circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>
</svg>`;

export function sessionTools({ round, turn, score, bell }, canFinish = true) {
  const content = `<div class="us-progress" role="group" aria-label="進み具合">
      <p><span>${round}</span><span>${turn}</span></p>
      ${score ? `<p>${score}</p>` : ''}
    </div>
    <div class="us-size-row">
      <span id="us-size-label">表示設定</span>
      <div class="us-text-size" role="group" aria-label="文字サイズ">
        <button type="button" data-action="set-text-size" data-size="standard" aria-pressed="${!largeText}">標準</button>
        <button type="button" data-action="set-text-size" data-size="large" aria-pressed="${largeText}">大きめ</button>
      </div>
    </div>
    ${bell ? `<div class="us-size-row">
      <span>鐘の音</span>
      <div class="us-text-size" role="group" aria-label="鐘の音">
        <button type="button" data-action="set-bell" data-bell="on" aria-pressed="${bellOn}">あり</button>
        <button type="button" data-action="set-bell" data-bell="off" aria-pressed="${!bellOn}">なし</button>
      </div>
    </div>` : ''}
    ${canFinish ? '<button class="us-finish" data-action="finish" aria-haspopup="dialog" type="button">ここで終える</button>' : ''}`;
  const toggle = 'class="us-tools-toggle" aria-label="ゲームメニュー" title="ゲームメニュー"';
  // Older browsers can still expand the same controls without the Popover API.
  return typeof globalThis.HTMLElement?.prototype.showPopover === 'function'
    ? `<button type="button" ${toggle} popovertarget="us-tools">${menuIcon}</button>
       <div id="us-tools" popover="auto">${content}</div>`
    : `<details class="us-tools"><summary ${toggle}>${menuIcon}</summary>
       <div id="us-tools">${content}</div></details>`;
}

export function closeSessionTools(app) {
  const panel = app.querySelector('#us-tools');
  if (panel.hasAttribute('popover')) panel.hidePopover();
  else panel.closest('details').open = false;
  app.querySelector('.us-tools-toggle').focus({ preventScroll: true });
}

export function setTextSize(app, size) {
  largeText = size === 'large';
  try { sessionStorage.setItem(key, String(largeText)); } catch { /* Keep the in-memory value. */ }
  // Leave draft answers and the current card in place.
  app.classList.toggle('us-large-text', largeText);
  for (const button of app.querySelectorAll('[data-action="set-text-size"]')) {
    button.setAttribute('aria-pressed', String(button.dataset.size === size));
  }
  closeSessionTools(app);
}
