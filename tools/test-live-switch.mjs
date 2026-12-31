// node tools/prepare-live-switch.mjs と時刻版の wrangler deploy --dry-run の後に実行。
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import timed, { Room } from '../src/live-switch.mjs';
import regular from '../src/index.js';
import marker from '../.wrangler/live-v4/ready.mjs';
import { releaseMarker } from './live-switch-id.mjs';
import { stage } from './stage-new-year.mjs';
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const enabled = { idFromName: name => name, get: () => ({ fetch: async () => new Response('6') }) };
function gate(env) {
  const before = env.ROOM;
  env.ROOM = {
    idFromName: name => name,
    get: id => id.startsWith('@live-switch-') ? enabled.get(id) : before.get(id),
  };
  return env;
}

const at = Date.parse('2026-12-31T15:00:00Z');
const origin = 'https://omoi-for.viuk-light.org';
const production = { ROOM: enabled, ENVIRONMENT: 'production', TURNSTILE_SITE_KEY: 'public', TURNSTILE_SECRET: 'test',
  TURNSTILE_HOSTNAMES: 'omoi-for.viuk-light.org', MAX_PLAYERS: '6' };
const req = (path, data, headers) => new Request('https://live' + path, {
  headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
  method: data ? 'POST' : 'GET', body: data ? JSON.stringify(data) : undefined,
});
const create = (liveProtocol, kind = 'us') => req('/api/room/create', { name: 'A', kind, liveProtocol });

test('config and Turnstile checks select the exact JST boundary and preserve regular development', async t => {
  const clock = t.mock.method(Date, 'now', () => at - 1);
  for (const [time, version] of [[at - 1, 4], [at, 6]]) {
    clock.mock.mockImplementation(() => time);
    const response = await timed.fetch(req('/api/config?now=0&liveProtocol=4'), production);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    const config = await response.json();
    assert.equal(config.liveProtocol, version);
    assert.equal(config.nextLiveProtocol, version === 4 ? 6 : undefined);
    assert.equal(config.releaseAt, version === 4 ? at : undefined);
    assert.equal(config.turnstileEnabled, true);
    assert.equal((await timed.fetch(req('/api/config', null, {Origin:'https://invalid.example'}), production)).status, 403);
    assert.equal((await timed.fetch(req('/api/config'), {...production, TURNSTILE_SECRET: ''})).status, 503);
    assert.equal((await timed.fetch(create(version === 4 ? undefined : 6), production)).status, 403);
    assert.equal((await timed.fetch(create(undefined), production)).status, version === 4 ? 403 : 409);
    assert.equal((await (await regular.fetch(req('/api/config'), {})).json()).liveProtocol, 6);
  }
});

function localRoom() {
  const sockets = [];
  const storage = {
    async get() { return structuredClone(this.saved); },
    async put(key, value) { assert.equal(key, 'room'); this.saved = structuredClone(value); },
    async setAlarm(when) { this.deadline = when; },
    async deleteAll() { this.saved = undefined; },
  };
  const env = { ROOM: { idFromName: id => id, get: () => room } };
  gate(env);
  const room = new Room({storage, getWebSockets: () => sockets}, env);
  const socket = () => {
    const ws = {
      readyState: 1, frames: [],
      send(message) { this.frames.push(JSON.parse(message)); },
      close() { this.readyState = 3; },
      serializeAttachment(value) { this.attachment = value; },
      deserializeAttachment() { return this.attachment; },
    };
    sockets.push(ws);
    return ws;
  };
  return { room, storage, env, socket };
}

