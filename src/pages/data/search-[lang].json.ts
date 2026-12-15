// Индекс поиска по сайту: /data/search-{kk|ru}.json — темы, разделы теории, термины (жирные слова), формулы, постоянные.
// Собирается при сборке из теории на языке интерфейса. Формулы хранятся в TeX и рисуются в браузере.
import type { APIRoute } from 'astro';
import { topics, pad } from '../../lib/topics';
import { CONSTS, sci } from '../../lib/consts';
import { enUnits } from '../../lib/enunits';
const md = import.meta.glob('../../content/theory/*.md', { eager: true }) as Record<string, any>;
const raw = import.meta.glob('../../content/theory/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export function getStaticPaths() { return [{ params: { lang: 'kk' } }, { params: { lang: 'ru' } }, { params: { lang: 'en' } }]; }
// k: t тема, h раздел, w термин, f формула, c постоянная; n тема; a якорь; s текст; x пояснение; f TeX
type E = { k: 't' | 'h' | 'w' | 'f' | 'c'; n?: number; a?: string; s: string; x?: string; f?: string };
const plain = (s: string) => s.replace(/\$\$?[^$]*\$\$?/g, ' … ').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/<[^>]+>/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as 'kk' | 'ru' | 'en';
  const U = (x: string) => (lang === 'en' ? enUnits(x) : x);
  const out: E[] = [];
  for (const tp of topics.filter(x => x.ready)) {
    const key = `../../content/theory/${pad(tp.n)}-${lang}.md`;
    if (!md[key]) continue;
    out.push({ k: 't', n: tp.n, s: tp[lang] });
    const heads = (md[key].getHeadings() as { depth: number; slug: string; text: string }[]).filter(h => h.depth <= 3);
    let hi = -1, cur = heads[0];
    const seenW = new Set<string>(), seenF = new Set<string>();
    const text = raw[key].replace(/^---[\s\S]*?---/, '');
    // Абзацы с текущим заголовком: термины — жирные слова, формулы — $$…$$ и $…$ со знаком «=».
    for (const para of text.split(/\n\s*\n/)) {
      const p = para.trim();
      if (/^#{2,3} /.test(p)) { hi++; cur = heads[hi] ?? cur; out.push({ k: 'h', n: tp.n, a: cur?.slug, s: cur?.text ?? p.replace(/^#+ /, '') }); continue; }
      if (p.startsWith('<svg') || p.startsWith('<figure')) continue;
      const ctx = plain(p).slice(0, 140);
      for (const m of p.matchAll(/\*\*([^*$]{2,60})\*\*/g)) {
        const w = m[1].trim().replace(/[.:,;]$/, '');
        if (seenW.has(w.toLowerCase())) continue; seenW.add(w.toLowerCase());
        out.push({ k: 'w', n: tp.n, a: cur?.slug, s: w, x: ctx });
      }
      for (const m of p.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$/g)) {
        const f = (m[1] ?? m[2]).trim();
        if (!m[1] && !/=/.test(f)) continue;
        if (/^\[[^\]]*\]\s*=/.test(f)) continue; // «[S] = м» — обозначение единицы, не формула
        if (f.length > 400 || seenF.has(f)) continue; seenF.add(f);
        out.push({ k: 'f', n: tp.n, a: cur?.slug, s: cur?.text ?? '', f });
      }
    }
  }
  for (const g of CONSTS) for (const c of g.items) out.push({ k: 'c', s: c.n[lang], x: U(`${c.s.replace(/<[^>]+>/g, '')} = ${sci(c.v, lang === 'en')} ${c.u}`), f: '' });
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};
