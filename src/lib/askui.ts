// Интерфейс «Вопрос учителю»: под темой (mode 'topic') и список вопросов без ответа в кабинете учителя (mode 'inbox').
import { h, fill } from './dom';
import { load } from './store';
const fmtD = (t: number, ui: string) => new Date(t).toLocaleString((({ kk: 'kk-KZ', ru: 'ru-RU', en: 'en-GB' } as Record<string, string>)[ui] || 'ru-RU'), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export async function askUi(box: HTMLElement, mode: 'topic' | 'inbox') {
  const E = JSON.parse(box.dataset.e!);
  const ui = box.dataset.ui!;
  const n = Number(box.dataset.n || 0);
  const inn = box.querySelector<HTMLElement>('.ask-in')!;
  const note = (s: string, cls = 'note') => inn.replaceChildren(h('p', { class: cls }, s));
  const who = load('fz-who');
  if (!who?.uid) return note(E.askLogin);
  try {
    const A = await import('./ask');
    const { role, list } = await A.classes();
    const teacher = role === 'teacher';
    if (mode === 'inbox' && !teacher) return box.remove();
    if (!list.length) return mode === 'inbox' ? box.remove() : note(teacher ? E.tQNone : E.askNoClass);
    const cname = Object.fromEntries(list.map(c => [c.code, c.name]));
    const draw = async () => {
      const qs = mode === 'topic' ? await A.topicAsks(list.map(c => c.code), n) : await A.openAsks(list.map(c => c.code));
      const kids: HTMLElement[] = [];
      if (mode === 'topic') kids.push(h('p', { class: 'note' }, E.askLead));
      if (mode === 'topic' && !teacher) {
        const ta = h('textarea', { rows: 3, maxlength: 1000, placeholder: E.askPh, 'aria-label': E.askT });
        const sel = h('select', { 'aria-label': E.askClass }, ...list.map(c => h('option', { value: c.code }, `${c.name} · ${c.teacherName}`)));
        const msg = h('p', { class: 'msg err', hidden: true });
        const btn = h('button', { type: 'submit', class: 'btn' }, E.askSend);
        const f = h('form', { class: 'ask-f' }, ta, h('div', { class: 'ask-row' }, list.length > 1 ? sel : null, btn), msg);
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!ta.value.trim()) return;
          btn.disabled = true;
          try { await A.ask(list.length > 1 ? sel.value : list[0].code, n, ta.value); ta.value = ''; await draw(); }
          catch { msg.textContent = E.askErr; msg.hidden = false; btn.disabled = false; }
        });
        kids.push(f);
      }
      if (!qs.length) kids.push(h('p', { class: 'note' }, mode === 'topic' ? E.askNone : E.tQNone));
      for (const q of qs) {
        const head = h('div', { class: 'ask-h' }, h('b', {}, q.name || '—'), h('span', { class: 'mut' }, ` · ${fmtD(q.at, ui)}${list.length > 1 || mode === 'inbox' ? ' · ' + (cname[q.code] || q.code) : ''}`),
          mode === 'inbox' ? h('a', { class: 'ask-topic', href: `${box.dataset.base}/${q.n}/` }, `${q.n} · ${E.tQOpen} →`) : null);
        const item = h('div', { class: `ask-q${q.open ? ' open' : ''}` }, head, h('p', { class: 'ask-t' }, q.text));
        if (q.a) item.append(h('div', { class: 'ask-a' }, h('b', {}, `${E.askAns}${q.aBy ? ' · ' + q.aBy : ''}`), h('p', {}, q.a)));
        else if (!teacher) item.append(h('span', { class: 'ask-wait' }, E.askWait));
        const acts = h('div', { class: 'ask-row' });
        if (teacher) {
          const ta = h('textarea', { rows: 2, maxlength: 2000, placeholder: E.askReplyPh, value: q.a || '', 'aria-label': E.askReply });
          const b = h('button', { type: 'button', class: 'btn' }, E.askReply);
          b.addEventListener('click', async () => { if (!ta.value.trim()) return; b.disabled = true; try { await A.answer(q.code, q.id, ta.value); import('./tg').then(t => t.tgAnswered(q.code, q.id)); await draw(); } catch { b.disabled = false; b.textContent = E.askErr; } });
          item.append(ta); acts.append(b);
        }
        if (teacher || q.uid === who.uid) {
          const d = h('button', { type: 'button', class: 'lnk' }, E.askDel);
          d.addEventListener('click', async () => { d.disabled = true; try { await A.remove(q.code, q.id); await draw(); } catch { d.disabled = false; } });
          acts.append(d);
        }
        if (acts.childNodes.length) item.append(acts);
        kids.push(item);
      }
      inn.replaceChildren(...kids);
    };
    await draw();
  } catch (e) { console.error(e); note(E.askErr, 'msg err'); }
}
