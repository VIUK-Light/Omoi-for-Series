# Omoi for Series の年越し配信

対象は Worker `omoi-for-us-online`。日本時間2027年1月1日午前0時までは旧版の通信仕様4を使い、以降は仕様6を使います。画面と同じコミットを使用し、旧版 `cbe3756d4a1c55ecc2c56ba1662380c2c979e2f4` の履歴も取得しておきます。旧版以降に本番の Worker、配信設定やシークレットを更新した場合は先にその差分を確認します。

## 配信前

対象コミットで `npm ci` を済ませ、既存の単体・データ・画面・Live の検査に加えて次の検査を実行します。生成先は Git 管理外の `.wrangler/` です。

```sh
node tools/prepare-live-switch.mjs
npx wrangler deploy src/worker-new-year.js --config wrangler.toml --dry-run --outdir .wrangler/new-year-preview
node tools/test-live-switch.mjs
```

検査の合格、配信先、旧版の Worker バージョンID、Turnstile、報告先、レート制限、D1、定時処理を確認します。Pages と Worker の両方を切り替え可能な場合に限り、上記の旧版を生成した同一作業ツリーから次のコマンドで事前配信します。

```sh
npx wrangler deploy src/worker-new-year.js --config wrangler.toml --keep-vars
```

通常の `npm run dev` は仕様6を使います。`npm run deploy` も即時に仕様6となるので、時刻指定には使用しません。

## 配信後

- 年内の `GET /api/config` は `liveProtocol: 4`、`nextLiveProtocol: 6`、`releaseAt: 1798729200000` を返します。年明けは `liveProtocol: 6` を返します。両方で `turnstileEnabled: true` と本番のサイトキーを確認します。
- 年内に公開を見送る場合は、時刻指定の Worker が単独で切り替わらないよう、元の Worker バージョンと Pages を元日午前0時より前に復元し、配信結果を再確認します。
- 旧ルームは仕様6へ引き継がず、保存内容は元の期限で消えます。利用者には画面の再読み込みと新しいルームの作成を案内してください。
