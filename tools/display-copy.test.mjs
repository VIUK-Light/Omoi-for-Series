import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { assertDisplayCopy, displayTextForQuestion } from "../shared/display-copy.mjs";
import { mergeLegacyFollowUps } from "../shared/content-policy.mjs";
import { followUpForQuestion } from "../shared/question-engine.mjs";
import { questionCardMarkup } from "../shared/question-card.mjs";
import { readDisplaySources, validateDisplaySources, seriesIds } from "./verify-display-copy.mjs";
import { CARD_PREVIEW_CASES } from "./card-preview-cases.mjs";

const main = { id: "a", text: "休日は何をしたい？", level: 1 };
const source = { kind: "codex", model: "GPT-6", stage: "ai-initial-draft", generatedAt: "2026-10-15" };
const followUps = { schemaVersion: 1, series: "couples", source, reviewStatus: "pending", questions: { a: "誰と過ごしたい？" } };
const entry = () => ({
  sourceSha256: createHash("sha256").update(JSON.stringify([main.text, followUps.questions.a])).digest("hex"),
  text: { mobile: "休日は\n何をしたい？", desktop: "休日は何をしたい？" },
  followUp: { mobile: "誰と\n過ごしたい？", desktop: "誰と過ごしたい？" },
});
const data = () => ({ schemaVersion: 1, series: "couples", questions: { a: entry() } });

test("responsive display copy changes line breaks without mutating source records", () => {
  const question = { ...main, followUp: followUps.questions.a };
  const before = structuredClone(question);
  const entries = assertDisplayCopy(data(), "couples", [question]);
  assert.equal(displayTextForQuestion(question, "text", entries, true), "休日は\n何をしたい？");
  assert.equal(displayTextForQuestion(question, "text", entries, false), main.text);
  assert.equal(displayTextForQuestion(question, "followUp", entries, true), "誰と\n過ごしたい？");
  assert.equal(displayTextForQuestion({ ...question, id: "untouched" }, "text", entries, true), main.text);
  assert.deepEqual(question, before);
});

test("pending follow-ups remain blocked even if a display override exists", () => {
  const entries = assertDisplayCopy(data(), "couples", [main]);
  const production = mergeLegacyFollowUps([main], followUps, "couples")[0];
  assert.equal(displayTextForQuestion(production, "followUp", entries, true), null);
  assert.equal(followUpForQuestion(production, "couples"), "そう感じるようになったきっかけはありますか？");
  const local = mergeLegacyFollowUps([main], followUps, "couples", { allowDrafts: true })[0];
  assert.equal(displayTextForQuestion(local, "followUp", entries, true), "誰と\n過ごしたい？");
});

test("malformed variants, injected markup, unknown IDs and cross-device rewrites are rejected", () => {
  for (const change of [
    (copy) => { copy.questions.a.text.desktop = "違う質問？"; },
    (copy) => { copy.questions.a.text.mobile = ""; },
    (copy) => { delete copy.questions.a.text.desktop; },
    (copy) => { copy.questions.a.text.mobile = "<script>alert(1)</script>"; },
    (copy) => { copy.questions.a.reviewStatus = "approved"; },
    (copy) => { copy.questions.unknown = copy.questions.a; },
  ]) {
    const copy = data(); change(copy);
    assert.throws(() => assertDisplayCopy(copy, "couples", [main]));
  }
});

test("source edits and source-pair mismatches invalidate the display fingerprint", () => {
  const inputs = { questions: [main], followUpData: followUps, display: data() };
  assert.deepEqual(validateDisplaySources("couples", inputs).issues, []);
  const changed = { ...inputs, questions: [{ ...main, text: "変更した原文" }] };
  assert.ok(validateDisplaySources("couples", changed).issues.some((issue) => issue.includes("原文ハッシュ")));
});

test("display copies cover the selected previews and every conversation card", () => {
  const expected = new Set(CARD_PREVIEW_CASES.map(({ series, id, side }) => `${series}/${id}/${side}`));
  assert.equal(expected.size, CARD_PREVIEW_CASES.length);
  const actual = new Set();
  for (const series of seriesIds) {
    const inputs = readDisplaySources(series);
    if (["adults", "couples", "self-care"].includes(series)) {
      for (const { id } of inputs.questions) {
        expected.add(`${series}/${id}/text`);
        // The same short opening is shared across the Couples episodes.
        if (!inputs.followUpData?.discussionQuestions?.[id]) expected.add(`${series}/${id}/followUp`);
      }
    }
    const before = JSON.stringify(inputs.questions);
    const report = validateDisplaySources(series, inputs);
    assert.deepEqual(report.issues, []);
    for (const [id, copy] of Object.entries(report.entries)) {
      for (const field of ["text", "followUp"]) if (copy[field]) actual.add(`${series}/${id}/${field}`);
    }
    assert.equal(JSON.stringify(inputs.questions), before);
  }
  assert.deepEqual(actual, expected);
});

