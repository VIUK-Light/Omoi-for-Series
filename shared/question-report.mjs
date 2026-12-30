import { questionMarkup as escape } from './question-text.mjs?v=card-ui-1';
import { isLiveHost, liveApiBase } from './live-api.mjs?v=series-4';
import { ensureScript } from './turnstile.mjs?v=live-check-1';

// Only pass authored copy here. The excerpt is for local confirmation only.
export function reportButton(id, part, prompt, candidateNumber) {
  if (!id || !prompt) return '';
  const text = prompt.replaceAll('\n', '');
  const excerpt = text.length > 88 ? text.slice(0, 87) + '…' : text;
  const label = candidateNumber ? `候補${candidateNumber}の問いを報告` : '問いを報告';
  return `<button type="button" class="report-button" aria-haspopup="dialog" aria-label="${escape(label)}" title="${escape(label)}"
    data-report-id="${escape(id)}" data-report-part="${escape(part)}" data-report-excerpt="${escape(excerpt)}">
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/></svg>${candidateNumber ? '' : '報告'}</button>`;
}

export const feedbackButton = '<button type="button" class="feedback-link" data-feedback aria-haspopup="dialog">感想を送る<span>任意</span></button>';

function scale(name, legend, values) {
  return `<fieldset><legend>${legend}</legend><div class="feedback-scale">
    ${values.map(([value, label]) => `<label><input type="radio" name="${name}" value="${value}" ${name === 'rating' ? 'required' : ''}><span>${label}</span></label>`).join('')}
  </div></fieldset>`;
}

const choices = [['yes','はい'], ['maybe','わからない'], ['no','いいえ']];
function survey() {
  return `
    <h2 id="report-title" tabindex="-1" autofocus>遊んでみて、どうだった？</h2>
    <p class="report-privacy">評価だけでも送れます。回答は運営だけが確認します。</p>
    <form id="report-form" autocomplete="off">
      <fieldset>
        ${scale('rating', '楽しさ', [['1','全然'],['2','あまり'],['3','普通'],['4','楽しい'],['5','最高']])}
        ${scale('again', 'また遊びたい？（任意）', choices)}
        ${scale('recommend', '誰かにおすすめしたい？（任意）', choices)}
        <label for="report-note">ひとこと<span>（任意・500文字まで）</span></label>
        <textarea id="report-note" rows="2" maxlength="500" placeholder="よかったところ、変えてほしいところなど" aria-describedby="report-hint"></textarea>
        <p id="report-hint">名前・連絡先・ゲームの回答・ルームコードは書かないでください。</p>
        <label class="report-consent"><input type="checkbox" required>感想とシリーズ名、忍者広告用リンクかどうかを送信することに同意します</label>
      </fieldset>
      <p class="report-privacy"><a href="../terms.html#feedback" target="_blank" rel="noopener noreferrer">感想の取り扱い</a></p>`;
}

export function installQuestionReports(app) {
  const query = new URLSearchParams(location.search);
  const source = query.get('from') === 'ninja' && !query.has('room') ? 'ninja' : 'other';
  app.addEventListener('click', event => {
    const invite = event.target.closest('[data-feedback]');
    if (invite && !document.querySelector('.question-report[open]')) {
      openReport({ series: document.body.dataset.audience, source, id: crypto.randomUUID() }, null, invite);
      return;
    }
    const button = event.target.closest('[data-report-id]');
    if (!button || document.querySelector('.question-report[open]')) return;
    // Live can replace the card while the dialog is open. Snapshot the target now.
    const { reportId: questionId, reportPart: part, reportExcerpt } = button.dataset;
    openReport({ series: document.body.dataset.audience, questionId, part }, reportExcerpt);
  });
}

