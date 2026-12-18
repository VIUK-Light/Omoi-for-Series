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
      example: '5回の得点が',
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
        : '最初の主役はスマホを持っている人。賛成か反対を選んだら、次の人に渡します。',
      example: '好きなおかずは最後に食べたい？',
      detail: '「先に食べたいから、反対かな」',
    },
    {
      title: 'ほかの人は答えを予想',
      text: live ? 'ほかの人はそれぞれ予想を送ります。全員が送ったら、主役が答えを公開します。'
        : '主役以外のみんなで相談して、予想をひとつに決めます。',
      example: live ? '好きなおかずは最後に食べたい？' : '「いつも最初に食べてるよね」',
      detail: live ? '「いつも先に食べてるから、反対かな」' : '「じゃあ、反対だと思う」',
    },
    {
      title: '半分より多く当てたら勝ち',
      text: live ? '当てた人ひとりにつきチームに1点。順番に主役を交代し、みんなで満点の半分を超えよう。'
        : '当たればみんなに1点。時計回りに主役を交代し、全員が答えたら1周です。',
      example: '4人で1周遊ぶと',
      detail: live ? '4問に3人ずつが予想。12点満点で、7点取れば勝ちです。' : '全部で4問。3問以上当てればみんなの勝ちです。',
    },
  ];
}

export const guideButton = '<button class="us-text-button" data-action="show-intro" aria-haspopup="dialog" type="button">遊び方</button>';

export function sessionTools(largeText, canFinish) {
  return `<footer class="us-session-tools">
    <button class="us-text-button" data-action="toggle-large-text" type="button" aria-pressed="${largeText}">${largeText ? '標準に戻す' : '大きく表示'}</button>
    ${canFinish ? '<button class="us-text-button" data-action="finish" type="button">ここで終える</button>' : ''}</footer>`;
}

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
  dialog.setAttribute('aria-label', '遊び方');

  function render(back = false) {
    const { title, text, example, detail } = steps[step];
    const last = step === steps.length - 1;
    const sample = Array.isArray(detail)
      ? `<ul>${detail.map(item => `<li>${item}</li>`).join('')}</ul>`
      : `<p>${detail}</p>`;
    dialog.innerHTML = `<div class="us-rule-card">
        <div class="us-rule-meta">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
            <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>
          </svg>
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
