# Omoi Us UI

BIZ UDPGothic（Copyright 2022 The BIZ UDGothic Project Authors）を元にした、Omoi for Series共通のサブセット書体です。SIL Open Font License 1.1で再配布します。[ライセンス全文](OFL.txt)を同梱しています。

Us、Couples、Adults、Self-Careで同じRegular（400）とBold（700）のWOFF2ファイルを使えます。変更版の内部名は「Omoi Us UI」です。画面と遊び方、質問、深掘り、表示文、Liveのメッセージから文字を集め、ASCII、かな、全角・半角文字の範囲も含めて生成します。参加者名などの未収録文字にはOSの書体を使います。

上流は[Google FontsのBIZ UDPGothic](https://github.com/google/fonts/tree/main/ofl/bizudpgothic)です。取り込んだTTFのSHA-256は以下のとおりです。

- Regular: `258d7156c165f2ff774b6efee637c22c3b950de0d8a10e501137061bc8085d01`
- Bold: `30eba52fc837e8b62c97d4b82e6706583149fb7294e3712dd71a655eaea80a90`

生成にはPythonのfonttoolsとbrotliを使います。上流のTTF2ファイルとOFL.txtを用意して、リポジトリのルートで`python3 tools/subset-us-fonts.py /path/to/upstream-fonts`を実行します。TTFの照合値が異なる場合は停止します。

画面やデータに文字を追加したときは再生成し、各ファイルの`coverage`で収録文字数と必要文字数を確認します。OSの書体に委ねる文字がある場合はUnicodeの符号位置も表示します。

## シリーズ一覧の軽量版

トップページには同じ字形の「Omoi Home UI」を使います。`index.html`、初回案内、質問カードの見本に必要な文字だけを、同梱の「Omoi Us UI」から抜き出します。トップや見本の文言を変更したら、ルートで `python3 tools/subset-us-fonts.py --home-only` を実行し、`shared/home.css` のフォントの版を更新します。共通書体を作り直すと軽量版も更新されます。
