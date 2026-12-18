// Only static, authored examples go into the guide. Never show a player's picks here.
function stepsFor(key, live) {
  if (key === 'solo') return [
    {
      title: 'ひとつだけ選ぼう',
      text: '3つのうち、誰ともかぶらないと思うものを選びます。選び直しはできません。',
      example: '朝ごはんは？',
      detail: ['海鮮丼 3点', 'トースト 2点', 'おにぎり 1点'],
    },
    {
      title: 'かぶったら0点',
      text: live ? '全員が選んだら答えを公開します。選んだのが自分だけなら、その点数がもらえます。'
        : '答えが隠れたら次の人に渡します。全員で答えを開き、自分だけなら得点です。',
      example: '海鮮丼に2人、トーストに1人',
      detail: '海鮮丼の2人は0点。トーストの人は2点。',
    },
    {
      title: '5回の合計点で勝負',
      text: '毎回お題が変わります。最後にいちばん点数が高い人の勝ちです。',
      example: 'たとえば、5回の得点が',
      detail: '2点、0点、3点、1点、2点なら、合計8点。',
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
      title: '5回のうち3回で勝ち',
      text: live ? '全員が選ぶと結果が出ます。目標どおりに分かれたら1点。3点取れば全員の勝ちです。'
        : '本音役から順にスマホを回し、最後にみんなで公開。目標どおりなら1点。3点で全員の勝ちです。',
      example: '4人で遊ぶとき',
      detail: '目標が2人ずつのときも、3人と1人のときもあります。',
    },
  ];
  return [
    {
      title: '主役がこっそり答える',
      text: live ? '主役は5つの問いからひとつ選びます。賛成か反対を選んで、理由と一緒に送ります。'
        : 'スマホを持っている人が最初の主役です。賛成か反対を選び、答えが隠れたらスマホを渡します。',
      example: '好きなおかずは最後に食べたい？',
      detail: '「先に食べたいから、反対かな」',
    },
    {
      title: 'ほかの人は答えを予想',
      text: live ? 'ほかの人はそれぞれ予想を送ります。全員が送ったら、主役が答えを公開します。'
        : '「予想をはじめる」を押して、主役以外のみんなで答えをひとつに決めます。',
      example: live ? '好きなおかずは最後に食べたい？' : '「いつも最初に食べてるよね」',
      detail: live ? '「いつも先に食べてるから、反対かな」' : '「じゃあ、反対だと思う」',
    },
    {
      title: '半分より多く当てたら勝ち',
      text: live ? '当てた人ひとりにつきチームに1点。順番に主役を交代し、みんなで満点の半分を超えよう。'
        : '予想が当たればチームに1点。時計回りに主役を交代し、全員が主役になったら1周です。',
      example: '4人で1周遊ぶと',
      detail: live ? '4問に3人ずつが予想。12点満点で、7点取れば勝ちです。' : '全部で4問。3問以上当てればみんなの勝ちです。',
    },
  ];
}

// Apply only on local navigation. Room updates can redraw the same step.
export function enterGuideStep(app, action) {
  const card = app.querySelector('.us-rule-card');
  if (card) {
    card.classList.add('is-arriving');
    card.classList.toggle('from-previous', action === 'intro-prev');
  } else if (!app.querySelector('.online-players')) {
    app.querySelector('main')?.classList.add('is-arriving');
  }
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
    return `<section class="us-guide" aria-label="遊び方" data-remaining="${steps.length - step - 1}">
      <div class="us-rule-card">
        <div class="us-rule-meta">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
            <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>
          </svg>
          遊び方 <span>${step + 1} / ${steps.length}</span>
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
