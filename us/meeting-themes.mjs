// The first two decisions make up the plan. The third gives it a name.
// Each theme has its own tensions to discover when the wishes are opened.
export const MEETING_THEMES = [
  {
    id: 'shop', title: '一日だけのお店',
    prompt: 'このメンバーで、一日だけ店を開くなら？',
    example: ['のんびりしたい店員と、遊びたい店員がいたら？', '店のルールを「店員は交代で昼寝かゲームをしていい」にしてみよう。'],
    wishPrompt: 'どんな店にしたい？',
    wishes: ['のんびり店番をしたい', '自分たちも遊びたい', 'お客さんと話したい', 'だれも見たことのない店にしたい'],
    fields: [
      { key: 'product', title: '何を売る？', label: '売るもの', ideas: ['焼きたてのおにぎり', '昼寝の時間', 'ひみつの地図'] },
      { key: 'rule', title: '変なルールをひとつ', label: '店のルール', ideas: ['注文はジェスチャーだけ', 'お客さんが値段を決める', '店員とじゃんけん。勝ったら店長交代！'] },
      { key: 'name', title: 'どんな名前にする？', label: '店名', ideas: ['一日商店', 'よりみち堂', 'あしたは休み'] },
    ],
    finish: '本日限定、開店！',
  },
  {
    id: 'trip', title: 'みんなで一泊旅行',
    prompt: '明日から一泊二日。どんな旅にする？',
    example: ['早朝の景色を楽しみたい人と、布団で過ごしたい人がいたら？', '宿を「布団から朝日が見える部屋」に変えたらどうかな？'],
    wishPrompt: 'この旅で何を叶えたい？',
    wishes: ['日の出が見たい', '朝は布団から出たくない', 'みんなで同じ景色を見たい', 'ひとりで寄り道する時間がほしい'],
    fields: [
      { key: 'stay', title: 'どこに泊まる？', label: '泊まる場所', ideas: ['駅前のホテル', '森の中のツリーハウス', '海を渡る夜行フェリー'] },
      { key: 'promise', title: '旅の約束をひとつ決めよう', label: '旅の約束', ideas: ['朝５時にみんなで海を見る', '次の行き先はじゃんけんで決める', '夕食に一人一品、地元の味を持ち寄る'] },
      { key: 'name', title: 'この旅に名前をつけよう', label: '旅行名', ideas: ['みんなの一泊旅行', '明日の朝はどこにいる？', '寄り道だらけの二日間'] },
    ],
    finish: '旅のしおり、完成！',
  },
  {
    id: 'holiday', title: '新しい祝日',
    prompt: '祝日を一日増やすなら、どんな日？',
    example: ['静かに寝たい人と、お祭り好きがいたら？', '過ごし方を「昼まで寝て、夕方から町で盆踊り」にしてみよう。'],
    wishPrompt: 'どんな一日を過ごしたい？',
    wishes: ['目覚ましをかけずに眠りたい', '町じゅうでお祭りをしたい', '誰かに「ありがとう」を届けたい', '初めてのことに挑戦したい'],
    fields: [
      { key: 'occasion', title: '何をお祝いする？', label: 'お祝いするもの', ideas: ['小さな失敗に初めて笑えた日', 'いつも働いてくれる足', 'たまたま隣に座った縁'] },
      { key: 'ritual', title: 'その日だけの過ごし方は？', label: '過ごし方', ideas: ['正午まで町の時計を止める', '夕方、窓からみんなで一斉に拍手する', 'いつもと違う道を歩いて帰る'] },
      { key: 'name', title: 'カレンダーに何と書こう？', label: '祝日の名前', ideas: ['わたしたちの日', 'おつかれさま記念日', 'はじめての祝日'] },
    ],
    finish: '新しい祝日が誕生！',
  },
].map(theme => ({ ...theme, reviewStatus: 'pending' }));
