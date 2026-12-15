// Время учёбы: считаем только реальную работу с сайтом.
// Секунды идут, когда вкладка видна на экране, окно сайта в фокусе (не YouTube рядом)
// и человек недавно что-то делал: двигал мышь, листал, касался экрана, нажимал клавиши.
// Если ничего не происходит дольше IDLE, счёт останавливается до следующего действия.
//
// localStorage 'fz-study' = { d: { день: сек }, a: { uid: { день: сек } }, s: { uid: { день: сек } }, dev }
//   d — всё время на этом устройстве, a — время вошедшего ученика на этом устройстве,
//   s — сколько из a уже точно записано в аккаунт, dev — случайный id устройства.
// В аккаунт пишем не прибавку, а полный итог устройства за день (users/{uid}/study/{YYYY-MM}.d.{DD}.{dev}).
// Поэтому повторная отправка ничего не удваивает, а оборванная (закрыли вкладку) просто повторится позже.
// Отправляем раз в 5 минут и когда вкладку прячут/закрывают.
import { load, save } from './store';
import { authEnabled } from './firebase-config';
import { credit as pomoCredit } from './pomo';

export const KEY = 'fz-study';
export const IDLE = 2 * 60_000;
const TICK = 5_000;
const FLUSH = 5 * 60_000;

type Days = Record<string, number>;
interface Rec { d: Days; a: Record<string, Days>; s: Record<string, Days>; dev: string }

const p2 = (n: number) => String(n).padStart(2, '0');
export const dayKey = (t: Date = new Date()) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
const read = (): Rec => {
  const r = load(KEY);
  const out: Rec = { d: r?.d || {}, a: r?.a || {}, s: r?.s || {}, dev: r?.dev || '' };
  if (!out.dev) { out.dev = Math.random().toString(36).slice(2, 10); save(KEY, out); } // id устройства не должен меняться
  return out;
};
const student = () => { const w = load('fz-who'); return authEnabled && w?.role === 'student' ? (w.uid as string) || '_' : null; };

// Последние n дней (включая сегодня), от старых к новым.
export function lastDays(n: number, now = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));
  return out;
}
const trim = (m: Days, keep: number) => { const k = Object.keys(m).sort(); k.slice(0, Math.max(0, k.length - keep)).forEach(x => delete m[x]); };

export function add(sec: number) {
  const r = read();
  const k = dayKey();
  r.d[k] = (r.d[k] || 0) + sec;
  trim(r.d, 120);
  const uid = student();
  if (uid) { const m = (r.a[uid] ||= {}); m[k] = (m[k] || 0) + sec; trim(m, 40); }
  save(KEY, r);
}

// Время ученика на этом устройстве, которое ещё не подтверждено аккаунтом (чтобы кабинет показал свежие цифры).
export function unsynced(uid: string): Days {
  const r = read(), a = { ...(r.a[uid] || {}) };
  for (const [k, v] of Object.entries(r.a._ || {})) a[k] = (a[k] || 0) + v;
  const out: Days = {};
  for (const [k, v] of Object.entries(a)) { const d = v - (r.s[uid]?.[k] || 0); if (d > 0) out[k] = d; }
  return out;
}

let flushing: Promise<void> | null = null;
export function flushStudy(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    if (!student()) return;
    try {
      const acc = await import('./account');
      const u = await acc.waitUser();
      if (!u) return;
      let r = read();
      // время, набранное до того, как стал известен uid, относим к этому ученику
      if (r.a._) { const m = (r.a[u.uid] ||= {}); for (const [k, v] of Object.entries(r.a._)) m[k] = (m[k] || 0) + v; delete r.a._; save(KEY, r); }
      const mine = r.a[u.uid] || {}, done = r.s[u.uid] || {};
      // Telegram: занимался сегодня 5+ минут — вечернее напоминание не нужно.
      if ((mine[dayKey()] || 0) >= 300) import('./tg').then(t => t.tgSeen(dayKey())).catch(() => {});
      const send: Days = {};
      for (const [k, v] of Object.entries(mine)) if (v !== done[k]) send[k] = v;
      if (!Object.keys(send).length) return;
      await acc.putStudy(u.uid, r.dev, send);
      r = read();
      const s = (r.s[u.uid] ||= {});
      Object.assign(s, send); trim(s, 40);
      save(KEY, r);
    } catch {}
  })().finally(() => { flushing = null; });
  return flushing;
}

export function startStudyTimer() {
  let last = Date.now();   // последнее действие человека
  let prev = Date.now();   // предыдущий тик
  let ms = 0;              // накоплено, но ещё не записано (меньше секунды)
  const poke = () => { last = Date.now(); };
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchstart', 'input', 'focus'])
    addEventListener(e, poke, { passive: true, capture: true });
  const active = (now: number) => document.visibilityState === 'visible' && document.hasFocus() && now - last < IDLE;
  setInterval(() => {
    const now = Date.now();
    const dt = Math.min(now - prev, TICK * 2); // компьютер «спал» — не засчитываем пропуск
    prev = now;
    // Идёт «работа» Помодоро — засчитываем её время целиком (см. lib/pomo.ts), обычный счёт не нужен.
    const pc = pomoCredit(now);
    if (pc >= 0) { if (pc > 0) add(pc); return; }
    if (!active(now)) return;
    ms += dt;
    const s = Math.floor(ms / 1000);
    if (s > 0) { ms -= s * 1000; add(s); }
  }, TICK);
  setInterval(() => { if (document.visibilityState === 'visible') flushStudy(); }, FLUSH);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushStudy(); });
}

// Формат «1 ч 25 мин» / «1 сағ 25 мин».
export function fmtDur(sec: number, lang: string, short = false) {
  const m = Math.round(sec / 60);
  const H = lang === 'kk' ? 'сағ' : lang === 'en' ? 'h' : 'ч';
  const M = lang === 'en' ? 'min' : 'мин';
  if (m < 60) return `${m} ${M}`;
  const h = Math.floor(m / 60), r = m % 60;
  return r && !short ? `${h} ${H} ${r} ${M}` : r ? `${h}:${p2(r)} ${H}` : `${h} ${H}`;
}
