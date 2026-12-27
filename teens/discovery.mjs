// Only append scenes after the reader has made the corresponding choice.
// Rebuilding the path when a choice changes also discards the later dialogue.
export function mahoScenes(story, dm, first, second) {
  const scenes = [{ key: 'first', title: '陸に、何て言おう？', time: story.time, text: story.text, choices: story.choices }];
  if (!first) return scenes;

  const { account, escalation, post, regret, talk, epilogue } = dm;
  const status = first.breakup ? 'apart' : 'together';
  scenes.push(
    { key: 'reply', art: first.breakup ? 'exit' : 'reply', title: '私の返事', time: first.time, reply: first.label, text: first.text },
    { key: 'account', ...account, text: [account[status], account.text].join('\n') },
    { key: 'escalation', ...escalation, text: [escalation.text, escalation[status]].join('\n') },
  );
  if (!first.breakup) {
    scenes.push({
      key: 'second', ...dm.second,
      text: [dm.second.text, first.reminder, dm.second.question].join('\n'),
    });
    if (!second) return scenes;
    scenes.push({
      key: 'breakup', title: '改札を通らないまま', time: dm.second.time, reply: second.label, text: second.text,
    });
  }

  const last = first.breakup ? first : second;
  scenes.push(
    { key: 'later', title: '別れて一週間後', time: '真帆の視点', text: last.later, action: '別れて一か月後、Xを開く' },
    { key: 'post', title: post.title, time: post.time, intro: post.intro, post,
      text: last.warned ? post.warned : post.unaware },
    { key: 'regret', ...regret, action: '次の日へ' },
    { key: 'talk', ...talk, action: '真帆のその後を読む' },
    { key: 'end', ...epilogue, text: epilogue.text.replace('{reply}', last.label) },
  );
  return scenes;
}

// Riku hears the same replies. He never sees the private narration on Maho's phone.
export function rikuScenes(dm, first, second) {
  const { riku } = dm;
  const scenes = [
    riku.opening,
    { ...riku.first, text: [riku.first.text, first.label, first.perspective].join('\n') },
  ];
  if (first.breakup) {
    scenes.push(riku.apart);
  } else {
    scenes.push(riku.search, riku.proof, {
      ...riku.station,
      text: [riku.station.text, first.reminder, dm.second.question, second.label, second.perspective].join('\n'),
    });
  }
  scenes.push(riku.last);
  return scenes;
}
