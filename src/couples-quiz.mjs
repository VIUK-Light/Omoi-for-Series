// Couples Live only. Store the shuffled choices once, including across reconnects.
const QUESTIONS = [
  ['休みの日、起きて最初にしたいことは？', '二度寝', 'コーヒーをいれる', 'スマホを見る', '散歩', '朝ごはんを作る'],
  ['旅行先でつい長居するのは？', 'お土産屋さん', '地元のスーパー', '喫茶店', '美術館', '海辺'],
  ['落ち込んだ日に、してほしいことは？', '話を聞いてほしい', 'そっとしてほしい', '笑わせてほしい', 'ぎゅっとしてほしい', '一緒に考えてほしい'],
  ['夜中に小腹がすいたら、何を食べたい？', 'ラーメン', 'おにぎり', 'アイス', 'ポテトチップス', '何も食べずに寝る'],
  ['ふたりで新しく始めるなら？', '料理', 'ダンス', 'キャンプ', '楽器', '筋トレ'],
  ['待ち合わせに30分早く着いたら？', '本屋をのぞく', 'カフェで待つ', '近くを歩く', 'お店を下見する', 'その場で動画を見る'],
  ['記念日にいちばんうれしいのは？', '手書きの手紙', '花束', 'ちょっと豪華な食事', '小旅行', 'ふたりの写真'],
  ['一日だけ動物になれるなら？', '猫', '犬', 'イルカ', 'タカ', 'パンダ'],
  ['家で映画を観るなら、今の気分は？', 'コメディ', '恋愛', 'ホラー', 'ミステリー', 'アクション'],
  ['ふたりの家にひと部屋足せるなら？', '書斎', '映画を観る部屋', '広いキッチン', '防音の趣味部屋', '衣装部屋'],
  ['旅行の前夜、いちばん気になるのは？', '天気', '忘れ物', '朝起きられるか', '食事の予定', '移動時間'],
  ['一緒に行くなら、どんなお祭り？', '花火大会', '音楽フェス', '雪まつり', '屋台が並ぶ縁日', 'グルメフェス'],
  ['コンビニでつい買ってしまうのは？', '新作スイーツ', 'ホットスナック', 'グミ', 'カフェラテ', 'パン'],
  ['もらってうれしい褒め言葉は？', '面白いね', '頼りになるね', '優しいね', 'センスいいね', '頑張ってるね'],
  ['子どもの頃に好きだった遊びは？', 'お絵描き', '鬼ごっこ', 'ゲーム', 'かくれんぼ', 'ごっこ遊び'],
  ['急に明日が休みになったら？', '日帰り旅行', '家でのんびり', '友達に会う', '部屋を片づける', '買い物'],
  ['一度だけ時間を戻せたら、ふたりで何をやり直したい？', '初めてのデート', '初めての旅行', '初めての食事', '初めての記念日', '今のままでいい'],
  ['雨の日のデートで行きたいのは？', '水族館', '映画館', '温泉', 'ショッピングモール', '家で過ごす'],
  ['家事をひとつ任せられるなら？', '洗濯', '掃除', '料理', '食器洗い', 'ごみ出し'],
  ['写真フォルダにいちばん多いのは？', '食べ物', '景色', 'ふたりの写真', '動物', 'スクリーンショット'],
];
const LENGTH = 5;
const shuffle = values => {
  const items = [...values];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};

function newQuestion(game) {
  game.screen = 'quiz-writing';
  game.answers = {};
  game.guesses = {};
}

function startQuiz(room) {
  const previous = room.game.deck ?? [];
  const deck = shuffle(QUESTIONS.map((_, i) => i).filter(i => !previous.includes(i))).slice(0, LENGTH);
  room.quizMatch = (room.quizMatch ?? 0) + 1;
  room.game = {
    screen: 'quiz-ready', deck, turn: 0, ready: {},
    points: Object.fromEntries(room.players.map(p => [p.id, 0])),
  };
}

function scoreRound(room) {
  const g = room.game;
  const entries = room.players.map(({ id, name }) => {
    const other = room.players.find(p => p.id !== id);
    const guess = g.answers[other.id].options[g.guesses[id]];
    const correct = guess === g.answers[other.id].truth;
    if (correct) g.points[id]++;
    return { playerId: id, name, thought: g.answers[id].truth, guess, correct };
  });
  room.history.push({ quizPrompt: QUESTIONS[g.deck[g.turn]][0], entries });
  g.screen = 'quiz-revealed';
}

export function playQuiz(room, id, msg) {
  const g = room.game;
  const host = room.hostId === id;
  const all = obj => room.players.every(p => Object.hasOwn(obj, p.id));
  if (msg.type === 'quiz-start' && g.screen === 'waiting' && host && room.players.length === 2) {
    startQuiz(room);
    return true;
  }
  if (!g.screen.startsWith('quiz-') || msg.match !== room.quizMatch || msg.turn !== g.turn) return false;
  switch (msg.type) {
    case 'quiz-ready':
      if (g.screen !== 'quiz-ready' || g.ready[id]) return false;
      g.ready[id] = true;
      if (all(g.ready)) newQuestion(g);
      return true;
    case 'quiz-submit': {
      if (g.screen !== 'quiz-writing' || g.answers[id] || !Array.isArray(msg.choices) || msg.choices.length !== 3) return false;
      const choices = msg.choices.map(s => typeof s === 'string' ? s.trim() : '');
      if (choices.some(s => !s || s.length > 40 || /[\r\n]/u.test(s))) return false;
      if (new Set(choices.map(s => s.normalize('NFKC').toLowerCase().replace(/\s/g, ''))).size !== 3) return false;
      g.answers[id] = { truth: choices[0], options: shuffle(choices) };
      if (all(g.answers)) g.screen = 'quiz-guess';
      return true;
    }
    case 'quiz-guess':
      if (g.screen !== 'quiz-guess' || Object.hasOwn(g.guesses, id) || ![0, 1, 2].includes(msg.index)) return false;
      g.guesses[id] = msg.index;
      if (all(g.guesses)) scoreRound(room);
      return true;
    case 'quiz-next':
      if (g.screen !== 'quiz-revealed' || !host) return false;
      if (g.turn + 1 === LENGTH) g.screen = 'quiz-results';
      else { g.turn++; newQuestion(g); }
      return true;
    case 'quiz-again':
    case 'quiz-lobby':
      if (!host || g.screen !== 'quiz-results') return false;
      if (msg.type === 'quiz-again') startQuiz(room);
      else room.game = { screen: 'waiting' };
      return true;
    default: return false;
  }
}

export function quizView(room, id) {
  const g = room.game;
  const partner = room.players.find(p => p.id !== id);
  const common = { match: room.quizMatch, turn: g.turn, total: LENGTH, partnerName: partner.name };
  if (g.screen === 'quiz-ready') return { ...common, ready: !!g.ready[id] };
  if (g.screen === 'quiz-results') return { ...common, points: g.points, rounds: room.history.slice(-LENGTH) };
  const [prompt, ...suggestions] = QUESTIONS[g.deck[g.turn]];
  if (g.screen === 'quiz-writing') return { ...common, prompt, suggestions, submitted: !!g.answers[id] };
  if (g.screen === 'quiz-guess') return {
    ...common, prompt, options: g.answers[partner.id].options, guess: g.guesses[id] ?? null,
  };
  return { ...common, prompt, points: g.points, entries: room.history.at(-1).entries };
}
