import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { COUPLES_EPISODE_CURATION, applyCouplesDeepEpisodes } from "./couples-deep-episodes.mjs";
import { COUPLES_LITE_RESTORATIONS, restoreCouplesLiteQuestions } from "./couples-lite-restorations.mjs";
import { COUPLES_RESEARCH_CURATION, applyResearchedCouplesEpisodes } from "./couples-researched-episodes.mjs";
import { COUPLES_COMPRESSED_CURATION, applyCompressedCouplesEpisodes } from "./couples-compressed-episodes.mjs";
import { COUPLES_DEEP_SELECTION, REVIEWED_CONSULTATIONS, appendReviewedConsultations, selectCouplesDeepQuestions } from "./couples-deep-selection.mjs";
import { consultationMarkup } from "../couples/consultation.mjs";
import { couplesPool } from "../couples/topic-filter.mjs";
import { filterQuestions, discussionPromptsForQuestion, COUPLES_SHARED_DISCUSSION_OPENING } from "../shared/question-engine.mjs";
import { mergeLegacyFollowUps } from "../shared/content-policy.mjs";
import { hasVerifiedCouplesConsultation } from "./couples-provided-content.mjs";

const read = file => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));
const cards = read("shared/questions/couples.json");
const follow = read("shared/followups/couples.json");
const audit = COUPLES_EPISODE_CURATION;
const selection = COUPLES_DEEP_SELECTION;
const originalPrompts = read("tools/curation-couples-discussions.json").questions;
const originalLite = cards.filter(question => question.level < 3);
const stripFollowUp = ({ followUp, ...question }) => question;
const originalInput = [...originalLite, ...audit.rewritten.map(entry => stripFollowUp(entry.before))];
const episodes = applyCouplesDeepEpisodes(originalInput);
const researched = applyResearchedCouplesEpisodes(episodes);
const compressed = applyCompressedCouplesEpisodes(researched);
const researchPrompts = { ...originalPrompts, ...Object.fromEntries(COUPLES_RESEARCH_CURATION.rewritten.map(entry => [entry.after.question.id, entry.after.prompts])) };
const compressedPrompts = { ...researchPrompts, ...Object.fromEntries(COUPLES_COMPRESSED_CURATION.rewritten.map(entry => [entry.after.question.id, entry.after.prompts])) };
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const pairs = (questions, prompts) => questions.map(question => ({ question, prompts: prompts[question.id] ?? [follow.questions[question.id]] }));

test("Deep keeps the original twelve letters and appends the reviewed consultations without changing Lite", () => {
  const deep = filterQuestions(cards, { intensity: "deep" });
  const lite = filterQuestions(cards, { intensity: "lite" });
  assert.equal(cards.length, 149);
  assert.equal(deep.length, 33);
  assert.equal(lite.length, 116);
  assert.deepEqual(deep.map(q => q.id), [...selection.retainedIds, ...selection.added.map(entry => entry.question.id),
    ...REVIEWED_CONSULTATIONS.added.map(entry => entry.question.id)]);
  assert.equal(hash(pairs(lite, {})), selection.unchangedLiteSha256);
  assert.equal(originalLite.length, 100);
  assert.equal(hash(originalLite.map(q => ({ ...q, followUp: follow.questions[q.id] }))), audit.unchangedLiteSha256);
  const ids = new Set(cards.map(q => q.id));
  assert.equal(selection.excludedIds.length, 122);
  for (const id of selection.excludedIds) {
    assert.ok(!ids.has(id), id);
    assert.ok(!Object.hasOwn(follow.questions, id), id);
    assert.ok(!Object.hasOwn(follow.discussionQuestions, id), id);
    assert.ok(!Object.hasOwn(follow.questionSources, id), id);
  }
});

