export const majority = total => Math.floor(total / 2) + 1;

export function teamResult(points, total) {
  const goal = majority(total);
  const result = points >= goal ? (points === total ? '満点！ みんなの勝ち！' : 'みんなの勝ち！') : '今回は負け…';
  return `<div class="us-result"><strong>${result}</strong>
    <p>${points} / ${total} 点</p>
    <span>${points >= goal ? '目標の' + goal + '点を達成！' : '勝ちまであと' + (goal - points) + '点'}</span></div>`;
}

// Split: how many hits the group made before its hearts ran out.
export function recordResult({ score, hearts, best, newBest, totalTurns }) {
  const title = !hearts ? 'ハートがなくなった！' : score === totalTurns ? '全部ぴったりで完走！' : '完走！';
  const note = newBest ? '最高記録を更新！' : best > score ? `最高記録は${best}回` : score ? 'この回数が、今の最高記録' : '次は、ぴったりを1回目指そう';
  return `<div class="us-result"><strong>${title}</strong>
    <p>${score} 回成功</p>
    <span>${note}</span></div>`;
}
