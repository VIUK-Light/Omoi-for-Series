# シリーズ選択とゲーム画面の表示確認

## Couples、Adults、Self-Care の選択画面

ローカル環境の Chromium で、ライト・ダーク両方の表示を確認しました。PC は 1464 × 828 CSS px、スマホは 320 × 568、320 × 620、390 × 844 CSS px、横向きは 568 × 320、667 × 375 CSS px を中心に確認しました。画像はすべて倍率 1 です。

### Couples の PC 表示と招待

[Omoi for Us](us/game.css) のゲーム一覧と Live 待機画面を同じ幅で開き、ヘッダー、ゲーム名、招待操作の位置を比較しました。[PC のゲーム一覧](docs/screenshots/couples-v3-desktop.png) は幅 696 px に3つのゲームが横に並びます。端末選択、名前入力、待機画面の本文幅は 560 px です。

![ふたりクイズの待機画面。左は PC、右は幅 320 px のスマホ](docs/screenshots/couples-v3-quiz-dark.png)

左は PC の中央 760 × 620 px、右は 320 × 620 px の画面全体です。両方とも同じテスト用ルームで20問を選びました。書体は Omoi Us UI、ゲーム名とルームコードの太さは 700 です。

- P2 初回は PC でも一覧が幅 440 px の縦並びでした。幅 640 px 以上では一覧を3列にし、待機画面では猫の横にゲーム名とルームコードを配置しました。
- P1 共有用のスタイルが問題数にも適用され、320 px 幅で「10問」「20問」が2行に折り返されていました。共有ボタンには共通のリンクアイコンを使い、問題数は文字だけに変更しました。3つとも高さ 44 px で、選んだ問題数だけ太字とアクセント色になります。
- P2 横向きの再確認では 568 × 320 px で「ゲームを変更」が画面外に出たため、高さのない画面では共有ボタンをコードの横に置きました。修正後のボタン下端は縦向きの 320 × 568 px で 542 px、横向きの 568 × 320 px で 308 px です。

スマホは[当初のデザイン案](docs/screenshots/couples-v3-reference.webp)の手描きの猫と縦並びを残しています。以下は 390 × 844 px のライトモードです。

| ゲーム選択 | 端末選択 | Live の待機画面 |
|---|---|---|
| ![ゲーム選択](docs/screenshots/couples-v3-menu.png) | ![端末選択](docs/screenshots/couples-v3-modes.png) | ![招待リンクとルームコード](docs/screenshots/couples-v3-waiting.png) |

端末を選ぶときと「この端末」で遊ぶときは名前を聞きません。ふたりクイズは Live 限定です。実際にテスト用の部屋を作り、招待、コードのコピーと手動選択、合流、再読み込み、ゲーム変更、退出、キーボードのフォーカス移動を確認しました。

### Adults と Self-Care の選択状態

![左は Adults の Deep、右は Self-Care の Lite を選択した PC 画面](docs/screenshots/series-v3-options-dark.png)

各画面の中央 760 × 828 px を並べました。未選択はダークモードで背景が #202327、絵はグレーです。選択中はタイトル、枠、背景、丸いマークにシリーズの色を使い、キャラクターは元の色で表示します。キーボードで Lite と Deep を切り替え、選択マーク、キャラクターの色、読み上げ用の選択状態が一緒に変わることを確認しました。

- P2 未選択の絵とカードにも色が付き、選択位置を見分けづらい状態でした。アイコン幅を PC では 134 px から 60 px、320 px 幅では 74 px から 44 px に縮小し、カードの影を取り除きました。
- P2 320 × 568 px の Self-Care は初回修正後も「はじめる」の下端が 579 px にありました。小さい画面の余白を詰め、下端が 551 px になることを再確認しました。

対象の画面で表示崩れとページ例外は再現しませんでした。実機 Safari、OS の共有先一覧、本番の Turnstile は未検証です。

## Omoi for Teens（v3.1）

[スマートフォン](docs/screenshots/teens-v31-dark-menu.png)でも[PC](docs/screenshots/teens-v31-pc.png)でも、物語一覧と「各話の内容を確認」に次の6話を同じ順で表示します。「使い方」でもこの順に操作を紹介します。