test("editorial history regenerates the exact selected deck and rejects missing or drifted stage inputs", () => {
  assert.equal(audit.rewritten.length, 132);
  assert.equal(new Set(audit.rewritten.map(entry => entry.before.id)).size, 132);
  const previous = restoreCouplesLiteQuestions(selectCouplesDeepQuestions(compressed));
  assert.equal(hash(previous), selection.mainDeckSha256);
  assert.deepEqual(appendReviewedConsultations(previous), cards);
  assert.throws(() => appendReviewedConsultations(cards));
  assert.throws(() => applyCouplesDeepEpisodes(originalInput.filter(q => q.id !== audit.rewritten[0].before.id)));
  const drifted = structuredClone(originalInput);
  drifted.find(q => q.level >= 3).text = "一致しない入力";
  assert.throws(() => applyCouplesDeepEpisodes(drifted));
  assert.throws(() => selectCouplesDeepQuestions(compressed.filter(q => q.id !== selection.retainedIds[0])));
  assert.throws(() => selectCouplesDeepQuestions([...compressed, { ...compressed.find(q => q.level >= 3), id: "unknown-episode" }]));
});

test("production shows all approved Deep discussion prompts and Lite follow-ups", () => {
  const deep = filterQuestions(cards, { intensity: "deep" });
  assert.equal(Object.keys(follow.questions).length, cards.length);
  assert.equal(Object.keys(follow.discussionQuestions).length, deep.length);
  const expected = Object.fromEntries(selection.retainedIds.map(id => [id, compressedPrompts[id]]));
  for (const entry of [...selection.added, ...REVIEWED_CONSULTATIONS.added]) expected[entry.question.id] = entry.prompts;
  assert.deepEqual(follow.discussionQuestions, expected);
  const preview = mergeLegacyFollowUps(cards, follow, "couples", { allowDrafts: true });
  const production = mergeLegacyFollowUps(cards, follow, "couples");
  const seen = new Set();
  for (const question of deep) {
    const prompts = follow.discussionQuestions[question.id];
    assert.equal(prompts.length, ["editorial-couples-episode-134", "editorial-couples-episode-155"].includes(question.id) ? 4 : 3);
    assert.equal(prompts[0], COUPLES_SHARED_DISCUSSION_OPENING);
    assert.equal(follow.questions[question.id], prompts[0]);
    if (question.textFormat === "edited-consultation") {
      assert.ok(hasVerifiedCouplesConsultation(question));
      assert.ok(question.text.length >= 100 && question.text.length <= 500, question.id);
    }
    else assert.ok(question.text.length >= 100 && question.text.length <= 160, question.id);
    for (const [index,prompt] of prompts.entries()) {
      if(index>0) assert.ok(!seen.has(prompt), prompt);
      seen.add(prompt);
      assert.ok(prompt.length <= 160, question.id);
      assert.ok(!/アキさん|ユウさん/u.test(prompt), question.id);
    }
    assert.deepEqual(discussionPromptsForQuestion(preview.find(q => q.id === question.id), "couples"), prompts);
    const released = production.find(q => q.id === question.id);
    assert.equal(released.followUp, prompts[0]);
    assert.deepEqual(discussionPromptsForQuestion(released, "couples"), prompts);
  }
  for (const question of filterQuestions(production, { intensity: "lite" })) {
    assert.equal(question.followUp, follow.questions[question.id]);
    assert.equal(question.followUps, undefined);
  }
  assert.equal(seen.size, 69);
  assert.equal(follow.reviewStatus, "approved");
  assert.equal(follow.discussionReviewStatus, "approved");
});

test("the twelve original discussions retain their opening and editorial prompts", () => {
  const entries = [
    ...COUPLES_COMPRESSED_CURATION.rewritten.map(entry => ({ id: entry.after.question.id, prompts: entry.after.prompts, axis: entry.discussionAxis, style: entry.discussionStyle })),
    ...selection.added.map(entry => ({ id: entry.question.id, prompts: entry.prompts, axis: entry.discussionAxis, style: entry.discussionStyle })),
  ];
  assert.equal(entries.length, 12);
  for (const entry of entries) {
    assert.equal(entry.style, "opinion-then-reflection");
    assert.ok(entry.axis, entry.id);
    assert.deepEqual(follow.discussionQuestions[entry.id], entry.prompts);
    assert.equal(entry.prompts[0], COUPLES_SHARED_DISCUSSION_OPENING, entry.id);
  }
  for(const entry of COUPLES_COMPRESSED_CURATION.rewritten.filter(entry => !entry.revisionPolicy)) assert.deepEqual(entry.after.prompts.slice(1),entry.previousReflectionPrompts.slice(1));
  for(const entry of selection.added.filter(entry => !entry.revisionPolicy)) assert.deepEqual(entry.prompts.slice(1),entry.previousReflectionPrompts.slice(1));
  assert.equal(hash(cards), REVIEWED_CONSULTATIONS.mainDeckSha256);
  assert.deepEqual(follow.discussionQuestions["editorial-couples-episode-015"], [
    "あなたはどう考える？",
    "あなたが人を信じられるのは、どんな言葉や行動がある時？",
    "不安になった時、相手にどう接してもらいたい？",
  ]);
});

