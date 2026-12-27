// Check what each person actually said before guessing what a reservation means.
const lines = {
  sora: {
    me: 'ソラはもう十人集めたのかな？',
    mine: '他の三人が歌えて、私だけ歌えなかったらどうしよう。',
    guess: 'ソラはもう十人以上呼んでる。',
    fact: 'ソラは私が十人呼べそうか聞いた。',
  },
  last: {
    me: 'ユウは明日、来てくれるのかな？',
    mine: 'お客さんの中にユウがいたら、いつもどおり歌えそう。',
    guess: 'ユウは絶対に来ると約束した。',
    fact: 'ユウはあと一人なら行こうかと言った。',
  },
  listen: {
    me: 'ユウの修学旅行のお金は足りるかな？',
    mine: 'お金のことまで聞いていいのかな。聞かないままお願いするのも気が引ける。',
    guess: 'ユウは本当はライブに来たくない。',
    fact: 'ユウには旅行で買いたいものがある。',
  },
};

const stubs = [
  { key: 'mine', name: '私' },
  { key: 'friend', name: 'ソラ', words: '「どう？　十人いけそう？」' },
  { key: 'yuu', name: 'ユウ', words: '昨日「修学旅行で買いたいものがあるから、しばらくお金使わない」<br>今日「あと一人なら、私、行こうか？」' },
];

const speak = (who, line) => `<p class="spoken"><small>${who}</small>${line}</p>`;
const option = (key, line) => `<button data-move="${key}">${line}</button>`;

function rehearsal({ first, second, side, seen }) {
  const line = lines[first];
  if (!line) return `<p class="cue">ユウともう少し話す前に、気になることを一つ選ぼう。</p>
    ${Object.entries(lines).map(([key, entry]) => option(key, entry.me)).join('')}`;

  if (second) return `${speak('私', line[second])}
    <p class="cue">${second === 'guess'
      ? '二人の言葉を思い出そう。そこまで言っていたかな？'
      : '二人の言葉から分かるのはここまで。まだ聞いていないこともある。'}</p>
    ${option('undo', '選び直す')}`;

  const voice = stubs.find(ticket => ticket.key === side);
  const options = first === 'last' ? ['fact', 'guess'] : ['guess', 'fact'];
  return `${speak('私', line.me)}
    <p class="cue">ソラとユウのチケットを裏返して、二人の言葉を確認しよう。</p>
    ${voice ? `<div class="wings" data-reaction role="status"><small>${side === 'mine' ? '私の本音' : voice.name + 'の言葉'}</small><p>${voice.words ?? line.mine}</p></div>` : ''}
    ${seen.friend && seen.yuu ? `<p class="cue">今の時点で確かに言えるのはどっち？</p>
      ${options.map(key => option(key, line[key])).join('')}` : ''}
    ${option('undo', '話題を変える')}`;
}

export const game = {
  lead: '二人が言ったことと、私が想像したことを分けてみよう。',
  action: '三枚のチケットを裏返す',
  title: '二人は何て言ってた？',
  submit: '二人の言葉と比べる',
  resultTitle: 'ソラは何人呼べたんだろう。',
  result: 'ユウは「行こうか」と聞いてくれた。旅行のお金をどう使うかまでは聞いてない。\nソラのメッセージも読み直した。「どう？　十人いけそう？」\n私、ソラはとっくに十人集めたもんだと思ってた。もしかして、ソラも誰かに聞いてほしかったのかな。',
  create: () => ({ first: '', second: '', seen: {}, side: '' }),
  render(state) {
    const active = state.first && !state.second;
    const tickets = stubs.map(({ key, name }, index) => {
      const flipped = state.side === key;
      return `<button data-move="${key}" ${active ? `aria-pressed="${flipped}"` : 'disabled'}>
        <small>${name}${active && state.seen[key] ? ' ✓' : ''}</small>
        <strong>${flipped ? '裏' : '0' + (index + 1)}</strong>
        ${active ? `<span>${flipped ? '表に戻す' : '裏返す'}</span>` : ''}
      </button>`;
    });
    return `<div class="stubs" role="group" aria-label="三人のチケット">${tickets.join('')}</div>
      <div class="rehearsal">${rehearsal(state)}</div>`;
  },
  move(state, key) {
    if (key === 'undo') {
      if (state.second) state.second = '';
      else Object.assign(state, game.create());
    } else if (!state.first && Object.hasOwn(lines, key)) {
      state.first = key;
    } else if (stubs.some(stub => stub.key === key)) {
      state.side = state.side === key ? '' : key;
      state.seen[key] = true;
    } else if (state.seen.friend && state.seen.yuu && ['guess', 'fact'].includes(key)) {
      state.side = '';
      state.second = key;
    }
  },
  check({ first, second, seen }) {
    if (!first) return '気になる話題を一つ選ぼう。';
    if (!seen.yuu) return 'ユウのチケットを裏返してみよう。';
    if (!seen.friend) return '真ん中のソラのチケットも裏返そう。';
    if (!second) return '二人の言葉から確かに分かることを選ぼう。';
    if (second === 'guess') return '「選び直す」を押して、チケットに書いてある言葉と比べてみよう。';
    return '';
  },
};
