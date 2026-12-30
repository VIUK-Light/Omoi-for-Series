import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stories, investigations, games, held } from '../src/teens/catalog.mjs';
import * as release from '../teens/library.mjs';
import { validateTeensStories, validateTeensRelease } from './verify-teens-stories.mjs';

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
  for (const field of ['ID', 'job.choices[0]', '重複', 'print.choices[1].choices[1].perspective.text', 'advice', 'repair']) {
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
  delete edited[0].lawUrl;
  edited[3].lawUrl = 'https://laws.e-gov.go.jp.example.org/law/140AC0000000045';
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['dm.crime', 'record.law', 'dm.lawUrl', 'record.lawUrl']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens separates open reflections from legal explanations and credits the sources of stories 2–9', () => {
  const edited = structuredClone(stories);
  assert.deepEqual(edited.filter(story => story.reflection).map(story => story.id), ['job', 'print', 'call', 'account', 'ticket', 'bike', 'listener']);
  assert.equal(edited[0].background, undefined);
  delete edited[1].reflection.context;
  edited[3].reflection = {};
  edited[3].background.sources = [];
  edited[4].background.sources[0].url = 'javascript:void(0)';
  edited[5].answer = '正解';
  delete edited[6].background.note;
  delete edited[7].reflection;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['job.reflection.context', 'record の法律', 'record.background.sources',
    'call.background.sources[0].url', 'account の振り返り', 'ticket.background.note', 'bike.reflection.question']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens requires each published story to include its interactive content', () => {
  const edited = structuredClone(investigations);
  edited.unknown = edited.dm;
  delete edited.dm;
  delete edited.job.ending;
  delete edited.print.ending.text;
  delete edited.record.ending.perspective.time;
  delete edited.record.ending.advice;
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['unknown', 'dm', 'job.ending', 'print.ending.text',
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

test('All nine stories have covers and the game routes have five unique follow-ups per role', () => {
  assert.equal(stories.length, 9);
  const followUps = new Set();
  for (const story of stories) {
    const folder = held.includes(story) ? 'src/teens' : 'teens';
    const cover = new URL(`../${folder}/covers/${story.id}.svg`, import.meta.url);
    assert.match(readFileSync(cover, 'utf8'), /<svg .*viewBox="0 0 320 180"/);
    if (story.id === 'dm') continue;
    for (const role of [story, story.fan].filter(Boolean)) {
      const endings = [...role.choices.flatMap(branch => branch.choices), investigations[role.id].ending];
      assert.equal(endings.length, 5);
      for (const ending of endings) followUps.add(ending.later);
    }
  }
  assert.equal(followUps.size, 45);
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
  assert.match(fan.text, /レンちゃんに頼まれた。.*夏に、小声で言った/s);
  assert.match(games.fan.result, /まだ「美奈にしか頼めない」のところを見せてない/);
  assert.match(investigations.fan.ending.advice, /「二人だけ」のDMを見せたら、夏も先月のことを話してくれた/);
});

test('The release uses original numbers and only the five chosen episodes', () => {
  assert.deepEqual(release.stories.map(s => [s.number, s.title]), [
    [1, '七か月記念日'], [5, '今日、電話できない'], [4, '圭にだけ'],
    [3, 'そこ、分かるんだ'], [7, '誰と座りたいですか'],
  ]);
  assert.deepEqual(held.map(s => s.number), [2, 6, 8, 9]);
  assert.deepEqual(validateTeensRelease(release), []);
  assert.ok(validateTeensRelease({ ...release, stories }).length);
  assert.ok(validateTeensRelease({ ...release, games }).length);
  assert.ok(validateTeensRelease({ ...release, investigations }).length);
});

test('Character names agree across the stories and games, including the held episodes', () => {
  const copy = JSON.stringify({ stories, investigations, games });
  assert.doesNotMatch(copy, /ケイ|ハル|茉奈|ミナ|ユウ|ナツ|リサ|すず/);
  const concert = stories.find(s => s.id === 'job');
  assert.match(concert.opening.text, /優.*レン.*美奈/s);
  assert.equal(investigations.job.ending.perspective.who, 'ソラ');
  assert.equal(games.print.title, 'まなとのアルバム');
  assert.equal(investigations.print.ending.perspective.who, 'まな');
  assert.equal(investigations.bike.ending.perspective.who, '妹の鈴');
});

test('Returning to a photo does not forget the memory and guesses need not be correct', () => {
  const photo = games.print.create();
  for (const key of ['flip-1', 'flip-1', 'flip-0']) games.print.move(photo, key);
  assert.match(games.print.check(photo), /お弁当/);
  games.print.move(photo, 'flip-2');
  assert.equal(games.print.check(photo), '');
  const seat = games.ticket.create();
  for (let i = 0; i < 3; i++) games.ticket.move(seat, 'guess-' + i + '-0');
  assert.equal(games.ticket.check(seat), '');
  assert.match(games.ticket.render(seat), /予想は「悠人」。最初に話を持ちかけたのは、律/);
});

test('Riko distinguishes editing a photo from posting it and compares the originals in class', () => {
  const story = stories.find(s => s.id === 'print');
  const camera = story.choices[0].choices[1];
  for (const text of [camera.later, camera.laterSummary, camera.advice]) assert.match(text, /スマホ/);
  const compare = story.choices[1];
  assert.match(compare.text, /元のも送ってもらって、お母さんに送った/);
  const oneSide = compare.choices[0];
  assert.match(oneSide.perspective.text, /どこを直すかは聞かなかった/);
  assert.match(oneSide.perspective.text, /莉子に送った二枚.*見比べた/);
  assert.match(oneSide.advice, /教室で二枚を見比べた.*待ち受け/);
  for (const text of [oneSide.later, oneSide.laterSummary]) {
    assert.match(text, /まなのすました顔.*私の開いた口/);
    assert.match(text, /まなにも?聞.*戻し/);
  }
  assert.match(story.reflection.question, /直すことと、載せること/);
  const { ending } = investigations.print;
  assert.match(ending.perspective.text, /元のやつ/);
  assert.match(ending.later, /元の写真を開き直して、自分の前髪だけ直した/);
});

test('The bus story separates the teacher’s request, Yuto’s words and his intention', () => {
  const [a, b, c] = stories.find(s => s.id === 'ticket').choices.flatMap(branch => branch.choices);
  assert.match(a.laterSummary, /二人で笑った。.*紙をこっちに広げた。今度は笑えなかった/);
  assert.match(b.perspective.text, /「次、俺もやっていい？」/);
  assert.match(b.later, /『次、俺もやっていい？』.*律に割り方を教えてほしかった/);
  assert.match(b.advice, /昼休みに「隣、頼むって」/);
  assert.match(c.later, /俺、思わず通路の向こうに声をかけた。\n「えっ、それどこ？」/);
  const may = games.ticket.cards[1];
  assert.equal(may.speaker, '先生');
  assert.match(may.body, /先生が俺に頼みに来た。.*俺が律を誘った/);
});

test('The listener’s five endings keep the right speaker, timing and shared memory', () => {
  const story = stories[8];
  const [a, b, c, d] = story.choices.flatMap(branch => branch.choices);
  assert.match(story.text, /紬にしか言えない/);
  assert.match(story.text, /先月、日和が初めて部活の二人のことを/);
  assert.doesNotMatch(story.choices[0].text, /紬にしか言えない/);
  assert.match(a.perspective.text, /送信を押すまで、画面の上に残って/);
  assert.match(a.laterSummary, /日和が部活の二人とアイス/);
  assert.match(b.laterSummary, /犬のスタンプ/);
  assert.match(c.text, /声と重なった。\nそこへ、日和からもう一通。\n「紬、去年/);
  assert.match(c.laterSummary, /最近どう？.*部長の話/);
  assert.doesNotMatch(c.laterSummary, /部活/);
  assert.match(d.perspective.text, /二人、どんな顔で私の話したんだろう。/);
  assert.match(investigations.listener.ending.laterSummary, /^次の日、三人でクジラの絵を見た。/);
  const game = games.listener;
  assert.match(game.cards[0].thought, /いったん消した。.*そのまま忘れてた/);
  assert.equal(game.submit, '消した三行を並べる');
  assert.ok(game.guide.includes(game.unlockLabel));
  for (const card of game.cards) {
    assert.ok(game.resultIntro.includes(card.unsent));
    assert.ok(!game.resultIntro.includes(card.sent));
  }
});

test('Kei explains why he wants to call Haru before the player decides', () => {
  const story = stories.find(s => s.id === 'record');
  const branch = story.choices[1];
  assert.match(branch.text, /誰に送ったか、春に直接説明したい.*春に電話してもいい/s);
  assert.match(branch.choices[0].text, /僕がかけてって頼んだ/);
  assert.match(branch.choices[1].label, /電話はしないで/);
  assert.match(story.epilogue.text, /父が食卓で待っていた.*圭にしか送ってない.*父がペンを置いて.*あなたには失望した/s);
});

test('The last step of the video timeline identifies Kei before rewinding to the narrator', () => {
  const game = games.record;
  const state = game.create();
  assert.match(game.render(state), /2月15日.*圭が友達に送ったとき/);
  game.move(state, 'stop');
  assert.match(game.render(state), /圭が友達に送る前/);
  assert.doesNotMatch(game.render(state), /圭が友達に送ったとき/);
  game.move(state, 'earlier');
  assert.match(game.render(state), /圭に送る前/);
  assert.doesNotMatch(game.render(state), /圭が友達に送ったとき/);
});

test('Nao explains her relief before the promise of a free evening falls through', () => {
  const story = stories.find(s => s.id === 'call');
  assert.match(story.opening.text, /^彼氏の航からLINEが来た。.*電話できない.*よっしゃ！/s);
  assert.match(story.opening.text, /千尋に借りた漫画の六巻.*誰とLINEしてんの？.*今日は、声出して笑える/s);
  assert.match(story.opening.action, /千尋に/);
  assert.match(story.text, /千尋から返事.*航だ。.*いとこ.*今日、電話できるよ！.*何時からにする？/s);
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

test('Teens requires a unique game for each episode after the opening conversation', () => {
  const edited = { ...games, dm: games.job, bike: games.ticket };
  delete edited.job;
  edited.print = { ...games.print, submit: ' ' };
  edited.call = { ...games.call, action: '犯罪' };
  edited.account = { ...games.account, move: null };
  const errors = validateTeensStories(stories, manifest, investigations, edited).join('\n');
  for (const field of ['dm', 'job.create', 'print.submit', 'call.action', 'account.move', 'bike']) {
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
