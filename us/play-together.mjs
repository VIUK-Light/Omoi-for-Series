import { usQuestionMarkup } from '../shared/display-copy/us.mjs?v=clock-1';
import { accuse, advance, clockPoints, deal, declare, isLastRound, minPlayers, press, redeclare, rewindClock, ring, ringsAt, soloPoints, startClock, submit, syncView } from '../shared/us-sync-round.mjs?v=series-13';
import { games, gameArt, gameHeading, resultHeading } from './menu.mjs?v=series-13';
import { recordResult } from './score.mjs?v=clock-1';
import { confirmAction } from '../shared/action-confirm.mjs?v=1';
import { reportButton } from '../shared/question-report.mjs?v=feedback-6';

export function roundProgress(v, localPhase) {
  // On a shared phone the final pick can already have changed the score.
  // Keep the result private until everyone is looking at the screen.
  const personal = v.category !== 'split';
  const hideScore = localPhase && (personal || localPhase === 'handoff' || localPhase === 'sealed');
  return {
    round: personal ? `${v.turnIndex + 1} / ${v.totalTurns ?? v.hand.length} 回目` : `${v.turnIndex + 1} 回目`,
    turn: games[v.category].title,
    score: hideScore ? '' : personal ? `合計${v.totals[v.you.id]}点` : `成功${v.score}回・ハート${v.hearts}つ`,
    bell: v.category === 'clock',
  };
}

function oddVote(v, { name, escape, heading }, local) {
  const answer = id => escape(v.card.options[v.picks[id]]);
  const mine = !local && v.votedIds.includes(v.you.id);
  let body = `<p class="us-round-label">みんなの質問</p>${heading(usQuestionMarkup(v.card.prompt))}`;
  // A shared screen must not show whose question it was.
  if (!local) body += v.ownPrompt === v.card.prompt
    ? '<p>あなたも、みんなと同じ質問でした。</p>'
    : `<p class="us-goal">あなたがまぎれもの！ ばれないように話そう。</p><p>あなたの質問は「${escape(v.ownPrompt)}」でした。</p>`;
  body += mine
    ? `<p id="sync-instruction" tabindex="-1" role="status">投票を受け付けました。<br>${v.votedIds.length} / ${v.players.length} 人が投票済み</p>`
    : `<p id="sync-instruction">${local
      ? 'まぎれものは誰？ 答えた理由を聞いてから、せーので指をさそう。いちばん多く指された人を押してね。'
      : 'まぎれものは誰？ 答えた理由を聞いてから、ひとりに投票しよう。'}</p>`;
  const rows = v.players.map(({ id }) => {
    const row = `<span>${name(id)}${!local && id === v.you.id ? '（あなた）' : ''}</span><strong>${answer(id)}</strong>`;
    return `<li>${mine || (!local && id === v.you.id) ? `<div class="us-option">${row}</div>`
      : `<button type="button" class="us-option" data-action="${local ? 'sync-accuse' : 'sync-vote'}" data-sync-target="${id}" aria-haspopup="dialog">${row}</button>`}</li>`;
  }).join('');
  return `${body}<ul class="us-options us-suspects">${rows}</ul>
    ${local ? '<div class="us-actions"><button type="button" class="us-secondary" data-action="sync-accuse" data-sync-target="" aria-haspopup="dialog">同数で決まらなかった</button></div>' : ''}`;
}

