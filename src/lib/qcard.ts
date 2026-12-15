// Карточка вопроса для «Работы над ошибками» и «Тренировки по слабым местам» (режим тренировки: сразу видно, верно ли).
// it — вопрос из /data/{язык}/{тема}.json; k: 't' вопрос теста, 'p' задача тренировки.
import { h, fill } from './dom';
import { checkNum } from './units';
import { count } from './streak';
export interface CardOpts { key: string; it: any; k: 't' | 'p'; cl: string; n: number; i: number; X: Record<string, string>; base: string; title?: string; onOk: () => void; onNo: () => void }
const letters = 'ABCDE';
const html = (tag: 'div' | 'span', cls: string, s: string) => { const e = h(tag, { class: cls }); e.innerHTML = s; return e; };
export function card(o: CardOpts) {
  const { key, it, k, cl, n, i, X } = o;
  const fb = h('p', { class: 'fb', role: 'status' });
  const q = h('section', { class: `q pq k-${it.type || 'choice'}`, 'data-k': k, lang: cl },
    h('div', { class: 'pq-h' }, h('span', { class: 'qn' }, fill(X.mistFrom, { n, k: k === 't' ? X.kTest : X.kPractice, i: i + 1 })),
      h('a', { class: 'mtopic', href: `${o.base}/${n}/${k === 'p' ? 'practice/' : ''}`, title: o.title }, X.mistTopic + ' →')),
    html('div', 'pq-q', it.q));
  if (it.fig) q.append(html('div', 'fig', it.fig));
  let why: HTMLDetailsElement | null = null;
  const solved = () => { count(k); q.classList.add('right'); q.classList.remove('wrong'); fb.textContent = X.okMsg; if (why) why.open = true; o.onOk(); };
  const wrong = (a: string) => { q.classList.add('wrong'); fb.textContent = a ? fill(X.noMsg, { a }) : X.noMsgNum; o.onNo(); };
  if (it.type !== 'num') {
    const opts = h('div', { class: 'opts' }, ...it.o.map((s: string, j: number) =>
      h('label', { class: 'opt' }, h('input', { type: 'radio', name: key, value: j }), h('span', { class: 'L' }, letters[j]), html('span', '', s))));
    opts.addEventListener('change', e => {
      if (q.classList.contains('right')) return;
      const inp = e.target as HTMLInputElement;
      const ok = Number(inp.value) === it.a;
      inp.parentElement!.classList.add(ok ? 'correct' : 'bad');
      if (ok) { opts.querySelectorAll('input').forEach(x => (x.disabled = true)); solved(); }
      else {
        // В вопросах из тестов показываем верный ответ сразу; в тренировке — можно подумать ещё раз.
        if (k === 't') { opts.querySelectorAll('input').forEach(x => (x.disabled = true)); opts.children[it.a]?.classList.add('correct'); }
        wrong(k === 't' ? letters[it.a] : '');
      }
    });
    q.append(opts);
  } else {
    const inp = h('input', { type: 'text', inputmode: 'text', autocomplete: 'off', placeholder: it.unit ? X.uPh : X.pAnswer, 'aria-label': X.pAnswer });
    const f = h('form', { class: 'numf' }, inp, it.unit ? h('span', { class: 'unit' }, it.unit) : null, h('button', { type: 'submit', class: 'btn' }, X.check));
    f.addEventListener('submit', e => {
      e.preventDefault();
      const v = checkNum(inp.value, it.a, it.tol, it.unit);
      f.classList.toggle('udim', v.r === 'dim');
      if (v.r === 'nan') { fb.textContent = X.pNan; return; }
      if (v.r === 'unk') { fb.textContent = fill(X.uUnk, { got: v.got!, u: it.unit }); return; }
      if (v.r === 'ok') { inp.disabled = true; f.querySelector('button')!.hidden = true; solved(); }
      else { wrong(''); if (v.r === 'dim') fb.textContent = fill(X.uDim, { got: v.got!, u: it.unit }); }
    });
    q.append(f);
  }
  q.append(fb);
  if (k === 'p') {
    const more = h('div', { class: 'pq-more' });
    if (it.hint) { const d = h('details', { class: 'hint' }, h('summary', {}, X.pHint)); d.append(html('div', '', it.hint)); more.append(d); }
    why = h('details', { class: 'why' }, h('summary', {}, X.pWhy)); why.append(html('div', '', it.why)); more.append(why);
    q.append(more);
  }
  return q;
}
