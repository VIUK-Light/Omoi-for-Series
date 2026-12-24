import { hasSeenGuide, rememberGuide } from './first-visit.mjs';

const guides = {
  couples: {
    name: 'Couples',
    art: 'shared/art/couples-cups.webp',
    steps: [
      ['', '質問カード、恋の相談、3択クイズ。\n今日の気分に合うものを選びましょう。'],
      ['ふたりの話', '「一緒に行きたい場所は？」など、\nカードの質問に交代で答えます。'],
      ['恋の相談室', '「返信がない。もう一度送っていい？」\nこんな相談に、ふたりならどう答えますか？', 'shared/art/couples-letter.webp'],
      ['ふたりクイズ', '本音1つとうそ2つで3択を作り、\n相手の本音を当て合います。Live 限定です。', 'shared/art/couples-cards.webp'],
      ['1台で遊ぶなら', '「ふたりの話」か「恋の相談室」を選び、\n「この端末」を押して一緒に画面を見ます。'],
      ['別々のスマホで遊ぶなら', 'Omoi Live でひとりが部屋を作ります。\n相手は招待リンクを開いて合流します。', 'shared/art/couples-waiting.webp'],
    ],
  },
  us: {
    name: 'Us',
    art: 'us/art/predict.svg',
    steps: [
      ['', '2〜6人で質問に答えて遊びます。\nまずは、使うスマホの台数で選びましょう。'],
      ['1台なら「この端末」', '遊び方と人数を選んだら、\n自分の答えを見せずにスマホを回します。'],
      ['別々なら「Omoi Live」', 'ひとりが部屋を作り、招待リンクを共有。\n集まったらホストが遊び方を選びます。'],
      ['ひとりじめ', 'みんなで3択から1つずつ選びます。\n同じ答えの人がいなければ得点です。', 'us/art/solo.svg'],
      ['ぴったり半分', '「朝ごはんは、ごはん？ パン？」\n4人で相談せずに2対2を目指すお題も！', 'us/art/split.svg'],
      ['なんて答える？', '「好きなおかずは最後に食べたい？」\n主役が「そう」と答えるかを予想します。'],
    ],
  },
  adults: {
    name: 'Adults',
    art: 'shared/art/adults-lite.svg',
    steps: [
      ['', '大人のふたりで話す質問カードです。\nまずは、どこまで話したいか確かめましょう。'],
      ['スマホは何台？', '1台を一緒に見るなら「この端末」。\n別々に遊ぶなら「Omoi Live」で招待します。'],
      ['レベルを選ぼう', 'Lite にも性や身体の話題があります。\nDeep では、さらに踏み込んだ質問が出ます。'],
      ['答えにくいときは', '1台なら「次へ」で進めます。\nLive ではふたりの同意でパスできます。'],
    ],
  },
  'self-care': {
    name: 'Self-Care',
    art: 'shared/art/self-care-lite.svg',
    steps: [
      ['', 'ひとりで気持ちを振り返る質問カードです。\n答えを入力する必要はありません。'],
      ['レベルを選ぼう', '日常を振り返るなら Lite。\n気持ちや価値観を見つめるなら Deep。'],
      ['追加の問いも読む？', '一問ずつなら「通常」。\n追加の問いも読みたいときは「深掘り」。'],
      ['自分のペースで', '「次へ」でカードを進めます。\n「今日はここまで」で終了できます。'],
    ],
  },
};

export function showSeriesWelcome(id) {
  const guide = guides[id];
  const key = `omoi-for-series:welcome-seen:${id}`;
  if (!guide || hasSeenGuide(key)) return;
  const dialog = document.createElement('dialog');
  if (!dialog.showModal) return;
  dialog.id = 'welcome';
  dialog.className = 'series-welcome';
  dialog.setAttribute('aria-labelledby', 'welcome-title');
  dialog.innerHTML = `
    <div class="welcome-nav">
      <button type="button" aria-label="前の説明に戻る" hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <span id="welcome-progress"></span>
    </div>
    <div class="welcome-body">
      <div class="welcome-scene"><img src="../${guide.art}" alt=""></div>
      <div class="welcome-top">
        <h2 id="welcome-title" tabindex="-1" autofocus aria-describedby="welcome-progress welcome-usage"></h2>
      </div>
      <section id="welcome-usage"><p></p></section>
    </div>
    <div class="welcome-actions"><button id="welcome-continue" type="button"></button></div>`;
  const back = dialog.querySelector('.welcome-nav button');
  const next = dialog.querySelector('#welcome-continue');
  const title = dialog.querySelector('h2');
  const { steps } = guide;
  let index = 0;

  function showStep(position) {
    index = position;
    const [heading, copy, art = guide.art] = steps[index];
    dialog.querySelector('img').src = '../' + art;
    back.hidden = index === 0;
    dialog.querySelector('#welcome-progress').textContent = `${index + 1} / ${steps.length}`;
    if (heading) title.textContent = heading;
    else title.innerHTML = `Omoi for <span>${guide.name}</span>`;
    dialog.querySelector('#welcome-usage p').textContent = copy;
    next.textContent = index === steps.length - 1 ? 'つかってみる' : '次へ';
    dialog.querySelector('.welcome-body').scrollTop = 0;
    if (dialog.open) title.focus({ preventScroll: true });
  }

  back.addEventListener('click', () => showStep(index - 1));
  next.addEventListener('click', () => {
    if (index < steps.length - 1) return showStep(index + 1);
    rememberGuide(key);
    dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove());
  showStep(0);
  document.body.append(dialog);
  dialog.showModal();
}