// Clock: nothing on this screen may move at a steady pace while it is running.
function clockMarkup(v, { name, escape, heading, primary, wait }, local) {
  const top = `${heading(usQuestionMarkup(v.card.prompt))}<p class="us-goal us-clock-goal">目標<strong>${v.target}秒</strong></p>`;
  const done = id => v.pressedIds.includes(id);
  if (v.screen === 'clock-ready') return `${top}
    <p id="sync-instruction">話しながら、鐘が鳴る直前に押そう。<br>押す前に、ひとことは話してね。</p>
    ${v.interrupted ? '<p class="us-helper" role="status">画面を離れたので、最初から計り直します。</p>'
      : `<p class="us-helper">${local ? 'スマホは、みんなの手が届くところに。' : '通話中か、同じ場所で遊んでね。'}</p>`}
    <div class="us-actions">${v.you.host ? primary('3・2・1ではじめる', 'sync-clock') : wait}</div>`;

  if (v.screen === 'clock-run') {
    const counting = v.startsIn > 0;
    const mine = !local && done(v.you.id);
    const status = counting ? `<p class="us-countdown" data-countdown>${Math.ceil(v.startsIn / 1000)}</p>`
      : mine ? '<p id="sync-instruction" tabindex="-1" role="status">押しました！<br>まだの人に質問しよう。</p>'
      : `<p id="sync-instruction">鐘が鳴る直前に押そう！<br>${local ? '押した人は、質問する係。' : '質問されたら、答えてね。'}</p>`;
    const mark = id => done(id) ? '押した' : 'まだ';
    if (local) return `${top}<div class="us-clock-status">${status}</div><ul class="us-clock-buttons">${v.players.map(({ id }) =>
      `<li><button type="button" class="us-option" data-action="sync-press" data-sync-player="${id}" ${counting || done(id) ? 'disabled' : ''}><strong>${name(id)}</strong><small>${mark(id)}</small></button></li>`).join('')}</ul>`;
    return `${top}<div class="us-clock-status">${status}</div>
      ${mine ? '' : `<div class="us-actions"><button type="button" class="us-primary us-clock-press" data-action="sync-press" ${counting ? 'disabled' : ''}>今だ！</button></div>`}
      <ul class="us-clock-waiting" aria-label="押した人">${v.players.map(({ id }) =>
        `<li${done(id) ? ' class="is-pressed"' : ''}><span>${id === v.you.id ? 'あなた' : name(id)}</span><small>${mark(id)}</small></li>`).join('')}</ul>`;
  }

  // Closest first. Whoever the bell caught comes last.
  const rows = [...v.players].sort((a, b) => (v.pressed[a.id] ?? Infinity) - (v.pressed[b.id] ?? Infinity)).map(({ id }) => {
    const left = v.pressed[id];
    const points = clockPoints(left);
    const time = left == null ? '間に合わず' : `${((v.target * 10 - left) / 10).toFixed(1)}秒<small>残り${(left / 10).toFixed(1)}秒</small>`;
    return `<li><b>${name(id)}</b><span>${time}</span><strong>${points ? `＋${points}点` : '0点'}<small>計${v.totals[id]}点</small></strong></li>`;
  }).join('');
  const all = v.players.every(({ id }) => done(id));
  const best = Math.min(...Object.values(v.pressed));
  return `${heading(!all ? 'ボーン！' : best <= 20 ? 'ぴったり！' : '全員押した！')}
    <p>${usQuestionMarkup(v.card.prompt)}</p><p class="us-goal">目標　${v.target}秒</p>
    <ul class="us-tally us-clock-tally">${rows}</ul>
    <div class="us-actions">${v.you.host ? primary(isLastRound(v) ? '結果を見る' : '次のお題へ', 'sync-next') : wait}</div>`;
}

// The buttons sit under a discussion, so a stray tap must not end the round.
export function confirmVote({ dataset: { action, syncTarget } }, players, onConfirm) {
  const name = players.find(p => p.id === syncTarget)?.name;
  confirmAction(action === 'sync-vote' ? {
    title: `${name}さんに投票しますか？`,
    description: '投票したあとは変えられません。',
    confirmLabel: '投票する', onConfirm,
  } : {
    title: name ? `${name}の人に決めますか？` : '同数で決まりですか？',
    description: '決めると、まぎれものが誰だったかを公開します。',
    confirmLabel: '答え合わせをする', onConfirm,
  });
}

