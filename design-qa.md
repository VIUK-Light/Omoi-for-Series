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

| こたえと相談先 | 第2話のチケット | 第3話の放送卓 |
|---|---|---|
| ![こたえと相談先](docs/screenshots/teens-v31-answer.png) | ![第2話のチケット](docs/screenshots/teens-v31-job-game.png) | ![第3話の放送卓](docs/screenshots/teens-v31-post-review.png) |

| 第2話の視点選択 | 演者のレン | ファンのミナ |
|---|---|---|
| ![同じライブのどちら側から遊ぶかを選ぶ](docs/screenshots/teens-v31-roles.png) | ![友達の予約でソロが決まる](docs/screenshots/teens-v31-job-open.png) | ![初めてのDMを受け取るミナ](docs/screenshots/teens-v31-fan-open.png) |

| もう一人の視点に進む | ミナの記録をたどる | ふたりが見ていた景色 |
|---|---|---|
| ![レンの振り返りとミナへの切り替え](docs/screenshots/teens-v31-job-reflect.png) | ![初めて名前を呼ばれた日を探す](docs/screenshots/teens-v31-fan-game.png) | ![二人の選択で変わる最後の場面](docs/screenshots/teens-v31-together.png) |

| 第4話「ケイにだけ」 | 別の中学からの連絡 | 数週間後の結末 |
|---|---|---|
| ![部活帰りにケイに自慢した動画](docs/screenshots/teens-v31-record-open.png) | ![ファミレスでケイの返信を読む](docs/screenshots/teens-v31-record-spread.png) | ![家庭裁判所から届いた封筒とケイとのLINE](docs/screenshots/teens-v31-record-end.png) |

| ケイが転送をやめたら | 僕が送るのをやめたら | 僕が見せるのをやめたら |
|---|---|---|
| ![転送の前で止める](docs/screenshots/teens-v31-record-stop.png) | ![送信の前で止める](docs/screenshots/teens-v31-record-review.png) | ![その前の場面で止まったら](docs/screenshots/teens-v31-record-before.png) |

| 物語 | ゲームの場面 | もう一人の視点と一週間後 |
|---|---|---|
| ![二つ星の片方](docs/screenshots/teens-v31-login-open.png) | ![願いの星を灯す](docs/screenshots/teens-v31-login-review.png) | ![紬と妹の会話と星のシール](docs/screenshots/teens-v31-login-later.png) |
| ![赤コーナー](docs/screenshots/teens-v31-account-open.png) | ![大会に出られる機会を兄弟の立場で考える](docs/screenshots/teens-v31-account-review.png) | ![母の視点と試合の予定](docs/screenshots/teens-v31-account-later.png) |
| ![花のあるページ](docs/screenshots/teens-v31-album-open.png) | ![集合写真の札を見つけ、先生に伝える二行を選ぶ](docs/screenshots/teens-v31-album-review.png) | ![花壇の記録に残った二人の名前](docs/screenshots/teens-v31-album-later.png) |
| ![雨の帰り道](docs/screenshots/teens-v31-bike-open.png) | ![横断歩道で聞いた声と雨の境目](docs/screenshots/teens-v31-bike-review.png) | ![すずが二人で歌いたかった理由](docs/screenshots/teens-v31-bike-later.png) |

