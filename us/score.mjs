export const majority = total => Math.floor(total / 2) + 1;

export function teamResult(points, total) {
  const goal = majority(total);
  const result = points >= goal ? (points === total ? '満点！ みんなの勝ち！' : 'みんなの勝ち！') : '今回は負け…';
  return `<div class="us-result"><strong>${result}</strong>
    <p>${points} / ${total} 点</p>
    <span>${points >= goal ? '目標の' + goal + '点を達成！' : '勝ちまであと' + (goal - points) + '点'}</span></div>`;
}
