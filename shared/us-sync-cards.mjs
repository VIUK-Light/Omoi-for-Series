import { chooseSessionQuestions } from './question-engine.mjs';

export const SYNC_HAND_SIZE = 3;

// Shared prompts: use the first N options for N people, with no correct answer.
export const SYNC_CARDS = [
  {
    id: 'base',
    prompt: 'このメンバーで秘密基地を作る。あなたが一部屋足すなら？',
    options: ['ごろ寝できる部屋', '遊び放題のゲーム室', 'お菓子を作れる台所', '防音の音楽室', '天井まで本棚の図書室', '星が見える屋根裏部屋'],
    followup: 'どの部屋とどの部屋をつなげたい？',
  },
  {
    id: 'outage',
    prompt: '停電の夜。食事も明かりも心配なし。みんなで楽しく過ごすために持ち寄るなら？',
    options: ['トランプ', 'ふかふかの毛布', '写真アルバム', 'とっておきのおやつ', '小さな楽器', '星座早見盤'],
    followup: 'ひとりで過ごす夜でも、同じものを選ぶ？',
  },
  {
    id: 'future',
    prompt: '今日のことを、10年後のみんなにひとつだけ届けるなら？',
    options: ['集合写真', 'みんなの笑い声', '今日のレシート', '今よく使う言葉', '今日歩いた道の地図', '未来のみんなへの質問'],
    followup: '何がいちばん懐かしくなりそう？',
  },
  {
    id: 'breakfast',
    prompt: '旅先の朝ごはん。何を持ち寄る？',
    options: ['おにぎり', 'お茶', '卵焼き', 'みそ汁', 'りんご', 'ヨーグルト'],
    followup: 'この朝ごはんに名前をつけるなら？',
  },
  {
    id: 'haunted-house',
    prompt: '今夜はみんなでお化け屋敷を開くよ。何の係をやる？',
    options: ['受付で笑顔をふりまく', '物陰から飛び出す', '足音だけで追いかける', '鏡の中で手を振る', '天井から糸を垂らす', '出口で温かいお茶を出す'],
    followup: 'この顔ぶれで、最初のお客さんはどこで悲鳴を上げるかな？',
  },
  {
    id: 'band',
    prompt: 'あと５分で初ライブ！ 一人一つ、楽器を持ってステージへ。',
    options: ['ギター', 'ドラム', 'ベース', 'キーボード', 'タンバリン', 'ほら貝'],
    followup: 'この楽器で登場するバンド、最初の一音はどんな音？',
  },
  {
    id: 'island',
    prompt: '無人島で一泊。食事と寝る場所はあるよ。遊び道具を一つ持っていくなら？',
    options: ['大きな浮き輪', '釣りざお', 'ハンモック', '宝の地図', '水中カメラ', '砂のお城づくりセット'],
    followup: '集まった道具で、この島の名物になる遊びを発明するなら？',
  },
  {
    id: 'visitors',
    prompt: '地球に初めて来た宇宙人を歓迎しよう。何を披露する？',
    options: ['全力の盆踊り', '目の前でおむすび作り', '口笛で鳥のまね', '手品で消える硬貨', '折り紙の動物園', '空まで飛ばすシャボン玉'],
    followup: '宇宙人が母星に帰って「地球では毎日これをやる」と広めそうなのは？',
  },
  {
    id: 'sports-day',
    prompt: '町の運動会、一人一種目に出場！ どこに並ぶ？',
    options: ['パン食い競走', '借り物競走', '大玉転がし', '綱引き', '玉入れ', '仮装リレー'],
    followup: '今のメンバーで変な応援団を作るなら、どんなかけ声にする？',
  },
  {
    id: 'heroes',
    prompt: 'ヒーローチーム結成！ 一人ひとつ、どんな力をもらう？',
    options: ['空を飛べる', '１０秒だけ時間を止める', '動物と話せる', '手のひらサイズになれる', '雲を動かせる', '何でも焼きたてに戻せる'],
    followup: '初仕事は「逃げたねこを連れ戻して」。このチームでどうする？',
  },
  {
    id: 'sound-effects',
    prompt: '無声映画に音をつけよう。どの音なら口で出せそう？',
    options: ['きしむドア', '遠くで鳴る雷', '走り去る馬', 'おなかの音', '変身するロボット', '勢いよく沸くやかん'],
    followup: '今の音が全部出てくる映画って、どんな場面？',
  },
  {
    id: 'picnic',
    prompt: '大きな木の下でピクニック。お弁当のほかに何を持っていく？',
    options: ['ふかふかの敷物', '大きな日よけ', '魔法びんのココア', '風で回る風車', 'お昼寝まくら', '虫めがね'],
    followup: '隣のグループから一つだけ貸してと言われたら、何をすすめる？',
  },
].map(card => ({ ...card, reviewStatus: 'pending' }));

export function drawSyncCards(usedIds = new Set(), random = Math.random) {
  // A new cycle has all 12 cards again. Keep the last hand out of its first
  // draw without counting those cards twice or shortening later cycles.
  const restart = usedIds.size === SYNC_CARDS.length;
  const avoid = restart ? new Set([...usedIds].slice(-SYNC_HAND_SIZE)) : usedIds;
  const { questions } = chooseSessionQuestions(SYNC_CARDS, SYNC_HAND_SIZE, avoid, random);
  const nextUsedIds = restart ? new Set() : new Set(usedIds);
  for (const card of questions) nextUsedIds.add(card.id);
  return { questions, usedIds: nextUsedIds };
}
