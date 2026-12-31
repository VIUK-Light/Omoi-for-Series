// Only static, authored examples go into the guide. Never show a player's picks here.
function stepsFor(key, live) {
  if (key === 'solo') return [
    {
      title: 'まずは宣言しよう',
      text: live ? '「これにする！」と、ひとつ宣言します。全員の宣言がそろうと公開されます。うそでも構いません。'
        : 'せーので「これにする！」と全員が宣言し、みんなで画面を見ながら入力します。うそでも構いません。',
      example: '朝ごはんは？',
      detail: '「海鮮丼にする！」「じゃあ、トーストで」',
    },
    {
      title: '本当の答えはこっそり',
      text: live ? 'みんなの宣言を見て、本当に選ぶものを決めます。全員が選ぶと公開。自分だけなら得点、かぶれば0点です。'
        : 'ひとりずつスマホを受け取り、本当に選ぶものを決めます。最後に公開。自分だけなら得点、かぶれば0点です。',
      example: '海鮮丼に2人、トーストに1人',
      detail: '海鮮丼の2人は0点。トーストの人は2点。',
    },
    {
      title: '正直者には、さらに1点',
      text: '宣言どおりにひとりじめできたら1点多くもらえます。正直に言うか、裏をかくか。5回の合計点で勝負です。',
      example: '宣言も答えもトースト',
      detail: '自分だけなら、2点に1点を足して3点。',
    },
  ];
  if (key === 'split') return [
    {
      title: '本音役は好きな方を選ぶ',
      text: '毎回ひとりが本音役。目標の人数は見えません。2つのうち本当に好きな方を選びます。',
      example: '朝ごはんは、ごはん？ パン？',
      detail: '「焼きたてのパンが好きだから、パン」',
    },
    {
      title: 'みんなで目標に合わせる',
      text: 'ほかの人には目標の人数が見えます。相談せず、みんなの答えを予想して選びます。',
      example: '目標　ごはん2人・パン2人',
      detail: '本音役がパンなら、残りの3人はごはん2人、パン1人でぴったり。',
    },
    {
      title: 'ハートがなくなるまで続く',
      text: 'ぴったりなら成功。外すとハートがひとつ減ります。10回終えるまでハートが残れば完走。最高記録を目指そう。',
      example: '最初のハートの数',
      detail: '2〜4人は3つ、5人は4つ、6人は5つ。成功が続くと、目標が偏ることもあります。',
    },
  ];
  if (key === 'odd') return [
    {
      title: 'ひとりだけ質問が違う',
      text: '4つの中から自分の答えを選びます。ひとりだけ質問が違いますが、誰なのかは本人にもまだわかりません。',
      example: 'みんなの質問は「おやつに食べたいのは？」',
      detail: 'ひとりだけ「お見舞いに持っていくなら？」',
    },
    {
      title: '答えた理由を話そう',
      text: '全員の答えと「みんなの質問」を公開します。違う質問だった「まぎれもの」は、ばれないように理由を考えます。',
      example: '「どうしてメロンを選んだの？」',
      detail: '「えっと……冷やすとおいしいから！」',
    },
    {
      title: 'まぎれものを当てよう',
      text: live ? '自分以外のひとりに投票します。いちばん票が多い人がまぎれものなら、ほかの全員に1点。外れか同数なら、まぎれものに2点です。'
        : 'せーので指をさし、いちばん多く指された人を選びます。当たりなら、ほかの全員に1点。外れか同数なら、まぎれものに2点です。',
      example: 'お題は5回',
      detail: 'まぎれものは毎回くじ引き。最後に合計点がいちばん高い人の勝ちです。',
    },
  ];
  if (key === 'clock') return [
    {
      title: '話しながら、時間を当てる',
      text: `お題について話しながら、目標の時間になる直前だと思ったら押します。秒数は見えません。押す前に、ひとことは話そう。${live ? '通話中か、同じ場所で遊んでね。' : 'スマホは、みんなの手が届くところに置きます。'}`,
      example: '「子どものころの宝物は？」目標30秒',
      detail: '「セミの抜けがら！」「えっ、何個くらい？」',
    },
    {
      title: '押したら、じゃまをする側に',
      text: '一度押すと、やり直せません。押し終わった人は、まだの人にどんどん質問しよう。聞かれたら答えます。声は録音しません。',
      example: 'まだ押していない人に',
      detail: '「いつの話？」「どうして好きだったの？」',
    },
    {
      title: '近いほど高得点。鳴ったら0点',
      text: '鐘が鳴るまで残り2秒以内なら3点、5秒以内なら2点、10秒以内なら1点。鳴るまでに押せないと0点です。5回の合計点で勝負します。',
      example: '目標30秒',
      detail: '28.5秒で押すと3点、22秒なら1点。30秒を過ぎたら0点。',
    },
  ];
  return [
    {
      title: '主役がこっそり答える',
      text: live ? '主役は5枚から1枚選びます。自分にあてはまる？ 「そう」か「ちがう」を理由と一緒に送ります。'
        : 'スマホを持った人が主役です。自分にあてはまる？ 「そう」か「ちがう」を選び、次の人に渡します。',
      example: '好きなおかずは最後に食べたい',
      detail: '「最初に食べるから、ちがう」',
    },
    {
      title: '質問できるのは一度だけ',
      text: live ? '質問役が、主役にひとつ質問します。主役はうそをつかず、はぐらかして答えます。「そう？」と直接聞くのはなしです。'
        : '主役にひとつだけ質問します。主役はうそをつかず、はぐらかして答えます。「そう？」と直接聞くのはなしです。',
      example: '「お弁当は、どこから食べる？」',
      detail: '「うーん、おなかのすき具合によるかな」',
    },
    {
      title: '予想して、半分より多く当てよう',
      text: live ? 'それぞれ予想を送るかパスします。当てた人ひとりにつきチームに1点。順番に主役を交代し、満点の半分を超えよう。'
        : 'せーので「そう」か「ちがう」を言い、「そう」の人数を押します。当てた人ひとりにつき、みんなに1点です。',
      example: '4人で1周遊ぶと',
      detail: '4問に3人ずつが予想。12点満点で、7点取れば勝ちです。',
    },
  ];
}

