// Test a proposed definition against fictional examples, not real images or people.
// The order makes each new example isolate a single remaining misconception.
const exampleOrder = ['money', 'consent', 'content', 'age', 'delivery', 'forward'];

export function includesExample(rule, example) {
  return [...rule].every(fact => example.facts.includes(fact));
}

export function compareExample(conditions, rule, example) {
  const included = includesExample(rule, example);
  const applies = conditions.every(item => !item.required || example.facts.includes(item.id));
  return { included, applies, fits: included === applies };
}

export function counterexample(conditions, rule) {
  for (const id of exampleOrder) {
    const example = conditions.find(item => item.id === id);
    if (!compareExample(conditions, rule, example).fits) return example;
  }
}

export const people = [
  { id: 'a', name: 'ミオ', text: '自分の写真をBに二度送った。Bから届いた写真は誰にも回していない。' },
  { id: 'b', name: 'アオ', text: 'Aからの二枚は転送しなかった。自分の写真を一枚、Aにだけ送った。' },
  { id: 'c', name: '陸', text: 'Aのスマホに届いた通知の文字を見た。写真は受け取っていない。' },
];

export function checkPeople(sends, chosen) {
  const gave = person => sends.some(send => send.sender === person.name && send.recipient !== person.name);
  if (people.some(person => chosen.has(person.id) && !gave(person))) {
    return 'Cが見たのは通知の文字。C自身が誰かに画像を渡した場面はあった？';
  }
  const missing = people.filter(person => gave(person) && !chosen.has(person.id));
  if (missing.length > 1) return '二人とも転送はしていない。最初に相手のスマホに届いたとき、誰が誰に渡した？';
  if (missing[0]?.id === 'b') return 'Bが転送しなかったのは、Aの二枚。B自身の一枚は、誰の手に渡った？';
  if (missing[0]?.id === 'a') return 'Aが受け取った一枚とは別に、Bのスマホには二枚ある。誰から届いた？';
  return '';
}

export function pastSends(sends, before) {
  return before === 'notice' ? sends : sends.slice(0, sends.findIndex(send => send.id === before));
}
