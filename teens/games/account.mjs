const glove = `<path fill="#ff6450" d="M9 22Q7 3 25 3q15 0 16 14l-1 13-7 9H15Z"/>
  <path fill="#bf2630" d="M12 29q2-13 8-10t0 14q13 1 20-11l-1 10-6 9H15Z"/>
  <path fill="#ff745a" d="M16 33Q6 30 6 22q0-7 6-5l7 7z"/>
  <rect fill="#f33f34" x="13" y="36" width="23" height="10" rx="2"/>
  <path stroke="#fff3df" stroke-width="5" d="M16 41h17"/>`;

const rounds = {
  last: {
    label: '去年',
    lines: ['俺はまだ試合に出られなかった。兄ちゃんの試合を、家で動画で見た。', '初めての遠征だった。来年は弟と来るんだって、会長に言った。'],
  },
  now: {
    label: '今年',
    lines: ['やっと予選で勝てた。遠征に出せるのは一人分の二万円。俺が行けば、兄ちゃんは行けない。', 'やっと二人とも勝てた。俺が二万円使えば、弟は行けない。'],
  },
  next: {
    label: '来年',
    lines: ['俺は中三。予選はまた一回戦からだ。今度も勝てるとは限らない。', '俺は高校の寮に入る。このジムの選手として出られる大会は、もうない。'],
  },
};

export const game = {
  action: '二人の大会の記録を比べる',
  lead: '兄ちゃんの言う「去年」と、俺が考える「来年」。二人の立場で見てみよう。',
  title: '二人には、あと何回チャンスがある？',
  submit: '二人の話を振り返る',
  resultTitle: '「来年がある」の意味',
  result: '俺には来年も大会がある。でも勝てる保証はない。兄ちゃんは去年出られた。でも今の会長と行けるのは、今年が最後だ。\n二人とも行きたいのに、いつの間にか、どっちが諦めるかばかり話していた。',
  create: () => ({ round: 'now', brother: false, seen: { last: [false, false], now: [true, false], next: [false, false] } }),
  render({ round, brother, seen }) {
    const name = brother ? '透' : '修';
    return `
      <p>「去年」「今年」「来年」で、それぞれ兄弟を交代して、二人の話を聞こう。</p>
      <div class="rounds" role="group" aria-label="大会を選ぶ">
        ${Object.entries(rounds).map(([id, item]) => `
          <button data-move="${id}" aria-pressed="${round === id}">${item.label}<br>${seen[id].filter(Boolean).length} / 2人</button>`).join('')}
      </div>
      <div class="ring" aria-live="polite">
        <strong>${rounds[round].label}の大会</strong>
        <div class="ring-names">
          <div>話す人<b>${name}</b>${brother ? '兄' : '弟'}</div>
          <svg viewBox="0 0 48 48" aria-hidden="true">${glove}</svg>
          <div>聞く人<b>${brother ? '修' : '透'}</b>${brother ? '弟' : '兄'}</div>
        </div>
        <button data-move="swap">${brother ? '弟の修' : '兄の透'}に交代</button>
      </div>
      <div class="corner-voice" aria-live="polite">
        <strong>${name}の気持ち</strong>
        <p>${rounds[round].lines[Number(brother)]}</p>
      </div>`;
  },
  move(state, key) {
    if (key === 'swap') state.brother = !state.brother;
    else if (Object.hasOwn(rounds, key)) state.round = key;
    state.seen[state.round][Number(state.brother)] = true;
  },
  check({ round, seen }) {
    if (seen[round].includes(false)) return '「交代」を押して、もう一人の話も聞こう。';
    const remaining = Object.keys(rounds).find(id => seen[id].includes(false));
    return remaining ? `「${rounds[remaining].label}」に切り替えて、二人の話を聞こう。` : '';
  },
};
