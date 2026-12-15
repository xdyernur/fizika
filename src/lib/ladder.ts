// Подсказки по уровням и пошаговые решения для «Тренировки» (считается при сборке, из уже готовых hint и why).
// Уровень 1 — намёк (для вопросов с вариантами ещё и «убрать два неверных»), 2 — формула (или подстановка, если формула уже есть в намёке),
// 3 — решение по шагам. В JSON задачи можно задать свои поля: idea (намёк), formula (формула), steps (массив шагов).
import katex from 'katex';
import { inline, rich } from './rich';

const tex = (s: string) => katex.renderToString(s, { throwOnError: false, displayMode: true });

// Делим формулу по «=» и «⇒» верхнего уровня (вне скобок).
function split(src: string, re: RegExp): string[] {
  const out: string[] = []; let d = 0, cur = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--;
    if (d === 0) { const m = re.exec(src.slice(i)); if (m && m.index === 0) { out.push(cur); cur = ''; i += m[0].length - 1; continue; } }
    cur += c;
  }
  out.push(cur);
  return out.map(s => s.trim().replace(/^(\\[;,:!]|\\quad)+|(\\[;,:!]|\\quad|[.,;])+$/g, '').trim()).filter(Boolean);
}
const GREEK = /\\(alpha|beta|gamma|delta|Delta|varepsilon|epsilon|eta|theta|lambda|mu|nu|pi|rho|sigma|tau|varphi|phi|omega|Omega|upsilon|Phi|chi|psi)(?![a-zA-Z])/g;
// Есть ли в выражении буквенные величины (а не только числа).
const symbolic = (s: string) => /[A-Za-z]/.test(s.replace(/\\(text|mathrm|operatorname)\s*\{[^}]*\}/g, '').replace(GREEK, 'x').replace(/\\[a-zA-Z]+/g, ''));
const norm = (s: string) => s.replace(/\\[dt]frac/g, '\\frac').replace(/\\[;,:! ]|\\quad|\s|[{}]/g, '');

export interface Ladder { idea?: string; half?: number[]; fLabel?: 'f' | 'sub'; formula?: string; steps: string[] }

export function ladder(it: { type: string; options?: string[]; answer: number; hint?: string; why: string; idea?: string; formula?: string; steps?: string[] }, i: number): Ladder {
  const L: Ladder = { steps: [] };
  L.idea = it.idea ? rich(it.idea) : it.hint ? rich(it.hint) : undefined;
  if (it.type === 'choice' && it.options) {
    // «50 на 50»: прячем два неверных варианта (выбор зависит от номера вопроса, всегда одинаковый).
    const wrong = it.options.map((_, j) => j).filter(j => j !== it.answer);
    L.half = [wrong[i % wrong.length], wrong[(i + 1) % wrong.length]].filter((v, k, a) => a.indexOf(v) === k);
  }
  // В вопросах «Теория» (с вариантами) формулу не вытаскиваем: она часто выдаёт ответ. Её можно задать полем formula.
  const m = it.type === 'num' ? /\$\$([\s\S]+?)\$\$/.exec(it.why) : null;
  const lines: string[] = []; let formula = '', sub = '';
  if (m) {
    for (const g of split(m[1], /^\\(Rightarrow|Longrightarrow|implies)(?![a-zA-Z])/)) {
      const seg = split(g, /^=/);
      if (seg.length < 2) { lines.push(g); continue; }
      const sym = [seg[0]];
      for (let k = 1; k < seg.length; k++) {
        const s = seg[k];
        lines.push(`${seg[0]} = ${s}`);
        if (sym.length === k && symbolic(s)) sym.push(s);
        else if (!sub) sub = `${seg[0]} = ${s}`;
      }
      if (sym.length > 1) formula += (formula ? ',\\quad ' : '') + sym.join(' = ');
    }
  } else if (it.type === 'num') {
    const f = [...it.why.matchAll(/\$([^$]+)\$/g)].map(x => x[1]).find(x => x.includes('=') && symbolic(x));
    if (f) formula = f;
  }
  if (it.formula) { L.formula = rich(it.formula); L.fLabel = 'f'; }
  else if (formula && !(it.hint && norm(it.hint).includes(norm(formula)))) { L.formula = tex(formula); L.fLabel = 'f'; }
  else if (sub) { L.formula = tex(sub); L.fLabel = 'sub'; }
  if (it.steps?.length) L.steps = it.steps.map(rich);
  else {
    const [pre, post] = m ? [it.why.slice(0, m.index), it.why.slice(m.index + m[0].length)] : [it.why, ''];
    const paras = (s: string) => s.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => `<p>${inline(x)}</p>`);
    L.steps = [...paras(pre), ...lines.map(tex), ...paras(post)];
  }
  return L;
}
