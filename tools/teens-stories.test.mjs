import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stories } from '../teens/stories.mjs';
import { investigations } from '../teens/investigations.mjs';
import { games } from '../teens/games/index.mjs';
import { validateTeensStories } from './verify-teens-stories.mjs';

const manifest = JSON.parse(readFileSync(new URL('../shared/series-manifest.json', import.meta.url), 'utf8'));

test('Teens publishes standalone stories with validated decisions and help after every ending', () => {
  assert.deepEqual(validateTeensStories(stories, manifest), []);
  const invalid = structuredClone(manifest);
  invalid.series.teens.questionFile = 'teens.json';
  assert.match(validateTeensStories(stories, invalid).join('\n'), /公開設定/);
});

test('Teens catches missing topics, ambiguous choices and incomplete branches', () => {
  const edited = structuredClone(stories);
  edited[0].id = edited[1].id;
  edited[1].choices[0].choices.pop();
  const choices = edited[2].choices[1].choices;
  choices[0].label = choices[1].label;
  choices[1].perspective.text = '  ';
  delete choices[1].advice;
  delete edited[3].repair;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['ID', 'job.choices[0]', '重複', 'post.choices[1].choices[1].perspective.text', 'advice', 'repair']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens needs a teaser and a timestamped passage for each scene, including the other perspective', () => {
  const edited = structuredClone(stories);
  const story = edited[2];
  delete story.teaser;
  delete story.opening;
  story.time = 2100;
  story.text = '\n ';
  const branch = story.choices[1];
  delete branch.time;
  delete branch.text;
  const ending = branch.choices[0];
  delete ending.text;
  delete ending.time;
  delete ending.perspective.time;
  delete ending.perspective.who;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['teaser', 'opening.time', 'opening.text', 'time', 'text', 'choices[1].time',
    'choices[1].text', 'choices[1].choices[0].text', 'choices[1].choices[0].time',
    'choices[1].choices[0].perspective.time', 'choices[1].choices[0].perspective.who']) {
    assert.ok(errors.includes(`${story.id}.${field}`), errors);
  }
});

test('Teens requires the offense, law and a direct e-Gov law link for each legal answer', () => {
  const edited = structuredClone(stories);
  delete edited[0].crime;
  edited[3].law = ' ';
  delete edited[2].lawUrl;
  edited[3].lawUrl = 'https://laws.e-gov.go.jp.example.org/law/140AC0000000045';
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['dm.crime', 'record.law', 'post.lawUrl', 'record.lawUrl']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens separates open reflections from legal explanations and credits the sources of stories 2–8', () => {
  const edited = structuredClone(stories);
  assert.deepEqual(edited.filter(story => story.reflection).map(story => story.id), ['job', 'call', 'account', 'album', 'bike']);
  assert.equal(edited[0].background, undefined);
  delete edited[1].reflection.context;
  edited[2].reflection = {};
  edited[3].background.sources = [];
  edited[4].background.sources[0].url = 'javascript:void(0)';
  edited[5].answer = '正解';
  delete edited[6].background.note;
  delete edited[7].reflection;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['job.reflection.context', 'post の法律', 'record.background.sources',
    'call.background.sources[0].url', 'account の振り返り', 'album.background.note', 'bike.reflection.question']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens requires each published story to include its interactive content', () => {
  const edited = structuredClone(investigations);
  edited.unknown = edited.dm;
  delete edited.dm;
  delete edited.job.ending;
  delete edited.post.ending.text;
  delete edited.record.ending.perspective.time;
  delete edited.record.ending.advice;
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['unknown', 'dm', 'job.ending', 'post.ending.text',
    'record.ending.perspective.time', 'record.ending.advice']) {
    assert.ok(errors.includes(`investigations.${field}`), errors);
  }
});

test('Teens DM requires two distinct sets of four responses', () => {
  const edited = structuredClone(stories);
  const cases = structuredClone(investigations);
  edited[0].choices[2].label = edited[0].choices[1].label;
  cases.dm.second.choices.pop();
  const errors = validateTeensStories(edited, manifest, cases).join('\n');
  assert.match(errors, /dm .*重複/);
  assert.match(errors, /dm.second .*4つ/);
});

test('Teens DM reserves the early breakup for the first fourth reply and ends every station conversation', () => {
  const edited = structuredClone(stories);
  const cases = structuredClone(investigations);
  edited[0].choices[0].breakup = true;
  delete edited[0].choices[3].breakup;
  cases.dm.second.choices[2].text = '違う';
  const errors = validateTeensStories(edited, manifest, cases).join('\n');
  for (const key of ['choices[0].breakup', 'choices[3].breakup', 'second.choices[2].text']) assert.ok(errors.includes(key), errors);
});

