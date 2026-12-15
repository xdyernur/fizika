// Таймер Помодоро: 25 мин работа → 5 мин перерыв, после каждых 4 работ — 15 мин.
// localStorage 'fz-pomo' = { ph: 'w'|'b'|'l', run, end (когда закончится, если идёт), left (мс, если на паузе),
//   cr (до какого момента время работы уже засчитано в учёбу), k (работ в текущем круге), day, c (помодоро за день), snd }
// Время этапа «работа» засчитывается в учёбу целиком (lib/studytime.ts), даже без движений мышью:
// человек может решать в тетради. Засчитанное отмечаем в cr, поэтому несколько вкладок не удваивают время.
import { load, save } from './store';
const p2 = (n: number) => String(n).padStart(2, '0');
const dayKey = (t = new Date()) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
export type Ph = 'w' | 'b' | 'l';
export const DUR: Record<Ph, number> = { w: 25 * 60_000, b: 5 * 60_000, l: 15 * 60_000 };
export interface Pomo { ph: Ph; run: boolean; end: number; left: number; cr: number; k: number; day: string; c: number; snd: boolean }
const K = 'fz-pomo';
export function get(): Pomo {
  const v = load(K) || {};
  const ph: Ph = v.ph === 'b' || v.ph === 'l' ? v.ph : 'w';
  const p: Pomo = { ph, run: !!v.run, end: Number(v.end) || 0, left: Number(v.left) || DUR[ph], cr: Number(v.cr) || 0, k: Number(v.k) || 0, day: v.day || '', c: Number(v.c) || 0, snd: v.snd !== false };
  if (p.day !== dayKey()) { p.day = dayKey(); p.c = 0; }
  return p;
}
export const put = (p: Pomo) => save(K, p);
export const working = (p = get(), now = Date.now()) => p.run && p.ph === 'w' && now < p.end;
// Сколько секунд работы ещё не засчитано (до now или до конца этапа). -1 — сейчас не идёт «работа».
export function credit(now = Date.now()): number {
  const p = get();
  if (!p.run || p.ph !== 'w') return -1;
  const upto = Math.min(now, p.end);
  const from = Math.max(p.cr, p.end - DUR.w);
  const s = Math.floor((upto - from) / 1000);
  if (s <= 0) return now >= p.end ? -1 : 0;
  p.cr = from + s * 1000; put(p);
  return s;
}
export const remain = (p = get(), now = Date.now()) => (p.run ? Math.max(0, p.end - now) : p.left);
export function start() { const p = get(); if (p.run) return; const now = Date.now(); p.run = true; p.end = now + p.left; p.cr = now; put(p); }
export function pause() { const p = get(); if (!p.run) return; p.left = Math.max(0, p.end - Date.now()); p.run = false; put(p); }
export function reset() { const p = get(); p.run = false; p.left = DUR[p.ph]; put(p); }
// Переход к следующему этапу. done — этап доиграл до конца (работа идёт в счёт дня).
export function next(done: boolean): Ph {
  const p = get();
  if (p.ph === 'w') { if (done) { p.c++; p.k++; } p.ph = done && p.k % 4 === 0 ? 'l' : 'b'; }
  else p.ph = 'w';
  p.run = false; p.left = DUR[p.ph]; put(p);
  return p.ph;
}
export const setSound = (on: boolean) => { const p = get(); p.snd = on; put(p); };
export const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