| 話数 | タイトル | 確認する場面 |
|---|---|---|
| 第1話 | 七か月記念日 | 最初の④で別れた場合と、ほかの返事から駅に進んだ場合を合わせた13通り。最初の①では陸の視点にも真帆の言葉が反映され、ケチャップは真帆からは右奥、陸からは左手前に見える。[最初の④](docs/screenshots/teens-v31-dm-early.png)では陸が別れを決めた理由を問い、写真の注意書きを法律の見出しの下に置く。[改札前まで進む場合](docs/screenshots/teens-v31-answer.png)は写真についての注意を示す。どちらも「登場人物は架空です。」と表示する。 |
| 第2話 | 今日、電話できない | [航からのLINE](docs/screenshots/teens-v31-call-open.png)を見て奈緒が喜んだ理由を読める。「10分だけ」の分岐では、航が気にしていたのは午後7時すぎの返事だと分かる。三日分の通話履歴をすべて開くと新しい選択肢が増える。[別れたあとの振り返り](docs/screenshots/teens-v31-call-ends.png)から奈緒の一週間後を読み直せる。 |
| 第3話 | 圭にだけ | 圭が春に電話したい理由を読んでから返事を選べる。巻き戻しでは[僕と圭は何をした？](docs/screenshots/teens-v31-record-actual.png)と、各場面で止めた場合を区別する。新しい返事を選ぶと、2月23日に「僕」が以前学校で春の分までプリントを取ったことを思い出す。後日談を飛ばしても、家庭裁判所からの手紙と圭とのLINEが表示される。 |
| 第4話 | そこ、分かるんだ | [集合写真が取り消された場面](docs/screenshots/teens-v31-photo-choice.png)から[まなとのアルバム](docs/screenshots/teens-v31-album-open.png)を開き、三枚の写真を裏返す。順番を変えたり同じ写真を見直したりしても[結果](docs/screenshots/teens-v31-album-result.png)に進める。まなの視点では、去年はまなが莉子の青のりを消し、今年は莉子に前髪を直してほしかったと分かる。[一週間後](docs/screenshots/teens-v31-album-later.png)と[振り返り](docs/screenshots/teens-v31-album-review.png)では、二人が選んだ写真の表と裏が見られる。 |
| 第5話 | 土曜、空いてる？ | [先輩からの誘い](docs/screenshots/teens-v31-ticket-open.png)と、颯太が自分の中で決めた「一回だけ」を区別する。[三つの言葉の送り主](docs/screenshots/teens-v31-ticket-game.png)を選ぶと、予想が外れていても答えを確認できる。3枚目を確認してから物語に戻ると、ボタンは「三つの言葉を見返す」に変わる。新しい返事は結果画面で開く。「閉まったドア」では女性が通報中のため受話器が台から外れている。日曜に行かなかったのはバイトだと後日談と要約の両方で分かる。 |
| 第6話 | ほんとにもらえた | 明細とDMを見比べると、銀行に電話する選択肢が開く。当選報告の有無で、紗季や姉との会話が変わる。 |

第2〜6話には通常の4つの結末とゲームで開く1つの結末があります。結末ごとに、もう一人の視点、後日談、最後の画面の挿絵が変わります。第1・3・5・6話の最後は「こたえ」、第2・4話は「この選択を振り返る」です。第5話の「先輩の名前」では「一週間後」を飛ばしても、[こたえの要約](docs/screenshots/teens-v31-ticket-answer.png)で、その夜に警察署へ行き、一週間後に半券をしまったことが分かります。

<details>
<summary>第1話と第3話の画面例（結末を含む）</summary>

一覧の「各話の内容を確認」から題材を読めます。第1話は真帆の視点で始まります。ファミレスでの返事が改札前の回想に、別れたときの言葉がその夜の真帆の後悔に反映されます。真帆の手紙、陸のカレンダー、「こたえ」の机には、それぞれの視点で全13通りの記憶が残ります。以下は最初の①、二度目の②を選んだ場合です。

| 物語一覧 | 真帆の金曜の夜 | 最初の四択 |
|---|---|---|
| ![物語一覧](docs/screenshots/teens-v31.png) | ![真帆の金曜の夜](docs/screenshots/teens-v31-start.png) | ![最初の四択](docs/screenshots/teens-v31-choice.png) |

| DMを否定する | 新しいアカウント | 一週間の変化 |
|---|---|---|
| ![DMを否定する](docs/screenshots/teens-v31-talk.png) | ![新しいアカウント](docs/screenshots/teens-v31-night.png) | ![一週間の変化](docs/screenshots/teens-v31-escalation.png) |