test('Teens DM delays the warning until the answer for both readers', () => {
  const edited = structuredClone(stories);
  const cases = structuredClone(investigations);
  edited[0].opening.text += '違法';
  edited[0].choices[1].reminder += '提供';
  cases.dm.account.text += '処罰';
  cases.dm.escalation.text += '児童ポルノ';
  cases.dm.second.choices[2].text += '犯罪';
  cases.dm.second.choices[3].text += '犯罪';
  cases.dm.riku.station.text += '違法';
  cases.dm.epilogue.text += '法律';
  edited[0].answer = '注意';
  edited[0].crime = '注意';
  const errors = validateTeensStories(edited, manifest, cases).join('\n');
  for (const key of ['opening.text', 'choices[1].reminder', 'account.text', 'escalation.text',
    'second.choices[2].text', 'second.choices[3].text', 'riku.station.text', 'epilogue.text',
    'dm.answer', 'dm.crime']) assert.ok(errors.includes(key), errors);
});

test('Teens DM needs both perspectives and a complete closing scene', () => {
  const edited = structuredClone(stories);
  const cases = structuredClone(investigations);
  delete edited[0].choices[2].perspective;
  delete cases.dm.riku.apart;
  delete cases.dm.riku.proof;
  delete cases.dm.second.choices[3].regret;
  delete edited[0].choices[3].regret;
  delete cases.dm.epilogue;
  const errors = validateTeensStories(edited, manifest, cases).join('\n');
  for (const key of ['choices[2].perspective', 'riku.apart.title', 'riku.proof.text', 'second.choices[3].regret',
    'choices[3].regret', 'epilogue.text']) assert.ok(errors.includes(key), errors);
});

test('All eight stories have covers and the game routes have five unique follow-ups per role', () => {
  assert.equal(stories.length, 8);
  const followUps = new Set();
  for (const story of stories) {
    const cover = new URL(`../teens/covers/${story.id}.svg`, import.meta.url);
    assert.match(readFileSync(cover, 'utf8'), /<svg .*viewBox="0 0 320 180"/);
    if (story.id === 'dm') continue;
    for (const role of [story, story.fan].filter(Boolean)) {
      const endings = [...role.choices.flatMap(branch => branch.choices), investigations[role.id].ending];
      assert.equal(endings.length, 5);
      for (const ending of endings) followUps.add(ending.later);
    }
  }
  assert.equal(followUps.size, 40);
  const edited = structuredClone(stories);
  delete edited[4].choices[0].choices[1].later;
  edited[7].choices[1].choices[0].later = investigations.bike.ending.later;
  const errors = validateTeensStories(edited, manifest).join('\n');
  assert.match(errors, /call.*later/);
  assert.match(errors, /bike.*later.*重複/);
});

test('The concert needs two complete routes and a distinct reverse view for every ending', () => {
  const edited = structuredClone(stories);
  const cases = structuredClone(investigations);
  const { fan } = edited[1];
  delete fan.opening.action;
  delete fan.choices[1].choices[1].otherView;
  fan.choices[0].choices[1].otherView = cases.job.ending.otherView;
  delete cases.fan.ending.otherView;
  delete cases.fan.atFirstChoice;
  delete edited[1].choices[0].choices[0].otherView;
  const errors = validateTeensStories(edited, manifest, cases).join('\n');
  for (const field of ['fan.opening.action', 'fan.choices[1].choices[1].otherView', 'otherView が別の結末と重複',
    'investigations.fan.ending.otherView', 'fan.atFirstChoice', 'job.choices[0].choices[0].otherView']) {
    assert.ok(errors.includes(field), errors);
  }
  delete edited[1].fan;
  assert.match(validateTeensStories(edited, manifest).join('\n'), /ファン側のID/);
});

test('Mina distinguishes being asked her name from hearing it before her first three photos', () => {
  const game = games.fan;
  const state = game.create();
  for (const move of ['ticket', 'name', 'diary', 'three']) game.move(state, move);
  assert.match(game.check(state), /名前を聞かれた日/);
  for (const move of ['chat', 'name']) game.move(state, move);
  assert.equal(game.check(state), '');
  game.move(state, 'three');
  assert.ok(game.check(state));
});

test('Ren can see Mina showing her phone, but can only guess what was on the screen', () => {
  const { fan } = stories.find(story => story.id === 'job');
  assert.match(fan.choices[1].choices[0].otherView, /友達にスマホを見せた。.*DM、友達に見せたみたいです/);
});

