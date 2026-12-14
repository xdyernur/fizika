// Цвета для холстов новых анимаций берутся из CSS-переменных сайта,
// поэтому они сами меняются в тёмной теме. Значения читаются через
// пробный элемент (так работают и light-dark(), и переключатель темы).
const VARS = { ink: '--ink', mut: '--mut', line: '--line', line2: '--line2', soft: '--soft', card: '--card', bg: '--bg',
  c: '--c', c2: '--c2', or: '--or', or2: '--or2', ok: '--ok', ok2: '--ok2', bad: '--bad', bad2: '--bad2' } as const;
const FALL: Record<keyof typeof VARS, string> = { ink: '#0E1A2B', mut: '#5A6577', line: '#E3E7EE', line2: '#D5DBE5', soft: '#EEF1F6', card: '#FFFFFF', bg: '#F6F7F9',
  c: '#1F4FD1', c2: '#EAF0FD', or: '#E8772E', or2: '#FFF8F2', ok: '#1A8A52', ok2: '#E3F5EA', bad: '#C2410C', bad2: '#FDEEE6' };
export type Pal = Record<keyof typeof VARS, string> & { dark: boolean };

let cache: Pal | null = null;
function read(): Pal {
  const p = document.createElement('i'); p.style.display = 'none'; document.body.appendChild(p);
  const out = { ...FALL } as Pal;
  for (const k of Object.keys(VARS) as (keyof typeof VARS)[]) {
    p.style.color = `var(${VARS[k]}, ${FALL[k]})`;
    out[k] = getComputedStyle(p).color || FALL[k];
  }
  p.remove();
  // тёмная ли тема: по яркости фона карточки
  const m = out.card.match(/\d+(\.\d+)?/g)?.map(Number) ?? [255, 255, 255];
  out.dark = (m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11) < 128;
  return out;
}
const listeners = new Set<() => void>();
function reset() { cache = null; listeners.forEach(f => f()); }
if (typeof window !== 'undefined') {
  new MutationObserver(reset).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reset);
}
export const pal = () => (cache ??= read());
// Перерисовать холст, когда меняется тема.
export const onTheme = (f: () => void) => { listeners.add(f); };
// Цвет с прозрачностью из любого rgb()/#hex.
export function alpha(col: string, a: number) {
  const m = col.match(/\d+(\.\d+)?/g);
  if (col.startsWith('rgb') && m) return `rgba(${m[0]},${m[1]},${m[2]},${a})`;
  const h = col.replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
export const mono = (px: number, w = 400) => `${w} ${px}px "JetBrains Mono", monospace`;
export const sans = (px: number, w = 600) => `${w} ${px}px Inter, sans-serif`;
