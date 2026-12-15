import { questionCardFrameMarkup } from '../shared/question-card.mjs?v=couples-live-2';

const wishes = [
  'のんびり店番をしたい',
  '自分たちも遊びたい',
  'お客さんと話したい',
  'だれも見たことのない店にしたい',
];
const fields = {
  product: { title: '何を売る？', label: '売るもの', ideas: ['焼きたてのおにぎり', '昼寝の時間', 'ひみつの地図'] },
  rule: { title: '変なルールをひとつ', label: '店のルール', ideas: ['注文はジェスチャーだけ', 'お客さんが値段を決める', '店員とじゃんけん。勝ったら店長交代！'] },
  name: { title: '店の名前は？', label: '店名', ideas: ['一日商店', 'よりみち堂', 'あしたは休み'] },
};

// One phone, one meeting. Never keep votes by player, or write a draft to storage.
export function createShopMeeting({ primary, escape }) {
  let screen = 'setup';
  let count = 4;
  let turn = 0;
  const picks = new Set();
  const plan = { product: '', rule: '', name: '' };
  let field;
  let draft = '';
  let returnTo;

  function button(label, action, extra = '', style = 'us-secondary') {
    return `<button class="${style}" type="button" data-action="${action}" ${extra}>${label}</button>`;
  }
  function card(title, body, actions, step) {
    const frame = questionCardFrameMarkup({
      id: `shop-${screen}-${field || ''}`, target: 'Us', className: 'us-question',
      frontLabel: 'もしも会議',
      frontContent: `<h1 class="question-text" id="main-question" tabindex="-1">${escape(title)}</h1>${body}`,
      backContent: '',
    });
    return `<p class="us-progress"><span>もしも会議</span><span>${step}</span></p>
      <div class="card-stage">${frame}</div><div class="us-actions">${actions}</div>`;
  }
  function options(items, action) {
    return `<div class="us-options">${items.map((item, index) =>
      button(escape(item), action, `data-index="${index}"${action === 'shop-idea' ? ` aria-pressed="${item === draft}"` : ''}`, 'us-option')).join('')}</div>`;
  }
  function input(label, placeholder) {
    return `<label class="us-custom-answer"><span class="us-answer-label">${label}</span>
      <input id="shop-draft" maxlength="32" autocomplete="off" placeholder="${escape(placeholder)}" value="${escape(draft)}"></label>`;
  }
  function validDraft() {
    return draft.trim() && draft.trim() !== plan[field];
  }
  function shop() {
    return ['product', 'rule'].map(key => `<div class="us-public-answer"><span class="us-answer-label">${fields[key].label}</span><p class="us-condition-copy">${escape(plan[key])}</p></div>`).join('');
  }
  function priorities() {
    return picks.size
      ? `<div class="us-public-answer"><span class="us-answer-label">みんなの希望</span>
         ${wishes.filter(wish => picks.has(wish)).map(wish => `<p>・${wish}</p>`).join('')}</div>`
      : '';
  }
  function render() {
    switch (screen) {
      case 'setup':
        return `<h1 class="us-page-title" tabindex="-1">もしも会議</h1>
          <p class="us-intro">このメンバーで、一日だけ店を開くなら？<br>一人ずつ希望をこっそり選んだら、みんなで店を考えよう。希望を開いたあと、ひとつだけ変えられます。</p>
          <fieldset class="us-fieldset"><legend>何人で遊ぶ？</legend><div class="us-rounds">
            ${[2, 3, 4, 5, 6].map(n => button(`${n}人`, 'shop-count', `data-count="${n}" aria-pressed="${n === count}"`, 'us-deck us-round')).join('')}
          </div></fieldset>
          <div class="us-start">${primary('会議をはじめる', 'shop-start')}</div>
          <p class="us-helper">スマホ1台。会議の内容は保存されません。<br>再読み込みすると最初に戻ります。</p>
          <div class="us-actions">${button('← あそびかたを選び直す', 'shop-exit', '', 'us-text-button')}</div>`;
      case 'handoff':
        return card(`${turn + 1}人目の人へ`, '<p class="us-question-reference">自分の番が来たら、ほかの人には画面を見せずに進んでください。</p>',
          primary('自分の希望を選ぶ', 'shop-ready'), `${turn + 1} / ${count} 人目`);
      case 'wish':
        return card('どんな店にしたい？', `<p class="us-reason">ひとつ選ぶと隠れます。あとで希望だけを名前なしで開きます。</p>${options(wishes, 'shop-wish')}`,
          button('パスする', 'shop-pass', '', 'us-text-button'), `${turn + 1} / ${count} 人目`);
      case 'edit': {
        const { title, label, ideas } = fields[field];
        const revising = returnTo === 'reveal';
        const prompt = revising ? `今の${label}：${escape(plan[field])}`
          : field === 'rule' ? `売るもの：${escape(plan.product)}` : 'ここからはみんなで画面を見て、相談しよう。';
        return card(title, `<p class="us-question-reference">${prompt}</p>
            ${options(ideas, 'shop-idea')}
            <div class="us-start">${input('選んだ案を直すか、自分たちで書こう', label)}</div>`,
          primary(revising ? 'これに変えて開店' : 'これに決める', 'shop-apply', validDraft() ? '' : 'disabled') +
          (returnTo ? button('変更をやめる', 'shop-cancel', '', 'us-text-button') : ''),
          revising ? 'ひとつだけ変更' : 'みんなで相談');
      }
      case 'review':
        return card('どんな名前にする？', shop() + input('店名（空欄なら「一日商店」）', '一日商店'),
          primary('みんなの希望を開く', 'shop-reveal') +
          ['product', 'rule'].map(key => button(`${fields[key].label}を選び直す`, 'shop-edit', `data-field="${key}"`, 'us-text-button')).join(''),
          'みんなで相談');
      case 'reveal':
        return card(plan.name, shop() + priorities() +
          `<p class="us-reason">${picks.size ? 'この店で、まだ叶っていない希望はある？' : 'もっと面白い店にするなら、どこを変える？'} ひとつだけ変えられます。</p>`,
          primary('ひとつ変える', 'shop-revise') + button('このまま開店', 'shop-open'), '希望を公開');
      case 'revise':
        return card('どこを変える？', Object.keys(fields).map(key =>
          `<div class="us-start">${button(`${fields[key].label}：${escape(plan[key])}`, 'shop-edit', `data-field="${key}"`, 'us-option')}</div>`).join(''),
          button('希望に戻る', 'shop-cancel'), 'ひとつだけ変更');
      case 'open':
        return card(plan.name, `<p class="question-category">本日限定、開店！</p>${shop()}`,
          primary('もう一店つくる', 'shop-again') + button('あそびかたに戻る', 'shop-exit'), '完成');
    }
  }
  function edit(key, back = null) {
    field = key;
    draft = plan[key];
    returnTo = back;
    screen = 'edit';
  }
  function open() {
    picks.clear();
    draft = '';
    screen = 'open';
  }
  function handle(button) {
    const { action, index } = button.dataset;
    switch (action) {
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
        if (action === 'shop-wish') picks.add(wishes[index]);
        turn++;
        if (turn < count) screen = 'handoff';
        else edit('product');
        break;
      case 'shop-idea': {
        const input = button.closest('main').querySelector('#shop-draft');
        input.value = fields[field].ideas[index];
        updateDraft(input);
        return false;
      }
      case 'shop-apply':
        if (!validDraft()) return false;
        plan[field] = draft.trim();
        if (returnTo === 'reveal') open();
        else if (!returnTo && field === 'product') edit('rule');
        else { draft = plan.name; screen = 'review'; }
        break;
      case 'shop-edit':
        if (screen === 'review') plan.name = draft;
        edit(button.dataset.field, screen === 'review' ? 'review' : 'reveal');
        break;
      case 'shop-cancel':
        screen = screen === 'revise' ? 'reveal' : returnTo;
        draft = plan.name;
        break;
      case 'shop-reveal':
        plan.name = draft.trim() || '一日商店';
        screen = 'reveal';
        break;
      case 'shop-revise': screen = 'revise'; break;
      case 'shop-open': open(); break;
      default: return false;
    }
    return true;
  }
  function updateDraft(input) {
    draft = input.value;
    if (screen === 'edit') {
      const main = input.closest('main');
      main.querySelector('[data-action="shop-apply"]').disabled = !validDraft();
      for (const idea of main.querySelectorAll('[data-action="shop-idea"]')) {
        idea.setAttribute('aria-pressed', String(idea.textContent === draft));
      }
    }
  }
  return { render, handle, updateDraft, get active() { return screen !== 'setup'; } };
}
