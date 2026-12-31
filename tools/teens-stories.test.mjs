import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stories, investigations, games } from '../teens/library.mjs';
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
  const choices = edited[3].choices[1].choices;
  choices[0].label = choices[1].label;
  choices[1].perspective.text = '  ';
  delete choices[1].advice;
  delete edited[2].repair;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['ID', 'call.choices[0]', '重複', 'print.choices[1].choices[1].perspective.text', 'advice', 'repair']) {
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
  edited[2].law = ' ';
  delete edited[0].lawUrl;
  edited[2].lawUrl = 'https://laws.e-gov.go.jp.example.org/law/140AC0000000045';
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['dm.crime', 'record.law', 'dm.lawUrl', 'record.lawUrl']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens separates open reflections from legal explanations and credits the sources of stories 2–6', () => {
  const edited = structuredClone(stories);
  assert.deepEqual(edited.filter(story => story.reflection).map(story => story.id), ['call', 'print']);
  assert.deepEqual(edited[0].background, { note: '登場人物は架空です。' });
  delete edited[0].background.note;
  delete edited[1].reflection.context;
  edited[1].background.sources[0].url = 'javascript:void(0)';
  edited[2].reflection = {};
  edited[2].background.sources = [];
  edited[3].answer = '正解';
  delete edited[3].reflection;
  delete edited[4].background.note;
  delete edited[4].law;
  const errors = validateTeensStories(edited, manifest).join('\n');
  for (const field of ['dm.background.note', 'call.reflection.context', 'record の法律', 'record.background.sources',
    'call.background.sources[0].url', 'print の振り返り', 'ticket.background.note', 'ticket.law', 'print.reflection.question']) {
    assert.ok(errors.includes(field), errors);
  }
});

