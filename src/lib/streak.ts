// Серии дней, цель на неделю, значки и «я сейчас и я раньше».
// День засчитывается, если учились не меньше ACTIVE секунд (время учёбы — lib/studytime.ts) или решили задачу тренировки.
// localStorage `fz-goal` = { min: минут в неделю, at, b: { значок: когда получен }, h: { неделя: снимок } }, у вошедших — ещё users/{uid}/me/goal.
// Дни из аккаунта (другие устройства) кладём в `fz-days` (кэш), чтобы главная не читала базу.
import { load, save } from './store';
import { KEY as STUDY, dayKey } from './studytime';
import { live } from './cards';
import { sections } from './topics';
export const ACTIVE = 5 * 60;
export const GOALS = [30, 60, 90, 150, 300];
export const GOALS_T = [20, 50, 100, 200];
export const GOALS_P = [10, 20, 50, 100];
type Days = Record<string, number>;
export interface Snap { m: number; s: number; p: number; a: number; c: number }
// tq / pq — цель недели: вопросов тестов и задач тренировки; w — счёт по неделям { неделя: { t, p } }.
export interface Goal { min: number; tq: number; pq: number; at: number; b: Record<string, number>; h: Record<string, Snap>; w: Record<string, { t: number; p: number }> }
const GK = 'fz-goal';
const obj = (x: any) => (x && typeof x === 'object' ? x : {});
export const goal = (): Goal => { const v = load(GK) || {}; return { min: Number(v.min) || 0, tq: Number(v.tq) || 0, pq: Number(v.pq) || 0, at: Number(v.at) || 0, b: obj(v.b), h: obj(v.h), w: obj(v.w) }; };
const who = () => load('fz-who');
let timer: ReturnType<typeof setTimeout> | undefined;
const writeGoal = (g: Goal, sync = true) => {
  save(GK, g);
  if (sync && who()?.uid) { clearTimeout(timer); timer = setTimeout(async () => { try { const x = await import('./goal-db'); const u = await x.user(); if (u) await x.putGoal(u.uid, goal()); } catch {} }, 1500); }
};
export function setGoal(k: 'min' | 'tq' | 'pq', v: number) { const g = goal(); g[k] = v; g.at = Date.now(); writeGoal(g); }
// Счёт недели: t — отвеченные вопросы тестов (темы, экзамен, ошибки из тестов), p — решённые задачи тренировки.
export function count(k: 't' | 'p', n = 1) {
  if (n <= 0) return;
  const g = goal(); const wk = weekKey(); const c = (g.w[wk] ??= { t: 0, p: 0 }); c[k] += n;
  const ks = Object.keys(g.w).sort(); ks.slice(0, Math.max(0, ks.length - 12)).forEach(x => delete g.w[x]);
  writeGoal(g, false);
}
export const weekCount = (g = goal()) => g.w[weekKey()] ?? { t: 0, p: 0 };

// Секунды учёбы по дням: это устройство + кэш аккаунта (берём большее — в аккаунте уже сумма всех устройств).
export function studyDays(): Days {
  const r = load(STUDY) || {}; const uid = who()?.uid;
  const loc: Days = { ...(r.d || {}) };
  if (uid && r.a?.[uid]) for (const [k, v] of Object.entries<number>(r.a[uid])) loc[k] = Math.max(loc[k] || 0, v);
  const rem: Days = (load('fz-days')?.uid === uid && load('fz-days')?.d) || {};
  for (const [k, v] of Object.entries(rem)) loc[k] = Math.max(loc[k] || 0, v);
  return loc;
}
export const cacheDays = (uid: string, d: Days) => save('fz-days', { uid, d });
// Дни, когда решались задачи тренировки (по времени последнего решения темы) — тоже активные.
function practiceDays(): Set<string> {
  const out = new Set<string>();
  for (let n = 1; n <= 30; n++) for (const l of ['kk', 'ru', 'en']) { const p = load(`practice-${l}-${n}`); if (p?.at) out.add(dayKey(new Date(p.at))); }
  for (const k of Object.keys(load('fz-daily')?.d || {})) out.add(k); // решённая задача дня (lib/daily.ts)
  return out;
}
export function activeSet(days = studyDays()): Set<string> {
  const s = practiceDays();
  for (const [k, v] of Object.entries(days)) if (v >= ACTIVE) s.add(k);
  return s;
}
const back = (k: number, now = new Date()) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - k));
// Текущая серия: подряд активные дни до сегодня; если сегодня ещё не занимались — серия держится со вчера.
export function streak(act = activeSet()) {
  let i = act.has(back(0)) ? 0 : 1, n = 0;
  while (act.has(back(i + n))) n++;
  return { n, today: act.has(back(0)) };
}
export function bestStreak(act = activeSet()) {
  const ks = [...act].sort(); let best = 0, cur = 0, prev = '';
  for (const k of ks) {
    const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() - 1);
    cur = prev === dayKey(d) ? cur + 1 : 1; prev = k; best = Math.max(best, cur);
  }
  return best;
}
// Неделя с понедельника: ключи 7 дней недели, в которой лежит дата.
export function weekDays(off = 0, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - 7 * off);
  return Array.from({ length: 7 }, (_, i) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)));
}
export const weekSec = (off = 0, days = studyDays()) => weekDays(off).reduce((s, k) => s + (days[k] || 0), 0);
export const weekKey = (off = 0) => weekDays(off)[0];

