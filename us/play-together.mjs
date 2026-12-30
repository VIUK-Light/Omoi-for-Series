import { usQuestionMarkup } from '../shared/display-copy/us.mjs';
import { reportButton } from '../shared/question-report.mjs?v=feedback-6';
import { advance, deal, submit, syncView } from '../shared/us-sync-round.mjs?v=report-1';
import { games, gameArt, gameHeading, resultHeading } from './menu.mjs?v=feedback-6';
import { teamResult } from './score.mjs?v=us-games-4';

export function roundProgress(v, localPhase) {
  // On a shared phone the final pick can already have changed the score.
  // Keep the result private until everyone is looking at the screen.
  const solo = v.category === 'solo';
  const hideScore = localPhase && (solo || localPhase === 'handoff' || localPhase === 'sealed');
  return {
    round: `${v.turnIndex + 1} / ${v.totalTurns ?? v.hand.length} 回目`,
    turn: games[v.category].title,
    score: hideScore ? '' : solo ? `合計${v.totals[v.you.id]}点` : `${v.score}点・3点で勝ち`,
  };
}

// Both modes render the same per-player view. Only a revealed view has picks.
export function roundMarkup(v, { primary, escape }, local = false) {
  const solo = v.category === 'solo';
  const name = id => escape(v.players.find(p => p.id === id).name);
  const heading = text => `<h1 class="us-page-title" tabindex="-1">${text}</h1>`;
  const actions = body => `<div class="us-actions">${body}</div>`;
  const wait = '<p class="us-helper">ホストが進めるまで待ってね。</p>';

  if (v.screen === 'sync-results') {
    let results;
    if (v.endedEarly) results = '<p class="us-intro">途中で終了しました。今回は勝敗なしです。</p>';
    else if (solo) {
      const standings = v.standings ?? v.players.map(({ id, name }) => ({ name, points: v.totals[id] }));
      const sorted = [...standings].sort((a, b) => b.points - a.points);
      const winners = sorted.filter(p => p.points === sorted[0].points);
      const label = winners.length === sorted.length ? '全員引き分け！' : winners.map(p => escape(p.name)).join('・') + 'の勝ち！';
      results = `<p class="us-goal">${label}</p>
        <ol class="us-tally">${sorted.map(p => `<li><b>${escape(p.name)}</b><strong>${p.points}点</strong></li>`).join('')}</ol>`;
    } else results = teamResult(v.score, v.totalTurns);
    const next = v.you.host
      ? primary('次のゲームを選ぶ', local ? 'back-to-games' : 'lobby') +
        '<button class="us-secondary" type="button" data-action="sync-again">もう一度遊ぶ</button>'
      : wait;
    const room = local ? '' : '<button type="button" class="us-text-button" data-action="leave">ルームを出る</button>';
    return resultHeading(v.category, v.endedEarly) + results + actions(next + room);
  }

  const { options, prompt } = v.card;
  const target = v.target == null ? '' : options.map((s, i) => `${escape(s)} ${i ? v.players.length - v.target : v.target}人`).join('・');
  let body;
  let expression = '';
  if (v.screen === 'sync-choose') {
    const blind = v.lead === v.you.id;
    const instruction = solo ? 'ひとりじめできそうなものを選ぼう。'
      : blind ? 'あなたは本音役。好きな方を選んでね。'
      : `本音役は${name(v.lead)}。どちらを選びそう？`;
    const waiting = v.submittedIds.includes(v.you.id);
    if (waiting) expression = 'private';
    const choices = options.map((option, index) => `<li><button type="button" class="us-option" data-action="sync-submit" data-sync-choice="${index}">
      <span>${escape(option)}</span>${solo ? `<strong>${3 - index}点</strong>` : ''}</button></li>`);
    body = heading(usQuestionMarkup(prompt)) + (waiting
      ? `<p id="sync-instruction" tabindex="-1" role="status">選択を受け付けました。<br>全員が選ぶまで待ってね。<br>${v.submittedIds.length} / ${v.players.length} 人が選択済み</p>`
      : `<p id="sync-instruction">${instruction}</p>${target ? `<p class="us-goal">目標　${target}</p>` : ''}
        <ul class="us-options">${choices.join('')}</ul>
        <p class="us-helper">ひとつ選ぶと確定します。</p>`);
  } else {
    const counts = options.map((_, i) => Object.values(v.picks).filter(n => n === i).length);
    const rows = v.players.map(({ id }) => {
      const i = v.picks[id];
      const gain = counts[i] === 1 ? `＋${3 - i}点` : 'かぶり 0点';
      return `<li><b>${name(id)}${id === v.lead ? '（本音役）' : ''}</b><span>${escape(options[i])}</span>
        ${solo ? `<strong>${gain}<small>計${v.totals[id]}点</small></strong>` : ''}</li>`;
    }).join('');
    const diff = solo ? 0 : Math.abs(counts[0] - v.target);
    const success = solo ? counts.includes(1) : diff === 0;
    if (success) expression = 'reveal';
    const verdict = solo ? (success ? 'ひとりじめ成功！' : '全員かぶった！')
      : diff ? `あと${diff}人！ 今回は0点` : 'ぴったり！ ＋1点';
    const next = v.turnIndex + 1 === v.totalTurns ? '結果を見る' : '次のお題へ';
    body = heading(verdict) + `<p>${usQuestionMarkup(prompt)}</p>` +
      (solo ? '' : `<p class="us-goal">目標　${target}</p><p>結果　${options.map((s,i) => escape(s) + ' ' + counts[i] + '人').join('・')}</p>`) +
      `<ul class="us-tally">${rows}</ul>` + actions(v.you.host ? primary(next, 'sync-next') : wait);
  }
  const owner = local && v.screen === 'sync-choose' ? `<p class="us-turn">${name(v.you.id)}の人だけが画面を見てね</p>` : '';
  return `${owner}<div class="card-stage us-round-stage">
    ${reportButton(v.card.id, v.category, prompt)}
    <div class="us-play">${gameArt(v.category, expression)}${body}</div>
  </div>`;
}

