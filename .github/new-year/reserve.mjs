// この作業は一度だけ。v3.1 の先端を記録する処理と、検証済み main の正式公開を分離する。
import { setTimeout as sleep } from 'node:timers/promises';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const freeze = Date.parse('2026-12-31T22:30:00+09:00');
export const midnight = Date.parse('2027-01-01T00:00:00+09:00');
const shaPattern = /^[a-f0-9]{40}$/;
const tag = 'v3.1.0';
const titles = {'VIUK-Light/Omoi-for-Series':'Omoi for Series', 'VIUK-Light/VIUK-Light.github.io':'VIUK-Light 公式サイト'};
const homes = {'VIUK-Light/Omoi-for-Series':'https://omoi-for.viuk-light.org/', 'VIUK-Light/VIUK-Light.github.io':'https://viuk-light.org/'};

async function request(path, data) {
  const res = await fetch('https://api.github.com/repos/' + process.env.GITHUB_REPOSITORY + path, {
    method: data ? 'POST' : 'GET',
    headers: {Authorization: 'Bearer ' + process.env.GH_TOKEN, Accept:'application/vnd.github+json',
      'Content-Type':'application/json', 'User-Agent':'VIUK-Light-New-Year'},
    body: data && JSON.stringify(data), redirect:'error', signal:AbortSignal.timeout(12000), cache:'no-store'
  });
  if (res.status === 404 && !data) return null;
  if (!res.ok) throw new Error('GitHub HTTP ' + res.status + ' ' + path + ' ' + (await res.text()).slice(0,280));
  return res.json();
}

export async function reserve(mode, env, api = request, now = Date.now, wait = sleep, output = console.log) {
  const repo = env.GITHUB_REPOSITORY;
  if (!Object.hasOwn(titles,repo) || env.GITHUB_REF !== 'refs/heads/release/new-year-2027-reservation' ||
      env.GITHUB_EVENT_NAME !== 'push' || !env.GH_TOKEN || !/^\d+$/.test(env.GITHUB_RUN_ID)) {
    throw new Error('予約したリポジトリとブランチだけで実行します');
  }
  async function until(timestamp) {
    if (timestamp - now() > 135*60000) throw new Error('待機環境のタイマーを確認してください');
    while (now() < timestamp) await wait(timestamp - now());
  }
  if (mode === 'capture') {
    await until(freeze - 5000);
    await api('/git/ref/heads/v3.1');
    await until(freeze);
    const head = (await api('/git/ref/heads/v3.1'))?.object?.sha;
    if (!shaPattern.test(head) || now() > freeze+30000) throw new Error('22時の先端を確定できません。公開を保留します');
    output('source=' + head);
    return head;
  }
  const source=env.SOURCE;
  if (mode !== 'publish' || !shaPattern.test(source)) throw new Error('公開候補を特定できません');
  const context='new-year-2027/' + env.GITHUB_RUN_ID;
  const expected = 'v3.1.0 verified ' + source;
  async function qualified() {
    const head=(await api('/git/ref/heads/main'))?.object?.sha;
    if (!shaPattern.test(head)) throw new Error('main を参照できません');
    const state = await api('/commits/'+head+'/status?per_page=100');
    const approval=state?.statuses?.find(s=>s.context===context);
    if (approval?.state !== 'success' || approval.description !== expected) return null;
    const comparison = await api('/compare/'+source+'...'+head+'?per_page=1');
    if (!['ahead','identical'].includes(comparison?.status)) throw new Error('main に22時の候補が含まれていません');
    const deployments=await api('/deployments?environment=github-pages&per_page=1');
    if (deployments?.[0]?.sha !== head) return null;
    const statuses=await api('/deployments/'+deployments[0].id+'/statuses?per_page=1');
    if(statuses?.[0]?.state!=='success') return null;
    return head;
  }
  async function alreadyPublished(head) {
    const [ref,release]=await Promise.all([api('/git/ref/tags/'+tag),api('/releases/tags/'+tag)]);
    if(ref && ref.object.sha!==head)throw new Error('既存タグを上書きしません');
    if(!release)return false;
    if(!ref || release.draft || release.prerelease || release.tag_name!==tag)throw new Error('既存リリースが一致しません');
    output('公開済み ' + release.html_url + ' ' + head);
    return true;
  }
  if (now()<freeze || now()>midnight+60000 || midnight-now()>135*60000)throw new Error('公開ジョブの時間外です');
  let target;
  while(now() < midnight-5000) {
    target=await qualified();
    if(target) break;
    await wait(Math.max(10, Math.min(30000, midnight-5000-now())));
  }
  await until(midnight-5000);
  const finalHead=await qualified();
  if(!finalHead || (target && target!==finalHead))throw new Error('検証済みの配信を確認できないためタグとリリースを保留しました');
  if(await alreadyPublished(finalHead))return;
  const name=titles[repo]+' '+tag;
  const body=repo==='VIUK-Light/Omoi-for-Series'
    ? '[Omoi for Series]('+homes[repo]+') の v3.1 を公開しました。\n\n[Teens]('+homes[repo]+'teens/) では、物語の中で選んだ言葉を相手の立場からも読めます。[印刷用のカード]('+homes[repo]+'print/) も用意しました。\n\n旧版で開いた Omoi Live のルームは引き継げません。ページを再読み込みし、新しいルームを作成してください。'
    : '[VIUK-Light 公式サイト]('+homes[repo]+') を更新しました。\n\n[Omoi]('+homes[repo]+'omoi.html) の新しい使い方や、[学校での活用方法と資料]('+homes[repo]+'omoi-school.html) をご覧いただけます。';
  await until(midnight);
  for(let i=0;i<4;i++) {
    if(now()<midnight || now()>midnight+120000)throw new Error('公開時間外です');
    try {
      if(i && await alreadyPublished(finalHead))return;
      const release=await api('/releases',{target_commitish:finalHead,tag_name:tag,name,body,draft:false,prerelease:false,make_latest:'true'});
      output('リリース作成 ' + release.html_url);
      if (await alreadyPublished(finalHead))return;
      throw new Error('タグとリリースを再確認します');
    } catch(error) {
      console.error('公開確認',i+1,error.message);
      if(i===3)throw error;
      await wait(2500*(i+1));
    }
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const result=await reserve(process.argv[2],process.env);
  if(result){
    appendFileSync(process.env.GITHUB_OUTPUT,'source='+result+'\n');
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,'22時の公開候補は `'+result+'` です。\n');
  }
}