// Сводка «как у меня дела» по данным на устройстве (тесты и тренировки обоих языков, лучшее по теме).
export function stats(): Snap & { best: Record<number, number> } {
  const best: Record<number, number> = {}; let s = 0;
  for (let n = 1; n <= 30; n++) {
    let sv = 0;
    for (const l of ['kk', 'ru', 'en']) {
      const r = load(`result-${l}-${n}`); if (r?.total) best[n] = Math.max(best[n] ?? 0, Math.round((r.score / r.total) * 100));
      const p = load(`practice-${l}-${n}`); if (Array.isArray(p?.done)) sv = Math.max(sv, p.done.length);
    }
    s += sv;
  }
  const vals = Object.values(best);
  return { best, m: Math.round(weekSec() / 60), s, p: vals.filter(v => v >= 60).length, a: vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : 0, c: live().length };
}
// Значки: условие по сводке и сериям. Полученный значок остаётся навсегда (даже если серия прервалась).
type Ctx = ReturnType<typeof stats> & { st: number; bs: number; goalMet: boolean };
export const BADGES: { id: string; ico: string; ok: (c: Ctx) => boolean }[] = [
  { id: 'first', ico: '👣', ok: c => c.s >= 1 },
  { id: 'solve50', ico: '🧩', ok: c => c.s >= 50 },
  { id: 'solve200', ico: '🏗️', ok: c => c.s >= 200 },
  { id: 'test', ico: '✅', ok: c => c.p >= 1 },
  { id: 'ace', ico: '🌟', ok: c => Object.values(c.best).some(v => v >= 90) },
  { id: 's3', ico: '🔥', ok: c => c.bs >= 3 },
  { id: 's7', ico: '⚡', ok: c => c.bs >= 7 },
  { id: 's30', ico: '🏆', ok: c => c.bs >= 30 },
  { id: 'goal', ico: '🎯', ok: c => c.goalMet },
  { id: 'cards10', ico: '🃏', ok: c => c.c >= 10 },
  ...sections.map(s => ({ id: `sec-${s.id}`, ico: '🎓', ok: (c: Ctx) => { for (let n = s.from; n <= s.to; n++) if (!((c.best[n] ?? 0) >= 60)) return false; return true; } })),
  { id: 'half', ico: '🚀', ok: c => c.p >= 15 },
  { id: 'all', ico: '👑', ok: c => c.p >= 30 },
];
// Пересчёт: новые значки и снимок текущей недели. Возвращает всё для отрисовки и список только что полученных значков.
export function refresh() {
  const g = goal(); const days = studyDays(); const act = activeSet(days);
  const st = stats(); const s = streak(act); const bs = bestStreak(act);
  const wc = weekCount(g);
  // Цель выполнена, когда выполнены все выбранные части (минуты, вопросы тестов, задачи).
  const goalMet = (g.min > 0 || g.tq > 0 || g.pq > 0) && weekSec(0, days) >= g.min * 60 && wc.t >= g.tq && wc.p >= g.pq;
  const ctx: Ctx = { ...st, st: s.n, bs, goalMet };
  const fresh: string[] = []; const now = Date.now();
  for (const b of BADGES) if (!g.b[b.id] && b.ok(ctx)) { g.b[b.id] = now; fresh.push(b.id); }
  const wk = weekKey(); const snap: Snap = { m: st.m, s: st.s, p: st.p, a: st.a, c: st.c };
  const newWeek = !g.h[wk];
  const changed = fresh.length || JSON.stringify(g.h[wk]) !== JSON.stringify(snap);
  g.h[wk] = snap;
  const ks = Object.keys(g.h).sort(); ks.slice(0, Math.max(0, ks.length - 60)).forEach(k => delete g.h[k]);
  // В аккаунт — только при новом значке или новой неделе (снимок текущей недели меняется часто, лишние записи не нужны).
  if (changed) writeGoal(g, fresh.length > 0 || newWeek);
  return { g, days, act, st, streak: s, best: bs, goalMet, fresh, week: weekSec(0, days), wc };
}
// Сверка с аккаунтом: цель — новее побеждает, значки и снимки объединяем.
export async function pullGoal(): Promise<boolean> {
  if (!who()?.uid) return false;
  try {
    const x = await import('./goal-db'); const u = await x.user(); if (!u) return false;
    const r = await x.getGoal(u.uid); const l = goal();
    if (!r) { if (l.at || Object.keys(l.b).length) await x.putGoal(u.uid, l); return false; }
    const rn = (r.at || 0) > l.at;
    const m: Goal = { min: rn ? r.min || 0 : l.min, tq: rn ? r.tq || 0 : l.tq, pq: rn ? r.pq || 0 : l.pq, at: Math.max(r.at || 0, l.at), b: { ...(r.b || {}) }, h: { ...(r.h || {}), ...l.h }, w: { ...(r.w || {}) } };
    // Счёт недель: с разных устройств берём большее (точная сумма потребовала бы счёт по устройствам).
    for (const [k, v] of Object.entries(l.w)) { const x = m.w[k] ?? { t: 0, p: 0 }; m.w[k] = { t: Math.max(x.t, v.t), p: Math.max(x.p, v.p) }; }
    for (const [k, v] of Object.entries(l.b)) m.b[k] = Math.min(m.b[k] ?? v, v);
    const same = (a: Goal, b: Goal) => JSON.stringify([a.min, a.tq, a.pq, a.b, a.h, a.w]) === JSON.stringify([b.min, b.tq, b.pq, b.b, b.h, b.w]);
    const ch = !same(m, l); save(GK, m);
    if (!same(m, { min: r.min || 0, tq: r.tq || 0, pq: r.pq || 0, at: r.at, b: r.b || {}, h: r.h || {}, w: r.w || {} })) await x.putGoal(u.uid, m);
    return ch;
  } catch { return false; }
}
