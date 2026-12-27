// Rehearse both sides of the invitation, including the reply she hoped for.
const lines = {
  sora: {
    me: '昨日ソラが行くって言ってたよ。',
    mine: '昨日って、ちゃんと言った。今も行くかどうかまでは、私、知らないけど。',
    friend: 'あの一行、まだ残ってるんだ。私があのあと何回「やめます」って打ったか、二人は知らない。',
    yuu: 'ソラと一緒なら行けるかも。わざわざ教えてくれるんだし、もう確かめてくれたんだよね。',
    push: 'うん。二人で行けば帰りも安心だね。',
    echo: '駅でソラを探せばいいんだよね？　私、何するか知らないからさ。',
    stop: 'ごめん。昨日の話だ。何するかも知らないし、応募しないで。',
  },
  last: {
    me: '私、三人で行きたい。これで最後だよ。',
    mine: '最後って言ったら、ユウは絶対来てくれる。分かってて言った。',
    friend: '私が引っ越すせいで、ユウが何するかも分からない仕事に行くの？',
    yuu: '私が半日がんばれば済むんだ。最後に三人で撮る写真、二人だけにしたくない。',
    push: 'うん、半日でまた三人で行けるよ。',
    echo: '私のせいで行けなくなるとこだったね。半日なら、何でもやるよ。',
    stop: 'ごめん。私が「最後」って言うと、断れなくなるよね。バイトはやめとこ。',
  },
  listen: {
    me: '私に、何て返してほしかった？',
    mine: 'お金のことを聞いたとき、ユウが「ふたりで行って」って言い終わる前に、私、バイトを探してた。',
    friend: '私にも聞いてほしかった。昨日は、何て言っていいか分からなくて二回鳴らしたのに。',
    yuu: '「分かった」って。それで、明日も普通に誘ってほしかった。コンビニとか。',
    push: '分かった。でも、このバイトだけ見てくれる？',
    echo: '分かったよ。バイト行くからさ、明日も誘ってよ。',
    stop: '分かった。あのバイトはやめとこ。明日、コンビニ寄らない？',
  },
};

const stubs = [
  { key: 'mine', name: '私', mark: 'い' },
  { key: 'friend', name: 'ソラ', mark: 'く' },
  { key: 'yuu', name: 'ユウ', mark: '…' },
];

const speak = (who, line) => `<p class="spoken"><small>${who}</small>${line}</p>`;
const option = (key, line) => `<button data-move="${key}">${line}</button>`;

function rehearsal({ first, second, side, seen }) {
  const line = lines[first];
  if (!line) return `<p class="cue">今朝、私がユウにバイトの話をしたら。頭の中で、三人分のチケットを並べた。まずは私のせりふを選ぼう。</p>
    ${speak('ユウ', 'このバイト断ったらさ、三人で行けないの、私のせいになる？')}
    ${Object.entries(lines).map(([key, entry]) => option(key, entry.me)).join('')}`;

  if (second) return `${speak('私', line[second])}
    ${speak('ユウ', second === 'push' ? line.echo : 'うん。……ねえ、じゃあソラも止めてあげて。')}
    <p class="cue">${second === 'push'
      ? '「！」がそろった。ユウなら、泣いててもつける。私、今、あの子に何を約束した？'
      : 'チケットの最後の一文字は、空いたまま。今度はソラの顔が浮かんだ。'}</p>
    ${option('undo', 'ひとつ前のせりふからやり直す')}`;

  const voice = stubs.find(ticket => ticket.key === side);
  return `${speak('私', line.me)}
    <p class="cue">チケットを裏返してみよう。同じひと言が、ユウとソラにはどう聞こえるだろう。</p>
    ${voice ? `<div class="wings" data-reaction role="status"><small>${side === 'mine' ? '私の本音' : voice.name + 'の胸のうちを想像する'}</small><p>${line[side]}</p></div>` : ''}
    ${seen.friend && seen.yuu ? `<p class="cue">もう一度、私の番。ユウに何て言う？</p>
      ${option('push', line.push)}${option('stop', line.stop)}` : ''}
    ${option('undo', '最初のせりふを変える')}`;
}

export const game = {
  lead: '私がいちばん聞きたかった返事。ユウは、どんな顔で打つんだろう。',
  action: '三人分のチケットを並べる',
  title: 'ユウの「！」が欲しかった。',
  submit: 'この会話の先を考える',
  resultTitle: '「く」の前に、二回。',
  result: 'ソラの「く」はライブに行くって意味だ。あのバイトに、今も行くつもりだなんて、ひと言も書いてない。\n昨夜、テレビを消したあと、枕の下で電話が鳴った。ソラから、一分空けて、もう一回。\n「言い出せないときは二回鳴らす。気づいたら折り返す」\n中二の夏に決めた、三人のもう一つの合図。\n私、ユウの「！」が欲しくて、ソラの合図には一晩返事をしてない。',
  create: () => ({ first: '', second: '', seen: {}, side: '' }),
  render(state) {
    const active = state.first && !state.second;
    const tickets = stubs.map(({ key, name, mark }) => {
      const flipped = state.side === key;
      const sign = key === 'yuu' && state.second === 'push' ? '！' : mark;
      return `<button data-move="${key}" ${active ? `aria-pressed="${flipped}"` : 'disabled'}>
        <small>${name}${active && state.seen[key] ? ' ✓' : ''}</small>
        <strong>${flipped ? '裏' : sign}</strong>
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
    } else if (state.seen.friend && state.seen.yuu && ['push', 'stop'].includes(key)) {
      state.side = '';
      state.second = key;
    }
  },
  check({ first, second, seen }) {
    if (!first) return 'まずは、私がユウに言いそうなことを選ぼう。';
    if (!seen.yuu) return '私のひと言、ユウにはどう聞こえた？　最後のチケットを裏返そう。';
    if (!seen.friend) return 'このバイトを最初に教えてくれたのはソラだ。真ん中のチケットの裏も見てみよう。';
    if (!second) return '二人の顔を思い浮かべたまま、もう一度、ユウへの返事を選んでみよう。';
    if (second === 'push') return 'ユウが断ったら、私たち、明日も一緒に帰れる？　ひとつ前から言い直せる。';
    return '';
  },
};