test("the approved review numbers match the two display sizes, Live questions and topic filter", () => {
  const display = read("shared/display-copy/couples.json").questions;
  const filtered = new Set(couplesPool(cards, "deep", true).map(q => q.id));
  assert.equal(REVIEWED_CONSULTATIONS.added.length, 21);
  for (const [index, entry] of REVIEWED_CONSULTATIONS.added.entries()) {
    const { question, number, liveQuestion, sexualTopics } = entry;
    assert.equal(number, index + 1);
    assert.equal(question.id, "editorial-couples-episode-" + (134 + number));
    assert.equal(filtered.has(question.id), !sexualTopics, question.id);
    assert.deepEqual(display[question.id].text, { mobile: question.text, desktop: question.text });
    const html = consultationMarkup({ screen: "writing", questionId: question.id }, { thought: "" }, {}, question.text, []);
    const title = html.match(/<h1[^>]*>(.*?)<\/h1>/u)[1].replace(/<[^>]+>/gu, "");
    assert.equal(title, liveQuestion, question.id);
  }
});

test("the sixteen serious direct questions remain in Lite with their original levels and provenance", () => {
  const restorations = COUPLES_LITE_RESTORATIONS.restored;
  assert.equal(restorations.length, 16);
  for (const { before, after } of restorations) {
    assert.deepEqual(cards.find(q => q.id === after.id), stripFollowUp(after));
    assert.equal(after.intensity, "lite");
    for (const field of ["id", "level", "source", "category", "text"]) assert.equal(after[field], before[field]);
    assert.equal(follow.questions[after.id], after.followUp);
  }
  assert.throws(() => restoreCouplesLiteQuestions(cards));
});

test("the archived research stage keeps source provenance and the unchanged stage fingerprints", () => {
  const report = COUPLES_RESEARCH_CURATION;
  assert.equal(report.rewritten.length, 32);
  assert.equal(report.sources.length, 17);
  const sourceIds = new Set(report.sources.map(source => source.id));
  const used = new Set();
  const changed = new Set(report.rewritten.map(entry => entry.after.question.id));
  for (const entry of report.rewritten) {
    assert.ok(entry.researchBasis && entry.fictionalChanges && entry.sourceIds.length);
    for (const id of entry.sourceIds) { assert.ok(sourceIds.has(id), id); used.add(id); }
    assert.deepEqual(researched.find(q => q.id === entry.after.question.id), entry.after.question);
    const earlier = audit.rewritten.find(({ after }) => after.id === entry.before.question.id);
    assert.deepEqual(entry.before.question, stripFollowUp(earlier.after));
    assert.deepEqual(entry.before.prompts, originalPrompts[entry.before.question.id]);
  }
  assert.deepEqual(used, sourceIds);
  for (const source of report.sources) {
    assert.equal(new URL(source.url).protocol, "https:");
    assert.ok(["survey", "public-account"].includes(source.kind));
    assert.ok(source.publisher && source.sampleOrLimit && source.checkedFacts.length);
    assert.ok(source.publishedAt <= report.editedAt);
  }
  assert.equal(hash(pairs(filterQuestions(cards, { intensity: "lite" }), {})), report.unchangedLiteSha256);
  assert.equal(hash(pairs(researched.filter(q => q.level >= 3 && !changed.has(q.id)), researchPrompts)), report.unchangedDeepSha256);
  assert.throws(() => applyResearchedCouplesEpisodes(episodes.filter(q => q.id !== report.rewritten[0].before.question.id)));
});

