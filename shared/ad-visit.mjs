import { referrerGroup } from './referrer.mjs';

const params = new URLSearchParams(location.search);
export const campaign = (params.get('from') === 'ninja' || (params.get('ninja-uid') && params.get('req_id'))) &&
  !params.has('room') && performance.getEntriesByType('navigation')[0]?.type === 'navigate' &&
  !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';

export function countVisit(landing) {
  if (!campaign || location.origin !== 'https://omoi-for.viuk-light.org') return;
  fetch('https://omoi-ad-referrers.omoi-live.workers.dev/visit', {
    method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error', keepalive:true,
    body: landing + ':' + referrerGroup(document.referrer)
  }).catch(() => {}); // Never interrupt play or retry a possibly counted visit.
}

if (campaign && document.querySelector('#series .hub-intro')) {
  const notice = document.createElement('aside');
  notice.style.cssText = 'width:var(--page-width);max-width:34rem;margin:12px auto;font-size:14px;line-height:1.6;padding:12px;margin-bottom:12px;border:1px solid currentColor;border-radius:16px';
  notice.innerHTML = `広告の効果を調べるため、参照元のドメインを集計してもいいですか？ 断っても遊べます。
    <a href="terms.html#providers" target="_blank" rel="noopener">詳細</a>
    <div style="display:flex;gap:10px;margin-top:8px;justify-content:center">
      <button type="button">計測しない</button><button type="button">同意する</button>
    </div>`;
  document.querySelector('#series').before(notice);
  notice.querySelectorAll('button').forEach((button,i) => {
    button.style.cssText = 'font:inherit;color:inherit;background:transparent;border:1px solid currentColor;border-radius:20px;min-height:44px;padding:0 14px;cursor:pointer';
    button.onclick = () => { notice.remove(); if (i === 1) countVisit('series'); };
  });
}
