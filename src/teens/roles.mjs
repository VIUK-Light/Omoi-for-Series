// The two viewpoints share a visit, but each reader remembers its own ending.
export function createRolePicker(episode, { main, page, action, cover, next, createReader }) {
  const roles = {
    performer: { story: episode, name: '演者のレン', day: '金曜', line: 'あと一人予約してくれたら、ソロで歌える。' },
    fan: { story: episode.fan, name: 'ファンのミナ', day: '土曜', line: '推しから初めてのDM。あと三枚、買ってほしいって。' },
  };
  const { performer, fan } = roles;
  const bothRead = () => Boolean(performer.ending && fan.ending);
  for (const role of Object.values(roles)) {
    const other = role === performer ? fan : performer;
    role.open = createReader(role.story, page, {
      choose,
      finish(ending) {
        role.ending = ending;
        return bothRead()
          ? { label: 'ふたりが見ていた景色を読む', open: together }
          : { label: other.name + 'で遊ぶ', open: other.open };
      },
    });
  }

  function choose() {
    const ready = bothRead();
    page('どちらの視点で遊ぶ？', `第${episode.number}話　${episode.title}`, `
      ${cover(episode)}
      <p>地下アイドルのレンが迎える一周年ライブ。<br>九人目の予約を入れたのは、ファンのミナ。</p>
      <div class="options role-tickets">
        ${Object.entries(roles).map(([key, role]) => `
          <button data-role="${key}">
            <span class="role-stub">${role.day}</span>
            <span><small>${role.story.title}${role.ending ? '　読了' : ''}</small>
              <strong>${role.name}で遊ぶ</strong>${role.line}</span>
          </button>`).join('')}
      </div>
      <p class="role-note">${ready
        ? 'それぞれの視点で、最後に振り返りまで読んだ結末が反映されます。'
        : '両方の視点で振り返りまで進むと、最後の場面が読めます。'}</p>
      ${ready ? next('together', 'ふたりが見ていた景色を読む') : ''}`,
    null, 'opening roles');
    for (const button of main.querySelectorAll('[data-role]')) button.onclick = roles[button.dataset.role].open;
    if (ready) action('together').onclick = together;
  }

  function together() {
    page('ふたりが見ていた景色', '一周年ライブの夜を振り返る', `
      ${episode.encore}
      <div class="show-view" data-view="fan">
        <h2>ミナから見たレン</h2>
        <p>${performer.ending.otherView}</p>
        <p>アンコールの最後、黄色いペンライトを二回振った。レンちゃん、私に手を振ってくれたのかな。</p>
      </div>
      <div class="show-view" data-view="performer">
        <h2>レンから見たミナ</h2>
        <p>黄色いペンライトが二回跳ねた。ミナだ。私も二回、手を振った。楽屋に戻って、運営から渡された文の最初に「ミナ」って入れて送った。次はリサ。</p>
        <p>${fan.ending.otherView}</p>
      </div>
      <h2>二週間後、ミナのスマホケースには、あの「バイト合格おめでとう！」のチェキが、裏返しで入っていた。</h2>
      ${next('choose', 'もう一度、視点を選ぶ')}`, choose, 'concert');
    action('choose').onclick = choose;
  }

  return choose;
}