| 二度目の四択 | 改札を通らないまま | 真帆の結末 |
|---|---|---|
| ![二度目の四択](docs/screenshots/teens-v31-second.png) | ![改札を通らないまま](docs/screenshots/teens-v31-breakup.png) | ![真帆の結末](docs/screenshots/teens-v31-end.png) |

| 陸の金曜の夜 | 「送ってない」と聞いて | 陸が送ったDM |
|---|---|---|
| ![陸の金曜の夜](docs/screenshots/teens-v31-riku.png) | ![「送ってない」と聞いて](docs/screenshots/teens-v31-riku-reply.png) | ![陸が送ったDM](docs/screenshots/teens-v31-riku-search.png) |

| 顔写真を開いたあと | もう一度聞いた理由 | 陸の七か月記念日 |
|---|---|---|
| ![顔写真を開いたあと](docs/screenshots/teens-v31-riku-proof.png) | ![もう一度聞いた理由](docs/screenshots/teens-v31-riku-breakup.png) | ![陸の七か月記念日](docs/screenshots/teens-v31-riku-last.png) |

| 第3話「圭にだけ」 | 別の中学からの連絡 | 数週間後の結末 |
|---|---|---|
| ![部活帰りに圭に自慢した動画](docs/screenshots/teens-v31-record-open.png) | ![ファミレスで圭の返信を読む](docs/screenshots/teens-v31-record-spread.png) | ![家庭裁判所から届いた封筒と圭とのLINE](docs/screenshots/teens-v31-record-end.png) |

| 圭が転送をやめたら | 僕が送るのをやめたら | 僕が見せるのをやめたら |
|---|---|---|
| ![転送の前で止める](docs/screenshots/teens-v31-record-stop.png) | ![送信の前で止める](docs/screenshots/teens-v31-record-review.png) | ![その前の場面で止まったら](docs/screenshots/teens-v31-record-before.png) |

</details>

## シリーズ一覧と Us の確認記録

下の画面はローカルの実装を Chromium で開き、390 × 844 CSS px で撮影したものです。

| シリーズ一覧 | Us の初回表示 | ぴったり半分を選んだとき |
|---|---|---|
| ![シリーズ一覧](docs/screenshots/home-v3.png) | ![ゲーム一覧](docs/screenshots/us-v3-menu.png) | ![端末の選択](docs/screenshots/us-v3-modes.png) |

[パソコンのダークモードでの表示](docs/screenshots/us-v3-modes-dark.png)も確認しました。

## 確認した操作

- ホームの5シリーズは320 × 568、390 × 844、1280 × 800の画面でスクロールせずに選べます。テーマは端末の設定に従い、手動で変更した場合は再読み込みしても保持します。
- Us を初めて開くと、3つのゲームの表紙が並びます。ゲームを選ぶと、そのカードの中にだけ「Omoi Live」と「一つの端末」が表示されます。別のゲームを選ぶと前のカードが閉じ、同じゲームをもう一度押すと一覧に戻ります。
- 幅640px以上では3枚を横に、それより狭い画面では縦に並べます。320 × 568 の初期表示でも、下部の「シリーズ選択へ戻る」から一覧に戻れます。横向きの画面では表紙を小さくして、開いたカードの選択肢まで見えるようにしています。
- キーボードでは Enter またはスペースで開閉できます。開いた状態で Tab を押すと「Omoi Live」「一つの端末」の順に移動します。
- Couples は左上のロゴからシリーズ一覧に戻れます。[Adults](docs/screenshots/adults-v3-modes.png)、[Self-Care](docs/screenshots/self-care-v3-modes.png)、[Us](docs/screenshots/us-v3-menu.png)の各入口では、選択肢の下に「シリーズ選択へ戻る」があります。
- [Usの質問画面と答え合わせ](docs/us-v3.md)は表紙と同じ配色です。受け渡し画面に主役の答えは出ません。
- 端末の「動きを減らす」を有効にすると、一覧や説明カードがアニメーションなしで切り替わります。
- 端末の選択後に遊び方や設定を確認できます。ゲームは開始操作をするまで始まりません。

Us の表紙は[オリジナルのイラスト](us/art/)です。開閉の矢印には [Phosphor Icons](shared/icons/Phosphor-LICENSE.txt) の SVG を使用しています。Live はテスト用のローカル Worker で外部の Turnstile 認証を無効にして確認しました。実機の Safari は未検証です。

## 確認結果

- [x] 採用案と最終画面を同じ表示サイズで比較
- [x] 説明文と横向きの操作位置を修正して再撮影
- [x] 名前を求めるタイミングと Live の招待・合流を確認

final result: passed
