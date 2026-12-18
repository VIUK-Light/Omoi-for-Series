// Only static, authored examples go into the guide. Never show a player's picks here.
function stepsFor(key, live) {
  if (key === 'solo') return [
    {
      title: 'ひとつだけ選ぼう',
      text: '3つの中から、誰ともかぶらなそうなものを選ぼう。選んだら変更できません。',
      example: '朝ごはんは？',
      detail: ['海鮮丼 3点', 'トースト 2点', 'おにぎり 1点'],
    },
    {
      title: 'かぶったら0点',
      text: live ? '全員が選ぶと一斉に公開。自分だけが選んだものの点数をもらえます。'
        : '画面を見せずに次の人に渡そう。全員が選んだら公開！ 自分だけなら得点です。',
      example: '海鮮丼に2人、トーストに1人',
      detail: '海鮮丼の2人は0点。トーストの人だけが2点獲得！',
    },
    {
      title: '合計点で勝負！',
      text: '全部で5回。合計点がいちばん高い人の勝ちです。',
      example: '次はどうする？',
      detail: '人気の3点を狙う？ それとも、みんなが避けそうな1点を取る？',
    },
  ];
  if (key === 'split') return [
    {
      title: '本音役は好きな方を選ぶ',
      text: '毎回ひとりが本音役。目標の人数は見えません。2つのうち本当に好きな方を選びます。',
      example: '朝ごはんは、ごはん？ パン？',
      detail: 'パンが好きなら、迷わずパン！',
    },
    {
      title: 'みんなで目標に合わせる',
      text: 'ほかの人には目標の人数が見えます。みんながどちらを選ぶか予想して、相談せずに選ぼう。',
      example: '目標　ごはん2人・パン2人',
      detail: '本音役がパンなら、残りの3人はごはん2人、パン1人でぴったり。',
    },
    {
      title: '5回のうち3回で勝ち！',
      text: live ? '全員が選ぶと結果が出ます。目標どおりに分かれたら1点。3点取れば全員の勝ちです。'
        : '本音役から順にスマホを回し、最後にみんなで公開。目標どおりなら1点。3点で全員の勝ちです。',
      example: '毎回、目標をチェック',
      detail: '半分ずつとは限りません。4人なら、3人と1人に分かれることも！',
    },
  ];
  return [
    {
      title: '主役がこっそり答える',
      text: live ? '主役は5つの問いからひとつ選び、賛成か反対かと、その理由を送ります。'
        : '主役だけが画面を見て、2択からひとつ選びます。答えが隠れたらスマホを渡そう。',
      example: '好きなおかずは最後に食べたい？',
      detail: '主役のあなたは、賛成？ 反対？',
    },
    {
      title: '主役の答えを当てよう',
      text: live ? 'ほかの人はそれぞれ予想を送ります。全員が送ったら、主役が答えを公開します。'
        : 'ほかの人は「予想をはじめる」を押し、みんなで相談して予想をひとつ選びます。',
      example: 'あの人なら、どう答える？',
      detail: 'いつも大好物から食べているから、きっと反対！',
    },
    {
      title: '半分より多く当てたら勝ち！',
      text: live ? '当てた人ひとりにつきチームに1点。順番に主役を交代し、みんなで満点の半分を超えよう。'
        : '予想が当たればチームに1点。時計回りに主役を交代し、全員が主役になったら1周です。',
      example: '4人で1周遊ぶと',
      detail: live ? '4問に3人ずつが予想。満点は12点、7点で勝ち！' : '全部で4問。3問以上当てればチームの勝ち！',
    },
  ];
}

export function createGuide(key, live = false) {
  const steps = stepsFor(key, live);
  const storageKey = `omoi-for-us:guide:v2:${key}:${live ? 'live' : 'local'}`;
  let step = 0;
  try { if (sessionStorage.getItem(storageKey)) step = null; } catch { /* In-memory only. */ }

  function handle(action) {
    if (action === 'show-intro') step = 0;
    else if (step === null) return false;
    else if (action === 'intro-prev' && step > 0) step--;
    else if (action === 'intro-next' && step < steps.length - 1) step++;
    else if (action === 'intro-next' || action === 'intro-skip') {
      step = null;
      try { sessionStorage.setItem(storageKey, 'seen'); } catch { /* In-memory only. */ }
    } else return false;
    return true;
  }

  function markup(doneLabel) {
    const { title, text, example, detail } = steps[step];
    const last = step === steps.length - 1;
    const sample = Array.isArray(detail)
      ? `<ul>${detail.map(item => `<li>${item}</li>`).join('')}</ul>`
      : `<p>${detail}</p>`;
    return `<section class="us-guide" aria-label="遊び方">
      <div class="us-rule-card">
        <div class="us-rule-meta"><span>遊び方　${step + 1} / ${steps.length}</span>
          <span class="us-rule-meter" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= step ? 'filled' : ''}"></i>`).join('')}</span>
        </div>
        <h2 tabindex="-1">${title}</h2>
        <p>${text}</p>
        <div class="us-rule-example"><strong>${example}</strong>${sample}</div>
      </div>
      <div class="us-rule-nav">
        ${step ? '<button type="button" class="us-secondary" data-action="intro-prev">戻る</button>' : ''}
        <button type="button" class="us-primary" data-action="intro-next">${last ? doneLabel : '次へ'}</button>
      </div>
      ${last ? '' : '<button type="button" class="us-text-button" data-action="intro-skip">説明をスキップ</button>'}
    </section>`;
  }

  return { get visible() { return step !== null; }, handle, markup };
}