export const guideButton = '<button class="us-text-button" data-action="show-intro" aria-haspopup="dialog" type="button">遊び方</button>';

// Keep the dialog outside the app root. Live updates can replace the game
// underneath it without resetting the reader's step or recreating their form.
export function closeGuide() {
  document.querySelector('dialog.us-guide[open]')?.close();
}

export function openGuide(key, live = false) {
  if (document.querySelector('dialog[open]')) return;
  const steps = stepsFor(key, live);
  let step = 0;
  const dialog = document.createElement('dialog');
  dialog.className = 'us-guide';
  dialog.dataset.game = key;
  dialog.setAttribute('aria-label', '遊び方');

  function render(back = false) {
    const { title, text, example, detail } = steps[step];
    const last = step === steps.length - 1;
    const sample = Array.isArray(detail)
      ? `<ul>${detail.map(item => `<li>${item}</li>`).join('')}</ul>`
      : `<p>${detail}</p>`;
    dialog.innerHTML = `<div class="us-rule-card">
        <div class="us-rule-meta">
          <span>遊び方　${step + 1} / ${steps.length}</span>
          ${last ? '' : '<button type="button" class="us-text-button" data-action="intro-skip">説明をスキップ</button>'}
        </div>
        <h2 tabindex="-1" autofocus>${title}</h2>
        <p>${text}</p>
        <div class="us-rule-example"><strong>例　${example}</strong>${sample}</div>
        <div class="us-rule-nav">
          ${step ? '<button type="button" class="us-secondary" data-action="intro-prev">戻る</button>' : ''}
          <button type="button" class="us-primary" data-action="intro-next">${last ? '説明を閉じる' : '次へ'}</button>
        </div>
      </div>`;
    if (dialog.open) {
      const card = dialog.querySelector('.us-rule-card');
      card.classList.add('is-arriving');
      card.classList.toggle('from-previous', back);
      dialog.scrollTop = 0;
      card.querySelector('h2').focus({ preventScroll: true });
    }
  }

  dialog.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.action;
    if (action === 'intro-prev' && step > 0) {
      step--;
      render(true);
    } else if (action === 'intro-next' && step < steps.length - 1) {
      step++;
      render();
    } else if (action === 'intro-next' || action === 'intro-skip') dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  render();
  document.body.append(dialog);
  dialog.showModal();
}
