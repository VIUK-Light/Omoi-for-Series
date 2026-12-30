// Only the campaign link offers measurement. Invite links and reloads never opt in.
const params = new URLSearchParams(location.search);
if (params.get('from') === 'ninja' && !params.has('room') &&
    performance.getEntriesByType('navigation')[0]?.type === 'navigate' &&
    !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
  const root = document.getElementById('take-for-app');
  const ready = new MutationObserver(() => {
    const menu = root.querySelector('#game-prompt');
    if (!menu) return;
    ready.disconnect();
    const notice = document.createElement('aside');
    notice.style.cssText = 'max-width:34rem;margin:12px auto;padding:12px;border:1px solid currentColor;border-radius:16px;font-size:14px;line-height:1.6';
    notice.innerHTML = `
      忍者広告の効果測定と配信改善のため、今回の訪問とゲーム開始を計測してもいいですか？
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
          measure('visit');
          document.addEventListener('couples:first-question', () => measure('started'), { once: true });
        }
      };
    });
  });
  ready.observe(root, { childList: true, subtree: true });
}

function measure(stage) {
  // Never run the advertising script alongside Live form fields or room credentials.
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.sandbox = 'allow-scripts';
  frame.referrerPolicy = 'no-referrer';
  frame.src = '/couples/' + stage + '/';
  document.body.append(frame);
}