test('Teens requires each published story to include its interactive content', () => {
  const edited = structuredClone(investigations);
  edited.unknown = edited.dm;
  delete edited.dm;
  delete edited.ticket.ending;
  delete edited.print.ending.text;
  delete edited.record.ending.perspective.time;
  delete edited.record.ending.advice;
  const errors = validateTeensStories(stories, manifest, edited).join('\n');
  for (const field of ['unknown', 'dm', 'ticket.ending', 'print.ending.text',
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

test('The shelf lists exactly six stories, numbered in reading order', () => {
  assert.deepEqual(stories.map(story => [story.number, story.title]), [
    [1, '七か月記念日'],
    [2, '今日、電話できない'],
    [3, '圭にだけ'],
    [4, 'そこ、分かるんだ'],
    [5, '土曜、空いてる？'],
    [6, 'ほんとにもらえた'],
  ]);
  const edited = structuredClone(stories);
  edited[4].number = 7;
  delete edited[2].playType;
  const errors = validateTeensStories(edited, manifest).join('\n');
  assert.match(errors, /第5話の話数/);
  assert.match(errors, /record.playType/);
  assert.match(validateTeensStories([...stories, stories[0]], manifest).join('\n'), /全6話/);
  const guide = readFileSync(new URL('../teens/howto.html', import.meta.url), 'utf8');
  assert.match(guide, /登場人物は架空です。/);
  assert.doesNotMatch(guide, /実際の体験|実体験|脚色/);
  const instructions = guide.split('<h2>物語の中で、返事を考える</h2>')[1].split('</li>')[0];
  assert.deepEqual([...instructions.matchAll(/<p>「([^」]+)」では/g)].map(m => m[1]), stories.map(s => s.title));
  const answers = stories.filter(s => s.law).map(s => '第' + s.number + '話').join('、');
  assert.ok(guide.includes(answers + 'には「こたえ」'));
});

test('All six stories have covers and each game has five unique follow-ups', () => {
  const followUps = new Set();
  for (const story of stories) {
    const cover = new URL(`../teens/covers/${story.id}.svg`, import.meta.url);
    assert.match(readFileSync(cover, 'utf8'), /<svg .*viewBox="0 0 320 180"/);
    if (story.id === 'dm') continue;
    const endings = [...story.choices.flatMap(branch => branch.choices), investigations[story.id].ending];
    assert.equal(endings.length, 5);
    for (const ending of endings) followUps.add(ending.later);
  }
  assert.equal(followUps.size, 25);
  const edited = structuredClone(stories);
  delete edited[1].choices[0].choices[1].later;
  edited[4].choices[1].choices[0].later = investigations.ticket.ending.later;
  const errors = validateTeensStories(edited, manifest).join('\n');
  assert.match(errors, /call.*later/);
  assert.match(errors, /ticket.*later.*重複/);
});

test('Character names agree across the stories and games', () => {
  assert.doesNotMatch(JSON.stringify({ stories, investigations, games }), /ケイ|ハル|茉奈/);
  assert.equal(games.print.title, 'まなとのアルバム');
  assert.equal(investigations.print.ending.perspective.who, 'まな');
});

test('Returning to a photo does not forget the memory and guesses need not be correct', () => {
  const photo = games.print.create();
  for (const key of ['flip-1', 'flip-1', 'flip-0']) games.print.move(photo, key);
  assert.match(games.print.check(photo), /お弁当/);
  games.print.move(photo, 'flip-2');
  assert.equal(games.print.check(photo), '');
  const chat = games.ticket.create();
  for (let i = 0; i < 3; i++) games.ticket.move(chat, 'guess-' + i + '-0');
  assert.equal(games.ticket.check(chat), '');
  assert.match(games.ticket.render(chat), /予想は「俺」。誰も言っていない。/);
});

test('Riko distinguishes editing a photo from posting it and compares the originals in class', () => {
  const story = stories.find(s => s.id === 'print');
  assert.match(story.text, /集合写真.*まだまなに回してない.*送信を取り消した.*ほっとした.*二人で撮った写真.*二つとも当たってた/s);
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
  assert.match(ending.text, /私がまなの分も.*どっちが撮っても.*直す前の私/s);
  assert.match(ending.perspective.text, /元のやつ/);
  assert.match(ending.perspective.text, /去年は私が、莉子の口についてた青のりを消した。\n今度は莉子が私の前髪/);
  assert.match(ending.later, /元の写真を開き直して、自分の前髪だけ直した/);
});

test('Sota knows what the job is and only he proposes the one-time limit', () => {
  const story = stories.find(s => s.id === 'ticket');
  const [paid, refused, friend, home] = story.choices.flatMap(branch => branch.choices);
  assert.match(story.opening.text, /闇バイトじゃないですか笑/);
  assert.match(story.text, /闇バイトだって、最初から分かってた。.*一回ぐらい、まあいいか。.*やります/s);
  assert.doesNotMatch(story.opening.text + story.text, /一回でいいよ/);
  assert.deepEqual(games.ticket.cards.map(c => c.speaker), ['拓海先輩', '俺', '誰も']);
  assert.match(paid.text, /封筒はもう、別の人に渡した。三万はもらってない/);
  assert.match(paid.later, /玄関.*はいって言った/s);
  assert.match(refused.text, /渡さないでください.*110番/s);
  assert.match(refused.perspective.text, /のぞき穴/);
  assert.match(friend.laterSummary, /二人ともバイトには行かなかった/);
  assert.match(home.laterSummary, /母さんが箸を落とした/);
  assert.match(investigations.ticket.ending.later, /警察署.*先輩の名前.*半券/s);
  assert.match(story.repair, /110番.*#9110/);
});

test('Sota’s replies, the other viewpoints and the short follow-ups preserve the same sequence', () => {
  const [visit, decline] = stories.find(s => s.id === 'ticket').choices;
  const [paid, refused] = visit.choices;
  const [friend, home] = decline.choices;
  assert.match(visit.text, /直樹との電話を切って、先輩に紹介された人に「日曜は行けません」/);
  assert.match(paid.perspective.text, /お金を取りに来た子.*頼んだんじゃないの.*誰にも頼んでない/s);
  for (const text of [refused.later, refused.laterSummary]) assert.match(text, /日曜のバイトには行かなかった/);
  assert.equal(friend.time, '木曜の夜　自分の部屋');
  assert.match(friend.text, /今スタジオ取るとこ.*何も言えなかった.*何のバイト？/s);
  assert.match(friend.answer, /直樹を選んだ/);
  assert.match(home.answer, /すぐ助けを呼んでいい/);
  assert.doesNotMatch(home.text, /同じ住所/);
  assert.match(home.perspective.text, /番地を.*間違えた/);
  const { ending } = investigations.ticket;
  assert.match(ending.answer, /身分証を送ったあとでも/);
  assert.match(ending.perspective.text, /ライブに出られる.*スタジオは別の日/);
  assert.doesNotMatch(ending.perspective.text, /また一緒に/);
  for (const text of [ending.later, ending.laterSummary]) {
    assert.match(text, /あの夜.*警察署.*今日.*半券.*引き出し/s);
  }
});

test('Kei explains why he wants to call Haru before the player decides', () => {
  const story = stories.find(s => s.id === 'record');
  const branch = story.choices[1];
  assert.match(branch.text, /誰に送ったか、春に直接説明したい.*春に電話してもいい/s);
  assert.match(branch.choices[0].text, /僕がかけてって頼んだ/);
  assert.match(branch.choices[1].label, /電話はしないで/);
  for (const path of story.choices) {
    assert.match(path.extraEnding.text, /春がスマホを伏せた。\n「もう帰って。今日は連絡しないで」/);
  }
  assert.match(story.epilogue.text, /父が食卓で待っていた.*圭にしか送ってない.*父がペンを置いて.*あなたには失望した/s);
  assert.match(story.laterByline, /2月23日/);
  assert.match(investigations.record.ending.later, /^この前、学校で.*春の分までプリント/);
});

test('The video timeline distinguishes what happened from stopping before each action', () => {
  const game = games.record;
  const state = game.create();
  for (const [actual, stopped, completed] of [
    ['圭が友達に送ったとき', '圭が友達に送る前', 2],
    ['僕が圭に送ったとき', '圭に送る前', 1],
    ['僕が圭に見せたとき', '画面を見せる前', 0],
  ]) {
    const before = game.render(state);
    assert.match(before, /僕と圭は何をした？.*2月15日/s);
    assert.ok(before.includes(actual) && !before.includes(stopped));
    assert.equal(before.match(/>はい</g).length, 3);
    game.move(state, 'stop');
    const after = game.render(state);
    assert.match(after, /ここで止めていたら/);
    assert.ok(after.includes(stopped) && !after.includes(actual));
    assert.equal(after.match(/>はい</g)?.length ?? 0, completed);
    if (completed) game.move(state, 'earlier');
  }
});

test('Nao explains her relief before the promise of a free evening falls through', () => {
  const story = stories.find(s => s.id === 'call');
  assert.match(story.opening.text, /^彼氏の航からLINEが来た。.*電話できない.*よっしゃ！/s);
  assert.match(story.opening.text, /千尋に借りた漫画の六巻.*誰とLINEしてんの？.*今日は、声出して笑える/s);
  assert.match(story.opening.action, /千尋に/);
  assert.match(story.text, /千尋から返事.*航だ。.*いとこ.*今日、電話できるよ！.*何時からにする？/s);
  assert.match(story.opening.time, /午後7時12分/);
  assert.match(story.choices[1].choices[0].perspective.text, /^七時すぎに来た「そっかー」/);
});

test('The three outgoing calls each have their own reason, and only all three unlock the first reply', () => {
  const story = stories.find(s => s.id === 'call');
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
  const story = stories.find(s => s.id === 'call');
  const first = story.choices[0].choices[0];
  const breakup = story.choices[1].choices[1];
  assert.match(breakup.laterSummary, /^あの夜の翌日/);
  assert.match(breakup.example, /別れたい.*一緒に帰ってくれる/);
  for (const text of [first.later, first.laterSummary]) {
    assert.match(text, /マイクを手で覆.*今の、もう一回言って.*手を離して.*向けた。.*ちょっと大きい声で/s);
  }
  const { ending } = investigations.call;
  assert.equal(ending.perspective.time, '前日の月曜　午後10時8分ごろ');
  assert.match(ending.later, /先週の火曜、電話をしなかった晩に、やっと六巻を読み終えた。/);
});

test('Teens requires a unique game for each episode after the opening conversation', () => {
  const edited = { ...games, dm: games.record };
  delete edited.record;
  edited.print = { ...games.print, submit: ' ' };
  edited.call = { ...games.call, action: '犯罪' };
  edited.ticket = { ...games.ticket, move: null };
  edited.extra = edited.ticket;
  const errors = validateTeensStories(stories, manifest, investigations, edited).join('\n');
  for (const field of ['dm', 'record.create', 'print.submit', 'call.action', 'ticket.move', 'extra']) {
    assert.ok(errors.includes(`games.${field}`), errors);
  }
  assert.match(errors, /他の話と同じゲーム/);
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

test('Teens bank: Mio has already sent the money before deciding whether to post', () => {
  const story = stories.find(item => item.id === 'bank');
  assert.match(story.opening.text, /お金配り/);
  assert.match(story.opening.text, /銀行のアプリ.*一万円.*ちゃんとある/s);
  assert.match(story.text, /昨日の一万円.*今日の入金.*十万円を送った.*当選のご報告/s);
  const board = games.bank.render(games.bank.create());
  assert.match(board, /木曜.*＋10,000円.*金曜.*＋100,000円.*−100,000円/s);
  assert.doesNotMatch(JSON.stringify([story, investigations.bank]), /九万円|差額/);
  assert.match(story.choices[0].label, /投稿する/);
  assert.match(story.choices[1].choices[0].perspective.text, /最後のツアー/);
  assert.match(games.bank.result, /名前が違う/);
  assert.match(investigations.bank.ending.text, /銀行.*残ったお金も動かさない/s);
  assert.match(story.reason, /マネーロンダリング/);
  assert.match(story.repair, /すでに送った場合も.*銀行/);
});
