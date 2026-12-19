# シリーズ選択とゲーム画面の表示確認

下の画面はローカルの実装を Chromium で開き、390 × 844 CSS px で撮影したものです。

| シリーズ一覧 | Us の初回表示 | ぴったり半分を選んだとき |
|---|---|---|
| ![シリーズ一覧](docs/screenshots/home-v3.png) | ![ゲーム一覧](docs/screenshots/us-v3-menu.png) | ![端末の選択](docs/screenshots/us-v3-modes.png) |

[パソコンのダークモードでの表示](docs/screenshots/us-v3-modes-dark.png)も確認しました。

## 確認した操作

- ホームの4シリーズは320 × 568、390 × 844、1280 × 800の画面でスクロールせずに選べます。テーマは端末の設定に従い、手動で変更した場合は再読み込みしても保持します。
- Us を初めて開くと、3つのゲームの表紙が並びます。ゲームを選ぶと、そのカードの中にだけ「Omoi Live」と「一つの端末」が表示されます。別のゲームを選ぶと前のカードが閉じ、同じゲームをもう一度押すと一覧に戻ります。
- 幅640px以上では3枚を横に、それより狭い画面では縦に並べます。320 × 568 の初期表示でも、下部の「シリーズ選択へ戻る」から一覧に戻れます。横向きの画面では表紙を小さくして、開いたカードの選択肢まで見えるようにしています。
- キーボードでは Enter またはスペースで開閉できます。開いた状態で Tab を押すと「Omoi Live」「一つの端末」の順に移動します。
- [Couples](docs/screenshots/couples-v3-modes.png)、[Adults](docs/screenshots/adults-v3-modes.png)、[Self-Care](docs/screenshots/self-care-v3-modes.png)、[Us](docs/screenshots/us-v3-menu.png)の各入口では、選択肢の下に「シリーズ選択へ戻る」があります。
- [Usの質問画面と答え合わせ](docs/us-v3.md)は表紙と同じ配色です。受け渡し画面に主役の答えは出ません。
- 端末の「動きを減らす」を有効にすると、一覧や説明カードがアニメーションなしで切り替わります。
- 端末の選択後に遊び方や設定を確認できます。ゲームは開始操作をするまで始まりません。

Us の表紙は[オリジナルのイラスト](us/art/)です。開閉の矢印には [Phosphor Icons](shared/icons/Phosphor-LICENSE.txt) の SVG を使用しています。Live はテスト用のローカル Worker で外部の Turnstile 認証を無効にして確認しました。実機の Safari は未検証です。
