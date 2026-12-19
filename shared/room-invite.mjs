// Share only the entry point and the public code, never the host's session.
export function mountRoomInvite(container, roomId) {
  const url = new URL(location.origin);
  url.pathname = location.pathname;
  url.searchParams.set('room', roomId);

  const invite = document.createElement('div');
  invite.className = 'room-invite';
  invite.innerHTML = `<button type="button" class="secondary-button">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>
      招待リンクを共有
    </button>
    <span role="status"></span>
    <input class="online-join-input" type="text" aria-label="招待リンク" readonly hidden>`;
  container.querySelector('.online-code').after(invite);

  const button = invite.querySelector('button');
  const status = invite.querySelector('[role="status"]');
  const link = invite.querySelector('input');
  link.value = url.href;
  link.addEventListener('click', () => link.select());
  button.addEventListener('click', async () => {
    status.textContent = '';
    link.hidden = true;
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: url.href });
        return;
      } catch (error) {
        if (error.name === 'AbortError' || !invite.isConnected) return;
      }
    }
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = '招待リンクをコピーしました';
    } catch {
      // Plain HTTP on a LAN may provide neither Web Share nor Clipboard.
      if (!invite.isConnected) return;
      status.textContent = 'リンクを選択してコピーしてください';
      link.hidden = false;
      link.focus();
      link.select();
    }
  });
}
