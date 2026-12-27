// The ring is a thought experiment. Both objects stay with Shu in the story.
const glove = `<path fill="#ff6450" d="M9 22Q7 3 25 3q15 0 16 14l-1 13-7 9H15Z"/>
  <path fill="#bf2630" d="M12 29q2-13 8-10t0 14q13 1 20-11l-1 10-6 9H15Z"/>
  <path fill="#ff745a" d="M16 33Q6 30 6 22q0-7 6-5l7 7z"/>
  <rect fill="#f33f34" x="13" y="36" width="23" height="10" rx="2"/>
  <path stroke="#fff3df" stroke-width="5" d="M16 41h17"/>`;
const card = `<rect fill="#f3ca74" x="1" y="9" width="46" height="30" rx="4"/>
  <path stroke="#744741" stroke-width="6" d="M1 19h46"/>
  <path stroke="#fff6e7" stroke-width="4" d="M6 30h16"/>`;

export const game = {
  action: '頭の中で、兄弟を入れ替える',
  lead: '母さんは、紹介動画のどこで俺たちが入れ替わったって分かったんだろう。',
  title: '赤コーナー、どっちの名前？',
  submit: 'ここでタイムをかける',
  resultTitle: '残高がゼロでも、残るもの。',
  result: '動画を見た人が俺たちを間違えたら、二人で笑えた。今夜、兄ちゃんが俺だと思わせようとしてる相手は、銀行だ。\n「弟にはもう言った？」\n先輩の言葉を、もう一度読んだ。\n「おまえの金には一円も手ぇつけない」\nそっか。口座に一円もなくても、貸してほしいものがあったんだ。俺の名前だ。\n財布の中に、まだカードがある。',
  create() {
    return { scene: 'gloves', gloves: false, card: false, sawSwitch: false };
  },
  render(state) {
    const bank = state.scene === 'card';
    const viewers = state.scene === 'viewers';
    const brother = bank ? state.card : state.gloves;
    const name = brother ? '透' : '修';
    const observation = {
      gloves: brother
        ? '「右からはめたでしょ。そこからは透」<br>母さん、練習なんか見に来たことないのに。'
        : '「あんた、左からはめるでしょ。小さいころからずっと」<br>母さん、そんなとこまで見てたんだ。',
      viewers: brother
        ? '「修、最後の右、速くなったな！」<br>その右を打ったのは兄ちゃんだ。二人で腹抱えて笑った。'
        : '「今日の主役は修か！」<br>ここまでは、みんな当たってる。',
      card: '兄ちゃん「俺を修本人だと思わせる相手って、動画を見る人？　それとも銀行の人？」<br>先輩「後のほう。弟にはもう言った？」',
    };

    return `
      <p>グローブとカード。使う人を交代して、先輩が狙っている入れ替わりにタイムをかけよう。</p>
      <div class="rounds" role="group" aria-label="場面を切り替える">
        <button data-move="gloves" aria-pressed="${!bank && !viewers}">動画<br>母さん</button>
        <button data-move="viewers" aria-pressed="${viewers}">動画<br>ジムの仲間</button>
        <button data-move="card" aria-pressed="${bank}" ${state.sawSwitch ? '' : 'disabled'}>今夜<br>銀行</button>
      </div>
      <div class="ring" aria-live="polite">
        <strong>${bank ? '俺のキャッシュカード' : '二人のグローブ'}</strong>
        <div class="ring-names">
          <div>使う人<b>${name}</b>${brother ? '兄ちゃん' : '俺'}</div>
          <svg viewBox="0 0 48 48" aria-hidden="true">${bank ? card : glove}</svg>
          <div>${bank ? '口座の名義' : viewers ? '仲間の声' : '母さんの声'}<b>${bank || viewers ? '修' : name}</b>${bank || viewers ? '俺のまま' : brother ? '右手から' : '左手から'}</div>
        </div>
        <button data-move="swap">${brother ? '俺' : '兄ちゃん'}に交代</button>
      </div>
      <div class="corner-voice" aria-live="polite">
        <strong>${bank ? '兄ちゃんが転送してくれた会話' : viewers ? '動画を見たジムの仲間' : '動画を見た母さん'}</strong>
        <p>${observation[state.scene]}</p>
      </div>
      ${bank ? '' : `<p class="corner-note">${state.sawSwitch ? '今夜のカードでも、同じことをしたら？' : '二人が交代すると、カードの場面に進めます。'}</p>`}`;
  },
  move(state, key) {
    if (key === 'swap') {
      const object = state.scene === 'card' ? 'card' : 'gloves';
      state[object] = !state[object];
      state.sawSwitch = true;
    } else if (key === 'gloves' || key === 'viewers' || (key === 'card' && state.sawSwitch)) {
      state.scene = key;
    }
  },
  check(state) {
    if (!state.sawSwitch) return 'まだ両方とも俺の名前だ。兄ちゃんと交代してみよう。';
    if (state.scene === 'viewers') return state.gloves
      ? 'ここも名前が食い違ってる。でも動画はもう撮り終えた。今夜、先輩は誰に俺だと思わせたいんだろう。'
      : 'ここはまだ、俺がグローブをはめてる場面だ。';
    if (state.scene === 'gloves') return '母さんは二人を見分けた。今夜、兄ちゃんが借りたいものに切り替えてみよう。';
    if (!state.card) return '俺が俺の口座を使ってる。先輩が今夜、仕事を頼んだのはどっちだっけ。';
    return '';
  },
};
