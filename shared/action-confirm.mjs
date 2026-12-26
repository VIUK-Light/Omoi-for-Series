let active;

export function closeActionConfirm() {
  if (!active) return;
  const { dialog, trigger } = active;
  active = null;
  dialog.close();
  dialog.remove();
  // Native dialogs normally return focus to the opener.
  if (document.activeElement === document.body && trigger?.isConnected) {
    trigger.focus({ preventScroll: true });
  }
}

export function confirmAction({ title, description, confirmLabel, cancelLabel = '戻る', onConfirm }) {
  if (active?.dialog.open) return;
  // Escape can close a dialog before its queued close event arrives.
  closeActionConfirm();
  const dialog = document.createElement('dialog');
  dialog.className = 'action-confirm';
  dialog.setAttribute('aria-labelledby', 'action-confirm-title');
  dialog.innerHTML = `
    <h2 id="action-confirm-title"></h2>
    <div class="action-confirm-buttons">
      <button type="button" class="secondary-button" autofocus></button>
      <button type="button" class="primary-button"></button>
    </div>`;
  const heading = dialog.querySelector('h2');
  heading.textContent = title;
  if (description) {
    const copy = document.createElement('p');
    copy.id = 'action-confirm-description';
    copy.textContent = description;
    heading.after(copy);
    dialog.setAttribute('aria-describedby', copy.id);
  }
  const [cancel, confirm] = dialog.querySelectorAll('button');
  cancel.textContent = cancelLabel;
  confirm.textContent = confirmLabel;

  const dismiss = () => {
    if (active?.dialog === dialog) closeActionConfirm();
  };
  cancel.addEventListener('click', dismiss);
  dialog.addEventListener('close', dismiss, { once: true });
  confirm.addEventListener('click', () => {
    if (active?.dialog !== dialog || !dialog.open) return;
    closeActionConfirm();
    onConfirm();
  }, { once: true });

  active = { dialog, trigger: document.activeElement };
  document.body.append(dialog);
  dialog.showModal();
}
