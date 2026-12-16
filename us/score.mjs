export const majority = total => Math.floor(total / 2) + 1;

export function teamResult(points, total) {
  const goal = majority(total);
  const result = points >= goal ? (points === total ? '満点！ みんなの勝ち！' : 'みんなの勝ち！') : '今回は負け…';
  return `<div class="us-result"><strong>${result}</strong>
    <p>${points} / ${total} 点</p>
    <span>${points >= goal ? '目標の' + goal + '点を達成！' : '勝ちまであと' + (goal - points) + '点'}</span></div>`;
}

export function syncExample() {
  const row = numbers => numbers.map(n => `<b>${n}</b>`).join('');
  return `<div class="us-example">
    <strong>例　3人で朝ごはんを持ち寄ろう</strong>
    <p>1 おにぎり　2 お茶　3 卵焼き</p>
    <div class="us-example-roll">${row([1, 1, 3])}<span>→</span>${row([1, 2, 3])}</div>
    <p>1がかぶった2人だけ、1か2で再挑戦。<br>3人とも違うものを選べたら1点！</p>
  </div>`;
}
