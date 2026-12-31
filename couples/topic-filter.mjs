import { tabState } from "../shared/tab-state.mjs";
import { couplesPool as selectPool } from "./pool.mjs?v=3";

const preference = tabState("omoi-for-couples:exclude-sexual-topics:v1");
let excludeSexualTopics = preference.read() === true;

export const excludesSexualTopics = () => excludeSexualTopics;
export const couplesPool = (questions, intensity, exclude = excludeSexualTopics) => selectPool(questions, intensity, exclude);

export function topicFilterButton(exclude = excludeSexualTopics) {
  return `<button type="button" class="couples-topic-filter" data-action="toggle-topic-filter" aria-pressed="${exclude}">
    性的な話題を含む質問を排除<span aria-hidden="true"></span>
  </button>`;
}

export function toggleTopicFilter(button) {
  excludeSexualTopics = button.getAttribute("aria-pressed") !== "true";
  preference.write(excludeSexualTopics);
  button.setAttribute("aria-pressed", String(excludeSexualTopics));
}
