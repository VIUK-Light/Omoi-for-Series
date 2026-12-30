import { campaign, countVisit } from '../shared/ad-visit.mjs';

if (campaign) {
  const root = document.getElementById('take-for-app');
  const showNotice = () => {
    const menu = root.querySelector('#game-prompt');
    if (!menu) return;
    ready.disconnect();
    const notice = document.createElement('aside');
    notice.style.cssText = 'max-width:34rem;margin:12px auto;padding:12px;border:1px solid currentColor;border-radius:16px;font-size:14px;line-height:1.6';
    notice.innerHTML = `
      忍者広告の効果測定と配信改善のため、参照元のドメインと今回のゲーム開始を計測してもいいですか？
      回答や名前は送りません。断っても遊べます。
      <a href="../terms.html#providers" target="_blank" rel="noopener">詳細</a>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:8px">
        <button type="button" class="secondary-button">計測しない</button>
        <button type="button" class="secondary-button">同意する</button>
      </div>`;
    menu.after(notice);
    notice.querySelectorAll('button').forEach((button, index) => {
      button.onclick = () => {
        notice.remove();
        menu.focus({ preventScroll: true });
        if (index === 1) {
          countVisit('couples');
          document.addEventListener('couples:first-question', measureStart, { once: true });
        }
      };
    });
  };
  const ready = new MutationObserver(showNotice);
  ready.observe(root, { childList: true, subtree: true });
  showNotice();
}

function measureStart() {
  // Never run the advertising script alongside Live form fields or room credentials.
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.sandbox = 'allow-scripts';
  frame.referrerPolicy = 'no-referrer';
  frame.src = '/couples/started/';
  document.body.append(frame);
}
