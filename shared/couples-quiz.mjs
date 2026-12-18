// Drafts stay on this device until all three choices are confirmed.
export function createQuizUI({ escape, send, render }) {
  let key, truth, decoys, custom, input, error, guess;
  function reset() {
    key = null;
    truth = input = error = '';
    decoys = [];
    custom = [];
    guess = null;
  }
  reset();

  const button = (action, text, disabled = false, secondary = false) =>
    `<button type="button" class="${secondary ? 'text-button' : 'primary-button'}" data-quiz="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`;
  const wait = text => `<p role="status" class="quiz-wait">${text}</p>`;
  const answers = v => [...v.suggestions, ...custom];
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');
  const title = text => `<h1 tabindex="-1">${escape(text)}</h1>`;
  const option = (label, i, selected, disabled = false) =>
    `<button type="button" class="quiz-option" data-quiz="pick" data-index="${i}" aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>
      <span>${escape(label)}</span><span aria-hidden="true">${selected ? '✓' : ''}</span></button>`;

  function writing(v) {
    if (v.submitted) return wait('送信しました。相手が選ぶまで待ってね。');
    const full = decoys.length === 2;
    const options = answers(v).map((s, i) => s === truth ? '' : option(s, i, decoys.includes(s), full && !decoys.includes(s)));
    return `${truth ? `<p class="quiz-truth">本当の答え　<strong>${escape(truth)}</strong> ${button('back', '変更', false, true)}</p>` : ''}
      <h2>${truth ? '相手を惑わす答えを2つ' : '本当の答えを1つ'}${truth ? `<span>${decoys.length} / 2</span>` : ''}</h2>
      <div class="quiz-options">${options.join('')}</div>
      ${full ? '' : `<form class="quiz-custom">
        <input class="online-join-input" type="text" maxlength="40" autocomplete="off" aria-label="自分で書く" placeholder="自分で書く（40文字まで）" value="${escape(input)}">
        <button type="submit" class="secondary-button">追加</button></form>`}
      ${error ? `<p class="error-message" role="alert">${error}</p>` : ''}
      ${truth ? button('submit', 'この3つで出題する', !full) : ''}`;
  }

  function scores(v) {
    return `<ul class="quiz-scores">${v.players.map(p => `<li>${escape(p.name)}<strong>${v.points[p.id]}点</strong></li>`).join('')}</ul>`;
  }
  function reveal(v, round) {
    const yours = round.entries.find(e => e.playerId === v.you.id);
    const other = round.entries.find(e => e.playerId !== v.you.id);
    return `<div class="quiz-compare">${[[yours, other], [other, yours]].map(([player, partner]) =>
      `<div><h3>${player === yours ? 'あなた' : escape(player.name) + 'さん'}の予想<span>${player.correct ? '正解 ＋1点' : 'はずれ'}</span></h3>
      <p>${escape(player.guess)}</p>${player.correct ? '' : `<small>本当の答えは「${escape(partner.thought)}」</small>`}</div>`).join('')}</div>`;
  }

  function content(v) {
    if (v.screen === 'quiz-ready') return `${title('ふたりクイズ')}
      <ol class="quiz-rules"><li>本当の答えを1つ、相手を惑わす答えを2つ選びます。自分で書いてもOK。</li>
      <li>順番を混ぜた3つの中から、相手の本当の答えを当てよう。</li>
      <li>正解すると1点。全${v.total}問で多く当てた人の勝ち！</li></ol>
      ${v.ready ? wait('相手の準備を待っています。') : button('ready', '準備できた')}`;
    if (v.screen === 'quiz-results') {
      const best = Math.max(...Object.values(v.points));
      const winners = v.players.filter(p => v.points[p.id] === best);
      return `${title(winners.length === 2 ? '引き分け！' : winners[0].name + 'さんの勝ち！')}${scores(v)}
        ${v.you.host ? button('again', 'もう一度遊ぶ') + button('lobby', '質問の種類を変える', false, true) : wait('ホストが選ぶまで待ってね。')}
        <details><summary>全${v.total}問を振り返る</summary>${v.rounds.map(round =>
          `<h2>${escape(round.quizPrompt)}</h2>${reveal(v, round)}`).join('')}</details>`;
    }
    const question = `<p class="quiz-count">ふたりクイズ　${v.turn + 1} / ${v.total}</p>${title(v.prompt)}`;
    if (v.screen === 'quiz-writing') return question + writing(v);
    if (v.screen === 'quiz-guess') {
      if (v.guess !== null) return question + wait('予想を送りました。相手の予想を待っています。');
      return `${question}<h2>${escape(v.partnerName)}さんの本当の答えは？</h2>
        <div class="quiz-options">${v.options.map((s, i) => option(s, i, guess === i)).join('')}</div>
        ${button('guess', '予想を送る', guess === null)}`;
    }
    return question + reveal(v, v) + scores(v) + (v.you.host
      ? button('next', v.turn + 1 === v.total ? '結果を見る' : '次の問いへ') : wait('ホストが進めるまで待ってね。'));
  }

  function markup(v) {
    const turnKey = [v.match, v.turn, v.screen].join('/');
    if (key !== turnKey) { reset(); key = turnKey; }
    return `<section class="couples-quiz">${content(v)}</section>`;
  }

  function handle(v, action, index) {
    const transmit = (type, fields = {}) => send({ type: 'quiz-' + type, match: v.match, turn: v.turn, ...fields });
    error = '';
    let focus = 'h1';
    if (action === 'back') {
      truth = input = '';
      decoys = [];
    } else if (action === 'pick' && v.screen === 'quiz-guess') {
      guess = index;
      focus = `[data-index="${index}"]`;
    } else if (action === 'pick' || action === 'custom') {
      const list = answers(v);
      const value = action === 'custom' ? input.trim() : list[index];
      if (!normalize(value || '') || (action === 'custom' && list.some(s => normalize(s) === normalize(value)))) {
        error = value ? '同じ答えがあります。別の答えを入力してね。' : '答えを入力してね。';
        focus = 'input';
      } else {
        if (action === 'custom') { index = list.length; custom.push(value); }
        input = '';
        if (!truth) truth = value;
        else {
          decoys = decoys.includes(value) ? decoys.filter(s => s !== value) : [...decoys, value];
          focus = `[data-index="${index}"]`;
        }
      }
    } else if (action === 'submit') return transmit(action, { choices: [truth, ...decoys] });
    else if (action === 'guess') return transmit(action, { index: guess });
    else return transmit(action);
    render();
    document.querySelector('.couples-quiz ' + focus)?.focus({ preventScroll: focus !== 'h1' });
  }
  return { markup, handle, reset, setInput(value) { input = value; } };
}
