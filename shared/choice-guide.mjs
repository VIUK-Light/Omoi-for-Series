// Authored examples only. Never include a player's response or persist a dismissal.
const examples = {
  lite: {
    title: 'ふたりの話', art: 'shared/art/couples-cups.webp',
    question: '一緒に行きたい場所は？',
    first: '同じ質問にふたりで答えます。',
    second: '「深掘り」なら、続きの質問も読めます。',
  },
  deep: {
    title: '恋の相談室', art: 'shared/art/couples-letter.webp',
    label: '相談例', question: '返信がない。もう一度送っていい？',
    example: '「忙しいかもしれないし、私なら待つよ」',
    first: '同じ相談を読んで、ひとりずつ答えます。',
    second: 'どうしてそう思ったかも話してみましょう。',
  },
  quiz: {
    title: 'ふたりクイズ', art: 'shared/art/couples-cards.webp',
    question: '夜中にふたりで食べるなら？',
    example: 'アイス　・　ラーメン　・　おにぎり',
    first: '本音1つと、うそ2つで3択を作ります。',
    second: '相手の3択から本音を当てたら2点！',
  },
  solo: {
    title: 'ひとりじめ', art: 'us/art/solo.svg',
    question: '休日の予定は？',
    example: '温泉旅行 3点 ／ 映画館 2点 ／ 昼寝 1点',
    first: '1つ選んで、誰かとかぶったら0点。',
    second: '映画館を選んだのが自分だけなら2点！',
  },
  split: {
    title: 'ぴったり半分', art: 'us/art/split.svg',
    question: '朝ごはんは、ごはん？ パン？',
    example: '4人の例　ごはん2人・パン2人が目標',
    first: '1人は目標を見ずに、好きな方を選びます。',
    second: 'ほかの3人は相談せず、2対2を目指します。',
  },
  predict: {
    title: 'なんて答える？', art: 'us/art/predict.svg',
    question: '好きなおかずは最後に食べたい？',
    example: '予想例「あの子は先に食べるから、ちがう！」',
    first: '主役が「そう」「ちがう」でこっそり回答。',
    second: 'ほかの人は、その答えを当てたら1点！',
  },
};

export function showChoiceGuide(key) {
  const { title, art, question, label = "質問例", example, first, second } = examples[key];
  const dialog = document.createElement('dialog');
  if (!dialog.showModal) return;
  dialog.className = 'choice-guide';
  dialog.setAttribute('aria-labelledby', 'choice-title');
  dialog.setAttribute('aria-describedby', 'choice-example choice-copy');
  dialog.innerHTML = `
    <form method="dialog">
      <img src="../${art}" width="80" height="64" alt="">
      <h2 id="choice-title" tabindex="-1" autofocus>${title}</h2>
      <p id="choice-example"><small>${label}</small>${question}${example ? `<span>${example}</span>` : ''}</p>
      <p id="choice-copy">${first}<br>${second}</p>
      <button type="submit">次へ</button>
    </form>`;
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