test('Mina tells Natsu about the request before sharing the private wording of the DM', () => {
  const { fan } = stories.find(story => story.id === 'job');
  assert.match(fan.text, /レンちゃんに頼まれた。.*ナツに、小声で言った/s);
  assert.match(games.fan.result, /まだ「ミナにしか頼めない」のところを見せてない/);
  assert.match(investigations.fan.ending.advice, /「二人だけ」のDMを見せたら、ナツも先月のことを話してくれた/);
});

test('The school radio follow-up works even if the reader never posted a comment', () => {
  const { ending } = investigations.post;
  assert.match(ending.text, /ナオは私の鉛筆を指さした/);
  assert.match(ending.later, /部室に貼っていいか、二人に聞いた/);
});

test('The rehearsal distinguishes the margin note from the broadcast and leaves the decision open', () => {
  const game = games.post;
  const state = game.create();
  for (const move of ['next', 'host', 'letter', 'aside', 'monitor']) game.move(state, move);
  assert.match(game.render(state), /余白のメモ　「ナオ」/);
  assert.match(game.check(state), /猫を描いた人の名前、校門まで届いた？/);
  game.move(state, 'letter');
  game.move(state, 'monitor');
  assert.equal(game.check(state), '');
  assert.match(game.result, /読んでもいいか、二人に聞いてみようかな。$/);
});

test('The last step of the video timeline identifies Kei before rewinding to the narrator', () => {
  const game = games.record;
  const state = game.create();
  assert.match(game.render(state), /2月15日.*ケイが友達に送ったとき/);
  game.move(state, 'stop');
  assert.match(game.render(state), /ケイが友達に送る前/);
  assert.doesNotMatch(game.render(state), /ケイが友達に送ったとき/);
  game.move(state, 'earlier');
  assert.match(game.render(state), /ケイに送る前/);
  assert.doesNotMatch(game.render(state), /ケイが友達に送ったとき/);
});

test('The three outgoing calls each have their own reason, and only all three unlock the first reply', () => {
  const story = stories[4];
  assert.equal(story.title, '今日、電話できない');
  assert.ok(investigations.call.atFirstChoice);
  const { call } = games;
  const state = call.create();
  for (const [day, message] of [['mon', 'もういい'], ['sat', '英語の先生'], ['sun', 'じゃあ今かけてよ']]) {
    assert.ok(call.check(state));
    call.move(state, day);
    assert.ok(call.render(state).includes(message));
    call.move(state, day);
    assert.ok(!call.render(state).includes(message));
  }
  assert.equal(call.check(state), '');
  assert.match(call.result, /怒ってない.*切りたかった/s);
  const endings = [...story.choices.flatMap(b => b.choices), investigations.call.ending];
  assert.equal(new Set(endings.map(end => end.laterTitle)).size, 5);
  for (const end of endings) {
    assert.equal(end.perspective.who, '航');
    assert.ok(end.laterSummary);
  }
});

test('Nao covers the mic before asking for a repeat, and the last route dates both nights', () => {
  const first = stories.find(s => s.id === 'call').choices[0].choices[0];
  for (const text of [first.later, first.laterSummary]) {
    assert.match(text, /マイクを手で覆.*今の、もう一回言って.*手を離して.*向けた。.*ちょっと大きい声で/s);
  }
  const { ending } = investigations.call;
  assert.equal(ending.perspective.time, '前日の月曜　午後10時8分ごろ');
  assert.match(ending.later, /先週の火曜、電話をしなかった晩に、やっと六巻を読み終えた。/);
});

test('Yesterday’s money: two replies lead to four distinct costs, or ask about quitting before answering', () => {
  const story = stories.find(s => s.id === 'account');
  const [yes, no] = story.choices;
  const [ask, fees] = yes.choices;
  const [coins, car] = no.choices;
  const extra = investigations.account;
  assert.equal(story.title, '昨日の三万円');
  assert.match(story.opening.text, /八月の終わりに「貸して」.*二万円.*一万円札が三枚/);
  assert.match(ask.later, /私が高望みしすぎなのでしょうか/);
  assert.match(fees.later, /毎月？.*八月の分/s);
  assert.match(coins.perspective.text, /片耳だけ戻したら.*お姉ちゃん、なんて/);
  assert.match(coins.later, /千六百円.*なんで俺に怒ったの/s);
  assert.match(car.perspective.text, /スマホ貸して/);
  assert.match(car.later, /去年売った青い車/);
  assert.match(car.reflectionExample, /「貸せない」.*ゲーム機を売りました.*次も断れるか/);
  assert.ok(extra.atFirstChoice);
  assert.match(extra.ending.label, /バイト辞めたら/);
  assert.match(extra.ending.later, /三万円を貸した.*シフト希望/s);
  assert.equal(new Set([ask, fees, coins, car, extra.ending].map(end => end.laterTitle)).size, 5);
  const edited = structuredClone(investigations);
  delete edited.account.atFirstChoice;
  assert.match(validateTeensStories(stories, manifest, edited).join('\n'), /account.atFirstChoice/);
});