const heartRow = ({ hearts, maxHearts, score }) => `<p class="us-hearts">
  <span role="img" aria-label="ハート 残り${hearts}つ">${'♥'.repeat(hearts)}${'♡'.repeat(maxHearts - hearts)}</span> 成功${score}回</p>`;

// Solo: the group looks at one phone together and enters what everybody said.
function declaredMarkup(v, { name, escape, heading, primary }, option) {
  const next = v.players.find(p => !v.declaredIds.includes(p.id));
  return heading(usQuestionMarkup(v.card.prompt)) + (next
    ? `<p id="sync-instruction">せーので「これにする！」と宣言しよう。うそでもOK。</p>
      <p class="us-goal" role="status">${name(next.id)}の人は、どれを宣言した？</p>
      <ul class="us-options">${v.card.options.map((_, i) => option(i, 'sync-declare')).join('')}</ul>`
    : `<p id="sync-instruction">宣言がそろった！ 誰を信じる？<br>このあと、ひとりずつこっそり選ぼう。</p>
      <ul class="us-options us-declared">${v.card.options.map((_, i) => option(i)).join('')}</ul>
      <div class="us-actions">${primary('こっそり選びはじめる', 'sync-hide')}</div>`)
    + (v.declaredIds.length ? '<button type="button" class="us-text-button" data-action="sync-redeclare">宣言を入れ直す</button>' : '');
}

