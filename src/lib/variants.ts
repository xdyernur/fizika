// Пробные варианты экзамена: src/data/variants/*.json (файлы, чьё имя начинается с «_», пропускаются). Формат — в VARIANTS.md.
import { md } from './math';
import { rich } from './rich';
import { pad } from './topics';
const files = import.meta.glob('../data/variants/*.json', { eager: true }) as Record<string, any>;
const tests = import.meta.glob('../data/tests/*.json', { eager: true }) as Record<string, any>;
const figs = import.meta.glob('../data/figs/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const fig = (f?: string) => (f ? figs[`../data/figs/${f}.svg`] : undefined);
export interface VQ { q: string; o: string[]; a: number; fig?: string; why?: string; n?: number; i?: number }
export interface Variant { id: string; title: { kk: string; ru: string; en: string }; lang: 'kk' | 'ru' | 'en'; minutes: number; questions: VQ[] }
const letter = (x: any) => (typeof x === 'number' ? x : 'ABCDE'.indexOf(String(x).trim().toUpperCase()));
function q(raw: any, id: string, k: number): VQ {
  if (raw.ref) {
    // «ref»: «16-ru-5» — 5-й вопрос (с 1) теста темы 16 на русском.
    const m = /^(\d+)-(kk|ru|en)-(\d+)$/.exec(raw.ref);
    const t = m && tests[`../data/tests/${pad(Number(m[1]))}-${m[2]}.json`]?.default.questions[Number(m[3]) - 1];
    if (!t) throw new Error(`variants/${id}.json, вопрос ${k + 1}: нет вопроса ${raw.ref}`);
    return { q: md(t.q), o: t.options.map(md), a: letter(t.answer), fig: fig(t.fig), n: Number(m![1]), i: Number(m![3]) - 1 };
  }
  const a = letter(raw.answer);
  if (!raw.q || !Array.isArray(raw.options) || a < 0 || a >= raw.options.length) throw new Error(`variants/${id}.json, вопрос ${k + 1}: нужны q, options и answer (A–E)`);
  return { q: md(raw.q), o: raw.options.map((x: string) => md(String(x))), a, fig: fig(raw.fig), why: raw.why ? rich(raw.why) : undefined, n: Number(raw.topic) || undefined };
}
export const variants: Variant[] = Object.entries(files)
  .map(([p, m]) => [p.replace(/^.*\/|\.json$/g, ''), m.default] as const)
  .filter(([id]) => !id.startsWith('_'))
  .map(([id, v]) => {
    const title = typeof v.title === 'string' ? { kk: v.title, ru: v.title, en: v.title } : { kk: v.title?.kk || v.title?.ru || id, ru: v.title?.ru || v.title?.kk || id, en: v.title?.en || v.title?.ru || v.title?.kk || id };
    const questions = (v.questions || []).map((x: any, k: number) => q(x, id, k));
    return { id, title, lang: v.lang === 'kk' ? 'kk' : v.lang === 'en' ? 'en' : 'ru', minutes: Number(v.minutes) || Math.ceil(questions.length * 1.5), questions } as Variant;
  })
  .sort((a, b) => a.id.localeCompare(b.id, 'ru', { numeric: true }));
