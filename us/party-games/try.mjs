// 特集ページのお試し。お題・採点・画面は本編のものを使い、相手の選択だけをこのページで自動にする。
import { deal, declare, submit, syncView } from '../../shared/us-sync-round.mjs?v=bluff-1';
import { roundMarkup } from '../play-together.mjs?v=bluff-1';

const escape = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const you = { id: 'you', host: true };
const players = [{ id: 'you', name: 'あなた' }, { id: 'a', name: 'そら' }, { id: 'b', name: 'うみ' }, { id: 'c', name: 'やま' }];
const primary = () => '<button class="us-primary" type="button" data-try="again">もう1回試す</button>';

for (const root of document.querySelectorAll('[data-try-game]')) {
  const category = root.dataset.tryGame;
  let game;

  function render() {
    // 1ページに2つ置くため、見出しの階層と重複するidだけを直す。
    root.innerHTML = roundMarkup({ ...syncView(game, you.id), players, you }, { primary, escape })
      .replace(/<(\/?)h1\b/g, '<$1h4').replaceAll(' id="sync-instruction"', '');
  }
  function start() {
    // 目標が見える側を体験してもらうため、あなたが本音役になる配り方は避ける。
    do game = deal(category, players, game); while (game.lead === you.id);
    render();
  }

  root.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.try === 'again') start();
    else {
      const move = game.screen === 'sync-declare' ? declare : submit;
      for (const { id } of players) {
        // 相手は3回に2回、宣言どおりに選ぶ。
        const said = Math.random() < 2 / 3 ? game.declared?.[id] : undefined;
        const choice = id === you.id ? Number(button.dataset.syncChoice) : said ?? Math.floor(Math.random() * game.card.options.length);
        move(game, id, choice);
      }
      render();
    }
    root.querySelector('h4').focus({ preventScroll: true });
  });
  start();
}
