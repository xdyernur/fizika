// Столбчатый график времени учёбы по дням (в стиле графика прогресса на главной).
import { fmtDur } from './studytime';

const NS = 'http://www.w3.org/2000/svg';
function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...kids: (Node | string)[]) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...kids);
  return el;
}
const STEPS = [5, 10, 15, 30, 60, 120, 180, 240, 360].map(m => m * 60);
const axis = (sec: number, lang: string) => (sec === 0 ? '0' : fmtDur(sec, lang, true));

// days: ключи 'YYYY-MM-DD' от старых к новым; sec: секунды по дням.
export function studyChart(days: string[], sec: Record<string, number>, lang: string, aria: string): SVGSVGElement {
  const W = 640, H = 200, X0 = 58, X1 = W - 6, Y0 = 12, CH = 150;
  const max = Math.max(0, ...days.map(k => sec[k] || 0));
  const step = STEPS.find(x => x * 3 >= max) || Math.ceil(max / 3 / 3600) * 3600;
  const top = step * 3;
  const CY = (v: number) => Y0 + CH * (1 - v / top);
  const slot = (X1 - X0) / days.length;
  const bw = Math.min(slot * 0.7, 46);
  const loc = (({ kk: 'kk-KZ', ru: 'ru-RU', en: 'en-GB' } as Record<string, string>)[lang] || 'ru-RU');
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': aria, class: 'stc' });
  for (let i = 0; i <= 3; i++) {
    const v = step * i;
    svg.append(s('path', { d: `M${X0 - 6} ${CY(v)}H${X1}`, style: `stroke:var(${i ? '--soft' : '--ink'})`, 'stroke-width': i ? 1 : 1.4 }),
      s('text', { x: X0 - 10, y: CY(v) + 4, 'text-anchor': 'end', 'font-family': 'JetBrains Mono', 'font-size': 11, style: 'fill:var(--mut)' }, axis(v, lang)));
  }
  const today = days[days.length - 1];
  days.forEach((k, i) => {
    const v = sec[k] || 0;
    const d = new Date(`${k}T12:00:00`);
    const x = X0 + slot * i + (slot - bw) / 2;
    const h = v ? Math.max((CH * v) / top, 2) : 0;
    const label = d.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' });
    svg.append(s('g', { class: `sb${k === today ? ' now' : ''}` },
      s('title', {}, `${label}: ${v ? fmtDur(v, lang) : '0'}`),
      s('rect', { x: X0 + slot * i, y: Y0, width: slot, height: CH, fill: 'transparent' }),
      s('rect', { class: 'v', x, y: CY(0) - h, width: bw, height: h, rx: 2 })));
    const n = days.length;
    const show = n <= 7 || i === n - 1 || (n - 1 - i) % 5 === 0;
    if (!show) return;
    const cx = x + bw / 2;
    const t1 = n <= 7 ? d.toLocaleDateString(loc, { weekday: 'short' }) : String(d.getDate());
    const t2 = n <= 7 ? String(d.getDate()) : '';
    svg.append(s('text', { x: cx, y: CY(0) + 16, 'text-anchor': 'middle', 'font-family': 'JetBrains Mono', 'font-size': 11, style: `fill:var(${k === today ? '--ink' : '--mut'})`, 'font-weight': k === today ? 700 : 400 }, t1));
    if (t2) svg.append(s('text', { x: cx, y: CY(0) + 30, 'text-anchor': 'middle', 'font-family': 'JetBrains Mono', 'font-size': 10, style: 'fill:var(--tx3)' }, t2));
  });
  return svg;
}

// Маленький график из 7 столбиков для таблицы учителя.
export function sparkline(days: string[], sec: Record<string, number>, lang: string): SVGSVGElement {
  const W = 70, H = 22, bw = 7, gap = (W - bw * days.length) / (days.length - 1);
  const max = Math.max(1800, ...days.map(k => sec[k] || 0));
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'spk', 'aria-hidden': 'true' });
  days.forEach((k, i) => {
    const v = sec[k] || 0;
    const h = v ? Math.max(((H - 2) * v) / max, 1.5) : 1;
    svg.append(s('rect', { x: i * (bw + gap), y: H - h, width: bw, height: h, rx: 1, class: v ? 'v' : 'z' }, s('title', {}, `${k}: ${fmtDur(v, lang)}`)));
  });
  return svg;
}
