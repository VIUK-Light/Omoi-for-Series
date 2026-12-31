// テスト済みの Pages 出力に、時刻切替用の HTML と旧版の静的ファイルを加える。
import { releaseMarker } from './live-switch-id.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const runtime = readFileSync(new URL('release-page.js', import.meta.url), 'utf8');
export const PREVIOUS_RELEASE = 'cbe3756d4a1c55ecc2c56ba1662380c2c979e2f4';
export const RELEASE_AT = Date.parse('2027-01-01T00:00:00+09:00');
const origin = 'https://omoi-for.viuk-light.org/';
const prefix = 'series-2026';
const git = (...args) => execFileSync('git', args, {cwd:root, maxBuffer:100*1024*1024});
const routes = ref => git('ls-tree','-rz','--name-only',ref).toString().split('\0').filter(f=>f.endsWith('.html')&&!f.includes('tools/'));
function oldHTML(text, path, archive) {
  return text.replace(/(\s(?:href|poster|src)=["'])([^"']+)(["'])/gi, (all, start, src, end) => {
    const u = new URL(src, new URL(path,origin));
    if (u.origin !== new URL(origin).origin || !/\.(css|js|mjs|svg|woff2|png|jpg|webp|json)$/i.test(u.pathname)) return all;
    if (!existsSync(join(archive,decodeURIComponent(u.pathname)))) return all;
    return start + '/' + prefix + u.pathname + u.search + u.hash + end;
  });
}
function literal(document) {
  return JSON.stringify(document).replaceAll('<', '\\u003c');
}

function timedPage(page, previous, next) {
  // 旧版の検索・共有メタデータを維持する。JS を無効にしたときも旧版から本文を読める。
  const meta = previous?.match(/<(?:meta\b[^>]*|title>[^<]*<\/title|link rel="canonical"[^>]*)>/gi) || [];
  const styles = previous?.match(/<link rel="stylesheet"[^>]*>/gi) || [];
  const body = previous?.match(/(<body\b[^>]*>)([\s\S]*)<\/body>/i);
  if (previous && !body) throw new Error('本文が見つかりません ' + page);
  const fallback = body?.[2]?.toLowerCase().includes('noscript')
    ? '<main><p>ゲームにはJavaScriptが必要です。</p><a href="/">Omoi for Series</a></main>'
    : body?.[2] || '<a href="/">Omoi for Series</a>';
  if (fallback.toLowerCase().includes('noscript')) throw new Error('noscript が入れ子になります ' + page);

  // document.write に渡すのはビルド時に確定した文字列だけ。時刻 API や URL の値は含めない。
  return [
    '<!doctype html><html lang="ja"><head><meta charset="utf-8">',
    ...meta.filter(line => !/charset=/i.test(line)),
    previous ? '' : '<title>Omoi for Series</title><meta name="robots" content="noindex">',
    '<noscript>', ...styles, '</noscript></head>', body?.[1] || '<body>',
    '<noscript>', fallback, '</noscript>',
    '<script type="module">', runtime,
    'function show(ready) {',
    previous ? '' : 'if (!ready) { location.replace("/"); return; }',
    'document.open();',
    'if (ready) { document.write(' + literal(next) + '); }',
    previous ? 'else { document.write(' + literal(previous) + '); }' : '',
    'document.close();',
    '}',
    'startSite(' + RELEASE_AT + ', show, ' + (page === 'index.html') + ');',
    '</script></body></html>'
  ].join('\n');
}

export function stage(site, now=Date.now()) {
  if (!existsSync(join(site,'print/files/catalog.json'))) throw new Error('印刷版の生成が必要です');
  const ready = () => writeFileSync(join(site, 'new-year-2027-ready.json'), releaseMarker());
  if (now >= RELEASE_AT) return ready();
  const archive = join(site,prefix);
  mkdirSync(archive);
  const oldFiles = ['adults','couples','family','friends','online','self-care','shared','us','docs/screenshots'];
  const tar = git('archive',PREVIOUS_RELEASE,'--',...oldFiles);
  execFileSync('tar',['-xf','-','-C',archive],{input:tar});
  const oldPages = new Set(routes(PREVIOUS_RELEASE));
  // JS が読むデータとガイドも版を混ぜない。モジュール相対の import はそのまま。
  for (const path of ['shared/app.js','us/deck.mjs']) {
    const p=join(archive,path);
    writeFileSync(p,readFileSync(p,'utf8').replaceAll('../shared/', '/' + prefix + '/shared/'));
  }
  for (const [dir, sub] of [[site,'/series-31-guides'],[archive,'/'+prefix]]) {
    const p=join(dir,'shared/series-guide.mjs');
    const from='fetch("howto.html",';
    const content=readFileSync(p,'utf8');
    if(!content.includes(from)) throw new Error('ガイドの読込方法を再確認してください');
    writeFileSync(p,content.replace(from, 'fetch("' + sub + '" + new URL("howto.html", location.href).pathname,'));
  }
  // 旧版監視は従来の URL を読むため、新版の通信仕様は切替用の専用 URL に分離する。
  copyFileSync(join(site,'shared/live-spec.mjs'),join(site,'shared/live-spec-31.mjs'));
  for(const file of ['shared/live-api.mjs','shared/live-version.mjs']){
    const p=join(site,file);
    writeFileSync(p,readFileSync(p,'utf8').replaceAll('./live-spec.mjs','./live-spec-31.mjs'));
  }
  copyFileSync(join(archive,'shared/live-spec.mjs'),join(site,'shared/live-spec.mjs'));
  writeFileSync(join(site,'sitemap.xml'),git('show',PREVIOUS_RELEASE+':sitemap.xml'));
  for(const page of routes('HEAD')){
    const path=join(site,page);
    if(!existsSync(path))throw new Error('出力先にファイルがありません '+page);
    const next=readFileSync(path,'utf8');
    if(page.endsWith('/howto.html')){
      const guide=join(site,'series-31-guides',page);
      mkdirSync(dirname(guide),{recursive:true});
      copyFileSync(path,guide);
    }
    const previous=oldPages.has(page)?oldHTML(git('show',PREVIOUS_RELEASE+':'+page).toString(),page,archive):null;
    writeFileSync(path,timedPage(page,previous,next));
  }
  ready();
}
if(process.argv[1]===fileURLToPath(import.meta.url))stage(resolve(process.argv[2]));