test("all ten compressed image cards remain selected and their earlier revision is reproducible", () => {
  const report = COUPLES_COMPRESSED_CURATION;
  assert.deepEqual(report.rewritten.map(entry => entry.reference.imageNumber), [1,2,3,4,5,6,7,8,9,10]);
  const ids = new Set(report.rewritten.map(entry => entry.after.question.id));
  for (const entry of report.rewritten) {
    assert.equal(entry.reference.kind, "user-provided");
    assert.equal(entry.reference.verification, "unverified");
    assert.match(entry.reference.contentSha256, /^[a-f0-9]{64}$/u);
    assert.ok(entry.preservedCore && entry.removedDetails);
    assert.deepEqual(cards.find(q => q.id === entry.after.question.id), entry.after.question);
    assert.deepEqual(follow.discussionQuestions[entry.after.question.id], entry.after.prompts);
  }
  assert.deepEqual(selection.retainedIds, [...ids]);
  assert.equal(hash(pairs(compressed.filter(q => q.level >= 3 && !ids.has(q.id)), compressedPrompts)), report.unchangedDeepSha256);
  assert.throws(() => applyCompressedCouplesEpisodes(researched.filter(q => q.id !== report.rewritten[0].before.question.id)));
});

test("the two new references preserve the face-preference and private-streamer-message dilemmas", () => {
  assert.equal(selection.added.length, 2);
  assert.deepEqual(selection.added.map(entry => entry.reference.referenceNumber), [11,12]);
  assert.deepEqual(selection.added.map(entry => entry.reference.format), ["image","text"]);
  assert.ok(selection.added.every(entry => entry.reference.kind === "user-provided" && entry.reference.verification === "unverified"));
  assert.match(selection.added[0].question.text, /人柄/u);
  assert.match(selection.added[0].question.text, /推し/u);
  assert.match(selection.added[1].question.text, /配信者/u);
  assert.match(selection.added[1].question.text, /DM/u);
  assert.match(selection.added[1].question.text, /バレたら/u);
  for (const entry of selection.added) {
    assert.ok(entry.preservedCore && entry.removedDetails);
    assert.deepEqual(cards.find(q => q.id === entry.question.id), entry.question);
  }
});

test("the streamer revision keeps the requested wording and fan-activity excuses with bounded provenance", () => {
  const question = cards.find(q => q.id === "editorial-couples-episode-134");
  const entry = selection.added.find(entry => entry.question.id === question.id);
  assert.equal(question.source, "user-provided");
  assert.equal(question.textFormat, "edited-consultation");
  assert.match(question.text, /登録者がまだ二桁のイケメン配信者/u);
  assert.match(question.text, /好きなのは推しとしてであって、恋愛とは違います/u);
  assert.match(question.text, /彼氏にバレたら終わり/u);
  assert.match(question.text, /彼氏がこの配信者に嫉妬したこともあります/u);
  assert.match(question.text, /やり取りを見られるのも恥ずかしい/u);
  assert.equal(follow.discussionQuestions[question.id][2], "彼氏が完全に理解してくれて、怒らないし関係も壊れないと100%分かっているなら、それでも隠しますか？");
  assert.ok(!/心理的なリスク|認めたくありません|どストライク/u.test(question.text));
  assert.equal(createHash("sha256").update(entry.previousQuestion.text).digest("hex"), entry.originalReference.contentSha256);
  assert.ok(hasVerifiedCouplesConsultation(question));
  assert.equal(hasVerifiedCouplesConsultation({ ...question, text: question.text + "。" }), false);
  assert.equal(hasVerifiedCouplesConsultation({ ...question, id: "different-id" }), false);
  assert.equal(hasVerifiedCouplesConsultation({ ...question, source: "editorial" }), false);
  assert.equal(hasVerifiedCouplesConsultation({ ...question, contentSha256: "0".repeat(64) }), false);
  const display = read("shared/display-copy/couples.json").questions[question.id].text;
  assert.equal(display.mobile, question.text);
  assert.equal(display.desktop, question.text);
});
