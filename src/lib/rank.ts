// Профиль для рейтинга (ник, город, аватарка), рейтинг учеников board/{uid} и рейтинг классов cboard/{code}.
// Реальные имена в рейтинге не показываются: только ник, город и аватарка из готового набора. Участие — по согласию.
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { db } from './fb';
import { load, save } from './store';

// Готовые аватарки (номер = индекс). Можно вместо них загрузить своё фото (pic, см. makePic).
export const AVAS = ['🦊', '🐼', '🐯', '🦉', '🐬', '🐢', '🦁', '🐧', '🦄', '🐝', '🐙', '🦋',
  '🚀', '🪐', '⚛️', '🧲', '🔭', '⚡', '🌈', '💡', '🧪', '🌋', '❄️', '🎯'];
export const avaOf = (i: any) => AVAS[Number.isInteger(i) && i >= 0 && i < AVAS.length ? i : 0];
export interface Prof { nick?: string; city?: string; ava?: number; pic?: string }
// Своё фото: обрезаем по центру до квадрата 128×128 и сжимаем в JPEG (≈5–15 КБ), чтобы хранить прямо в Firestore бесплатно.
export async function makePic(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const s = Math.min(img.width, img.height);
  c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128);
  for (const q of [0.82, 0.7, 0.55, 0.4]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= 24000) return d; }
  throw Object.assign(new Error('pic'), { code: 'pic' });
}
// Значок пользователя: своё фото, иначе выбранная аватарка, иначе первая буква имени.
export function avaNode(p: { name?: string; prof?: Prof } | null, cls = 'ava') {
  const el = document.createElement('span'); el.className = cls; el.setAttribute('aria-hidden', 'true');
  const pr = p?.prof || {};
  if (pr.pic) { const i = document.createElement('img'); i.src = pr.pic; i.alt = ''; el.append(i); el.classList.add('pic'); }
  else if (typeof pr.ava === 'number' && (pr.nick || pr.city || pr.ava)) { el.textContent = avaOf(pr.ava); el.classList.add('emo'); }
  else el.textContent = (p?.name?.[0] || '?').toUpperCase();
  return el;
}
export const CITIES = ['Астана', 'Алматы', 'Шымкент', 'Ақтөбе', 'Қарағанды', 'Тараз', 'Өскемен', 'Павлодар', 'Атырау', 'Семей',
  'Қостанай', 'Қызылорда', 'Орал', 'Петропавл', 'Ақтау', 'Түркістан', 'Көкшетау', 'Талдықорған', 'Екібастұз', 'Жезқазған', 'Конаев'];

export async function getProf(uid: string): Promise<Prof> {
  const s = await getDoc(doc(db, 'users', uid));
  return (s.data()?.prof as Prof) || {};
}
export async function saveProf(uid: string, p: Prof) {
  const prof: Prof = { nick: (p.nick || '').trim().slice(0, 20), city: (p.city || '').trim().slice(0, 40), ava: p.ava ?? 0, pic: p.pic || '' };
  await updateDoc(doc(db, 'users', uid), { prof });
  const w = load('fz-who'); if (w) save('fz-who', { ...w, ava: prof.ava });
  // Если ученик уже в рейтинге — обновляем там ник, город и аватарку.
  const ref = doc(db, 'board', uid);
  const b = await getDoc(ref).catch(() => null);
  if (b?.exists()) {
    if (prof.nick && prof.nick.length >= 2) await updateDoc(ref, { nick: prof.nick, city: prof.city, ava: prof.ava, pic: prof.pic, at: serverTimestamp() });
    else await deleteDoc(ref); // ник стёрли — из рейтинга убираем
  }
  return prof;
}