- 画像は Chromium の 390 × 844 CSS px で、スクロール先まで含めています。[PCでの一覧](docs/screenshots/teens-v31-pc.png)と[ダークモードでの一覧](docs/screenshots/teens-v31-dark-menu.png)も確認できます。
- 一覧は挿絵を上に置いた枠線のカードで、スマートフォンは2列、720px 以上は4列です。物語は各場面の見出しを同じ高さから始め、スマートフォンでは次へ進むボタンを画面の下にそろえます。第2〜8話のゲーム、別の人の視点、「一週間後」にも挿絵を入れ、掲載画像を更新しました。
- 320 × 568、360 × 740、390 × 844、568 × 320、1280 × 800 で、ライト・ダークの両方を確認しました。第1話の通常の流れと早く別れる流れ、第2〜8話の各ルートで横にはみ出さないことを確認しました。
- 第1話は最初の④で[その場で別れ](docs/screenshots/teens-v31-early.png)、二度目の四択は出ません。[真帆はその夜にカードを読み返し](docs/screenshots/teens-v31-maho-apart.png)、[陸は一週間後に週間予報を見ています](docs/screenshots/teens-v31-riku-apart.png)。
- 最初の①〜③では二度目の返事を四つから選べます。どの返事を選んでも、法的な注意点と相談の案内は最後の「こたえ」で伝えます。
- 全13通りで真帆の[結末（ダークモード）](docs/screenshots/teens-v31-end-dark.png)まで陸編に入れません。「私は泣いた。」の下で「陸の視点で読む」か「こたえを見る」を選べます。陸編では真帆が選んだ言葉がそのまま表示されます。
- 第2話では、レンはチケットを裏返して友達の言葉を確かめ、ミナは四つの記録から二つの日付を選びます。追加の選択肢はレンが最初の返事をしたあと、ミナが[物販の列](docs/screenshots/teens-v31-fan-decide.png)で立て替えの申し出に答える前に開きます。最初のDMをナツに見せるときは受信した一通だけが映り、②で返信すると三つの吹き出しが並びます。どの選択でもミナ編では「その後を読む」で[二週間後のDM](docs/screenshots/teens-v31-fan-end.png)に進みます。裏返したチェキは右上が折れています。①→①でミナが買った三枚と、②→①で[ナツが先週買った一枚](docs/screenshots/teens-v31-fan-natsu.png)は、髪型や服の色で見分けられます。
- 第2話の最後の場面では、レンの選択がミナから見たステージに、ミナの選択がレンから見た終演後に反映されます。320 × 568 と 390 × 844 のライト・ダークで、5 × 5 の全25組を両方の順番で確認しました。片方だけ選び直しても、もう片方の結末は残ります。再読中に「視点を選ぶ」に戻ると、それぞれ最後に振り返りまで読んだ結末を使うことが表示されます。
- 第3話の放送卓では、リツの手紙を選んだときだけ「私の一言」を切り替えられます。写真部とナオの手紙には、原稿にも試聴の反応にもリツのうわさが入りません。朗読を切ったときは、校門に名前が届くかをヒントにしています。正解後も手紙を読むかどうかは次の選択で決まります。
- 第4話では、送るのをやめた場合と、見せるのをやめた場合を比べられます。ケイが転送した場面は、実際の出来事を「ケイが友達に送ったとき」、転送を止めた場合を「ケイが友達に送る前」と表示します。通常の4ルートと追加の1ルートすべてで「その後を読む」から家庭裁判所の封筒とその夜のケイとのLINEに進みます。ケイが、部活のグループに転送した友達も警察に呼ばれたと伝えます。最後に打って消した一文は、送信済みの吹き出しと区別して「未送信」と表示します。
- 第5話は引用した時刻と星の点灯、第6話は三つの年の大会と兄弟の交代、第7話は集合写真の札としおりに入る二行、第8話は妹の位置と自分に聞こえた範囲に応じて、先に進めるか、どんなヒントが出るかが変わります。
- 第2〜8話のゲームは、見落とした点をその場で確かめて選び直せます。「物語に戻る」で中断してから再開した場合は途中の状態が残ります。「初めから試す」でそのゲームをリセットできます。
- 第2〜8話の8人分、全40通りの結末からもう一人の視点と「一週間後を読む」に進めます。
- 全8話で、同じ結末でも最初の選択が違う場合を分けて60通りを確認しました。陸の視点や「一週間後」を読む場合と飛ばす場合の両方で、相談例や解説がその分岐に合うことを確認しました。
- 第4話と第6〜8話では、ゲームを解いたあとで最初の選択を変えると、同じ追加の結末でもケイへの返事や、[兄のグループへの返事](docs/screenshots/teens-v31-account-later.png)、岳と実花への連絡が変わります。この4話では「選択済み」も最初の選択ごとに分けています。①から②、②から①のどちらの順でも、未選択のほうには「新しい選択肢」と表示されます。
- 第7話の[ゲーム結果](docs/screenshots/teens-v31-album-result.png)では集合写真の右端に先生が描いた丸を残し、左端の札を拡大します。岳が資料室で見つけた「種まきの日」の写真には、一週間後の見本と同じ札と二列の種が写っています。
- 第2〜8話は各視点に26枚ずつ、ミナ編と第4話の後日談に各1枚、ふたりのライブの最後に1枚で計211枚です。結末、別の人の視点、「一週間後」、最後の「振り返り」または「こたえ」はいずれも、追加の選択を含む5通りで絵が変わります。ミニゲームを解くと、気づいたことに合わせて挿絵が変わります。「ひとつ戻る」でプレイ中の絵に戻ります。挿絵は読み始める前にまとめて読み込み、どの選択をしたかが通信から分からないようにしています。
- 「相談先」と「使い方」を閉じたあとも元の場面に戻れます。選択やゲームの操作ではURL、ブラウザの履歴、Web Storage、Cookie に記録を残しません。再読み込みで物語一覧に戻ります。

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
