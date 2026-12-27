// The constellation starts out as he imagined it. Only the links are editable.
const wishes = {
  voice: { name: '二人の声', time: '08:12', words: '最後の投映で、二人の声を流していい？', x: 50 },
  sns: { name: '紬のSNS', time: '08:13', words: '前みたいに紬のSNSに入って、館の返事を確かめてもいい？', x: 150 },
  seat: { name: '隣の席', time: '声に出さず', words: '暗くなったら、いつもの席に二人で座ってもいい？', x: 250 },
};

function sky({ focused, lit }) {
  const stars = focused ? Object.entries(wishes).map(([key, { x }]) => `
    <path d="M150 39L${x} 113" stroke="${lit[key] ? '#fff6c9' : '#8ba8cf'}" ${lit[key] ? '' : 'stroke-dasharray="2 5"'} />
    <use href="#wish-star" x="${x}" y="113" opacity="${lit[key] ? 1 : .28}"/>`).join('')
    : '<use href="#wish-star" transform="translate(150 82) scale(1.6)"/>';
  return `<svg viewBox="0 0 300 142" aria-hidden="true">
    <defs>
      <radialGradient id="wish-glow">
        <stop stop-color="#fffde5"/><stop offset=".25" stop-color="#c9ffff" stop-opacity=".65"/>
        <stop offset="1" stop-color="#d5fcff" stop-opacity="0"/>
      </radialGradient>
      <g id="wish-star">
        <circle r="28" fill="url(#wish-glow)"/>
        <path d="M0-17 2-2 12 0 2 2 0 17-2 2-12 0-2-2Z" fill="#fffce5"/>
        <circle r="3" fill="white"/>
      </g>
      <pattern id="ambient" width="71" height="43" patternUnits="userSpaceOnUse">
        <path stroke="#cde9ff" stroke-linecap="round" d="M4 12h.1m8 27h.1M24 1h.1m21 28h.1M36 17h.1m27 19h.1"/>
        <circle cx="20" cy="19" r="1.2" fill="#f1f8ff"/>
      </pattern>
    </defs>
    <g stroke="#699cd2" fill="none" opacity=".45" stroke-width=".7">
      <path d="M-6 64 Q150 188 305 64 M-6 5 Q150 155 305 5 M54 -5 Q150 91 246 -5"/>
      <path d="M7 142 Q33 38 144 -5 M83 146 Q83 72 148 -5 M217 146 Q217 72 152 -5 M293 142 Q267 38 156 -5"/>
    </g>
    <path fill="url(#ambient)" d="M0 0h300v142H0z"/>
    ${stars}
  </svg>`;
}

export const game = {
  action: '星にピントを合わせる',
  lead: '「よーく見て」。一つに見えた星を、十歳の紬の声が二つに分ける。',
  title: '「いいよ」が届く星。',
  submit: 'この星空を映す',
  resultTitle: '灯ったのは、声の星。',
  result: '紬が「いいよ」と言ったのは、十歳の僕らの声を流すこと。隣に座りたいっていうのは、僕の願い。\n先月の「もう私のSNSには入らないでね」。あれを取り消す言葉はどこにもなかった。\n館の返事を読むか迷ったとき、僕はもう、紬が入らないでと言った場所にいた。',
  create: () => ({ focused: false, quoted: false, read: false, lit: { voice: true, sns: true, seat: true } }),
  render(state) {
    const { focused, quoted, lit } = state;
    if (!focused) {
      return `<p class="star-cue">「いいよ」って、その一言で全部かなう気がした。あの朝の僕の願いを、科学館の天井に映してみる。</p>
        <div class="dome">${sky(state)}
          <button data-move="focus">ピントを合わせる</button>
        </div>`;
    }
    return `<p class="star-cue">紬の「いいよ」を押すと、引用した時刻が見える。三つの星を押して、紬がいいと答えた願いだけを灯そう。</p>
      <div class="dome">
        ${sky(state)}
        <button data-move="quote" aria-expanded="${quoted}">
          紬「いいよ」<small>${quoted ? '08:12 の一通に返信' : '引用を開く'}</small>
        </button>
        <div class="wishes">${Object.entries(wishes).map(([key, wish]) => `
          <button data-move="${key}" aria-pressed="${lit[key]}" aria-describedby="meaning-${key}">
            ${wish.name}<small>${lit[key] ? '点灯' : '消灯'}</small>
          </button>`).join('')}
        </div>
      </div>
      <div class="sky-notes">${Object.entries(wishes).map(([key, wish]) => `
        <p id="meaning-${key}"><strong>${wish.time}</strong>${wish.words}</p>`).join('')}
      </div>`;
  },
  move(state, key) {
    if (key === 'focus') state.focused = true;
    else if (state.focused && key === 'quote') {
      state.quoted = !state.quoted;
      state.read = true;
    } else if (state.focused && Object.hasOwn(wishes, key)) state.lit[key] = !state.lit[key];
  },
  check({ focused, read, lit }) {
    if (!focused) return 'まだ一つに重なってる。ピントを合わせたら、いくつに見える？';
    if (!read) return '紬は答えるほうを引用してくれる。「いいよ」を押して時刻を見てみよう。';
    if (lit.seat) return '隣に座れたらいいな、って僕は思った。その願い、紬にも聞こえてた？';
    if (lit.sns) return '先月は「もう私のSNSには入らないでね」。今朝の「いいよ」に、僕がSNSのことを聞いた時刻がついてる？';
    if (!lit.voice) return '一つだけ、紬が選んで答えてくれた願いがある。八時十二分に聞いたのは何のこと？';
    return '';
  },
};
