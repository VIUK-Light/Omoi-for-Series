const points = {
  self: { label: '私', x: 150, y: 148 },
  florist: { label: '花屋さん', x: 58, y: 148 },
  mika: { label: '実花', x: 243, y: 32 },
  umbrella: { label: '黄色い傘', x: 146, y: 82 },
};
const speech = [
  ['self', 'すず', '金曜もお姉ちゃんがいいな'],
  ['florist', 'すず', 'だって、帰りに二人で歌えるもん'],
  ['mika', 'すず', '今日は私が低いほうね'],
];

function crossing(state, ready) {
  const from = points[state.reply];
  return `<div class="crossing" role="group" aria-label="${ready ? 'すずが話していた場所' : '思い出す場所'}">
    <svg viewBox="0 0 300 180" aria-hidden="true">
      <defs>
        <pattern id="shower" width="29" height="38" patternUnits="userSpaceOnUse">
          <path stroke="#d2f2ff" stroke-width="1.2" d="m4 0-3 8m24 5-5 13m-9 0-2 6"/>
        </pattern>
      </defs>
      <rect width="300" height="180" fill="#7394a9"/>
      <rect y="40" width="300" height="100" fill="#355572" stroke="#a2c0c9" stroke-width="4"/>
      <path stroke="#c9dfe3" stroke-width="74" stroke-dasharray="8 7" d="M146 49v83" opacity=".78"/>
      <path stroke="#f4dfb6" stroke-dasharray="20 9" stroke-width="2" d="M0 90h90m120 0h90"/>
      <g fill="none" stroke="#e2f4fa" opacity=".75">
        <ellipse cx="30" cy="69" rx="15" ry="3"/><ellipse cx="30" cy="69" rx="6" ry="1"/>
        <ellipse cx="246" cy="111" rx="21" ry="3"/><ellipse cx="139" cy="156" rx="18" ry="3"/>
      </g>
      <path d="M0 0h300v180H0Z" fill="url(#shower)" opacity=".6"/>
      ${from ? `<path d="M${from.x} ${from.y} L150 82" stroke="#163046" stroke-width="7"/>
        <path d="M${from.x} ${from.y} L150 82" stroke="#ffdc75" stroke-dasharray="7 3" stroke-width="4"/>` : ''}
    </svg>
    <span style="left:18%;top:45%">横断歩道</span>
    ${Object.entries(points).map(([key, point]) => {
      const visited = state[key] === true;
      return `<button data-move="${key}" style="left:${point.x / 3}%;top:${point.y / 1.8}%"
        ${ready ? `aria-pressed="${state.reply === key}"` : key === 'umbrella' ? 'disabled' : ''}
        >${!ready && visited ? '<span aria-label="思い出した">✓ </span>' : ''}${point.label}</button>`;
    }).join('')}
  </div>`;
}

export const game = {
  action: '雨の中の会話を地図でたどる',
  lead: 'すずが「お姉ちゃんがいい」と言った後、何て言ってたんだろう。',
  title: '雨で聞こえなかった続き',
  submit: '聞こえた言葉を確かめる',
  resultTitle: '妹が楽しみにしていたのは、一緒に歌う時間。',
  result: 'すずは「帰りに二人で歌えるもん」と言っていた。\nお迎えは必ず私が行かなきゃ、と思っていた。でも、歌う時間なら帰り道のほかにも作れるかもしれない。すずに聞いてみたい。',
  create() {
    return { self: true, florist: false, mika: false, reply: null, rain: 0 };
  },
  render(state) {
    const ready = state.florist && state.mika;
    return `
      <p>夕食のあと、雨の帰り道を思い返した。妹のすずが何か言っていたのに、私は最初の一言しか聞き取れなかった。</p>
      <p class="rain-guide">${ready ? '横断歩道を渡っていたすずの目印を、地図で選ぼう。' : '地図の「花屋さん」と「実花」を押して、二人に言われたことを思い出そう。'}</p>
      ${crossing(state, ready)}
      <div aria-live="polite" class="rain-talk">
        ${state.florist ? '<p><b>花屋さん</b>「すずちゃん、『帰りに二人で歌えるもん』って。楽しみなんだね」</p>' : ''}
        ${state.mika ? '<p><b>実花</b>「すずちゃん、黄色い傘を上げて『今日は私が低いほうね』だって。何の話？」</p>' : ''}
        ${ready ? `<p>すずの場所　<b>${points[state.reply]?.label ?? '地図で選んでね'}</b></p>` : ''}
      </div>
      ${ready ? '<p class="rain-guide">私が自分で聞き取れたのはどこまで？　最後に聞こえた一言を選ぼう。</p>' : ''}
      <div class="rain-lines">
        ${speech.map(([key, speaker, words], i) => `
          <button data-move="rain${i + 1}" ${ready ? `aria-pressed="${state.rain === i + 1}"` : 'disabled'}
            class="${state.rain && state.rain <= i ? 'in-rain' : ''}">
            <small>${speaker}</small>
            <span>${state[key] ? words : '雨音で聞こえない'}</span>
            ${state.rain === i + 1 ? '<b>私に聞こえたのはここまで</b>' : ''}
          </button>`).join('')}
      </div>`;
  },
  move(state, key) {
    if (!state.florist || !state.mika) {
      if (key === 'florist' || key === 'mika') state[key] = true;
      if (key === 'self') return '私は自転車を押していて、すずより少し後ろを歩いていた。';
      return;
    }
    if (Object.hasOwn(points, key)) state.reply = key;
    else if (/^rain[123]$/.test(key)) state.rain = Number(key.at(-1));
  },
  check(state) {
    if (!state.florist) return '地図の「花屋さん」を押して、言われたことを思い出そう。';
    if (!state.mika) return '向かいのバス停にいた実花の言葉も思い出そう。';
    if (state.reply !== 'umbrella') return 'すずの傘は何色だった？　地図の上で選ぼう。';
    if (!state.rain) return '自分で聞いた最後の一言を、地図の下から選ぼう。';
    if (state.rain !== 1) return '私は「金曜もお姉ちゃんがいいな」の続きは聞き取れなかった。';
    return '';
  },
};
