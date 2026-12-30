import { feedbackButton } from './question-report.mjs?v=feedback-3';
import { quizQuestionMarkup } from './display-copy/quiz.mjs';

const roles = ['本音', 'おとり', 'はずれ'];
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/\s/g, '');
const sameAnswer = (a, b) => normalize(a) === normalize(b);
const duplicateError = '同じ答えがあります。別の答えを入力してね。';

// Drafts stay on this device until all three choices are confirmed.
export function createQuizUI({ escape, send, render }) {
  let key, picks, editing, bulk, inputs, autoMiss, error, guess;

  function clearDraft() {
    picks = ['', '', ''];
    editing = 0;
    bulk = false;
    inputs = [...picks];
    autoMiss = false;
    error = '';
    guess = null;
  }

  function reset() {
    key = null;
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

  const errorMessage = () => error ? `<p class="error-message" role="alert">${error}</p>` : '';

  function inputAction() {
    if (!bulk) return { label: '決定', disabled: !inputs[editing].trim() };
    const [truth, decoy, miss] = inputs.map(s => s.trim());
    if (!truth || !decoy) return { label: '残りを選ぶ', disabled: !truth && !decoy && !miss };
    return { label: miss ? 'この3つで出題する' : 'はずれを自動で入れる', disabled: false };
  }

  function inputButton() {
    const { label, disabled } = inputAction();
    return `<button type="submit" class="primary-button" ${disabled ? 'disabled' : ''}>${label}</button>`;
  }

  function bulkForm() {
    const tips = ['本当の答え', '相手が選びそうな答え', 'もうひとつの答え'];
    return `${prompt(editing === null ? 'まとめて編集' : 'まとめて入力')}
      <p class="quiz-hint">書きたいところだけでOK。各40文字まで。</p>
      <form class="quiz-custom">
        ${roles.map((role, i) => `<label>${role}<input class="online-join-input" type="text" data-index="${i}"
          maxlength="40" autocomplete="off" placeholder="${tips[i]}" value="${escape(inputs[i])}"></label>`).join('')}
        ${errorMessage()}
        ${inputButton()}
      </form>${button('presets', editing === null ? '確認に戻る' : '候補に戻る', false, true)}`;
  }

  function singleForm() {
    return `<form class="quiz-free">
      <input class="online-join-input" data-index="${editing}" required maxlength="40" autocomplete="off"
        aria-label="${roles[editing]}を自分で書く" placeholder="自分で書く（40文字まで）" value="${escape(inputs[editing])}">
      ${inputButton()}
      ${errorMessage()}
    </form>`;
  }

  function candidates(v) {
    if (!picks.every(Boolean)) return v.suggestions;
    // 自分で入力した答えも、他の役割と交換できるようにする。
    const extra = picks.filter((s, i) => i !== editing && !v.suggestions.some(t => sameAnswer(s, t)));
    return [...v.suggestions, ...extra];
  }

  function advance(v) {
    // 本音とおとりは本人が決める。はずれだけ、空欄なら候補から補う。
    if (picks[0] && picks[1] && !picks[2]) {
      const remaining = v.suggestions.filter(s => !picks.some(t => sameAnswer(s, t)));
      picks[2] = remaining[Math.floor(Math.random() * remaining.length)];
      autoMiss = true;
    }
    inputs = [...picks];
    editing = !picks[0] ? 0 : !picks[1] ? 1 : null;
    bulk = false;
  }

  function choose(v, value) {
    const taken = picks.findIndex(s => sameAnswer(s, value));
    if (editing === 2 || taken === 2) autoMiss = false;
    if (taken >= 0 && taken !== editing) {
      [picks[taken], picks[editing]] = [picks[editing], picks[taken]];
    } else picks[editing] = value;
    advance(v);
  }

  function writing(v) {
    if (v.submitted) return wait('3択を送りました。相手が作り終わるまで待ってね。');
    if (bulk) return bulkForm();
    const write = button('write', editing === null ? 'まとめて編集' : 'まとめて入力', false, true);
    if (editing === null) {
      return `${prompt('送る前に確認')}
        ${autoMiss ? '<p class="quiz-hint">「はずれ」は自動で入ります。</p>' : ''}
        <div class="quiz-options">${picks.map((s, i) =>
          `<button type="button" data-quiz="edit" data-index="${i}" class="quiz-edit">
            <small>${roles[i]}</small><strong>${escape(s)}</strong><span>変更</span></button>`).join('')}</div>
        ${button('submit', 'この3つで出題する')}${write}`;
    }
    const complete = picks.every(Boolean);
    const options = candidates(v).map((s, i) => {
      const taken = picks.findIndex(t => sameAnswer(s, t));
      if (!complete && taken >= 0 && taken !== editing) return '';
      return option(s, i, taken === editing, taken >= 0 && taken !== editing ? roles[taken] + 'と交換' : '');
    });
    const [heading, hint] = [
      ['自分の本音は？'],
      ['相手が選びそうなおとりは？', '相手がこれを選ぶと、あなたに＋1点。'],
      ['はずれを選ぼう', '相手が選んでも、どちらにも点は入りません。'],
    ][editing];
    const chosen = complete ? '' : picks.map((s, i) => !s || i === editing ? '' :
      `<div class="quiz-truth">${roles[i]}　<strong>${escape(s)}</strong>
        <button class="text-button" type="button" data-quiz="edit" data-index="${i}" aria-label="${roles[i]}を変更">変更</button></div>`).join('');
    return `${chosen}
      ${prompt(heading)}${hint ? `<p class="quiz-hint">${hint}</p>` : ''}
      <div class="quiz-options">${options.join('')}</div>
      ${singleForm()}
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
      <div class="quiz-preview"><span>最初のお題</span><p>${quizQuestionMarkup(v.prompt)}</p></div>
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
        ${feedbackButton}<details><summary>全${v.total}問を振り返る</summary>${v.rounds.map(round =>
          `<h2>${quizQuestionMarkup(round.quizPrompt)}</h2>${reveal(v, round)}`).join('')}</details>`;
    }
    const partner = v.players.find(p => p.id !== v.you.id);
    const count = `<div class="quiz-count"><span>${v.turn + 1} / ${v.total}　${escape(v.theme)}</span>
      ${v.screen === 'quiz-revealed' ? '' : `<span class="quiz-standing">あなた ${v.points[v.you.id]} − ${v.points[partner.id]} 相手</span>`}</div>`;
    const question = count + `<h1 tabindex="-1">${quizQuestionMarkup(v.prompt)}</h1>`;
    if (v.screen === 'quiz-writing') return question + writing(v);
    if (v.screen === 'quiz-guess') {
      if (v.guess !== null) return question + wait('予想を送りました。相手が選んだら答え合わせ！');
      return `${question}${prompt(escape(v.partnerName) + 'さんの本音はどれ？')}
        <p class="quiz-hint">正解ならあなたに＋2点。おとりなら相手に＋1点。</p>
        <div class="quiz-options quiz-guess">${v.options.map((s, i) => option(s, i, guess === i)).join('')}</div>
        ${button('guess', '予想を送る', guess === null)}`;
    }
    return `${count}${title(headline(v))}<p class="quiz-recap-prompt">${quizQuestionMarkup(v.prompt)}</p>
      ${reveal(v, v)}${scores(v)}
      <p class="quiz-talk">${quizQuestionMarkup(v.followUp)}</p>
      ${v.you.host ? button('next', v.turn + 1 === v.total ? '結果を見る' : '次の問いへ') : wait('ホストが進めるまで待ってね。')}`;
  }

  function markup(v) {
    const turnKey = [v.match, v.turn, v.screen].join('/');
    if (key !== turnKey) { clearDraft(); key = turnKey; }
    return `<section class="couples-quiz">${content(v)}</section>`;
  }

  function handle(v, action, index) {
    const transmit = (type, fields = {}) => send({ type: 'quiz-' + type, match: v.match, turn: v.turn, ...fields });
    if (action === 'length') return transmit('length', { total: index });
    if (action === 'guess' && guess !== null) return transmit(action, { index: guess });
    if (['ready', 'again', 'lobby', 'next'].includes(action)) return transmit(action);
    error = '';
    let focus = 'h2';
    if (action === 'pick' && v.screen === 'quiz-guess') {
      guess = index;
      focus = `[data-index="${index}"]`;
    } else if (v.screen === 'quiz-writing' && !v.submitted) {
      if (action === 'write') bulk = true;
      else if (action === 'presets') bulk = false;
      else if (action === 'edit') {
        editing = index;
        inputs[editing] = v.suggestions.includes(picks[editing]) ? '' : picks[editing];
      } else if (action === 'cancel') {
        inputs[editing] = picks[editing];
        editing = null;
      } else if (action === 'pick') {
        choose(v, candidates(v)[index]);
      } else if (action === 'enter') {
        const value = inputs[editing].trim();
        if (!normalize(value)) error = '答えを入力してね。';
        else if (picks.some((s, i) => i !== editing && sameAnswer(s, value))) error = duplicateError;
        if (error) focus = '.quiz-free input';
        else choose(v, value);
      } else if (action === 'custom') {
        const choices = inputs.map(s => s.trim());
        const normalized = choices.map(normalize);
        const invalid = normalized.findIndex((s, i) => s && normalized.indexOf(s) !== i);
        if (invalid >= 0) {
          error = duplicateError;
          focus = `.quiz-custom input[data-index="${invalid}"]`;
        } else if (choices.every(Boolean)) return transmit('submit', { choices });
        else {
          if (choices[2] !== picks[2]) autoMiss = false;
          picks = choices;
          advance(v);
        }
      } else if (action === 'submit' && editing === null) return transmit('submit', { choices: picks });
      else return;
    } else return;
    render();
    if (focus === 'h2') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector('.couples-quiz .quiz-options')?.classList.add('is-arriving');
    }
    document.querySelector('.couples-quiz ' + focus)?.focus({ preventScroll: !error });
  }
  function setInput(input) {
    inputs[Number(input.dataset.index)] = input.value;
    error = '';
    input.form.querySelector('[role="alert"]')?.remove();
    const submit = input.form.querySelector('[type="submit"]');
    const { disabled, label } = inputAction();
    submit.disabled = disabled;
    if (submit.textContent !== label) submit.textContent = label;
  }

  return { markup, handle, reset, setInput };
}
