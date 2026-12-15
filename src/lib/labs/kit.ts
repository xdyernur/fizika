// Общие детали для 2D анимаций: холст, ползунки, переключатели, цикл анимации.
import { EN, enUnits } from '../enunits';
import { reduced } from './i18n';

// Цвета берутся из CSS-переменных сайта, поэтому холсты рисуются и в светлой, и в тёмной теме.
const VARS = { INK: '--ink', MUT: '--mut', LINE: '--line', LINE2: '--line2', SOFT: '--soft', CARD: '--card', C2: '--c2', BLUE: '--c', OR: '--or', OK: '--ok', RED: '--bad' } as const;
const FALLBACK = { INK: '#0E1A2B', MUT: '#5A6577', LINE: '#E3E7EE', LINE2: '#D5DBE5', SOFT: '#EEF1F6', CARD: '#FFFFFF', C2: '#EAF0FD', BLUE: '#1F4FD1', OR: '#E8772E', OK: '#1A8A52', RED: '#C2410C' };
type Key = keyof typeof VARS;
let cache: Record<Key, string> | null = null;
const read = () => {
  const cs = getComputedStyle(document.documentElement);
  const o = {} as Record<Key, string>;
  for (const k in VARS) o[k as Key] = cs.getPropertyValue(VARS[k as Key]).trim() || FALLBACK[k as Key];
  return o;
};
export const COL = Object.fromEntries(Object.keys(VARS).map(k => [k, ''])) as Record<Key, string>;
for (const k of Object.keys(VARS) as Key[]) Object.defineProperty(COL, k, { get: () => (cache ??= read())[k] });
export const isDark = () => document.documentElement.dataset.theme === 'dark';
// Смена темы: сбросить цвета и перерисовать (подписчики — холсты 2D и сцены 3D).
const themeSubs = new Set<() => void>();
export const onTheme = (f: () => void) => { themeSubs.add(f); };
document.addEventListener('fz-theme', () => { cache = null; themeSubs.forEach(f => f()); });
export const fmt = (n: number, d = 1) => { const v = (Math.abs(n) < 1e-9 ? 0 : n).toFixed(d); return (EN ? v : v.replace('.', ',')).replace('-', '−'); };

let uid = 0;
type Draw = (g: CanvasRenderingContext2D, W: number, H: number) => void;

export function canvas(stage: HTMLElement, label: string, ratio: (w: number) => number, draw: Draw) {
  const c = document.createElement('canvas');
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', label);
  stage.appendChild(c);
  const g = c.getContext('2d')!;
  const redraw = () => { const W = c.clientWidth; if (W) draw(g, W, c.clientHeight); };
  const size = () => {
    const w = c.clientWidth; if (!w) return;
    const d = Math.min(devicePixelRatio || 1, 2), h = Math.round(w * ratio(w));
    c.width = w * d; c.height = h * d; c.style.height = h + (c.offsetWidth - w) + 'px'; // плюс рамка
    g.setTransform(d, 0, 0, d, 0, 0); redraw();
  };
  new ResizeObserver(size).observe(c);
  onTheme(redraw);
  return { c, g, redraw };
}

export function slider(ctl: HTMLElement, label: string, min: number, max: number, step: number, val: number, show: (v: number) => string, on: () => void) {
  const id = 'lab-s' + ++uid;
  ctl.insertAdjacentHTML('beforeend', `<label for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output class="mono" for="${id}"></output>`);
  const el = ctl.querySelector<HTMLInputElement>('#' + id)!, out = el.nextElementSibling as HTMLElement;
  const upd = () => { out.textContent = show(+el.value); };
  el.addEventListener('input', () => { upd(); on(); });
  upd();
  return { get: () => +el.value, set: (v: number) => { el.value = String(v); upd(); }, el };
}

// Группа кнопок «один из нескольких».
export function seg(parent: HTMLElement, labels: string[], start: number, on: (i: number) => void) {
  const box = document.createElement('div'); box.className = 'lab-seg'; box.setAttribute('role', 'group');
  const bs = labels.map((t, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
    b.onclick = () => { set(i); on(i); };
    box.appendChild(b); return b;
  });
  const set = (i: number) => bs.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); });
  set(start); parent.appendChild(box);
  return { set };
}

export function check(parent: HTMLElement, label: string, on: (v: boolean) => void) {
  const id = 'lab-c' + ++uid;
  parent.insertAdjacentHTML('beforeend', `<label class="lab-chk" for="${id}"><input id="${id}" type="checkbox"> ${label}</label>`);
  const el = parent.querySelector<HTMLInputElement>('#' + id)!;
  el.addEventListener('change', () => on(el.checked));
  return el;
}

// Цикл анимации: работает только когда блок на экране и вкладка открыта.
export function animator(c: HTMLElement, tick: (dt: number) => void, autoplay = true) {
  let playing = autoplay && !reduced(), vis = false, last = 0, raf = 0;
  const loop = (ts: number) => {
    raf = 0;
    if (!playing || !vis || document.hidden) return;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    tick(dt);
    raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (playing && vis && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; kick(); }).observe(c);
  document.addEventListener('visibilitychange', kick);
  const a = {
    get playing() { return playing; },
    play() { playing = true; kick(); onChange(); },
    pause() { playing = false; onChange(); },
    toggle() { playing ? a.pause() : a.play(); },
  };
  let onChange = () => {};
  return Object.assign(a, { onChange: (f: () => void) => { onChange = f; f(); } });
}

// Кнопка Пуск/Пауза, привязанная к циклу.
export function playButton(btns: HTMLElement, anim: ReturnType<typeof animator>, go: string, pause: string) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
  b.onclick = () => anim.toggle();
  btns.appendChild(b);
  anim.onChange(() => { b.textContent = anim.playing ? pause : go; });
  return b;
}

export function arrow(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, w = 2.5, head = 8) {
  const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return;
  const h = Math.min(head, len * 0.6);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.setLineDash([]);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * h * 0.6, y2 - Math.sin(a) * h * 0.6); g.stroke();
  g.beginPath(); g.moveTo(x2, y2);
  g.lineTo(x2 - h * Math.cos(a - 0.4), y2 - h * Math.sin(a - 0.4));
  g.lineTo(x2 - h * Math.cos(a + 0.4), y2 - h * Math.sin(a + 0.4)); g.fill();
}

export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, col: string = COL.MUT, align: CanvasTextAlign = 'left', font = '11px "JetBrains Mono", monospace') {
  g.fillStyle = col; g.textAlign = align; g.font = font; g.fillText(EN ? enUnits(s) : s, x, y);
}

export function info(ctl: HTMLElement) {
  const d = document.createElement('div'); d.className = 'lab-f mono'; ctl.after(d); return d;
}