for (const kind of ['us', 'couples', 'adults']) {
  test(kind + ' v4 seats are closed on the first post-midnight event without a view or a new expiry', async t => {
    const clock = t.mock.method(Date, 'now', () => at - 1);
    const { room, storage, env, socket } = localRoom();
    const seat = await (await timed.fetch(create(undefined,kind), env)).json();
    const ws = socket();
    await room.webSocketMessage(ws, JSON.stringify({ type:'auth', ...seat }));
    assert.equal(ws.frames[0].type, 'view');
    const previous = structuredClone(storage.saved);
    const expiration = storage.deadline;
    clock.mock.mockImplementation(() => at);
    await room.webSocketMessage(ws, JSON.stringify({ type:'ping' }));
    assert.equal(ws.frames.length, 2);
    assert.equal(ws.frames.at(-1).type, 'room_gone');
    assert.equal(ws.frames.at(-1).code, 'live_protocol_mismatch');
    assert.equal(ws.readyState, 3);
    const join = await timed.fetch(req('/api/room/join', { liveProtocol:6, roomId:seat.roomId, name:'B', kind }),env);
    assert.equal(join.status,409);
    assert.deepEqual(storage.saved, previous);
    assert.equal(storage.deadline, expiration);
    clock.mock.mockImplementation(() => expiration);
    await room.alarm();
    assert.equal(storage.saved, undefined);

    const next = localRoom();
    const newSeat = await (await timed.fetch(create(6,kind), next.env)).json();
    assert.equal(newSeat.liveProtocol,6);
    const newWs = next.socket();
    await next.room.webSocketMessage(newWs, JSON.stringify({ type:'auth', ...newSeat }));
    assert.equal(newWs.frames[0].liveProtocol,6);
  });
}

test('a v4 request reaching the room just after midnight cannot create a v6 seat', async t => {
  const clock = t.mock.method(Date, 'now', () => at - 1);
  const {room, storage, env} = localRoom();
  env.ROOM.get = () => ({ fetch(request) {
    clock.mock.mockImplementation(() => at);
    return room.fetch(request);
  } });
  gate(env);
  const response = await timed.fetch(create(undefined),env);
  assert.equal(response.status,409);
  assert.equal(storage.saved,undefined);
});

test('both editions retain reporting, feedback and scheduled expiration', async t => {
  const clock = t.mock.method(Date, 'now', () => at - 1);
  for (const time of [at-1,at]) {
    clock.mock.mockImplementation(() => time);
    const written = [];
    const env = {
      ROOM:enabled, QUESTION_REPORTS: {async submit(report) { written.push(report.questionId); return {ok:true}; }},
      FEEDBACK: {prepare(sql) { return { bind(...values) { written.push(values[1]); return this; },
        async run() { written.push(sql.split(' ')[0]); return { success:true }; } }; }},
    };
    const report = await timed.fetch(req('/api/report-question', {
      series:'us', questionId:'us-everyone-001', part:'condition', reason:'typo', note:'補足',
    }), env);
    assert.equal(report.status,200);
    const feedback = await timed.fetch(req('/api/feedback', { id:crypto.randomUUID(),series:'us',rating:5 }),env);
    assert.equal(feedback.status,200);
    await timed.scheduled({},env);
    assert.deepEqual(written,['series_us_us-everyone-001_condition_NA','us','INSERT','DELETE']);
  }
});

test('the dry-run bundle serves the private health probe with the matching protocol', async () => {
  const script = readFileSync(new URL('../.wrangler/new-year-preview/worker-new-year.js', import.meta.url), 'utf8');
  const compatibilityDate = '2026-11-28';
  for (const liveProtocol of [4,6]) {
    // Only the in-memory test runtime moves the boundary. Its real timers and storage clocks stay aligned.
    const time = Date.now() + (liveProtocol === 4 ? 3600000 : -3600000);
    const mf = new Miniflare(convertV4MiniflareOptions({cf:false, port:8791, workers:[
      {name:'workspace',modules:true,compatibilityDate,
        script:'export default {fetch(r,e) {return (new URL(r.url).pathname.startsWith("/check/") ? e.MONITOR : e.LIVE).fetch(r)}}',
        serviceBindings:{ LIVE: 'live', MONITOR:{name:'live',entrypoint:'LiveHealth'}}},
      {name:'live',modules:true,compatibilityDate,
        script:'globalThis.fetch = async url => { if(url !== "https://omoi-for.viuk-light.org/new-year-2027-ready.json") throw new Error("Unexpected URL"); return new Response('+JSON.stringify(marker)+'); }; const originalParse=Date.parse; Date.parse = text => text==="2027-01-01T00:00:00+09:00" ? '+time+' : originalParse(text);\n'+script,
        durableObjects:{ROOM:{className:'Room',useSQLite:true}}, bindings:{ENVIRONMENT:'development'}},
    ]}));
    try {
      const live = await mf.getWorker('live');
      assert.equal((await (await live.fetch('https://probe/api/config')).json()).liveProtocol,liveProtocol);
      assert.equal((await live.fetch('https://probe/check/us',{method:'POST'})).status,404);
      const created = await mf.dispatchFetch('https://probe/api/room/create', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({kind:'us',name:'A',liveProtocol:liveProtocol === 6 ? 6 : undefined}),
      });
      assert.equal(created.status, 200, await created.clone().text());
      const seat = await created.json();
      const socket = await mf.dispatchFetch('https://probe/ws/' + seat.roomId, {headers:{ Upgrade:'websocket' }});
      assert.equal(socket.status,101);
      const ws = socket.webSocket;
      ws.accept();
      const frame = new Promise((resolve, reject) => {
        ws.addEventListener('message', event => resolve(JSON.parse(event.data)), {once:true});
        ws.addEventListener('close', () => reject(new Error('socket closed before first view')), {once:true});
      });
      try {
        ws.send(JSON.stringify({type:'auth', ...seat}));
        const message = await frame;
        assert.equal(message.type,'view');
        assert.equal(message.view.you.name, 'A');
        assert.equal(message.liveProtocol,liveProtocol === 6 ? 6 : undefined);
      } finally { ws.close(1000,'done'); }
      for (const kind of ['us','couples','adults']) {
        const result = await mf.dispatchFetch('https://probe/check/'+kind,{method:'POST'});
        assert.equal(result.status,200);
        assert.deepEqual(await result.json(), {kind,issue:null});
      }
    } finally { await mf.dispose(); }
  }
});