// Both modes render the same per-player view. Only a revealed view has picks.
export function roundMarkup(v, { primary, escape }, local = false) {
  const solo = v.category === 'solo';
  const odd = v.category === 'odd';
  const name = id => escape(v.players.find(p => p.id === id).name);
  const heading = text => `<h1 class="us-page-title" tabindex="-1">${text}</h1>`;
  const actions = body => `<div class="us-actions">${body}</div>`;
  const wait = '<p class="us-helper">ホストが進めるまで待ってね。</p>';

  if (v.screen === 'sync-results') {
    let results;
    if (v.endedEarly) results = `<p class="us-intro">途中で終了しました。今回は${v.category === 'split' ? '記録に残りません' : '勝敗なしです'}。</p>`;
    else if (v.category !== 'split') {
      const standings = v.standings ?? v.players.map(({ id, name }) => ({ name, points: v.totals[id] }));
      const sorted = [...standings].sort((a, b) => b.points - a.points);
      const winners = sorted.filter(p => p.points === sorted[0].points);
      const label = winners.length === sorted.length ? '全員引き分け！' : winners.map(p => escape(p.name)).join('・') + 'の勝ち！';
      results = `<p class="us-goal">${label}</p>
        <ol class="us-tally">${sorted.map(p => `<li><b>${escape(p.name)}</b><strong>${p.points}点</strong></li>`).join('')}</ol>`;
    } else results = recordResult(v);
    const next = v.you.host
      ? primary('次のゲームを選ぶ', local ? 'back-to-games' : 'lobby') +
        (v.players.length < minPlayers(v.category) ? ''
          : '<button class="us-secondary" type="button" data-action="sync-again">もう一度遊ぶ</button>')
      : wait;
    const room = local ? '' : '<button type="button" class="us-text-button" data-action="leave">ルームを出る</button>';
    return resultHeading(v.category, v.endedEarly) + results + actions(next + room);
  }

  const stage = (expression, body, owner = '') => `${owner}<div class="card-stage us-round-stage">
    ${v.category === 'solo' || v.category === 'split' ? reportButton(v.card.id, v.category, v.card.prompt) : ''}
    <div class="us-play">${gameArt(v.category, expression)}${body}</div>
  </div>`;
  if (v.category === 'clock') {
    const expression = v.screen === 'sync-reveal' ? 'reveal'
      : !local && v.pressedIds.includes(v.you.id) ? 'private' : '';
    return stage(expression, clockMarkup(v, { name, escape, heading, primary, wait }, local));
  }

  const { options, prompt } = v.card;
  const target = v.target == null ? '' : options.map((s, i) => `${escape(s)} ${i ? v.players.length - v.target : v.target}人`).join('・');
  let body;
  let expression = '';
  // Declarations stay next to the prizes while everybody decides whom to believe.
  const option = (index, action) => {
    const claims = Object.entries(v.declared ?? {}).filter(([, choice]) => choice === index)
      .map(([id]) => !local && id === v.you.id ? 'あなた' : name(id));
    const content = `<span>${escape(options[index])}${claims.length ? `<small>宣言　${claims.join('・')}</small>` : ''}</span>
      ${solo ? `<strong>${options.length - index}点</strong>` : ''}`;
    return `<li>${action ? `<button type="button" class="us-option" data-action="${action}" data-sync-choice="${index}">${content}</button>`
      : `<div class="us-option">${content}</div>`}</li>`;
  };
  const choices = action => `<ul class="us-options">${options.map((_, index) => option(index, action)).join('')}</ul>`;
  const received = (ids, noun, verb) => `<p id="sync-instruction" tabindex="-1" role="status">${noun}を受け付けました。<br>全員が${verb}まで待ってね。<br>${ids.length} / ${v.players.length} 人が${noun}済み</p>`;
  if (local === 'declare') {
    body = declaredMarkup(v, { name, escape, heading, primary }, option);
  } else if (v.screen === 'sync-declare') {
    const waiting = v.declaredIds.includes(v.you.id);
    if (waiting) expression = 'private';
    body = heading(usQuestionMarkup(prompt)) + (waiting ? received(v.declaredIds, '宣言', '宣言する')
      : `<p id="sync-instruction">まずは宣言。「これにする！」と全員に伝わるよ。うそでもOK。</p>
        ${choices('sync-declare')}
        <p class="us-helper">本当に選ぶのは、全員の宣言を見たあとです。</p>`);
  } else if (v.screen === 'sync-choose') {
    const blind = v.lead === v.you.id;
    const instruction = odd ? '質問は声に出さず、自分の答えをひとつ選ぼう。'
      : solo ? '本当に選ぶものを決めよう。<br>宣言どおりにひとりじめすると、さらに1点。'
      : blind ? 'あなたは本音役。好きな方を選んでね。'
      : `本音役は${name(v.lead)}。どちらを選びそう？`;
    const waiting = v.submittedIds.includes(v.you.id);
    if (waiting) expression = 'private';
    body = heading(usQuestionMarkup(prompt)) + (waiting
      ? received(v.submittedIds, '選択', '選ぶ')
      : `<p id="sync-instruction">${instruction}</p>${target ? `<p class="us-goal">目標　${target}</p>` : ''}
        ${choices('sync-submit')}
        <p class="us-helper">ひとつ選ぶと確定します。</p>`) + (solo || odd ? '' : heartRow(v));
  } else if (v.screen === 'sync-vote') {
    if (!local && v.votedIds.includes(v.you.id)) expression = 'private';
    body = oddVote(v, { name, escape, heading }, local);
  } else {
    const counts = options.map((_, i) => Object.values(v.picks).filter(n => n === i).length);
    const caught = odd && v.accused === v.odd;
    const rows = v.players.map(({ id }) => {
      const i = v.picks[id];
      const points = solo ? soloPoints(v, id) : (id === v.odd) === caught ? 0 : caught ? 1 : 2;
      const gain = points ? `＋${points}点` : solo ? 'かぶり 0点' : '0点';
      const kept = v.declared?.[id] === i;
      const claim = solo && v.declared[id] != null
        ? `<small>${kept ? `宣言どおり${points ? '<span>＋1点</span>' : ''}` : `宣言は「${escape(options[v.declared[id]])}」`}</small>` : '';
      const votes = odd && !local ? `<small>${Object.values(v.votes).filter(target => target === id).length}票</small>` : '';
      const role = id === v.lead ? '（本音役）' : id === v.odd ? '<small>まぎれもの</small>' : '';
      return `<li><b>${name(id)}${role}</b><span>${escape(options[i])}${votes}${claim}</span>
        ${solo || odd ? `<strong>${gain}<small>計${v.totals[id]}点</small></strong>` : ''}</li>`;
    }).join('');
    const diff = solo || odd ? 0 : Math.abs(counts[0] - v.target);
    const success = solo ? counts.includes(1) : diff === 0; // The odd one out always shows itself.
    if (success) expression = 'reveal';
    const verdict = odd ? (caught ? '見つけた！' : '逃げ切り！')
      : solo ? (success ? 'ひとりじめ成功！' : '全員かぶった！')
      : diff ? `あと${diff}人！` : 'ぴったり！';
    const next = isLastRound(v) ? '結果を見る' : '次のお題へ';
    body = heading(verdict) + (odd
      ? `<p class="us-goal">まぎれものは${name(v.odd)}${local ? 'の人' : 'さん'}</p>
        <dl class="us-questions"><div><dt>みんなの質問</dt><dd>${escape(prompt)}</dd></div>
        <div><dt>まぎれものの質問</dt><dd>${escape(v.oddPrompt)}</dd></div></dl>`
      : `<p>${usQuestionMarkup(prompt)}</p>`) +
      (solo || odd ? '' : `<p class="us-goal">目標　${target}</p><p>結果　${options.map((s,i) => escape(s) + ' ' + counts[i] + '人').join('・')}</p>${heartRow(v)}`) +
      `<ul class="us-tally">${rows}</ul>` + actions(v.you.host ? primary(next, 'sync-next') : wait);
  }
  const owner = local === 'declare' ? '<p class="us-turn">みんなで画面を見てね</p>'
    : local && v.screen === 'sync-choose' ? `<p class="us-turn">${name(v.you.id)}の人だけが画面を見てね</p>` : '';
  return stage(expression, body, owner);
}

