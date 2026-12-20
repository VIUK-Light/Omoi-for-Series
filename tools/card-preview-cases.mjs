import { REVIEWED_CONSULTATIONS } from "./couples-deep-selection.mjs";

// Focused examples for authored mobile and desktop question-card copy.
export const CARD_PREVIEW_CASES = [
  {
    "series": "couples",
    "id": "editorial-couples-episode-011",
    "side": "text",
    "label": "提供画像1の圧縮カード"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-013",
    "side": "text",
    "label": "結婚するなら、彼氏と元セフレのどっち？"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-014",
    "side": "text",
    "label": "浮気したけど、後悔していない"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-015",
    "side": "text",
    "label": "結局、顔がよければ大切にされる"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-016",
    "side": "text",
    "label": "元カノに未練はない。でも幸せそうなのが気になる"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-017",
    "side": "text",
    "label": "顔・性格・金。一つしか選べないなら？"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-019",
    "side": "text",
    "label": "同性にスパンキングしてもらうのも浮気？"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-024",
    "side": "text",
    "label": "スマホに何もなければ、信じられる？"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-028",
    "side": "text",
    "label": "誠実さが好きって、イケメンが現れるまでの話？"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-029",
    "side": "text",
    "label": "仕事でエッチしているだけ。嫌なら、その分お金を出してくれる？"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-133",
    "side": "text",
    "label": "容姿の好みと恋人への愛情"
  },
  {
    "series": "couples",
    "id": "editorial-couples-episode-134",
    "side": "text",
    "label": "配信者とのDM"
  },
  ...REVIEWED_CONSULTATIONS.added.map(({ question, title }) => ({
    series: "couples", id: question.id, side: "text", label: title,
  })),
  {
    "series": "couples",
    "id": "editorial-couples-fit-001",
    "side": "text",
    "label": "休日の希望が違う場面"
  },
  {
    "series": "couples",
    "id": "values-1-2",
    "side": "text",
    "label": "行き先の三つの選択肢"
  },
  {
    "series": "family",
    "id": "family-communication-3-26",
    "side": "text",
    "label": "深い話を始める二つの方法"
  },
  {
    "series": "family",
    "id": "family-boundaries-4-26",
    "side": "followUp",
    "label": "期待に応じられる範囲の深掘り"
  },
  {
    "series": "friends",
    "id": "editorial-friends-fit-076",
    "side": "text",
    "label": "うれしい出来事の共有"
  },
  {
    "series": "friends",
    "id": "editorial-friends-fit-012",
    "side": "followUp",
    "label": "短いメッセージの深掘り"
  },
  {
    "series": "adults",
    "id": "adults-body-image-deep-l3-009",
    "side": "text",
    "label": "身体についての本音（提供原文を保持）"
  },
  {
    "series": "self-care",
    "id": "self-care-senses-lite-l1-001",
    "side": "text",
    "label": "一行で読める短い質問"
  },
  {
    "series": "self-care",
    "id": "self-care-choices-deep-l2-001",
    "side": "followUp",
    "label": "考えを持つ理由の深掘り"
  },
  {
    "series": "self-care",
    "id": "self-care-selfunderstanding-deep-l3-001",
    "side": "followUp",
    "label": "自分の気持ちを確かめる時間"
  }
];
