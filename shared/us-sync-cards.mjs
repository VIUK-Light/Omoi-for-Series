export const SYNC_HAND_SIZE = 5;

// Each setting offers a prize menu and a pair of genuine preferences.
export const SYNC_CARDS = [
  ['breakfast', '朝ごはんは？', ['海鮮丼', 'バタートースト', 'おにぎり'], ['ごはん', 'パン'], 'approved'],
  ['holiday', '休日の予定は？', ['温泉旅行', '映画館', '昼寝'], ['出かける', '家で過ごす'], 'approved'],
  ['dessert', '食後のデザートは？', ['メロンパフェ', 'チーズケーキ', 'プリン'], ['ケーキ', 'アイス'], 'approved'],
  ['park', '遊園地で最初に行くのは？', ['コースター', 'お化け屋敷', '観覧車'], ['絶叫マシン', '観覧車'], 'approved'],
  ['trip', '次の旅行先は？', ['南の島', '高原の宿', '近くの街'], ['海', '山'], 'approved'],
  ['night', '眠れない夜は？', ['映画を観る', '本を読む', '音楽を聴く'], ['動画を観る', '音楽を聴く'], 'approved'],
  ['festival', 'お祭りの屋台で選ぶなら？', ['牛串', 'たこ焼き', '綿あめ'], ['焼きそば', 'かき氷'], 'approved'],
  ['pet', '一緒に暮らすなら？', ['大型犬', '子猫', 'ハムスター'], ['犬', '猫'], 'approved'],
  ['power', '一日だけ使える力は？', ['瞬間移動', '空を飛ぶ', '動物と話す'], ['過去に行く', '未来に行く'], 'approved'],
  ['lunch', 'お昼に食べたいのは？', ['お寿司', 'ラーメン', 'サンドイッチ'], ['カレー', 'ラーメン'], 'approved'],
  ['home', '家にひと部屋足すなら？', ['映画館', '図書室', '和室'], ['防音室', '大きいお風呂'], 'approved'],
  ['winter', '雪が積もったら？', ['スキー', '雪合戦', 'こたつでみかん'], ['外で遊ぶ', '家でぬくぬく'], 'approved'],
].map(([id, prompt, solo, split, reviewStatus = 'pending']) => ({ id, prompt, solo, split, reviewStatus }));
