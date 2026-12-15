// Личное состояние ученика: где остановился (last), закладки (marks), ошибки (mist).
// Хранится в localStorage `fz-mine`; у вошедших — ещё в Firestore users/{uid}/me/state (см. lib/extra.ts).
// Части сливаются по времени изменения: last.at, ma (закладки), xa (ошибки) — новее побеждает.
import { load, save } from './store';
export type Kind = 'h' | 'p' | 't'; // теория, тренировка, тест
export interface Last { n: number; k: Kind; cl: string; at: number }
export interface Mine { last: Last | null; marks: number[]; mist: Record<string, number>; ma: number; xa: number; uid?: string }
const K = 'fz-mine';
const MAX = 500;
const norm = (v: any): Mine => ({
  last: v?.last && typeof v.last.n === 'number' ? v.last : null,
  marks: Array.isArray(v?.marks) ? v.marks.filter((x: any) => Number.isInteger(x) && x >= 1 && x <= 30) : [],
  mist: v?.mist && typeof v.mist === 'object' ? v.mist : {},
  ma: Number(v?.ma) || 0, xa: Number(v?.xa) || 0, uid: v?.uid,
});
export const get = (): Mine => norm(load(K));
// Ключ ошибки: {t|p}-{язык}-{тема}-{номер вопроса с 0}
export const mKey = (k: 't' | 'p', cl: string, n: number, i: number) => `${k}-${cl}-${n}-${i}`;
export const parseKey = (s: string) => { const m = /^(t|p)-(kk|ru|en)-(\d+)-(\d+)$/.exec(s); return m ? { k: m[1] as 't' | 'p', cl: m[2], n: +m[3], i: +m[4] } : null; };
const who = () => load('fz-who');
let timer: ReturnType<typeof setTimeout> | undefined;
function push() {
  if (!who()?.uid) return;
  clearTimeout(timer);
  timer = setTimeout(async () => { try { const x = await import('./extra'); const u = await x.user(); if (u) await x.putState(u.uid, get()); } catch {} }, 1200);
}
const write = (m: Mine, sync: boolean) => { save(K, m); if (sync) push(); return m; };

// Место, где ученик был последним (в базу уходит при следующем открытии главной — меньше записей).
export const setLast = (n: number, k: Kind, cl: string) => { const m = get(); m.last = { n, k, cl, at: Date.now() }; write(m, false); };
export function toggleMark(n: number) {
  const m = get();
  m.marks = m.marks.includes(n) ? m.marks.filter(x => x !== n) : [...m.marks, n].sort((a, b) => a - b);
  m.ma = Date.now();
  write(m, true);
  return m.marks.includes(n);
}
export function addMist(keys: string[]) {
  if (!keys.length) return;
  const m = get(); const now = Date.now();
  keys.forEach(k => (m.mist[k] = now));
  const all = Object.entries(m.mist).sort((a, b) => b[1] - a[1]);
  if (all.length > MAX) m.mist = Object.fromEntries(all.slice(0, MAX));
  m.xa = now; write(m, true);
}
export function delMist(key: string) { const m = get(); if (!(key in m.mist)) return; delete m.mist[key]; m.xa = Date.now(); write(m, true); }

// Сверка с аккаунтом. true — локальные данные изменились (надо перерисовать).
export async function pull(): Promise<boolean> {
  if (!who()?.uid) return false;
  try {
    const x = await import('./extra');
    const u = await x.user();
    if (!u) return false;
    const r = norm(await x.getState(u.uid));
    let m = get();
    if (m.uid && m.uid !== u.uid) m = norm({}); // на устройстве был другой аккаунт
    const n: Mine = {
      last: (r.last?.at ?? 0) > (m.last?.at ?? 0) ? r.last : m.last,
      marks: r.ma > m.ma ? r.marks : m.marks, ma: Math.max(r.ma, m.ma),
      mist: r.xa > m.xa ? r.mist : m.mist, xa: Math.max(r.xa, m.xa), uid: u.uid,
    };
    const same = (a: Mine, b: Mine) => JSON.stringify([a.last, a.marks, a.mist]) === JSON.stringify([b.last, b.marks, b.mist]);
    const changed = !same(n, get());
    save(K, n);
    if (!same(n, r) || r.ma !== n.ma || r.xa !== n.xa) await x.putState(u.uid, n);
    return changed;
  } catch { return false; }
}
