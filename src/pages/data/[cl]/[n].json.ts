// Вопросы темы для «Работы над ошибками»: /data/{язык}/{тема}.json — тест (t) и тренировка (p), уже в HTML с формулами.
import type { APIRoute } from 'astro';
import { md } from '../../../lib/math';
import { inline, rich } from '../../../lib/rich';
import { topics, pad, LANGS } from '../../../lib/topics';
const tests = import.meta.glob('../../../data/tests/*.json', { eager: true }) as Record<string, any>;
const sets = import.meta.glob('../../../data/practice/*.json', { eager: true }) as Record<string, any>;
const figs = import.meta.glob('../../../data/figs/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const fig = (f?: string) => (f ? figs[`../../../data/figs/${f}.svg`] : undefined);
export function getStaticPaths() {
  return topics.filter(x => x.ready).flatMap(x => LANGS.filter(cl => !!tests[`../../../data/tests/${pad(x.n)}-${cl}.json`]).map(cl => ({ params: { cl, n: String(x.n) } })));
}
export const GET: APIRoute = ({ params }) => {
  const k = `${pad(Number(params.n))}-${params.cl}.json`;
  const T = tests[`../../../data/tests/${k}`]?.default.questions ?? [];
  const P = sets[`../../../data/practice/${k}`]?.default.items ?? [];
  const t = T.map((q: any) => ({ q: md(q.q), o: q.options.map(md), a: 'ABCDE'.indexOf(q.answer), fig: fig(q.fig) }));
  const p = P.map((it: any) => ({ type: it.type, q: rich(it.q), o: it.options?.map(inline), a: it.answer, unit: it.unit, tol: it.tol ?? 0.02,
    hint: it.hint && rich(it.hint), why: rich(it.why), fig: fig(it.fig) }));
  return new Response(JSON.stringify({ t, p }), { headers: { 'Content-Type': 'application/json' } });
};
