import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

export const COUPLES_DEEP_SELECTION = JSON.parse(readFileSync(
  new URL("./curation-couples-deep-selection.json", import.meta.url), "utf8",
));

export const REVIEWED_CONSULTATIONS = JSON.parse(readFileSync(
  new URL("./curation-couples-reviewed.json", import.meta.url), "utf8",
));

// Preserve the original 12 consultations and all 116 Lite cards in place.
export function appendReviewedConsultations(cards) {
  const hash = createHash("sha256").update(JSON.stringify(cards)).digest("hex");
  if (hash !== REVIEWED_CONSULTATIONS.previousMainDeckSha256 || REVIEWED_CONSULTATIONS.reviewStatus !== "approved") {
    throw new Error("追加前のCouplesデッキまたは相談文の承認状態が一致しません。");
  }
  const result = [...cards, ...REVIEWED_CONSULTATIONS.added.map(({ question }) => ({ ...question }))];
  if (new Set(result.map(q => q.id)).size !== result.length) throw new Error("追加した相談のIDが重複しています。");
  return result;
}

export function selectCouplesDeepQuestions(cards) {
  const selection = COUPLES_DEEP_SELECTION;
  const deep = cards.filter(question => question.level >= 3);
  const byId = new Map(deep.map(question => [question.id, question]));
  const expectedIds = new Set([...selection.retainedIds, ...selection.excludedIds]);
  if (deep.length !== byId.size || byId.size !== expectedIds.size || deep.some(q => !expectedIds.has(q.id))) {
    throw new Error("Deepを12件に限定する前のデッキ構成が一致しません。");
  }
  const retained = selection.retainedIds.map(id => {
    const question = byId.get(id);
    if (!question) throw new Error(`残すDeep質問が見つかりません: ${id}`);
    return { ...question };
  });
  const added = selection.added.map(entry => ({ ...entry.question }));
  if (new Set([...retained, ...added].map(q => q.id)).size !== 12) throw new Error("Deepの12件に重複があります。");
  return [...cards.filter(question => question.level < 3), ...retained, ...added];
}
