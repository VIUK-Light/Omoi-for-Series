const points = {
  self: { label: '私', x: 75, y: 110 },
  florist: { label: '花屋さん', x: 53, y: 32 },
  mika: { label: '実花', x: 242, y: 146 },
  umbrella: { label: '黄色い傘', x: 243, y: 32 },
};
const speech = [
  ['self', '女の人', '大丈夫、先に行って'],
  ['florist', '女の人', 'いつものとこ、一人で行ける？'],
  ['mika', '返事', 'うん、一人で行ける！'],
];

function crossing(state, ready) {
  const from = points[state.reply];
  return `<div class="crossing" role="group" aria-label="${ready ? '返事がした場所の予想' : '話を聞く場所'}">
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
    <span style="left:50%;top:45%">女の人</span>
    ${Object.entries(points).map(([key, point]) => {
      const visited = state[key] === true;
      return `<button data-move="${key}" style="left:${point.x / 3}%;top:${point.y / 1.8}%"
        ${ready ? `aria-pressed="${state.reply === key}"` : key === 'umbrella' ? 'disabled' : ''}
        >${!ready && visited ? '<span aria-label="聞いた">✓ </span>' : ''}${point.label}</button>`;
    }).join('')}
  </div>`;
}

export const game = {
  action: '横断歩道に、声を重ねる',
  lead: 'あのとき、私のすぐ後ろに実花がいた。同じところで、雨の音が大きくなったんだろうか。',
  title: '雨が戻ったのは、どこから？',
  submit: '警察官に話す前に、確かめる',
  resultTitle: '「私に」は、私が足した。',
  result: '「一人で行ける？」「うん、一人で行ける！」\n私は返事をしてない。あの人は、黄色い傘の子に話しかけたのかもしれない。\n行っていいと言われたかった。今なら、まだ妹の出番に間に合うから。\n私が聞いたのは「大丈夫、先に行って」まで。転んだあと、あの人がずっと手首を押さえてたことは、私が見た。\nたとえ私に言ってくれたんだとしても、「痛くない」とはひと言も言ってない。',
  create() {
    return { self: true, florist: false, mika: false, reply: null, rain: 0 };
  },
  render(state) {
    const ready = state.florist && state.mika;
    return `
      <p>救護と通報を終えたあと、軒下で思い出した横断歩道。</p>
      <p class="rain-guide">${ready ? '返事が聞こえたのはどの辺り？　地図に印をつけよう。' : '花屋さんと実花を地図で押して、二人の話を重ねよう。'}</p>
      ${crossing(state, ready)}
      <div aria-live="polite" class="rain-talk">
        ${state.florist ? '<p><b>花屋さん</b>「あの人、先に行って、のあと、もうひと言あったよ」</p>' : ''}
        ${state.mika ? '<p><b>実花</b>「あの人が手を振ったら、向こうから返事がしたの。そのままホールに走ってった子だよ」</p>' : ''}
        ${ready ? `<p>返事の場所　<b>${points[state.reply]?.label ?? '地図で選んでね'}</b></p>` : ''}
      </div>
      ${ready ? '<p class="rain-guide">私の耳に届いた最後のひと言を押して、雨の境目を引こう。</p>' : ''}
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
      if (key === 'self') return '私がしゃがんだのは、あの人のすぐそば。雨が戻って、続きはかき消された。';
      return;
    }
    if (Object.hasOwn(points, key)) state.reply = key;
    else if (/^rain[123]$/.test(key)) state.rain = Number(key.at(-1));
  },
  check(state) {
    if (!state.florist) return '車に合図してくれた花屋さん。私が聞き逃した続きは聞こえたかな。';
    if (!state.mika) return '私の後ろから、実花にも横断歩道の向こうが見えていた。';
    if (!state.reply) return '「うん、一人で行ける！」。返事の出どころを地図で押そう。';
    if (state.reply !== 'umbrella') return '実花が聞いたのは、横断歩道の向こうからの返事だった。';
    if (!state.rain) return '自分で聞いたところまでを、下の言葉に印をつけて残そう。';
    if (state.rain !== 1) return '今なら続きを知ってる。軒下で二人の話を聞く前は、どこまで言えた？';
    return '';
  },
};