export function createTogetherCards(category, ui, count = 4) {
  let game;
  let players;
  let phase = 'setup';
  let pending;
  function handoff() {
    // The blind player goes first, before the target has appeared on the phone.
    const first = Math.max(0, players.findIndex(p => p.id === game.lead));
    pending = [...players.slice(first), ...players.slice(0, first)];
    phase = 'handoff';
  }

  function render() {
    if (phase === 'setup') {
      const sizes = [2, 3, 4, 5, 6].map(n =>
        `<button class="us-deck us-round" type="button" data-action="sync-count" data-count="${n}" aria-pressed="${n === count}">${n}人</button>`).join('');
      return `${gameHeading(category)}
        <fieldset class="us-fieldset"><legend>何人で遊ぶ？</legend><div class="us-rounds us-people">${sizes}</div></fieldset>
        <p class="us-intro">今スマホを持っている人が1番。時計回りに自分の番号を覚えてね。</p>
        <div class="us-start">${ui.primary(`${count}人ではじめる`, 'sync-start')}</div>
        <div class="us-actions"><button class="us-text-button" data-action="back-to-games" type="button">← ゲームを選び直す</button></div>`;
    }
    const player = pending[0];
    if (phase === 'handoff' || phase === 'sealed') {
      const pass = phase === 'handoff';
      return `<div class="us-turn-art">${gameArt(category, pass ? 'private' : '')}</div>
        <h1 class="us-page-title" tabindex="-1">${pass ? player.name + 'の人に渡してね' : '全員が選びました'}</h1>
        <p class="us-instruction">${pass ? '自分だけが画面を見てから、下のボタンを押してください。' : '画面をみんなに見せてね。'}</p>
        <div class="us-actions">${pass ? ui.primary(player.name + 'が受け取った', 'sync-ready') : ui.primary('せーので公開！', 'sync-reveal')}</div>`;
    }
    const you = { id: player?.id ?? players[0].id, host: true };
    return roundMarkup({ ...syncView(game, you.id), players, you }, ui, true);
  }

  function handle({ dataset: { action, count: size, syncChoice } }) {
    if (phase === 'setup' && action === 'sync-count' && [2, 3, 4, 5, 6].includes(Number(size))) {
      count = Number(size);
    } else if ((phase === 'setup' && action === 'sync-start') || (phase === 'results' && action === 'sync-again')) {
      players = Array.from({ length: count }, (_, i) => ({ id: 'p' + (i + 1), name: (i + 1) + '番' }));
      game = deal(category, players, game);
      handoff();
    } else if (phase === 'handoff' && action === 'sync-ready') {
      phase = 'pick';
    } else if (phase === 'pick' && action === 'sync-submit') {
      if (!submit(game, pending[0].id, Number(syncChoice))) return false;
      pending.shift();
      phase = pending.length ? 'handoff' : 'sealed';
    } else if (phase === 'sealed' && action === 'sync-reveal') {
      phase = 'reveal';
    } else if (phase === 'reveal' && action === 'sync-next' && advance(game)) {
      if (game.screen === 'sync-results') phase = 'results';
      else handoff();
    } else return false;
    return true;
  }

  return {
    render, handle, category,
    get count() { return count; },
    get progress() { return roundProgress(game, phase); },
    get firstPick() { return phase === 'pick' && game.turnIndex === 0 && pending.length === players.length; },
    get active() { return !['setup', 'results'].includes(phase); },
  };
}
