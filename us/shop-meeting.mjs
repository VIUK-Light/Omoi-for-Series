import { questionCardFrameMarkup } from '../shared/question-card.mjs?v=couples-live-2';
import { MEETING_THEMES } from './meeting-themes.mjs?v=us-games-2';

// One phone, one meeting. Never keep votes by player, or write a draft to storage.
export function createShopMeeting({ primary, escape }) {
  let screen = 'setup';
  let theme = MEETING_THEMES[0];
  let count = 4;
  let turn = 0;
  let yes = 0;
  let votes = 0;
  const picks = new Set();
  let plan = {};
  let field;
  let draft = '';
  let returnTo;

  function button(label, action, extra = '', style = 'us-secondary') {
    return `<button class="${style}" type="button" data-action="${action}" ${extra}>${label}</button>`;
  }
  function card(title, body, actions, step) {
    const frame = questionCardFrameMarkup({
      id: `meeting-${theme.id}-${screen}-${field?.key || ''}`, target: 'Us', className: 'us-question',
      frontLabel: 'もしも会議',
      frontContent: `<h1 class="question-text" id="main-question" tabindex="-1">${escape(title)}</h1>${body}`,
      backContent: '',
    });
    return `<p class="us-progress"><span>${theme.title}</span><span>${step}</span></p>
      <div class="card-stage">${frame}</div><div class="us-actions">${actions}</div>`;
  }
  function options(items, action) {
    return `<div class="us-options">${items.map((item, index) =>
      button(escape(item), action, `data-index="${index}"${action === 'shop-idea' ? ` aria-pressed="${item === draft}"` : ''}`, 'us-option')).join('')}</div>`;
  }
  function editor(label) {
    return `${options(field.ideas, 'shop-idea')}<label class="us-custom-answer us-start">
      <span class="us-answer-label">${label}</span>
      <input id="shop-draft" maxlength="32" autocomplete="off" placeholder="${field.label}" value="${escape(draft)}"></label>`;
  }
  function validDraft() {
    return draft.trim() && draft.trim() !== plan[field.key];
  }
  function summary() {
    return theme.fields.slice(0, 2).map(({ key, label }) =>
      `<div class="us-public-answer"><span class="us-answer-label">${label}</span><p class="us-condition-copy">${escape(plan[key])}</p></div>`).join('');
  }
  function priorities() {
    // Use the printed order, never the order in which the wishes were picked.
    return picks.size
      ? `<div class="us-public-answer"><span class="us-answer-label">みんなの希望</span>
         ${theme.wishes.filter(wish => picks.has(wish)).map(wish => `<p>・${escape(wish)}</p>`).join('')}</div>`
      : '';
  }
  function example() {
    return `<strong>例　${theme.example[0]}</strong><p>${theme.example[1]}</p>`;
  }
  function verdict() {
    if (!votes) return '<p class="us-goal">投票がなかったので勝敗なし</p>';
    return `<div class="us-result"><strong>${yes === votes ? '全員賛成！ みんなの勝ち！' : '今回は負け…'}</strong>
      <p>賛成　${yes} / ${votes} 票</p>
      <span>${yes === votes ? 'この案に決定！' : `あと${votes - yes}票で全員賛成！`}</span></div>`;
  }
  function render() {
    const [first, second, name] = theme.fields;
    switch (screen) {
      case 'setup':
        return `<h1 class="us-page-title" tabindex="-1">もしも会議</h1>
          <p class="us-goal">秘密の希望を叶えて、全員が賛成したら勝ち！</p>
          <p class="us-intro">一人ずつこっそり希望を選び、みんなで案を作ろう。希望を公開したあと、直せるのは1か所だけ。最後は一人ずつ投票！ パスは票に数えません。</p>
          <div class="us-example">${example()}</div>
          <fieldset class="us-fieldset"><legend>何を考える？</legend><div class="us-theme-list">
            ${MEETING_THEMES.map(item => button(item.title, 'shop-theme', `data-theme="${item.id}" aria-pressed="${theme === item}"`, 'us-deck')).join('')}
          </div><p class="us-theme-prompt" aria-live="polite">${theme.prompt}</p></fieldset>
          <fieldset class="us-fieldset"><legend>何人で遊ぶ？</legend><div class="us-rounds us-people">
            ${[2, 3, 4, 5, 6].map(n => button(`${n}人`, 'shop-count', `data-count="${n}" aria-pressed="${n === count}"`, 'us-deck us-round')).join('')}
          </div></fieldset>
          <div class="us-start">${primary('会議をはじめる', 'shop-start')}</div>
          <p class="us-helper">スマホ1台。会議の内容は保存されません。<br>再読み込みすると最初に戻ります。</p>
          <div class="us-actions">${button('← あそびかたを選び直す', 'shop-exit', '', 'us-text-button')}</div>`;
      case 'handoff':
        return card(`${turn + 1}人目の人へ`, '<p class="us-question-reference">自分の番が来たら、ほかの人には画面を見せずに進んでください。</p>',
          primary('自分の希望を選ぶ', 'shop-ready'), `${turn + 1} / ${count} 人目`);
      case 'wish':
        return card(theme.wishPrompt, `<p class="us-reason">選ぶとすぐに隠れます。<br>あとで希望だけを開きます。</p>${options(theme.wishes, 'shop-wish')}`,
          button('パスする', 'shop-pass', '', 'us-text-button'), `${turn + 1} / ${count} 人目`);
      case 'edit': {
        const revising = returnTo === 'reveal';
        const hint = revising ? `今の${field.label}：${escape(plan[field.key])}`
          : field === second ? `${first.label}：${escape(plan[first.key])}` : 'ここからはみんなで相談。自分の希望はまだ秘密だよ。';
        return card(field.title, `<p class="us-question-reference">${hint}</p>${editor('選んだ案を直すか、自分たちで書こう')}`,
          primary(revising ? 'これに変えて投票へ' : 'これに決める', 'shop-apply', validDraft() ? '' : 'disabled') +
          (returnTo ? button('変更をやめる', 'shop-cancel', '', 'us-text-button') : ''),
          revising ? 'ひとつだけ変更' : 'みんなで相談');
      }
      case 'review':
        return card(name.title, summary() + editor(`${name.label}（空欄なら「${name.ideas[0]}」）`),
          primary('みんなの希望を開く', 'shop-reveal') +
          [first, second].map(item => button(`${item.label}を選び直す`, 'shop-edit', `data-field="${item.key}"`, 'us-text-button')).join(''),
          'みんなで相談');
      case 'reveal':
        return card(plan.name, summary() + priorities() +
          `<p class="us-reason">${picks.size ? 'まだ叶っていない希望はある？' : 'もっと面白くするなら、どこを変える？'}<br>ひとつだけ変えられます。</p>`,
          primary('1か所変える', 'shop-revise') + button('この案で投票へ', 'shop-open'), '希望を公開');
      case 'revise':
        return card('どこを変える？', theme.fields.map(({ key, label }) =>
          `<div class="us-start">${button(`${label}：${escape(plan[key])}`, 'shop-edit', `data-field="${key}"`, 'us-option')}</div>`).join(''),
          button('希望に戻る', 'shop-cancel'), 'ひとつだけ変更');
      case 'ballot':
        return card(`${turn + 1}人目の人へ`, '<p class="us-question-reference">自分だけが画面を見て、完成した案に投票しよう。最後に賛成の票数を発表します。</p>',
          primary('案を見て投票する', 'shop-ballot'), `投票　${turn + 1} / ${count} 人目`);
      case 'vote':
        return card(plan.name, summary() + '<p class="us-reason">自分の希望は叶った？ この案に賛成か反対か、選ぶと票が隠れます。</p>',
          `<div class="us-predictions">${primary('賛成', 'shop-yes')}${primary('反対', 'shop-no')}</div>` + button('パスする', 'shop-abstain', '', 'us-text-button'),
          `投票　${turn + 1} / ${count} 人目`);
      case 'tally':
        return card('投票終了！', '<p class="us-question-reference">画面をみんなに見せよう。投票した人が全員賛成なら勝ち！</p>',
          primary('結果を見る', 'shop-result'), '開票前');
      case 'open':
        return card(plan.name, `${verdict()}
          <p class="question-category">${theme.finish}</p>${summary()}`,
          primary('もう一度会議する', 'shop-again') + button('あそびかたに戻る', 'shop-exit'), '完成');
    }
  }
  function edit(item, back = null) {
    field = item;
    draft = plan[field.key] || '';
    returnTo = back;
    screen = 'edit';
  }
  function review() {
    field = theme.fields[2];
    draft = plan.name || '';
    screen = 'review';
  }
  function beginVoting() {
    picks.clear();
    draft = '';
    turn = 0;
    screen = 'ballot';
  }
  function handle(button) {
    const { action, index } = button.dataset;
    const [first, second] = theme.fields;
    switch (action) {
      case 'shop-theme':
        theme = MEETING_THEMES.find(item => item.id === button.dataset.theme);
        button.closest('main').querySelector('.us-example').innerHTML = example();
        button.closest('fieldset').querySelector('.us-theme-prompt').textContent = theme.prompt;
        for (const option of button.closest('fieldset').querySelectorAll('[data-theme]')) {
          option.setAttribute('aria-pressed', String(button === option));
        }
        return false;
      case 'shop-count':
        count = Number(button.dataset.count);
        for (const option of button.closest('fieldset').querySelectorAll('[data-count]')) {
          option.setAttribute('aria-pressed', String(button === option));
        }
        return false;
      case 'shop-start': screen = 'handoff'; break;
      case 'shop-ready': screen = 'wish'; break;
      case 'shop-wish':
      case 'shop-pass':
        if (action === 'shop-wish') picks.add(theme.wishes[index]);
        turn++;
        if (turn < count) screen = 'handoff';
        else edit(first);
        break;
      case 'shop-idea': {
        const input = button.closest('main').querySelector('#shop-draft');
        input.value = field.ideas[index];
        updateDraft(input);
        return false;
      }
      case 'shop-apply':
        if (!validDraft()) return false;
        plan[field.key] = draft.trim();
        if (returnTo === 'reveal') beginVoting();
        else if (!returnTo && field === first) edit(second);
        else review();
        break;
      case 'shop-edit':
        if (screen === 'review') plan.name = draft;
        edit(theme.fields.find(item => item.key === button.dataset.field), screen === 'review' ? 'review' : 'reveal');
        break;
      case 'shop-cancel':
        if (screen === 'edit' && returnTo === 'review') review();
        else screen = 'reveal';
        break;
      case 'shop-reveal':
        plan.name = draft.trim() || field.ideas[0];
        draft = '';
        screen = 'reveal';
        break;
      case 'shop-revise': screen = 'revise'; break;
      case 'shop-open': beginVoting(); break;
      case 'shop-ballot': screen = 'vote'; break;
      case 'shop-yes':
      case 'shop-no':
      case 'shop-abstain':
        if (action === 'shop-yes') yes++;
        if (action !== 'shop-abstain') votes++;
        turn++;
        screen = turn < count ? 'ballot' : 'tally';
        break;
      case 'shop-result': screen = 'open'; break;
      case 'shop-again':
        yes = votes = 0;
        plan = {};
        field = returnTo = undefined;
        turn = 0;
        screen = 'setup';
        break;
      default: return false;
    }
    return true;
  }
  function updateDraft(input) {
    draft = input.value;
    const main = input.closest('main');
    if (screen === 'edit') main.querySelector('[data-action="shop-apply"]').disabled = !validDraft();
    for (const idea of main.querySelectorAll('[data-action="shop-idea"]')) {
      idea.setAttribute('aria-pressed', String(idea.textContent === draft));
    }
  }
  return { render, handle, updateDraft, get active() { return screen !== 'setup'; } };
}
