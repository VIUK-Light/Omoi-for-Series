const letters = [
  { time: '12:10', from: '写真部', text: '校門で家族写真、撮ります！' },
  { time: '12:15', from: 'リツ', text: '猫を描いたのは、相棒のナオです。', note: '「ナオ」は、ゆっくり、はっきり。',
    aside: 'リツがナオの名前を消したそうです。' },
  { time: '12:20', from: 'ナオ', text: 'お母さん、ポスターの前で待っててね。' },
];

const channels = [
  { key: 'host', title: '差出人', line: slot => `${slot.from}から、声の手紙です。` },
  { key: 'letter', title: '朗読', line: slot => slot.text },
  { key: 'aside', title: '私の一言', line: slot => slot.aside },
];

function listener({ slot, host, letter, aside }) {
  if (aside) return '「ねえ、リツって、人の名前を勝手に消す子なの？」';
  if (!letter && !host) return '「あれ？　スピーカー壊れてる？」';
  if (!letter) return '「手紙、何て書いてあった？」';
  if (slot === 0) return '「写真いいな。母さん呼んでこよう」';
  if (slot === 2) return '「ポスターの前？　何時に？」';
  if (!host) return '「ナオが猫を描いたんだ。もう一人は誰？」';
  return '「あ、リツとナオの二人だ。あの猫、手、振ってる！」';
}

function switchButton(channel, active, disabled) {
  return `<button data-move="${channel.key}" aria-pressed="${active}"${disabled ? ' disabled' : ''}>
    ${channel.title}<span aria-hidden="true"></span><small>${disabled ? '対象外' : active ? 'ON' : 'OFF'}</small>
  </button>`;
}

export const game = {
  lead: '明日の放送用に先週集めた「声の手紙」。誰が何を書いたんだろう。',
  action: '放送室でリハーサルする',
  title: '校門まで、どう聞こえる？',
  submit: 'リハーサルを終える',
  resultTitle: 'リツが届けたかった名前',
  result: '先週、リツが書いた手紙だ。「猫を描いたのは、相棒のナオです」\nナオの名前を学校中に伝えたかったんだ。公式の投稿に名前がなかった理由は、この手紙だけでは分からない。\n私は二人に、明日の放送でこの手紙を読んでもいいか聞いてみることにした。',
  create: () => ({ slot: 0, host: false, letter: true, aside: true, monitored: false }),
  render(state) {
    const slot = letters[state.slot];
    // Keep the reader's switch setting for Ritsu when previewing the other letters.
    const playing = { ...state, aside: Boolean(slot.aside) && state.aside };
    const mix = channels.filter(channel => playing[channel.key]).map(channel => channel.line(slot));
    return `<p class="brief">今は練習中。音は放送室の外には流れない。矢印で猫の手紙を探そう。二人の名前が伝わるように、差出人と手紙の本文だけを読んで、校門での聞こえ方を試そう。</p>
      <div class="console">
        <div class="tuner">
          <button data-move="prev" aria-label="前の手紙">‹</button>
          <strong>${slot.time}　${slot.from}</strong>
          <button data-move="next" aria-label="次の手紙">›</button>
        </div>
        <div class="faders">${channels.map(channel =>
          switchButton(channel, playing[channel.key], channel.key === 'aside' && !slot.aside)).join('')}</div>
      </div>
      <div class="copy">
        <small>読み上げる原稿</small>
        <p>${mix.length ? mix.join('') : '（無音）'}</p>
        ${slot.note ? `<small>余白のメモ　${slot.note}</small>` : ''}
      </div>
      <button data-move="monitor">校門でどう聞こえるか試す</button>
      ${state.monitored ? `<div class="gate" data-reaction role="status"><small>もしも、校門で聞いたら</small><p>${listener(playing)}</p></div>` : ''}`;
  },
  move(state, key) {
    if (key === 'aside' && !letters[state.slot].aside) return;
    state.monitored = key === 'monitor';
    if (key === 'next' || key === 'prev') {
      const step = key === 'next' ? 1 : -1;
      state.slot = (state.slot + step + letters.length) % letters.length;
    } else if (channels.some(channel => channel.key === key)) {
      state[key] = !state[key];
    }
  },
  check(state) {
    if (!state.monitored) return '今の原稿、放送室の外ではどう聞こえる？　校門での聞こえ方を試そう。';
    if (state.slot !== 1) return 'あと一通、猫の話があったはず。時刻の横の矢印で別の手紙を探してみよう。';
    if (state.aside) return 'ナオの名前が抜けてるのは見た。リツが消したところも見た？　私の一言までマイクに入ってる。';
    if (!state.letter) return '手紙の中にしか出てこない名前がある。朗読のスイッチ、入ってる？';
    if (!state.host) return '「相棒」って書いたのは誰？　校門にいる子には、差出人の欄は見えない。';
    return '';
  },
};
