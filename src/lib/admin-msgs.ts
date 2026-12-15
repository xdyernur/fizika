// Вкладка «Сообщения» в админке: объявления для всех и жалобы на вопросы (lib/extra.ts).
import { h, busy } from './dom';
export function msgsPanel(X: Record<string, string>, home: string, loc: string, err: (e: any) => string) {
  const date = (t: number) => new Date(t).toLocaleString(loc, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const newsBox = h('div', { class: 'mlist' }, h('p', { class: 'note' }, '…'));
  const repBox = h('div', { class: 'mlist' }, h('p', { class: 'note' }, '…'));
  const kk = h('textarea', { rows: 3, maxLength: 1000, 'aria-label': X.aNewsKk, placeholder: X.aNewsKk, lang: 'kk' });
  const ru = h('textarea', { rows: 3, maxLength: 1000, 'aria-label': X.aNewsRu, placeholder: X.aNewsRu, lang: 'ru' });
  const msg = h('p', { class: 'msg', role: 'status' });
  const tgBox = h('input', { type: 'checkbox', checked: true });
  const tgL = h('label', { class: 'row', style: 'gap:8px;font-size:15px' }, tgBox, X.aTg);
  const load = async () => {
    const x = await import('./extra');
    try {
      const ns = await x.listNews(20);
      newsBox.replaceChildren(...(ns.length ? ns.map(n => h('div', { class: 'arow' },
        h('div', {}, h('b', {}, date(n.at)), n.kk && h('p', { lang: 'kk' }, n.kk), n.ru && h('p', { lang: 'ru' }, n.ru)),
        h('button', { type: 'button', class: 'btn ghost danger', onclick: async (e: Event) => { await busy(e.currentTarget as HTMLButtonElement, () => x.delNews(n.id)); load(); } }, X.aDel)))
        : [h('p', { class: 'note' }, X.aNoNews)]));
    } catch (e) { newsBox.replaceChildren(h('p', { class: 'msg err' }, err(e))); }
    try {
      const rs = await x.listReports();
      repBox.replaceChildren(...(rs.length ? rs.map(r => h('div', { class: 'arow' },
        h('div', {}, h('b', {}, `${r.n}. ${r.k === 't' ? X.kTest : X.kPractice} (${r.cl.toUpperCase()}) · ${r.i + 1}`),
          h('p', {}, r.text), h('p', { class: 'note' }, `${r.name || r.uid} · ${date(r.at)}`)),
        h('div', { class: 'row' },
          h('a', { class: 'btn ghost', href: `${home}/${r.n}/${r.cl !== home.slice(-2) ? r.cl + '/' : ''}${r.k === 't' ? 'test' : 'practice'}/#${r.k === 't' ? 'q' : 'p'}${r.i + 1}`, target: '_blank' }, X.aOpen),
          h('button', { type: 'button', class: 'btn ghost', onclick: async (e: Event) => { await busy(e.currentTarget as HTMLButtonElement, () => x.delReport(r.id)); load(); } }, X.aDone))))
        : [h('p', { class: 'note' }, X.aNoReps)]));
    } catch (e) { repBox.replaceChildren(h('p', { class: 'msg err' }, err(e))); }
  };
  load();
  const post = h('button', { type: 'button', class: 'btn', onclick: async () => {
    if (!kk.value.trim() && !ru.value.trim()) return kk.focus();
    msg.textContent = '';
    try {
      const x = await import('./extra');
      const a = kk.value, b = ru.value;
      await busy(post, () => x.postNews(a, b)); kk.value = ru.value = ''; load();
      if (tgBox.checked) {
        const t = await import('./tg');
        try { const r = await t.tgNews(a, b); msg.textContent = X.aTgSent.replace('{n}', String(r.sent)); msg.className = 'msg ok'; }
        catch { msg.textContent = X.aTgErr; msg.className = 'msg err'; }
      }
    }
    catch (e) { msg.textContent = err(e); msg.className = 'msg err'; }
  } }, X.aPost);
  return h('div', { class: 'stack' },
    h('section', { class: 'panel' }, h('h2', {}, X.aNews), h('p', { class: 'note' }, X.aNewsP), h('div', { class: 'stack' }, kk, ru, tgL, h('div', { class: 'row' }, post), msg), newsBox),
    h('section', { class: 'panel' }, h('h2', {}, X.aReps), repBox));
}
