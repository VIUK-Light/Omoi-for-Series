import { filterQuestions } from "../shared/question-engine.mjs";
import { tabState } from "../shared/tab-state.mjs";

// Only include reviewed letters and their follow-ups when the filter is on.
// A new, unclassified letter must not slip through on either device.
const nonSexualEpisodes = new Set([
  "editorial-couples-episode-011",
  "editorial-couples-episode-015",
  "editorial-couples-episode-016",
  "editorial-couples-episode-017",
  "editorial-couples-episode-024",
  "editorial-couples-episode-028",
  "editorial-couples-episode-133",
  "editorial-couples-episode-134",
  "editorial-couples-episode-135",
  "editorial-couples-episode-139",
  "editorial-couples-episode-140",
  "editorial-couples-episode-143",
  "editorial-couples-episode-144",
  "editorial-couples-episode-146",
  "editorial-couples-episode-147",
  "editorial-couples-episode-149",
  "editorial-couples-episode-151",
  "editorial-couples-episode-152",
  "editorial-couples-episode-153",
  "editorial-couples-episode-154",
]);

const preference = tabState("omoi-for-couples:exclude-sexual-topics:v1");
let excludeSexualTopics = preference.read() === true;

export function couplesPool(questions, intensity, exclude = excludeSexualTopics) {
  const pool = filterQuestions(questions, { intensity });
  return intensity === "deep" && exclude ? pool.filter(q => nonSexualEpisodes.has(q.id)) : pool;
}

export function topicFilterButton() {
  return `<button type="button" class="couples-topic-filter" data-action="toggle-topic-filter" aria-pressed="${excludeSexualTopics}">
    性的な話題を含む質問を排除<span aria-hidden="true"></span>
  </button>`;
}

export function toggleTopicFilter(button) {
  excludeSexualTopics = !excludeSexualTopics;
  preference.write(excludeSexualTopics);
  button.setAttribute("aria-pressed", String(excludeSexualTopics));
}
