// No read API is deployed. Query only with the operator's own Wrangler login.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

const local = process.argv.includes('--local');
const since = "created >= unixepoch('now','-30 days')";
function read(sql) {
  const options = local ? ['--local', '-c', 'wrangler.dev.toml'] : ['--remote'];
  const output = execFileSync(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'),
    'd1','execute','omoi-series-feedback', ...options,'--json','--command',sql],
    {encoding:'utf8',maxBuffer:4_000_000,stdio:['ignore','pipe','inherit']});
  return JSON.parse(output)[0].results;
}
const summary = read(`SELECT series,source,count(*) n,round(avg(rating),2) rating,
  count(again) againN, sum(again='yes') againY,
  count(recommend) recN, sum(recommend='yes') recY,
  sum(note!='') notes FROM feedback WHERE ${since} GROUP BY series,source ORDER BY series,source`);
const comments = read(`SELECT datetime(created,'unixepoch','+9 hours') day,series,source,rating,note
  FROM feedback WHERE ${since} AND note!='' ORDER BY created DESC LIMIT 100`);
const escape = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const names = {couples:'Couples', us:'Us', adults:'Adults','self-care':'Self-Care'};
const label = r => names[r.series] + ' ・ ' + (r.source==='ninja'?'忍者広告用リンク':'その他');
const percent = (yes,total) => total ? Math.round(100*yes/total)+'%（'+yes+'/'+total+'）' : '—';
const page = `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Omoi for Series | 利用者の声</title><style>
body{background:#f5f6fc;color:#232136;font:15px/1.7 system-ui;margin:5vh auto;padding:0 5vw;max-width:1050px}
header{color:#5642ab;font-weight:bold}h1,h2{letter-spacing:.04em;margin-bottom:6px}div,article{background:white;border:1px solid #e1e0ee;border-radius:16px;padding:16px;margin:12px 0;overflow:auto}
table{width:100%;text-align:left;border-collapse:collapse;white-space:nowrap}th,td{padding:12px;border-bottom:1px solid #ececf6}
th,small{color:#615c78}p{white-space:pre-wrap;overflow-wrap:anywhere;margin-bottom:0}strong{color:#5843b5}
</style><header>VIUK-Light　 /　 Omoi for Series　 /　 ${local?'ローカル検証':'運営用'}</header>
<h1>利用者の声</h1>過去30日間 ・ ${summary.reduce((n,r)=>n+r.n,0)}件　<small>${new Date().toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})} JST 取得</small>
<div><table><thead><tr><th>シリーズ・経路</th><th>回答</th><th>楽しさ / 5</th><th>また遊びたい</th><th>おすすめしたい</th><th>感想</th></tr></thead>
<tbody>${summary.map(r=>`<tr><td>${label(r)}</td><td>${r.n}</td><td><strong>${r.rating}</strong></td><td>${percent(r.againY,r.againN)}</td><td>${percent(r.recY,r.recN)}</td><td>${r.notes}</td></tr>`).join('')}</tbody></table>
<small>割合は各設問に回答した人のうち「はい」を選んだ人の比率です。経路はリンクによる分類です。</small></div>
<h2>ひとこと</h2><small>新しい順に100件まで</small>
${comments.map(r=>`<article><strong>${label(r)}　${r.rating} / 5</strong>　<small>${r.day} JST</small><p>${escape(r.note)}</p></article>`).join('')||'<article>感想はまだありません。</article>'}</html>`;
const key = '/' + randomBytes(24).toString('hex');
const server = createServer((req,res)=>{
  if (req.method !== 'GET' || req.url !== key || req.headers.host !== '127.0.0.1:'+server.address().port) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}).end(page);
});
server.listen(0,'127.0.0.1',()=>{
  console.log('この端末でのみ有効（15分間） http://127.0.0.1:'+server.address().port+key);
  setTimeout(()=>server.close(),900000);
});