export function createTogetherCards(category, ui, count = 4) {
  let game;
  let players;
  let phase = 'setup';
  let pending = [];
  let interrupted = false;
  const min = minPlayers(category);
  count = Math.max(min, count);
  const sizes = [2, 3, 4, 5, 6].filter(n => n >= min);
  function handoff() {
    // The blind player goes first, before the target has appeared on the phone.
    const first = Math.max(0, players.findIndex(p => p.id === game.lead));
    pending = [...players.slice(first), ...players.slice(0, first)];
    phase = 'handoff';
  }

  function startRound() {
    interrupted = false;
    if (game.screen === 'clock-ready') phase = 'clock';
    else if (game.screen === 'sync-declare') phase = 'declare';
    else handoff();
  }

  function render() {
    if (phase === 'setup') {
      const buttons = sizes.map(n =>
        `<button class="us-deck us-round" type="button" data-action="sync-count" data-count="${n}" aria-pressed="${n === count}">${n}人</button>`).join('');
      return `${gameHeading(category)}
        <fieldset class="us-fieldset"><legend>何人で遊ぶ？</legend><div class="us-rounds us-people">${buttons}</div></fieldset>
        <p class="us-intro">今スマホを持っている人が1番。時計回りに自分の番号を覚えてね。</p>
        <div class="us-start">${ui.primary(`${count}人ではじめる`, 'sync-start')}</div>
        <div class="us-actions"><button class="us-text-button" data-action="back-to-games" type="button">← ゲームを選び直す</button></div>`;
    }
    const player = phase === 'declare' ? null : pending[0];
    if (phase === 'handoff' || phase === 'sealed') {
      const pass = phase === 'handoff';
      return `<div class="us-turn-art">${gameArt(category, pass ? 'private' : '')}</div>
        <h1 class="us-page-title" tabindex="-1">${pass ? player.name + 'の人に渡してね' : '全員が選びました'}</h1>
        <p class="us-instruction">${pass ? '自分だけが画面を見てから、下のボタンを押してください。' : '画面をみんなに見せてね。'}</p>
        <div class="us-actions">${pass ? ui.primary(player.name + 'が受け取った', 'sync-ready') : ui.primary('せーので公開！', 'sync-reveal')}</div>`;
    }
    const you = { id: player?.id ?? players[0].id, host: true };
    if (phase === 'declare') return roundMarkup({ ...syncView(game, you.id), declared: game.declared, players, you }, ui, 'declare');
    return roundMarkup({ ...syncView(game, you.id), players, you, interrupted }, ui, true);
  }

  function handle({ dataset: { action, count: size, syncChoice, syncTarget, syncPlayer } }) {
    if (phase === 'setup' && action === 'sync-count' && sizes.includes(Number(size))) {
      count = Number(size);
    } else if ((phase === 'setup' && action === 'sync-start') || (phase === 'results' && action === 'sync-again')) {
      players = Array.from({ length: count }, (_, i) => ({ id: 'p' + (i + 1), name: (i + 1) + '番' }));
      game = deal(category, players, game);
      startRound();
    } else if (phase === 'clock' && action === 'sync-clock') {
      if (!startClock(game)) return false;
    } else if (phase === 'clock' && action === 'sync-press') {
      if (!press(game, syncPlayer)) return false;
      settleClock();
    } else if (phase === 'declare' && action === 'sync-declare') {
      const next = players.find(({ id }) => !Object.hasOwn(game.declared, id));
      if (!next || !declare(game, next.id, Number(syncChoice))) return false;
    } else if (phase === 'declare' && action === 'sync-redeclare') {
      if (!redeclare(game)) return false;
    } else if (phase === 'declare' && action === 'sync-hide' && game.screen === 'sync-choose') {
      handoff();
    } else if (phase === 'handoff' && action === 'sync-ready') {
      phase = 'pick';
    } else if (phase === 'pick' && action === 'sync-submit') {
      if (!submit(game, pending[0].id, Number(syncChoice))) return false;
      pending.shift();
      phase = pending.length ? 'handoff' : 'sealed';
    } else if (phase === 'sealed' && action === 'sync-reveal') {
      phase = game.screen === 'sync-vote' ? 'talk' : 'reveal';
    } else if (phase === 'talk' && action === 'sync-accuse') {
      if (!accuse(game, syncTarget || null)) return false;
      phase = 'reveal';
    } else if (phase === 'reveal' && action === 'sync-next' && Date.now() > settledAt + 700 && advance(game)) {
      if (game.screen === 'sync-results') phase = 'results';
      else startRound();
    } else return false;
    return true;
  }

  // The result replaces the buttons people are still reaching for.
  let settledAt = 0;
  function settleClock() {
    if (game.screen !== 'sync-reveal') return;
    phase = 'reveal';
    settledAt = Date.now();
  }

  return {
    render, handle, category,
    // The wait for the bell, or null while no clock is running.
    get clock() {
      const due = ringsAt(game);
      return due && { startsIn: Math.max(0, game.startsAt - Date.now()), bellIn: Math.max(0, due - Date.now()) };
    },
    get rang() { return category === 'clock' && phase === 'reveal' && Object.keys(game.pressed).length < players.length; },
    ring() {
      if (!ring(game)) return false;
      settleClock();
      return true;
    },
    // The timer can't be trusted while another app is in front.
    interrupt() {
      if (!ringsAt(game)) return false;
      rewindClock(game);
      interrupted = true;
      return true;
    },
    get players() { return players; },
    get count() { return count; },
    get progress() { return roundProgress(game, phase); },
    // The first moment the first question is on screen: time for the guide.
    get opening() {
      if (game?.turnIndex !== 0) return false;
      if (category === 'clock') return game.screen === 'clock-ready';
      if (category === 'solo') return phase === 'declare' && !Object.keys(game.declared).length;
      return phase === 'pick' && pending.length === players.length;
    },
    get active() { return !['setup', 'results'].includes(phase); },
  };
}