test('Money memo requires all three chronological pairs and lets a player correct the last date', () => {
  const game = games.account;
  assert.equal(game.resultTitle, 'また「貸して」って言われるまで');
  const state = game.create();
  for (const pick of ['july-aug05', 'aug-aug29', 'sep-aug29']) game.move(state, pick);
  assert.match(game.check(state), /9月25日/);
  game.move(state, 'sep-sep26');
  assert.equal(game.check(state), '');
  assert.match(game.result, /十二日。八月は四日。今回は、十一時間/);
});

test('The mother recalls the usual trip home and the reflection identifies the Friday the aunt helped', () => {
  const bike = stories.find(story => story.id === 'bike').choices[1].choices[1];
  assert.match(bike.perspective.text, /歌う声が、よく窓から聞こえてくる/);
  assert.match(bike.later, /金曜は叔母が迎えに行ってくれた/);
  assert.match(bike.advice, /金曜の一日と、これからの毎日/);
});

test('Only the letter from Ritsu has a switchable aside, including during sound checks', () => {
  const game = games.post;
  const state = game.create();
  function preview(...keys) {
    for (const key of [...keys, 'monitor']) game.move(state, key);
    return game.render(state);
  }
  for (const [move, response] of [['aside', '母さん呼んでこよう'], ['prev', 'ポスターの前？']]) {
    const html = preview(move);
    assert.match(html, /data-move="aside" aria-pressed="false" disabled/);
    assert.ok(html.includes(response));
    assert.doesNotMatch(html, /名前を消した|勝手に消す/);
    assert.match(game.check(state), /別の手紙/);
  }
  const ritsu = preview('prev');
  assert.match(ritsu, /名前を消したそうです/);
  assert.match(ritsu, /勝手に消す子/);
  assert.match(game.check(state), /私の一言/);
  preview('host', 'aside');
  const restored = preview('next', 'prev');
  assert.doesNotMatch(restored, /名前を消した|勝手に消す/);
  assert.match(restored, /リツとナオの二人/);
  assert.equal(game.check(state), '');
});

test('Teens requires a unique game for each episode after the opening conversation', () => {
  const edited = { ...games, dm: games.job, bike: games.album };
  delete edited.job;
  edited.post = { ...games.post, submit: ' ' };
  edited.call = { ...games.call, action: '犯罪' };
  edited.account = { ...games.account, move: null };
  const errors = validateTeensStories(stories, manifest, investigations, edited).join('\n');
  for (const field of ['dm', 'job.create', 'post.submit', 'call.action', 'account.move', 'bike']) {
    assert.ok(errors.includes(`games.${field}`), errors);
  }
});

for (const [id, game] of Object.entries(games)) {
  test(`Teens ${id}: the game starts fresh and every reachable board can reach the hidden ending`, () => {
    const initial = game.create();
    assert.ok(game.check(initial), 'no immediate unlock');
    const queue = new Map([[JSON.stringify(initial), initial]]);
    const predecessors = new Map();
    const solved = new Set();
    for (const [key, state] of queue) {
      assert.ok(queue.size < 1000, 'finite board');
      const hint = game.check(state);
      assert.equal(typeof hint, 'string');
      if (!hint) solved.add(key);
      const html = game.render(state);
      assert.doesNotMatch(html, /data-clue|data-assign|data-cut|児童ポルノ|提供|犯罪|違法|法律|処罰/);
      const moves = new Set();
      for (const [tag, move] of html.matchAll(/<button\b[^>]*data-move="([^"]+)"[^>]*>/g)) {
        assert.ok(!moves.has(move), `duplicate control ${move}`);
        moves.add(move);
        if (/\sdisabled\b/.test(tag)) continue;
        const next = structuredClone(state);
        game.move(next, move);
        const nextKey = JSON.stringify(next);
        if (!predecessors.has(nextKey)) predecessors.set(nextKey, new Set());
        predecessors.get(nextKey).add(key);
        queue.set(nextKey, next);
      }
      assert.ok(moves.size > 0);
      assert.equal(JSON.stringify(state), key, 'render and check must leave the board alone');
    }
    // A player can correct a mistake on the board, even without a full reset.
    for (const key of solved) {
      for (const previous of predecessors.get(key) ?? []) solved.add(previous);
    }
    assert.equal(solved.size, queue.size);
    assert.deepEqual(game.create(), initial);
  });
}
