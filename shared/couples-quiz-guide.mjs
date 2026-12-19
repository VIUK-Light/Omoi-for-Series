// This mini-round never reads a draft or sends anything to the room. Keep the
// dialog outside the game so a socket update cannot restart the example.
const foods = ['アイス', 'ラーメン', 'おにぎり'];
const sample = [
  ['肉まん', 'はずれ', 'ふたりとも0点'],
  ['プリン', '本音', 'あなたに＋2点'],
  ['たこ焼き', 'おとり', '相手に＋1点'],
];

export const quizHelp = '<button class="text-button quiz-help" type="button" data-quiz="help" aria-haspopup="dialog">ふたりクイズの遊び方</button>';

export function closeQuizGuide() {
  document.querySelector('dialog.quiz-guide[open]')?.close();
}

export function openQuizGuide(total) {
  if (document.querySelector('dialog[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'quiz-guide';
  dialog.setAttribute('aria-label', 'ふたりクイズの遊び方');
  const picks = [];

  function render() {
    const [truth, decoy, guess] = picks;
    const step = Math.min(picks.length + 1, 3);
    const example = (label, i) => `<button type="button" data-pick="${i}">${label}</button>`;
    let title, instructions, content;
    if (step === 1) {
      title = '自分の本音を選ぼう';
      instructions = '同じお題で3択を作り、相手の本音を当てるゲームです。まずは練習で、あなたの本音をひとつ選んでみて。';
      content = `<p>夜中にふたりで食べるなら？</p>
        <div class="quiz-sample-options">${foods.map(example).join('')}</div>`;
    } else if (step === 2) {
      title = 'おとりを仕込もう';
      instructions = '相手が選びそうな答えを「おとり」にしよう。相手が引っかかれば、あなたに＋1点。';
      content = `<p>あなたの本音は「${foods[truth]}」</p>
        <div class="quiz-sample-options">${foods.map((s, i) => i === truth ? '' : example(s, i)).join('')}</div>
        <small>残りは「はずれ」で0点。本番では候補と自分で書いた答えを混ぜて遊べます。</small>`;
    } else if (guess === undefined) {
      title = '今度は相手の本音を当てよう';
      instructions = '相手が作った3択が、順番を混ぜて届きます。本音を当てればあなたに＋2点。おとりだと相手に＋1点。';
      content = `<p>相手が夜中に食べたいのは？</p>
        <div class="quiz-sample-options">${sample.map(([s], i) => example(s, i)).join('')}</div>
        <small>ふたりが予想を送ると、同時に答え合わせ。</small>`;
    } else {
      const [answer, kind, points] = sample[guess];
      title = `${kind === '本音' ? '正解' : kind}！ ${points}`;
      instructions = `「${answer}」を選びました。相手があなたのおとり「${foods[decoy]}」を選んだら、あなたに＋1点です。`;
      content = `<ul class="quiz-example-result">${sample.map(([s, role, score], i) =>
        `<li${i === guess ? ' class="is-picked"' : ''}><span>${s}</span><span>${role}</span><span>${score}</span></li>`).join('')}</ul>
        <p>${total ? `本番は全${total}問。` : 'ホストが5問・10問・20問から選びます。'}合計点の高い人の勝ち！</p>`;
    }
    dialog.innerHTML = `<div class="quiz-lesson">
      <div class="quiz-lesson-nav">
        <span>ふたりクイズの遊び方　${step} / 3</span>
        ${guess === undefined ? '<button class="text-button" type="button" data-guide="close">スキップ</button>' : '<span>練習の結果</span>'}
      </div>
      <h2 tabindex="-1" autofocus>${title}</h2>
      <p>${instructions}</p>
      <div class="quiz-sample">${content}</div>
      <div class="quiz-lesson-actions">
        ${step > 1 ? '<button class="text-button" type="button" data-guide="back">戻る</button>' : ''}
        ${guess === undefined ? '<small>練習は得点に入りません</small>' : '<button class="primary-button" type="button" data-guide="close">説明を閉じる</button>'}
      </div></div>`;
    if (dialog.open) {
      dialog.scrollTop = 0;
      dialog.querySelector('h2').focus({ preventScroll: true });
    }
  }

  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.guide === 'close') return dialog.close();
    if (button.dataset.guide === 'back') picks.pop();
    else if (button.dataset.pick !== undefined) picks.push(Number(button.dataset.pick));
    render();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (document.activeElement === document.body) document.querySelector('.couples-quiz h1')?.focus({ preventScroll: true });
  }, { once: true });
  render();
  document.body.append(dialog);
  dialog.showModal();
}
