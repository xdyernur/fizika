// Кнопка «Сообщить об ошибке в вопросе» под каждым вопросом теста и тренировки.
// wrap — блок с data-rep (тексты) и data-store (result-{язык}-{тема} или practice-{язык}-{тема}); qs — вопросы по порядку.
import { h } from './dom';
import { load } from './store';
export function attachReports(wrap: HTMLElement, store: string, qs: HTMLElement[]) {
  const m = /^(result|practice)-(kk|ru|en)-(\d+)$/.exec(store);
  const R = JSON.parse(wrap.dataset.rep || '{}');
  if (!m || !R.rep) return;
  const k = m[1] === 'result' ? 't' : 'p', cl = m[2], n = Number(m[3]);
  qs.forEach((q, i) => {
    const box = h('div', { class: 'rep' });
    const open = () => {
      const ta = h('textarea', { rows: 3, maxLength: 500, placeholder: R.repPh, 'aria-label': R.rep });
      const msg = h('p', { class: 'rep-msg', role: 'status' });
      const send = h('button', { type: 'button', class: 'btn', onclick: async () => {
        if (!ta.value.trim()) return ta.focus();
        if (!load('fz-who')) { msg.textContent = R.repLogin; return; }
        send.disabled = true;
        try {
          const x = await import('./extra');
          await x.sendReport({ k, cl, n, i, text: ta.value });
          box.replaceChildren(h('p', { class: 'rep-msg ok' }, R.repOk));
        } catch { msg.textContent = R.repErr; send.disabled = false; }
      } }, R.repSend);
      box.replaceChildren(h('div', { class: 'rep-f' }, ta, h('div', { class: 'row' }, send, h('button', { type: 'button', class: 'btn ghost', onclick: closed }, R.repCancel)), msg));
      ta.focus();
    };
    const closed = () => box.replaceChildren(h('button', { type: 'button', class: 'repb', onclick: open }, `⚑ ${R.rep}`));
    closed();
    q.append(box);
  });
}
