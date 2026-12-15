// Карточки формул: ученик нажимает на формулу в теории → «Создать карточку?» → карточка попадает в колоду.
// Повтор — интервальный (упрощённый SM-2): «Не помню» — снова сегодня, «Трудно» / «Помню» / «Легко» — через растущее число дней.
// localStorage `fz-cards` = { c: { id: Card } }; у вошедших — ещё Firestore users/{uid}/me/cards { c, at }.
// Слияние по карточке: новее (поле u) побеждает; удалённая карточка остаётся «надгробием» {del:true,u}, чтобы не воскресла.
import { load, save } from './store';
export interface Card { tex: string; cap: string; n: number; cl: string; u: number; due: number; iv: number; ef: number; r: number; del?: boolean }
export type Deck = Record<string, Card>;
const K = 'fz-cards';
export const MAX = 300;
const DAY = 864e5;
export const deck = (): Deck => { const v = load(K); return v && typeof v.c === 'object' ? v.c : {}; };
export const live = (d = deck()) => Object.entries(d).filter(([, c]) => !c.del);
// id карточки — из формулы и темы (одна и та же формула в одной теме — одна карточка).
export const cardId = (tex: string, n: number) => { let x = 5381; for (const ch of `${n}|${tex.replace(/\s+/g, '')}`) x = ((x * 33) ^ ch.charCodeAt(0)) >>> 0; return `${n}-${x.toString(36)}`; };
const who = () => load('fz-who');
let timer: ReturnType<typeof setTimeout> | undefined;
function push() {
  if (!who()?.uid) return;
  clearTimeout(timer);
  timer = setTimeout(async () => { try { const x = await import('./cards-db'); const u = await x.user(); if (u) await x.putCards(u.uid, deck()); } catch {} }, 1500);
}
// Старые «надгробия» убираем (30 дней), чтобы документ не рос: всего не больше 400 записей.
function prune(d: Deck) {
  const now = Date.now();
  for (const [k, c] of Object.entries(d)) if (c.del && now - c.u > 30 * DAY) delete d[k];
  const dead = Object.entries(d).filter(([, c]) => c.del).sort((a, b) => a[1].u - b[1].u);
  while (Object.keys(d).length > 400 && dead.length) delete d[dead.shift()![0]];
  return d;
}
const write = (d: Deck) => { save(K, { c: prune(d) }); push(); };
export function addCard(tex: string, cap: string, n: number, cl: string): string | null {
  const d = deck(); const id = cardId(tex, n);
  if (d[id] && !d[id].del) return id;
  if (live(d).length >= MAX) return null;
  const now = Date.now();
  d[id] = { tex: tex.slice(0, 600), cap: cap.trim().slice(0, 120), n, cl, u: now, due: now, iv: 0, ef: 2.5, r: 0 };
  write(d); return id;
}
export function delCard(id: string) { const d = deck(); if (!d[id]) return; d[id] = { ...d[id], del: true, u: Date.now() }; write(d); }
export function setCap(id: string, cap: string) { const d = deck(); if (!d[id]) return; d[id].cap = cap.trim().slice(0, 120); d[id].u = Date.now(); write(d); }
// Оценка ответа: 0 не помню, 1 трудно, 2 помню, 3 легко.
export function grade(id: string, g: 0 | 1 | 2 | 3) {
  const d = deck(); const c = d[id]; if (!c) return;
  const now = Date.now();
  if (g === 0) { c.r = 0; c.iv = 0; c.ef = Math.max(1.3, c.ef - 0.2); c.due = now + 10 * 60e3; }
  else {
    const good = c.r === 0 ? 1 : c.r === 1 ? 3 : Math.round(c.iv * c.ef);
    c.iv = g === 1 ? Math.max(1, Math.round(Math.max(c.iv, 1) * 1.2)) : g === 2 ? good : Math.round(good * 1.3) + 1;
    c.ef = Math.min(2.8, Math.max(1.3, c.ef + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0)));
    c.r++;
    // Срок — начало дня через iv дней (повторять можно в любое время того дня).
    const t = new Date(now + c.iv * DAY); t.setHours(4, 0, 0, 0); c.due = t.getTime();
  }
  c.u = now; write(d);
}
export const dueNow = (d = deck(), now = Date.now()) => live(d).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due);
// Дней до следующего показа при каждой оценке — для подписей на кнопках.
export function preview(c: Card): number[] {
  const good = c.r === 0 ? 1 : c.r === 1 ? 3 : Math.round(c.iv * c.ef);
  return [0, Math.max(1, Math.round(Math.max(c.iv, 1) * 1.2)), good, Math.round(good * 1.3) + 1];
}
const norm = (v: any): Deck => {
  const out: Deck = {};
  if (v && typeof v === 'object') for (const [k, c] of Object.entries<any>(v)) if (c && typeof c.u === 'number') out[k] = c;
  return out;
};
// Сверка с аккаунтом. true — колода на устройстве изменилась.
export async function pullCards(): Promise<boolean> {
  if (!who()?.uid) return false;
  try {
    const x = await import('./cards-db');
    const u = await x.user(); if (!u) return false;
    const r = norm(await x.getCards(u.uid));
    const l = deck();
    const m: Deck = { ...r };
    for (const [k, c] of Object.entries(l)) if (!m[k] || c.u > m[k].u) m[k] = c;
    const same = (a: Deck, b: Deck) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
    const changed = !same(m, l);
    prune(m); save(K, { c: m });
    if (!same(m, r)) await x.putCards(u.uid, m);
    return changed;
  } catch { return false; }
}
