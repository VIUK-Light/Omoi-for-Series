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

};

export function showChoiceGuide(key, { live = false } = {}) {
  const { title, art, question, label = "質問例", example, first, second } = examples[key];
  const copy = live
    ? '自分の意見を送り、相手の答えを予想します。<br>ふたりの予想がそろったら答え合わせです。'
    : `${first}<br>${second}`;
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
      <p id="choice-copy">${copy}</p>
      <button type="submit">次へ</button>
    </form>`;
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