test('no switch until exact marker, including cold starts and registry restart', async t => {
  const clock = t.mock.method(Date, 'now', () => at - 1);
  assert.equal(marker,releaseMarker());
  let reply = 'wrong', count = 0;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    count++;
    assert.equal(url,'https://omoi-for.viuk-light.org/new-year-2027-ready.json');
    assert.equal(init.redirect,'error');
    if (reply === 'timeout') throw new Error('network unavailable');
    return new Response(reply, { status: reply === 'missing' ? 404 : 200 });
  });
  const values = new Map();
  function coldStart(){
    let object;
    const namespace={
      idFromName: name=>name,
      get(id){
        const state={id, storage:{get:k=>values.get(k),put:(k,v)=>values.set(k,v)},blockConcurrencyWhile:f=>f()};
        object ??= new Room(state, {ROOM:namespace});
        return {fetch:url=>object.fetch(new Request(url))};
      }
    };
    return {...production,ROOM:namespace};
  }
  const config=async env=>(await (await timed.fetch(req('/api/config'),env)).json());
  const first=coldStart();
  assert.equal((await config(first)).liveSwitchId,JSON.parse(marker).liveSwitchId);
  assert.equal(count,0);
  let time=at;
  for (reply of ['missing', 'timeout', 'wrong', marker + ' ', marker.replace('3.1.0','3.1.1')]){
    clock.mock.mockImplementation(()=>time);
    assert.equal((await config(first)).liveProtocol,4);
    assert.equal(values.size,0);
    time+=6000;
  }
  reply=marker;
  assert.equal((await config(first)).liveProtocol,6);
  assert.equal(count,6);
  assert.equal(values.size,1);
  reply='missing';
  assert.equal((await config(coldStart())).liveProtocol,6);
  assert.equal(count,6);
});

test('Pages publishes the same marker after a staged build or a clean release', () => {
  for(const time of [at - 1, at]){
    const site=mkdtempSync('.wrangler/test-site-');
    try {
      assert.throws(()=>stage(site,time),/印刷版/);
      assert.throws(()=>readFileSync(join(site,'new-year-2027-ready.json')),/ENOENT/);
      const tar=execFileSync('git',['archive','HEAD','CNAME','*.html','robots.txt','sitemap.xml','adults','couples','family','friends','online','print','self-care','shared','teens','us','docs/screenshots'],{maxBuffer:100*1024*1024});
      execFileSync('tar',['-xf','-','-C',site],{input:tar});
      mkdirSync(join(site,'print/files'),{recursive:true});
      writeFileSync(join(site,'print/files/catalog.json'),'{}');
      stage(site,time);
      assert.equal(readFileSync(join(site,'new-year-2027-ready.json'),'utf8'),marker);
    } finally { rmSync(site,{recursive:true}); }
  }
});
