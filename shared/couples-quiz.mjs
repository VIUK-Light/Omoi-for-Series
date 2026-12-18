import { openQuizGuide } from './couples-quiz-guide.mjs?v=3';

const roles = ['本音', 'おとり', 'はずれ'];
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');

// Drafts stay on this device until all three choices are confirmed.
export function createQuizUI({ escape, send, render }) {
  let key, picks, editing, custom, inputs, error, guess, guidedMatch;

  function clearDraft() {
    picks = [];
    editing = 0;
    custom = false;
    inputs = ['', '', ''];
    error = '';
    guess = null;
  }

  function reset() {
    key = guidedMatch = null;
    clearDraft();
  }
  reset();

  const button = (action, text, disabled = false, secondary = false) =>
    `<button type="button" class="${secondary ? 'text-button' : 'primary-button'}" data-quiz="${action}" ${disabled ? 'disabled' : ''}>${text}</button>`;
  const wait = text => `<p role="status" class="quiz-wait">${text}</p>`;
  const title = text => `<h1 tabindex="-1">${escape(text)}</h1>`;
  const prompt = text => `<h2 tabindex="-1">${text}</h2>`;
  const name = (v, id) => v.you.id === id ? 'あなた' : escape(v.partnerName) + 'さん';
  const option = (label, i, selected, hint = '') =>
    `<button type="button" class="quiz-option" data-quiz="pick" data-index="${i}" aria-pressed="${selected}">
      <span>${escape(label)}</span>${hint ? `<small>${hint}</small>` : `<span aria-hidden="true">${selected ? '✓' : ''}</span>`}</button>`;

  function customForm() {
    const tips = ['本当の答え', '相手が選びそうな答え', 'もうひとつの答え'];
    return `${prompt('3つとも自分で書く')}
      <p class="quiz-hint">同じ口調で、長さもそろえてみよう。各40文字まで。</p>
      <form class="quiz-custom">
        ${roles.map((role, i) => `<label>${role}<input class="online-join-input" type="text" data-index="${i}" required
          maxlength="40" autocomplete="off" placeholder="${tips[i]}" value="${escape(inputs[i])}"></label>`).join('')}
        ${error ? `<p class="error-message" role="alert">${error}</p>` : ''}
        <button type="submit" class="primary-button">この3つで出題する</button>
      </form>${button('presets', '候補に戻る', false, true)}`;
  }

  function writing(v) {
    if (v.submitted) return wait('3択を送りました。相手が作り終わるまで待ってね。');
    if (custom) return customForm();
    const write = button('write', '3つとも自分で書く', false, true);
    if (editing === null) {
      return `${prompt('送る前に確認')}
        <p class="quiz-hint">「はずれ」は自動で入ります。送るときに順番を混ぜます。</p>
        <div class="quiz-options">${picks.map((s, i) =>
          `<button type="button" data-quiz="edit" data-index="${i}" class="quiz-edit">
            <small>${roles[i]}</small><strong>${escape(s)}</strong><span>変更</span></button>`).join('')}</div>
        ${button('submit', 'この3つで出題する')}${write}`;
    }
    const complete = picks.length === 3;
    const options = v.suggestions.map((s, i) => {
      const taken = picks.indexOf(s);
      if (!complete && taken === 0 && editing === 1) return '';
      return option(s, i, taken === editing, taken >= 0 && taken !== editing ? roles[taken] + 'と交換' : '');
    });
    const headings = ['自分の本音をひとつ選ぼう', '相手が選びそうなおとりは？', 'はずれを選ぼう'];
    const hints = ['ふたりの候補は別々です。', '相手がこれを選ぶと、あなたに＋1点。', '相手が選んでも、どちらにも点は入りません。'];
    return `${!complete && editing === 1 ? `<div class="quiz-truth">本音　<strong>${escape(picks[0])}</strong>
        <button class="text-button" type="button" data-quiz="edit" data-index="0">変更</button></div>` : ''}
      ${prompt(headings[editing])}<p class="quiz-hint">${hints[editing]}</p>
      <div class="quiz-options">${options.join('')}</div>
      ${complete ? button('cancel', '変更しない', false, true) : write}`;
  }

  function scores(v, final = false) {
    const players = [v.you, v.players.find(p => p.id !== v.you.id)];
    return `<ul class="quiz-scores" aria-label="合計得点">${players.map(p => {
      let detail = '';
      if (final) {
        const correct = v.rounds.filter(r => r.entries.some(e => e.playerId === p.id && e.correct)).length;
        const fooled = v.rounds.filter(r => r.entries.some(e => e.playerId !== p.id && e.pickedDecoy)).length;
        detail = `<small>正解 ${correct}回<br>おとり成功 ${fooled}回</small>`;
      }
      return `<li>${name(v, p.id)}<strong>${v.points[p.id]}点</strong>${detail}</li>`;
    }).join('')}</ul>`;
  }

  function headline(v) {
    const you = v.entries.find(e => e.playerId === v.you.id);
    const other = v.entries.find(e => e !== you);
    if (you.correct && other.correct) return 'ふたりとも正解！';
    if (you.pickedDecoy && other.pickedDecoy) return 'お互いのおとりに引っかかった！';
    if (you.correct && other.pickedDecoy) return '正解＆おとり成功！';
    if (you.correct) return '相手の本音を見抜いた！';
    if (other.pickedDecoy) return 'おとり成功！';
    if (you.pickedDecoy) return 'おとりに引っかかった！';
    if (other.correct) return '本音を見抜かれた！';
    return 'ふたりとも、まさかのはずれ！';
  }

  function reveal(v, round) {
    const yours = round.entries.find(e => e.playerId === v.you.id);
    const other = round.entries.find(e => e !== yours);
    return `<div class="quiz-compare">${[[yours, other], [other, yours]].map(([player, partner]) => {
      const outcome = player.correct ? '正解　＋2点'
        : player.pickedDecoy ? `おとり！ ${name(v, partner.playerId)}に＋1点` : 'はずれ　0点';
      return `<div><h3>${name(v, player.playerId)}の予想<span>${outcome}</span></h3>
        <p>${escape(player.guess)}</p>
        ${player.correct ? '' : `<small>${name(v, partner.playerId)}の本音は「${escape(partner.thought)}」</small>`}</div>`;
    }).join('')}</div>`;
  }

  function content(v) {
    if (v.screen === 'quiz-ready') return `<p class="quiz-count">ふたりクイズ　全${v.total}問</p>
      ${title('相手の本音、見抜ける？')}
      <div class="quiz-preview"><span>最初のお題</span><p>${escape(v.prompt)}</p></div>
      <ul class="quiz-points">
        <li>相手の本音を当てる<strong>＋2点</strong></li>
        <li>自分のおとりを相手が選ぶ<strong>＋1点</strong></li>
      </ul>
      <p class="quiz-hint">はずれは0点。全${v.total}問の合計点で勝負！</p>
      ${v.ready ? wait('相手の準備を待っています。') : button('ready', '準備できた')}`;
    if (v.screen === 'quiz-results') {
      const best = Math.max(...Object.values(v.points));
      const winners = v.players.filter(p => v.points[p.id] === best);
      return `<p class="quiz-count">ふたりクイズ　全${v.total}問の結果</p>
        ${title(winners.length === 2 ? '引き分け！' : winners[0].name + 'さんの勝ち！')}${scores(v, true)}
        ${v.you.host ? button('again', 'もう一度遊ぶ') + button('lobby', '問題数や種類を変える', false, true) : wait('ホストが選ぶまで待ってね。')}
        <details><summary>全${v.total}問を振り返る</summary>${v.rounds.map(round =>
          `<h2>${escape(round.quizPrompt)}</h2>${reveal(v, round)}`).join('')}</details>`;
    }
    const partner = v.players.find(p => p.id !== v.you.id);
    const count = `<div class="quiz-count"><span>${v.turn + 1} / ${v.total}　${escape(v.theme)}</span>
      ${v.screen === 'quiz-revealed' ? '' : `<span class="quiz-standing">あなた ${v.points[v.you.id]} − ${v.points[partner.id]} 相手</span>`}</div>`;
    const question = count + title(v.prompt);
    if (v.screen === 'quiz-writing') return question + writing(v);
    if (v.screen === 'quiz-guess') {
      if (v.guess !== null) return question + wait('予想を送りました。相手が選んだら答え合わせ！');
      return `${question}${prompt(escape(v.partnerName) + 'さんの本音はどれ？')}
        <p class="quiz-hint">正解ならあなたに＋2点。おとりなら相手に＋1点。</p>
        <div class="quiz-options quiz-guess">${v.options.map((s, i) => option(s, i, guess === i)).join('')}</div>
        ${button('guess', '予想を送る', guess === null)}`;
    }
    return `${count}${title(headline(v))}<p class="quiz-recap-prompt">${escape(v.prompt)}</p>
      ${reveal(v, v)}${scores(v)}
      <p class="quiz-talk">${escape(v.followUp)}</p>
      ${v.you.host ? button('next', v.turn + 1 === v.total ? '結果を見る' : '次の問いへ') : wait('ホストが進めるまで待ってね。')}`;
  }

  function markup(v) {
    const turnKey = [v.match, v.turn, v.screen].join('/');
    if (key !== turnKey) { clearDraft(); key = turnKey; }
    return `<section class="couples-quiz">${content(v)}</section>`;
  }

  function showIntro(v) {
    // Going back to change the length should show the controls immediately.
    // The next match still gets its tutorial when both enter the ready screen.
    if (v.quizSelected && guidedMatch != null) return;
    if ((v.quizSelected || (v.screen === 'quiz-ready' && !v.ready)) && guidedMatch !== v.match) {
      guidedMatch = v.match;
      openQuizGuide(v.screen === 'quiz-ready' ? v.total : undefined);
    }
  }

  function handle(v, action, index) {
    const transmit = (type, fields = {}) => send({ type: 'quiz-' + type, match: v.match, turn: v.turn, ...fields });
    if (action === 'help') return openQuizGuide(v.screen === 'waiting' ? undefined : v.total);
    if (action === 'length') return transmit('length', { total: index });
    if (action === 'guess' && guess !== null) return transmit(action, { index: guess });
    if (['ready', 'again', 'lobby', 'next'].includes(action)) return transmit(action);
    error = '';
    let focus = 'h2';
    if (action === 'pick' && v.screen === 'quiz-guess') {
      guess = index;
      focus = `[data-index="${index}"]`;
    } else if (v.screen === 'quiz-writing' && !v.submitted) {
      if (action === 'write') custom = true;
      else if (action === 'presets') custom = false;
      else if (action === 'edit') editing = index;
      else if (action === 'cancel') editing = null;
      else if (action === 'pick') {
        const value = v.suggestions[index];
        const taken = picks.indexOf(value);
        if (taken >= 0) picks[taken] = picks[editing];
        picks[editing] = value;
        if (picks.length === 2) {
          const remaining = v.suggestions.filter(s => !picks.includes(s));
          picks.push(remaining[Math.floor(Math.random() * remaining.length)]);
        }
        editing = picks.length === 3 ? null : 1;
      } else if (action === 'custom') {
        const choices = inputs.map(s => s.trim());
        const normalized = choices.map(normalize);
        const invalid = normalized.findIndex((s, i) => !s || normalized.indexOf(s) !== i);
        if (invalid < 0) return transmit('submit', { choices });
        error = normalized[invalid] ? '同じ答えがあります。別の答えを入力してね。' : '答えを入力してね。';
        focus = `input[data-index="${invalid}"]`;
      } else if (action === 'submit' && editing === null) return transmit('submit', { choices: picks });
      else return;
    } else return;
    render();
    if (focus === 'h2') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector('.couples-quiz .quiz-options')?.classList.add('is-arriving');
    }
    document.querySelector('.couples-quiz ' + focus)?.focus({ preventScroll: !focus.startsWith('input') });
  }
  return { markup, showIntro, handle, reset, setInput(index, value) { inputs[index] = value; } };
}
