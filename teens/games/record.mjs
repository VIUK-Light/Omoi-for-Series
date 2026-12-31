const moments = [
  {
    when: '2月15日　部活帰り', place: '僕が圭に見せたとき',
    stoppedPlace: '画面を見せる前',
    action: '僕が圭に見せた',
    memory: '「おまえにだけ見せてやるよ」\n僕はスマホの画面を圭に向けた。',
    instead: '僕はスマホをポケットに戻した。圭は動画を見ていない。',
  },
  {
    when: '2月15日　その場で', place: '僕が圭に送ったとき',
    stoppedPlace: '圭に送る前',
    action: '僕が圭に送った',
    memory: '「それ、俺にも送ってよ」\n「絶対、誰にも見せんなよ」\n僕は動画を送った。',
    instead: '「送れないよ」と断った。圭のスマホに動画は残らない。でも、僕の画面で見た。',
    hint: '動画は送らなかった。春が「誰にも見せないで」と言った約束は守れた？',
  },
  {
    when: '2月15日', place: '圭が友達に送ったとき',
    stoppedPlace: '圭が友達に送る前',
    action: '圭が友達に送った',
    memory: '「おまえにだけ見せてやるよ」\n圭は小学校のときの友達に、僕と同じことを言って動画を送った。',
    instead: '圭は転送しなかった。小学校のときの友達には届かない。圭のスマホには動画がある。',
    hint: '圭が転送しなくても、もう二人だけで見る約束は破られている。僕がしたことを見てみよう。',
  },
];

export const game = {
  action: '動画が広がる前に戻る',
  lead: '春との約束を、僕はいつ破った？',
  title: 'どこで止まればよかった？',
  submit: 'この場面で確かめる',
  resultTitle: '「ほんとに誰にも見せないよね？」',
  result: '十四日の夜、七時四十七分。帰りの電車から春が送ってきたメッセージだ。\n「うん。二人だけの約束」\nそう返した僕が、次の日には圭に「絶対、誰にも見せんなよ」って、同じ約束をさせてた。',
  create: () => ({ index: moments.length - 1, stopped: false }),
  render({ index, stopped }) {
    const item = moments[index];
    const place = stopped ? item.stoppedPlace : item.place;
    const completed = stopped ? index : moments.length;
    return `
      <p class="receipt-guide">「前へ」で時間を戻そう。どこで止まれば「二人だけで見る」という約束を守れる？</p>
      <div class="tabletop">
        <div class="receipt" aria-live="polite">
          <div class="slip-head">${stopped ? 'ここで止めていたら' : '実際にどこまで広がった？'}</div>
          ${moments.map(({ action }, i) =>
            `<div class="slip-line">${action}<strong>${i < completed ? 'はい' : 'いいえ'}</strong></div>`).join('')}
        </div>
      </div>
      <div class="shuttle">
        <button data-move="earlier" ${index === 0 ? 'disabled' : ''}>‹ 前へ</button>
        <div aria-live="polite">${item.when}<strong>${place}</strong></div>
        <button data-move="later" ${index === moments.length - 1 ? 'disabled' : ''}>次へ ›</button>
      </div>
      <p class="memory" aria-live="polite">${stopped ? item.instead : item.memory}</p>
      <button data-move="stop" aria-pressed="${stopped}">${stopped ? '実際に起きたことに戻す' : 'ここから先の行動を止めてみる'}</button>`;
  },
  move(state, key) {
    if (key === 'stop') {
      state.stopped = !state.stopped;
    } else if (key === 'earlier' || key === 'later') {
      const index = state.index + (key === 'earlier' ? -1 : 1);
      if (!moments[index]) return;
      state.index = index;
      state.stopped = false;
    }
  },
  check({ index, stopped }) {
    if (!stopped) return '「ここから先の行動を止めてみる」を押して、何が変わるか見てみよう。';
    return moments[index].hint ?? '';
  },
};