// ---------- Рейтинг учеников ----------
export interface Row { id: string; nick: string; city: string; ava: number; pic: string; pts: number }
const row = (d: any): Row => ({ id: d.id, nick: d.data().nick, city: d.data().city || '', ava: d.data().ava ?? 0, pic: d.data().pic || '', pts: d.data().pts ?? 0 });
// % по теме для рейтинга: округляем вниз, чтобы не превысить лучший результат (так проверяют правила).
const pct = (best: number, total: number) => Math.floor((best * 100) / total);
export const myPts = async (uid: string): Promise<number | null> => (await getDoc(doc(db, 'board', uid)).catch(() => null))?.data()?.pts ?? null;
export const inBoard = async (uid: string) => !!(await getDoc(doc(db, 'board', uid)).catch(() => null))?.exists();
// Согласие: создаём запись с нулём баллов, потом по одной теме добавляем лучшие результаты.
export async function joinBoard(uid: string, p: Prof, results: { n: number; best: number; total: number }[]) {
  const ref = doc(db, 'board', uid);
  await setDoc(ref, { nick: p.nick, city: p.city || '', ava: p.ava ?? 0, pic: p.pic || '', pts: 0, r: {}, at: serverTimestamp() });
  let r: Record<string, number> = {}, pts = 0;
  for (const x of results) {
    const v = pct(x.best, x.total); if (!v) continue;
    pts += v; r = { ...r, [x.n]: v };
    await updateDoc(ref, { r, pts, k: String(x.n), at: serverTimestamp() });
  }
}
export const leaveBoard = (uid: string) => deleteDoc(doc(db, 'board', uid));
// После теста: если ученик в рейтинге и результат по теме вырос — обновляем одну тему.
export async function boardResult(uid: string, n: number, best: number, total: number) {
  const ref = doc(db, 'board', uid);
  const s = await getDoc(ref).catch(() => null);
  if (!s?.exists()) return;
  const d = s.data(); const v = pct(best, total); const old = d.r?.[n] ?? 0;
  if (v <= old) return;
  await updateDoc(ref, { [`r.${n}`]: v, pts: (d.pts ?? 0) + v - old, k: String(n), at: serverTimestamp() });
}
// Топ-5 видят все вошедшие; админ — весь список (all = true).
export async function topStudents(all = false): Promise<Row[]> {
  const s = await getDocs(query(collection(db, 'board'), orderBy('pts', 'desc'), limit(all ? 1000 : 5)));
  return s.docs.map(row);
}
export const adminDropStudent = (id: string) => deleteDoc(doc(db, 'board', id));

// ---------- Рейтинг классов ----------
export interface CRow { id: string; name: string; school: string; city: string; pts: number; n: number }
export async function topClasses(all = false): Promise<CRow[]> {
  const s = await getDocs(query(collection(db, 'cboard'), orderBy('pts', 'desc'), limit(all ? 1000 : 5)));
  return s.docs.map(d => ({ id: d.id, name: d.data().name, school: d.data().school || '', city: d.data().city || '', pts: d.data().pts ?? 0, n: d.data().n ?? 0 }));
}
// Балл класса = средняя сумма лучших % по темам на одного ученика (как баллы ученика в рейтинге, 0–3000).
export const classPts = (mem: { results: Record<string, { best: number; total: number }> }[]) =>
  mem.length ? Math.round(mem.reduce((t, m) => t + Object.values(m.results).reduce((s, r) => s + (r.total ? pct(r.best, r.total) : 0), 0), 0) / mem.length) : 0;
export const MIN_CLASS = 3;
export async function putClassBoard(code: string, c: { name: string; school?: string; city?: string; rank?: boolean }, mem: any[]) {
  const ref = doc(db, 'cboard', code);
  if (!c.rank || mem.length < MIN_CLASS) return deleteDoc(ref).catch(() => {});
  await setDoc(ref, { name: c.name, school: c.school || '', city: c.city || '', pts: classPts(mem), n: mem.length, at: serverTimestamp() });
}
export const dropClassBoard = (code: string) => deleteDoc(doc(db, 'cboard', code)).catch(() => {});
