// Each sentence describes a direction. Repeated sends have the same two roles.
export function findPair(sends, pairs, sender, recipient) {
  if (sender === recipient) return { hint: '同じ名前を選んだので、最初から選び直せるよ。' };
  if (sender === '陸') return { hint: '陸が送ったのは海の写真と投稿のリンク。今は裏アカの話だ。' };
  if (recipient === '陸') return { hint: '陸が見たのは通知の文字だけ。写真が届いたのは誰のスマホ？' };
  const match = sends.find(item => item.sender === sender && item.recipient === recipient);
  if (!match) return { hint: 'その二人の間で、写真のやりとりはあった？' };
  if (pairs.includes(match)) return { hint: 'その二人はもう書いた。同じ人に何度送っても、一文でいい。' };
  return { match };
}

export function missingPair(sends, pairs) {
  if (!pairs.length) return '最初に、裏アカで「ほしい人いる？」と書いたのは誰だっけ。';
  const missing = sends.find(send => !pairs.some(pair =>
    pair.sender === send.sender && pair.recipient === send.recipient));
  if (!missing) return '';
  return missing.sender === 'アオ'
    ? '金曜の夜、ミオのスマホにも一枚届いた。送ったのは誰？'
    : 'アオが「また送ってくれてありがと」と言った相手は誰？';
}

export function pastSends(sends, before) {
  return before === 'notice' ? sends : sends.slice(0, sends.findIndex(send => send.id === before));
}
