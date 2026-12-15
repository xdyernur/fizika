// Задача дня: одна задача из тренировки, одна и та же у всех в этот день (по дате), на языке тем.
// Решил — день засчитан в серию (lib/streak.ts читает 'fz-daily'). localStorage 'fz-daily' = { d: { день: тема } }.
import { load, save } from './store';
import { dayKey } from './studytime';
const K = 'fz-daily';
const hash = (s: string) => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
// Тема дня из доступных (ожидающим разрешения — только тема 1), номер задачи — после загрузки темы.
export const pickTopic = (ready: number[], day = dayKey()) => ready[hash(day) % ready.length];
export const pickItem = (count: number, day = dayKey()) => hash('i' + day) % count;
export const days = (): Record<string, number> => load(K)?.d || {};
export const solvedToday = () => dayKey() in days();
export function markSolved(n: number) {
  const d = days(); d[dayKey()] = n;
  const ks = Object.keys(d).sort(); ks.slice(0, Math.max(0, ks.length - 90)).forEach(k => delete d[k]);
  save(K, { d });
}
// Серия задач дня: подряд решённые дни до сегодня (если сегодня ещё не решал — со вчера).
export function dailyStreak() {
  const d = days(), now = new Date();
  const k = (i: number) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i));
  let i = k(0) in d ? 0 : 1, n = 0;
  while (k(i + n) in d) n++;
  return n;
}
