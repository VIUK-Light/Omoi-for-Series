// Only the campaign link offers measurement. Invite links and reloads never opt in.
const params = new URLSearchParams(location.search);
const privacyAllowsMeasurement = () => !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
if (params.get('from') === 'ninja' && !params.has('room') &&
    performance.getEntriesByType('navigation')[0]?.type === 'navigate' &&
    privacyAllowsMeasurement()) {
  const root = document.getElementById('take-for-app');
  let consent = false;
  const notice = document.createElement('aside');
  notice.setAttribute('aria-label', '広告の効果測定');
  notice.style.cssText = 'max-width:34rem;margin:12px auto;padding:12px;border:1px solid currentColor;border-radius:16px;font-size:14px;line-height:1.6';
  notice.innerHTML = `
      忍者広告の効果測定と配信改善のため、今回のゲーム開始を計測してもいいですか？
      回答や名前は送りません。断っても遊べます。
      <a href="../terms.html#providers" target="_blank" rel="noopener">詳細</a>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:8px">
        <button type="button" class="secondary-button">計測しない</button>
        <button type="button" class="secondary-button">同意する</button>
      </div>`;
  function offer() {
    const menu = root.querySelector('#game-prompt');
    // Return to the initial game chooser, not the game picker inside a Live room.
    // Re-rendering the chooser must not silently discard an undecided choice.
    if (!notice.isConnected && menu?.closest('main')?.querySelector('[data-action="choose-game"]')) {
      menu.after(notice);
    }
  }
  const ready = new MutationObserver(offer);
  function stopOffering() {
    ready.disconnect();
    notice.remove();
  }
  notice.querySelectorAll('button').forEach((button, index) => {
    button.onclick = () => {
      consent = index === 1;
      stopOffering();
      root.querySelector('#game-prompt')?.focus({ preventScroll: true });
    };
  });
  // Resolve the opportunity at the first real question even if no choice was made.
  // A later replay cannot turn an earlier unmeasured start into a conversion.
  document.addEventListener('couples:first-question', () => {
    stopOffering();
    if (consent && privacyAllowsMeasurement()) measureStart();
  }, { once: true });
  ready.observe(root, { childList: true, subtree: true });
  offer();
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
