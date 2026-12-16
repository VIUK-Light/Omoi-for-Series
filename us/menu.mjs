// Only fixed menu copy and the matching line drawings are rendered here.
const games = [
  {
    action: 'choose-sync',
    title: 'かぶらず選べ！',
    description: ['せーので番号を出そう。', '全員ちがえば1点！'],
    art: `<g transform="rotate(-14 17 23)"><rect x="6" y="9" width="22" height="29" rx="4" fill="var(--us-soft)"/><path d="M12 16l2-2v7"/></g>
      <g transform="rotate(12 30 28)"><rect x="18" y="13" width="23" height="30" rx="4" fill="var(--paper)"/><path d="M26 25a3.5 3.5 0 1 1 6 2.5L26 33h7"/></g>
      <path d="M30 7l1-4m5 6 4-4"/>`,
  },
  {
    action: 'choose-shop',
    title: 'もしも会議',
    description: ['秘密の希望を叶えて、', '全員の賛成を集めよう。'],
    art: `<path d="M19 34c0-5-7-6-7-15a12 12 0 1 1 24 0c0 9-7 10-7 15Z" fill="var(--us-soft)"/>
      <path d="M24 34V23l-4-4m4 4 4-4m-9 19h10m-7 4h4M5 20H2m5-9L4 9m37 2 3-2m-1 11h3"/>`,
  },
  {
    action: 'choose-offline',
    title: 'なんて答える？',
    description: ['あの人の答えを2択で予想。', '半分より多く当てたら勝ち！'],
    art: `<path d="M28 17h8a8 8 0 0 1 8 8v4a8 8 0 0 1-7 8v6l-8-6h-5a8 8 0 0 1-8-8Z" fill="var(--us-soft)"/>
      <path d="M13 6h11a9 9 0 0 1 9 9v6a9 9 0 0 1-9 9h-6l-8 6v-6a9 9 0 0 1-6-9v-6a9 9 0 0 1 9-9Z" fill="var(--paper)"/>
      <path d="M15 15a3.6 3.6 0 1 1 6 2.7c-1.3 1-2.5 1.3-2.5 3m0 3.3v.2"/>`,
  },
];

function choice({ action, title, description, art }) {
  return `<button class="choice-card mode-card us-game-link" type="button" data-action="${action}">
    <svg class="us-game-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${art}</svg>
    <span class="choice-copy"><strong>${title}</strong><small>${description.map(phrase => `<span>${phrase}</span>`).join('')}</small></span>
    <span class="mode-card-arrow" aria-hidden="true">→</span>
  </button>`;
}

export function gameMenu() {
  return `<h1 class="us-hero-title us-menu-title" tabindex="-1">このメンバーだと、<br><span>こうなるんだ。</span></h1>
    <p id="us-shared-device" class="us-intro">スマホ1台で、2〜6人。</p>
    <div class="choice-list us-game-list" role="group" aria-labelledby="us-shared-device">${games.map(choice).join('')}</div>
    <div class="us-live-entry">${choice({
      action: 'choose-live', title: 'Omoi Live', description: ['それぞれの端末から、', '一緒に遊ぶ。'],
      art: '<circle cx="24" cy="24" r="4" fill="currentColor"/><path d="M16 15a12 12 0 0 0 0 18m16-18a12 12 0 0 1 0 18M11 10a19 19 0 0 0 0 28m26-28a19 19 0 0 1 0 28"/>',
    })}</div>`;
}