test("short cards keep phrases intact on narrow screens and preserve the source outside editorial rewrites", () => {
  for (const series of ["couples", "self-care", "adults"]) {
    const { questions, followUpData, display } = readDisplaySources(series);
    for (const question of questions) {
      if (followUpData?.discussionQuestions?.[question.id]) continue;
      for (const field of ["text", "followUp"]) {
        const key = `${series}/${question.id}/${field}`;
        const edited = series === "adults" || CARD_PREVIEW_CASES.some(c => c.series === series && c.id === question.id && c.side === field);
        for (const [device, copy] of Object.entries(display.questions[question.id][field])) {
          if (!edited) {
            const original = question[field] ?? followUpData.questions[question.id];
            assert.equal(copy.replaceAll("\n", ""), original.replaceAll("\n", ""), key);
          }
          for (const line of copy.split("\n")) {
            const maxChars = device === "mobile" ? 11 : 12;
            assert.ok(line.length > 0 && [...line].length <= maxChars, `${key} ${line}`);
            assert.doesNotMatch(line, /^[、。？！）」]/u, key);
          }
        }
      }
    }
  }
});

test("Adults keeps the Lite and Deep pools and shows a distinct rewrite for every prompt", () => {
  const { questions, display } = readDisplaySources("adults");
  const prompts = new Set();
  for (const [intensity, counts] of [["lite", [8, 11, 10, 8]], ["deep", [8, 15, 28, 15]]]) {
    const pool = questions.filter(q => q.intensity === intensity);
    assert.deepEqual([1, 2, 3, 4].map(level => pool.filter(q => q.level === level).length), counts);
  }
  for (const question of questions) {
    for (const field of ["text", "followUp"]) {
      const text = displayTextForQuestion(question, field, display.questions, true).replaceAll("\n", "");
      assert.notEqual(text, question[field].replaceAll("\n", ""), `${question.id}/${field}`);
      assert.ok(!prompts.has(text), `重複した表示文: ${text}`);
      prompts.add(text);
    }
  }
});

test("shared card markup preserves the authored text and the hidden-face contract", () => {
  const markup = questionCardMarkup({ id: 'a"', target: "Couples", text: "主質問\n<script>", followUp: "追加の質問", revealed: true });
  assert.ok(markup.includes('data-question-id="a&quot;"'));
  assert.ok(markup.includes('aria-labelledby="follow-up-question"'));
  assert.ok(markup.includes('aria-label="メインの質問" aria-hidden="true" inert'));
  assert.ok(markup.includes('aria-label="深掘り質問" aria-hidden="false"'));
  assert.ok(markup.includes("主質問\n&lt;script&gt;"));
  assert.ok(!markup.includes('style="font-size'));
});

test("episode cards separate the authored event from the final question without changing text", () => {
  const text = "恋人のアキさんに、ユウさんが尋ねた。\n二人には何が必要そう？";
  const markup = questionCardMarkup({ id: "editorial-couples-episode-001", target: "Couples", text, followUp: "別の事情があるなら？" });
  assert.ok(markup.includes('class="episode-scenario"'));
  assert.ok(markup.includes('<span class="episode-name">アキさん</span>'));
  assert.ok(markup.includes('<span class="episode-name">ユウさん</span>'));
  const mainCopy = markup.match(/<h1[^>]*>([\s\S]*?)<\/h1>/u)[1];
  assert.equal(mainCopy, '<span class="episode-scenario">恋人の<span class="episode-name">アキさん</span>に、<span class="episode-name">ユウさん</span>が尋ねた。</span>\n<span class="episode-prompt">二人には何が必要そう？</span>');
  const ordinary = questionCardMarkup({ id: "lite", target: "Couples", text, followUp: "もう少し話すなら？" });
  assert.ok(!ordinary.includes('class="episode-scenario"'));
});

test("authored episode paragraphs allow semantic line breaks inside the question", () => {
  const text = "恋人の二人が\n家計を共有している。\n\n必要な情報を、\nどこまで伝えたい？";
  const markup = questionCardMarkup({ id: "editorial-couples-episode-001", target: "Couples", text, followUp: "別の視点なら？" });
  const mainCopy = markup.match(/<h1[^>]*>([\s\S]*?)<\/h1>/u)[1];
  assert.equal(mainCopy, '<span class="episode-scenario">恋人の二人が\n家計を共有している。</span>\n\n<span class="episode-prompt">必要な情報を、\nどこまで伝えたい？</span>');
  assert.ok(mainCopy.includes('<span class="episode-prompt">必要な情報を、\nどこまで伝えたい？</span>'));
});

test("verbatim and edited consultations render as complete text without splitting the last line into a prompt", () => {
  const text = "提供された文章。\n質問です。\nアドバイスください。";
  for (const textFormat of ["verbatim-consultation", "edited-consultation"]) {
    const markup = questionCardMarkup({ id: "editorial-couples-episode-134", target: "Couples", text, followUp: "別の立場なら？", textFormat });
    const main = markup.match(/<h1[^>]*>([\s\S]*?)<\/h1>/u)[1];
    assert.equal(main, `<span class="episode-scenario ${textFormat}">${text}</span>`);
    assert.ok(main.includes(`class="episode-scenario ${textFormat}"`));
    assert.ok(!main.includes('class="episode-prompt"'));
  }
});