const requestOptions = { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' };

function openReport(target, excerpt, invite = null) {
  const feedback = Boolean(invite);
  const sendLabel = feedback ? '感想を送信' : '報告を送信';
  const dialog = document.createElement('dialog');
  dialog.className = feedback ? 'question-report feedback' : 'question-report';
  dialog.setAttribute('aria-labelledby', 'report-title');
  const fieldsMarkup = feedback ? survey() : `
    <h2 id="report-title" tabindex="-1" autofocus>問いを報告</h2>
    <p class="report-excerpt"></p>
    <form id="report-form" autocomplete="off">
      <fieldset>
        <legend>報告の理由</legend>
        <div class="report-reasons">
          <label><input type="radio" name="reason" value="typo" required>誤字・脱字</label>
          <label><input type="radio" name="reason" value="inappropriate">不適切な表現</label>
          <label><input type="radio" name="reason" value="factual">事実の誤り</label>
          <label><input type="radio" name="reason" value="other">その他</label>
        </div>
        <label for="report-note">補足<span>（任意・500文字まで）</span></label>
        <textarea id="report-note" rows="2" maxlength="500" placeholder="気になった箇所など" aria-describedby="report-hint"></textarea>
        <p id="report-hint">名前や連絡先、回答、ルームコードは書かないでください。</p>
        <label class="report-consent"><input type="checkbox" required>問いのID・理由・補足の送信に同意します</label>
      </fieldset>
      <p class="report-privacy">運営だけが確認します。<a href="../terms.html#reports" target="_blank" rel="noopener noreferrer">報告の取り扱い</a></p>
    `;
  dialog.innerHTML = fieldsMarkup + `
      <div class="report-check"></div>
      <button class="text-button" type="button" hidden>確認をやり直す</button>
    </form>
    <p role="status"></p>
    <div class="report-actions">
      <button type="button" class="secondary-button">閉じる</button>
      <button type="submit" class="primary-button" form="report-form" disabled>${sendLabel}</button>
    </div>`;
  const find = selector => dialog.querySelector(selector);
  const form = find('form');
  const fields = find('fieldset');
  const submit = find('[type="submit"]');
  const close = find('.secondary-button');
  const retry = find('.text-button');
  const status = find('[role="status"]');
  const slot = find('.report-check');
  const base = liveApiBase();
  let token = null;
  let widget;
  let busy = false;

  function sync() {
    submit.disabled = busy || token === null || !form.elements[feedback ? 'rating' : 'reason'].value || !find('[type="checkbox"]').checked;
    submit.textContent = !busy && token === null && retry.hidden ? '確認中…' : sendLabel;
  }

  function removeWidget() {
    if (widget == null) return;
    // A disposed widget must not undo a successful submission or block closing.
    try { window.turnstile.remove(widget); } catch { slot.replaceChildren(); }
    widget = null;
  }

  async function prepareCheck() {
    token = null;
    retry.hidden = true;
    sync();
    try {
      if (!isLiveHost()) throw new Error();
      const response = await fetch(base + '/api/config', { ...requestOptions, signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const config = await response.json();
      if (!dialog.open) return;
      if (config.turnstileEnabled === false) {
        token = '';
        return sync();
      }
      if (config.turnstileEnabled !== true || !config.turnstileSiteKey) throw new Error();
      await ensureScript();
      if (!dialog.open) return;
      widget = window.turnstile.render(slot, {
        sitekey: config.turnstileSiteKey, action: feedback ? 'series-feedback' : 'report-question',
        size: slot.clientWidth < 300 ? 'compact' : 'normal',
        callback(value) {
          if (!retry.hidden) status.textContent = '';
          retry.hidden = true;
          token = value || null;
          sync();
        },
        'expired-callback': checkFailed,
        'timeout-callback': checkFailed,
        'error-callback'() { checkFailed(); return true; },
      });
    } catch { checkFailed(); }
  }

  function checkFailed() {
    token = null;
    retry.hidden = false;
    status.textContent = '送信前の確認ができませんでした。通信状況を確認してください。';
    sync();
  }

  if (!feedback) find('.report-excerpt').textContent = excerpt;
  form.addEventListener('change', sync);
  retry.onclick = () => {
    removeWidget();
    status.textContent = '';
    prepareCheck();
  };
  close.onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    removeWidget();
    dialog.remove();
  }, { once: true });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || busy || !form.checkValidity()) return;
    const answers = feedback ? {
      rating: Number(form.elements.rating.value),
      again: form.elements.again.value || null,
      recommend: form.elements.recommend.value || null,
    } : { reason: form.elements.reason.value };
    const body = { ...target, ...answers, note: find('textarea').value.trim(), turnstileToken: token };
    busy = true;
    fields.disabled = submit.disabled = true;
    status.textContent = '送信しています…';
    let message = '送信に失敗しました。少し待ってから、もう一度お試しください。';
    try {
      const response = await fetch(base + (feedback ? '/api/feedback' : '/api/report-question'), {
        ...requestOptions, method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: AbortSignal.timeout(20000),
      });
      if (response.ok && (await response.json()).ok === true) {
        if (!dialog.open) return;
        removeWidget();
        form.hidden = submit.hidden = true;
        if (feedback) {
          invite.disabled = true;
          invite.textContent = '感想を送信しました';
          status.textContent = '感想をありがとうございます。今後の改善に役立てます。';
        } else status.textContent = '報告を送信しました。ありがとうございます。';
        close.focus();
        return;
      }
      if (response.status === 429) message = '送信が続いています。1分ほど待ってから、もう一度お試しください。';
    } catch { /* Keep the note and original target for a retry. */ }
    if (!dialog.open) return;
    status.textContent = message;
    busy = fields.disabled = false;
    // A Turnstile response is single-use, even if delivery failed.
    if (widget != null) {
      token = null;
      try { window.turnstile.reset(widget); } catch { checkFailed(); }
    }
    sync();
    // The error text can push both actions below the edge of a short screen.
    dialog.scrollTop = dialog.scrollHeight;
  });
  document.body.append(dialog);
  dialog.showModal();
  prepareCheck();
}
