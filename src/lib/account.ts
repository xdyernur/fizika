// Аккаунты, классы и результаты (Firebase Auth + Firestore).
// Схема данных (см. firestore.rules):
//   users/{uid}                    { role: 'teacher'|'student', name, email, createdAt }
//   users/{uid}/results/{n}        { n, best, last, total, tries, lang, at }   — результаты ученика по темам
//   users/{uid}/classes/{code}     { name, teacherName, joinedAt }             — классы, в которых состоит ученик
//   classes/{code}                 { name, teacherId, teacherName, createdAt } — код класса = id документа
//   classes/{code}/members/{uid}   { name, email, joinedAt, results: { [n]: { best, total, tries, at } }, study: { 'YYYY-MM-DD': сек } }
//   users/{uid}/study/{YYYY-MM}    { d: { 'DD': сек } }                       — время учёбы по дням (за месяц)
import {
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut as fbSignOut,
  onAuthStateChanged, updateProfile, getRedirectResult, EmailAuthProvider, reauthenticateWithCredential, updatePassword, type User,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp, writeBatch, increment, deleteField, FieldPath,
} from 'firebase/firestore';
import { auth, db } from './fb';
import { load, save } from './store';
import { isAdminEmail } from './admin';
import { KEY as LANGS, setLangs, type Langs } from './langs';

export type Role = 'teacher' | 'student';
export interface Profile { role: Role; name: string; email: string; prof?: { nick?: string; city?: string; ava?: number } }
export interface Result { n: number; best: number; last: number; total: number; tries: number; lang: string; at: number }
export interface ClassInfo { code: string; name: string; teacherName: string; city?: string; school?: string; rank?: boolean }
// results[n].w — номера вопросов (с 0), где ученик ошибся в последней попытке; cl — язык теста (для «Слабых мест класса»).
export interface Member { uid: string; name: string; email: string; results: Record<string, { best: number; total: number; tries: number; at: number; w?: number[]; cl?: string }>; study: Record<string, number> }

export { auth };
const flatStudy = (m: any): Record<string, number> => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [k, sumDev(v)]));

// Короткая метка в localStorage, чтобы шапка показывала «Кабинет» без загрузки Firebase.
export const WHO = 'fz-who';
const remember = (p: Profile | null) => {
  const old = load(WHO);
  const uid = auth.currentUser?.uid;
  // ok — есть ли полный доступ (все темы). Сохраняем прежнее значение, пока его не перепроверят.
  save(WHO, p ? { role: p.role, name: p.name, ava: p.prof?.ava, admin: !!old?.admin, uid, ...(old?.uid === uid && 'ok' in old ? { ok: old.ok, okAt: old.okAt } : {}) } : null);
  if (p) isAdminEmail(auth.currentUser?.email).then(admin => { const w = load(WHO); if (w && w.admin !== admin) save(WHO, { ...w, admin }); });
};

export const waitUser = async () => {
  await getRedirectResult(auth).catch(() => null); // вход через redirect (если всплывающее окно было заблокировано)
  return new Promise<User | null>(res => { const off = onAuthStateChanged(auth, u => { off(); res(u); }); });
};
export const verified = (u: User) => u.emailVerified || u.providerData.some(p => p.providerId === 'google.com');

export async function googleSignIn() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try { return (await signInWithPopup(auth, p)).user; }
  catch (e: any) {
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') { await signInWithRedirect(auth, p); return null; }
    throw e;
  }
}
export async function emailSignUp(email: string, pass: string, name: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email, pass);
  if (name) await updateProfile(user, { displayName: name });
  await sendEmailVerification(user, { url: location.href });
  return user;
}
export const emailSignIn = async (email: string, pass: string) => (await signInWithEmailAndPassword(auth, email, pass)).user;
export const resendVerification = () => auth.currentUser && sendEmailVerification(auth.currentUser, { url: location.href });
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);
// Смена пароля (только для входа по почте): сначала подтверждаем текущий пароль, потом ставим новый.
export const hasPassword = (u: User) => u.providerData.some(p => p.providerId === 'password');
export async function changePassword(cur: string, next: string) {
  const u = auth.currentUser;
  if (!u || !u.email) throw Object.assign(new Error('no-user'), { code: 'no-user' });
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, cur));
  await updatePassword(u, next);
}
export async function signOut() { remember(null); await fbSignOut(auth); }

export async function getProfile(uid: string): Promise<Profile | null> {
  // Аккаунт заблокирован администратором: выходим и показываем сообщение.
  if ((await getDoc(doc(db, 'blocked', uid)).catch(() => null))?.exists()) {
    await signOut();
    throw Object.assign(new Error('blocked'), { code: 'blocked' });
  }
  const s = await getDoc(doc(db, 'users', uid));
  const p = s.exists() ? (s.data() as Profile) : null;
  remember(p);
  // Языки тем и тестов из аккаунта — на новое устройство (если здесь ещё ничего не выбрано).
  const l = (s.data() as any)?.langs;
  if (p && l && typeof l === 'object' && load(LANGS) === null) setLangs({ th: l.th, ts: l.ts });
  return p;
}
// Выбор языков тем и тестов (см. lib/langs.ts) — в профиль, чтобы он был на всех устройствах.
export const saveLangs = (uid: string, l: Langs) => updateDoc(doc(db, 'users', uid), { langs: { th: l.th, ts: l.ts } });
export async function createProfile(u: User, role: Role, name: string, seats?: number) {
  const p: Profile = { role, name: name.trim().slice(0, 60), email: u.email || '' };
  await setDoc(doc(db, 'users', u.uid), { ...p, createdAt: serverTimestamp(), ...(role === 'teacher' && seats ? { seats } : {}) });
  remember(p);
  return p;
}
export async function renameProfile(uid: string, name: string) {
  name = name.trim().slice(0, 60);
  await updateDoc(doc(db, 'users', uid), { name });
  const cls = await getDocs(collection(db, 'users', uid, 'classes'));
  await Promise.all(cls.docs.map(c => updateDoc(doc(db, 'classes', c.id, 'members', uid), { name }).catch(() => {})));
  const who = load(WHO); if (who) save(WHO, { ...who, name });
  return name;
}

// ---------- Классы (учитель) ----------
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // без похожих символов 0/O, 1/I
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => ALPH[b % ALPH.length]).join('');

export async function createClass(uid: string, teacherName: string, name: string, extra: { city?: string; school?: string; rank?: boolean } = {}): Promise<ClassInfo> {
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const ref = doc(db, 'classes', code);
    if ((await getDoc(ref).catch(() => null))?.exists()) continue;
    const c = { name: name.trim().slice(0, 60), teacherId: uid, teacherName,
      city: (extra.city || '').trim().slice(0, 40), school: (extra.school || '').trim().slice(0, 80), rank: !!extra.rank };
    await setDoc(ref, { ...c, createdAt: serverTimestamp() });
    return { code, name: c.name, teacherName, city: c.city, school: c.school, rank: c.rank };
  }
  throw new Error('code');
}
// Нет прав на чтение — считаем, что документа нет; ошибку сети пробрасываем (чтобы не закрыть доступ из-за плохой связи).
const denied = (e: any) => { if (String(e?.code).includes('permission')) return null; throw e; };
// Одобрение учителя администратором и его места: seats — сколько учеников можно, used — сколько занято.
export interface TeacherInfo { seats: number; used: number }
export async function myTeacher(uid: string): Promise<TeacherInfo | null> {
  const s = await getDoc(doc(db, 'teachers', uid)).catch(denied);
  return s?.exists() ? { seats: s.data().seats ?? 0, used: s.data().used ?? 0 } : null;
}
export const isApproved = async (uid: string) => !!(await myTeacher(uid));
export async function mySeatReq(uid: string): Promise<number | null> {
  const s = await getDoc(doc(db, 'seatReq', uid)).catch(() => null);
  return s?.exists() ? s.data().want : null;
}
export const requestSeats = (u: User, p: Profile, want: number) =>
  setDoc(doc(db, 'seatReq', u.uid), { want, name: p.name, email: u.email || '', at: serverTimestamp() });

// Место ученика: вступление и выход из класса меняют счётчик used у учителя одной пачкой записей (так требуют правила).
const seat = (tid: string, code: string, uid: string, d: 1 | -1) =>
  [doc(db, 'teachers', tid), { used: increment(d), last: { code, uid } }] as const;
export async function myClasses(uid: string): Promise<ClassInfo[]> {
  const s = await getDocs(query(collection(db, 'classes'), where('teacherId', '==', uid)));
  return s.docs.map(d => ({ code: d.id, name: d.data().name, teacherName: d.data().teacherName,
    city: d.data().city || '', school: d.data().school || '', rank: !!d.data().rank }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true }));
}
export const renameClass = (code: string, name: string) => updateDoc(doc(db, 'classes', code), { name: name.trim().slice(0, 60) });
export const updateClass = (code: string, x: { city: string; school: string; rank: boolean }) =>
  updateDoc(doc(db, 'classes', code), { city: x.city.trim().slice(0, 40), school: x.school.trim().slice(0, 80), rank: x.rank });
export async function members(code: string): Promise<Member[]> {
  const s = await getDocs(collection(db, 'classes', code, 'members'));
  return s.docs.map(d => ({ uid: d.id, name: d.data().name, email: d.data().email, results: d.data().results || {}, study: flatStudy(d.data().study) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}
export async function removeMember(code: string, uid: string) {
  const c = await getDoc(doc(db, 'classes', code));
  const b = writeBatch(db);
  b.delete(doc(db, 'classes', code, 'members', uid));
  if (c.exists()) b.update(...seat(c.data().teacherId, code, uid, -1));
  await b.commit();
}
export async function deleteClass(code: string) {
  const s = await getDocs(collection(db, 'classes', code, 'members'));
  for (const d of s.docs) await removeMember(code, d.id); // по одному: каждое удаление освобождает одно место
  await deleteDoc(doc(db, 'cboard', code)).catch(() => {}); // убираем из рейтинга классов
  await deleteDoc(doc(db, 'classes', code));
}

// ---------- Классы (ученик) ----------
export const normCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export async function joinClass(u: User, p: Profile, raw: string): Promise<ClassInfo | null> {
  const code = normCode(raw);
  if (code.length !== 6) return null;
  const c = await getDoc(doc(db, 'classes', code));
  if (!c.exists()) return null;
  const info = { code, name: c.data().name as string, teacherName: c.data().teacherName as string };
  const mine = await myResults(u.uid);
  const results: Member['results'] = {};
  mine.forEach(r => { results[r.n] = { best: r.best, total: r.total, tries: r.tries, at: r.at }; });
  const mref = doc(db, 'classes', code, 'members', u.uid);
  if (!(await getDoc(mref)).exists()) {
    const b = writeBatch(db);
    b.set(mref, { name: p.name, email: u.email || '', joinedAt: serverTimestamp(), results });
    b.update(...seat(c.data().teacherId, code, u.uid, 1));
    b.set(doc(db, 'access', u.uid), { code }, { merge: true });
    try { await b.commit(); } catch (e: any) {
      if (String(e?.code).includes('permission')) throw Object.assign(new Error('full'), { code: 'class-full' });
      throw e;
    }
  } else await setDoc(doc(db, 'access', u.uid), { code }, { merge: true }).catch(() => {});
  await setDoc(doc(db, 'users', u.uid, 'classes', code), { name: info.name, teacherName: info.teacherName, joinedAt: serverTimestamp() });
  return info;
}
// Классы ученика. Если учитель удалил ученика или класс — убираем ссылку.
export async function joinedClasses(uid: string): Promise<ClassInfo[]> {
  const s = await getDocs(collection(db, 'users', uid, 'classes'));
  const out: ClassInfo[] = [];
  await Promise.all(s.docs.map(async d => {
    const ok = await getDoc(doc(db, 'classes', d.id, 'members', uid)).then(x => x.exists()).catch(() => true);
    if (ok) out.push({ code: d.id, name: d.data().name, teacherName: d.data().teacherName });
    else await deleteDoc(d.ref).catch(() => {});
  }));
  return out.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}
export async function leaveClass(uid: string, code: string) {
  await removeMember(code, uid).catch(() => {});
  await deleteDoc(doc(db, 'users', uid, 'classes', code));
}

// ---------- Доступ ученика ----------
// Ученик сохраняет результаты, если администратор разрешил самостоятельное обучение (self)
// или если он состоит в классе учителя. Код класса хранится в access/{uid}.code.
export async function myAccess(uid: string, classes: ClassInfo[]): Promise<boolean> {
  const s = await getDoc(doc(db, 'access', uid)).catch(denied);
  const a = s?.exists() ? s.data() : null;
  if (a?.self) return true;
  if (a?.code && classes.some(c => c.code === a.code)) return true;
  if (classes.length) { // код устарел или его нет (вступили до этого обновления) — записываем текущий класс
    return setDoc(doc(db, 'access', uid), { code: classes[0].code }, { merge: true }).then(() => true, () => false);
  }
  return false;
}
// Полный доступ ко всем темам: админ; учитель, одобренный админом; ученик с разрешением или в классе.
// До разрешения открыта только тема 1. Итог запоминаем в fz-who.ok (по нему темы закрываются сразу, без ожидания).
export async function fullAccess(u: User, p: Profile): Promise<boolean> {
  let ok: boolean;
  if (await isAdminEmail(u.email)) ok = true;
  else if (p.role === 'teacher') ok = await isApproved(u.uid);
  else ok = await myAccess(u.uid, await joinedClasses(u.uid));
  setAccess(ok);
  return ok;
}
export const setAccess = (ok: boolean) => { const w = load(WHO); if (w) save(WHO, { ...w, ok, okAt: Date.now() }); };
export const mySelfReq = async (uid: string) => !!(await getDoc(doc(db, 'selfReq', uid)).catch(() => null))?.exists();
export const requestSelf = (u: User, p: Profile) => setDoc(doc(db, 'selfReq', u.uid), { name: p.name, email: u.email || '', at: serverTimestamp() });

// ---------- Результаты ----------
export async function myResults(uid: string): Promise<Result[]> {
  const s = await getDocs(collection(db, 'users', uid, 'results'));
  return s.docs.map(d => d.data() as Result).sort((a, b) => a.n - b.n);
}

// Сохраняет попытку: лучший и последний балл в профиле ученика и копию в каждом его классе.
// wrong — номера вопросов с ошибкой в этой попытке (копия в классе, учитель видит слабые места; сам ответ ученика не храним).
export async function recordResult(uid: string, n: number, lang: string, score: number, total: number, at = Date.now(), wrong?: number[]) {
  const ref = doc(db, 'users', uid, 'results', String(n));
  const old = (await getDoc(ref)).data() as Result | undefined;
  const r: Result = {
    n, lang, total, at,
    last: score,
    best: Math.max(score, old?.best ?? 0),
    tries: (old?.tries ?? 0) + 1,
  };
  await setDoc(ref, r);
  const cls = await getDocs(collection(db, 'users', uid, 'classes'));
  await Promise.all(cls.docs.map(c =>
    updateDoc(doc(db, 'classes', c.id, 'members', uid), { [`results.${n}`]: { best: r.best, total, tries: r.tries, at, ...(wrong ? { w: wrong.slice(0, 60), cl: lang } : {}) } }).catch(() => {})));
  if (r.best > (old?.best ?? 0)) await import('./rank').then(k => k.boardResult(uid, n, r.best, total)).catch(() => {});
  return r;
}

// Переносит в аккаунт результаты, решённые до входа (из localStorage этого устройства).
export async function importLocal(uid: string) {
  const have = new Set((await myResults(uid)).map(r => r.n));
  for (let n = 1; n <= 30; n++) {
    if (have.has(n)) continue;
    const loc = (['kk', 'ru', 'en'] as const).map(l => ({ l, r: load(`result-${l}-${n}`) })).filter(x => x.r && typeof x.r.score === 'number');
    if (!loc.length) continue;
    const top = loc.sort((a, b) => b.r.score - a.r.score)[0];
    await recordResult(uid, n, top.l, top.r.score, top.r.total, top.r.at || Date.now()).catch(() => {});
  }
}

// ---------- Время учёбы ----------
// sec: { 'YYYY-MM-DD': секунды } — полный итог этого устройства (dev) за день. Записываем как есть (не прибавляем),
// поэтому повторная отправка безопасна. Итог дня = сумма по устройствам.
// Копия в каждом классе ученика: study.{день}.{dev}; в классе храним только последние STUDY_KEEP дней.
const STUDY_KEEP = 40;
const cap = (s: number) => Math.min(Math.max(0, Math.round(s)), 86400);
export const sumDev = (v: any): number => (typeof v === 'number' ? v : v && typeof v === 'object' ? Object.values(v).reduce((t: number, x) => t + (Number(x) || 0), 0) : 0);
export async function putStudy(uid: string, dev: string, sec: Record<string, number>) {
  const months: Record<string, Record<string, any>> = {};
  for (const [k, s] of Object.entries(sec)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    (months[k.slice(0, 7)] ||= {})[k.slice(8)] = { [dev]: cap(s) };
  }
  const b = writeBatch(db);
  for (const [m, d] of Object.entries(months)) b.set(doc(db, 'users', uid, 'study', m), { d }, { merge: true });
  await b.commit();
  const cls = await getDocs(collection(db, 'users', uid, 'classes'));
  const old = new Date(Date.now() - STUDY_KEEP * 864e5).toISOString().slice(0, 10);
  const prune = load('fz-study-prune') !== new Date().toISOString().slice(0, 10);
  await Promise.all(cls.docs.map(async c => {
    const ref = doc(db, 'classes', c.id, 'members', uid);
    const args: any[] = [];
    for (const [k, s] of Object.entries(sec)) if (k >= old) args.push(new FieldPath('study', k, dev), cap(s));
    if (prune) {
      const cur = (await getDoc(ref).catch(() => null))?.data()?.study || {};
      Object.keys(cur).filter(k => k < old).forEach(k => args.push(new FieldPath('study', k), deleteField()));
    }
    if (args.length) await (updateDoc as any)(ref, ...args).catch(() => {});
  }));
  if (prune) save('fz-study-prune', new Date().toISOString().slice(0, 10));
}
// Время учёбы ученика за последние дни: { 'YYYY-MM-DD': секунды } (все устройства).
export async function myStudy(uid: string, days: string[]): Promise<Record<string, number>> {
  const months = [...new Set(days.map(k => k.slice(0, 7)))];
  const out: Record<string, number> = {};
  await Promise.all(months.map(async m => {
    const s = await getDoc(doc(db, 'users', uid, 'study', m));
    const d = s.exists() ? s.data().d || {} : {};
    for (const [dd, v] of Object.entries(d)) out[`${m}-${dd}`] = sumDev(v);
  }));
  return out;
}

// ---------- Админка (только чтение; доступ даёт isAdmin() в firestore.rules) ----------
export interface AdminUser { uid: string; role: Role; name: string; email: string; createdAt: number | null; results: Result[]; classes: string[]; blocked: boolean; approved: boolean;
  askSeats: number | null; seats: number; used: number; wantSeats: number | null; self: boolean; selfReq: boolean }
export interface Blocked { uid: string; name: string; email: string; at: number | null; deleted: boolean }
export interface AdminClass { code: string; name: string; teacherId: string; teacherName: string; createdAt: number | null; members: Member[] }
const ms = (t: any): number | null => (t && typeof t.toMillis === 'function' ? t.toMillis() : typeof t === 'number' ? t : null);
export async function adminLoad() {
  const { collectionGroup } = await import('firebase/firestore');
  const [us, rs, cs, mem, bl, tc, sr, ac, fr] = await Promise.all([
    getDocs(collection(db, 'users')), getDocs(collectionGroup(db, 'results')),
    getDocs(collection(db, 'classes')), getDocs(collectionGroup(db, 'members')), getDocs(collection(db, 'blocked')), getDocs(collection(db, 'teachers')),
    getDocs(collection(db, 'seatReq')), getDocs(collection(db, 'access')), getDocs(collection(db, 'selfReq')),
  ]);
  const ok = new Set(tc.docs.map(d => d.id));
  const tch = new Map(tc.docs.map(d => [d.id, d.data()]));
  const want = new Map(sr.docs.map(d => [d.id, d.data().want as number]));
  const selfOk = new Set(ac.docs.filter(d => d.data().self).map(d => d.id));
  const selfAsk = new Set(fr.docs.map(d => d.id));
  const blocked: Blocked[] = bl.docs.map(d => ({ uid: d.id, name: d.data().name || '', email: d.data().email || '', at: ms(d.data().at), deleted: !!d.data().deleted }));
  const isBl = new Set(blocked.map(b => b.uid));
  const users = new Map<string, AdminUser>();
  us.docs.forEach(d => { const x = d.data(); users.set(d.id, { uid: d.id, role: x.role, name: x.name || '', email: x.email || '', createdAt: ms(x.createdAt), results: [], classes: [], blocked: isBl.has(d.id), approved: ok.has(d.id),
    askSeats: typeof x.seats === 'number' ? x.seats : null, seats: tch.get(d.id)?.seats ?? 0, used: tch.get(d.id)?.used ?? 0,
    wantSeats: want.get(d.id) ?? null, self: selfOk.has(d.id), selfReq: selfAsk.has(d.id) }); });
  rs.docs.forEach(d => { const uid = d.ref.parent.parent?.id; const u = uid && users.get(uid); if (u) u.results.push(d.data() as Result); });
  users.forEach(u => u.results.sort((a, b) => a.n - b.n));
  const classes = new Map<string, AdminClass>();
  cs.docs.forEach(d => { const x = d.data(); classes.set(d.id, { code: d.id, name: x.name || '', teacherId: x.teacherId, teacherName: x.teacherName || '', createdAt: ms(x.createdAt), members: [] }); });
  mem.docs.forEach(d => {
    const code = d.ref.parent.parent?.id; const c = code && classes.get(code); if (!c) return;
    const x = d.data(); c.members.push({ uid: d.id, name: x.name || '', email: x.email || '', results: x.results || {}, study: flatStudy(x.study) });
    users.get(d.id)?.classes.push(c.code);
  });
  classes.forEach(c => c.members.sort((a, b) => a.name.localeCompare(b.name, 'ru')));
  return {
    users: [...users.values()].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
    classes: [...classes.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true })),
    blocked: blocked.filter(b => !users.has(b.uid)).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)),
  };
}
// Блокировка: пользователь больше не может ничего читать и писать (это проверяют правила Firestore).
export const adminBlock = (u: { uid: string; name: string; email: string }, deleted = false) =>
  setDoc(doc(db, 'blocked', u.uid), { name: u.name, email: u.email, at: serverTimestamp(), deleted });
export const adminUnblock = (uid: string) => deleteDoc(doc(db, 'blocked', uid));
// used = сколько учеников сейчас во всех классах учителя (пересчитываем, чтобы счётчик не расходился).
export const adminApprove = (u: { uid: string; name: string; email: string }, seats: number, used: number) =>
  setDoc(doc(db, 'teachers', u.uid), { name: u.name, email: u.email, at: serverTimestamp(), seats, used }, { merge: true });
export const adminSetSeats = (uid: string, seats: number, used: number) => setDoc(doc(db, 'teachers', uid), { seats, used }, { merge: true });
export async function adminSeatReq(uid: string, approve: boolean, want?: number, used = 0) {
  if (approve && want) await adminSetSeats(uid, want, used);
  await deleteDoc(doc(db, 'seatReq', uid));
}
export async function adminSelf(uid: string, allow: boolean) {
  await setDoc(doc(db, 'access', uid), { self: allow }, { merge: true });
  await deleteDoc(doc(db, 'selfReq', uid)).catch(() => {});
}
export const adminSelfReject = (uid: string) => deleteDoc(doc(db, 'selfReq', uid));
export const adminUnapprove = (uid: string) => deleteDoc(doc(db, 'teachers', uid));
// Отклонить заявку: стираем профиль, человек снова выбирает роль при входе (например, «Ученик»).
export async function adminReject(uid: string) {
  await deleteDoc(doc(db, 'teachers', uid)).catch(() => {});
  await deleteDoc(doc(db, 'seatReq', uid)).catch(() => {});
  await deleteDoc(doc(db, 'users', uid));
}
// Удаление: блокирует и стирает все данные пользователя на сайте (профиль, результаты, классы).
// Сам вход (почта в Firebase Authentication) остаётся: его можно удалить в консоли Firebase.
export async function adminDelete(u: AdminUser, own: AdminClass[], all: AdminClass[]) {
  await adminBlock(u, true);
  await Promise.all(['teachers', 'seatReq', 'access', 'selfReq'].map(c => deleteDoc(doc(db, c, u.uid)).catch(() => {})));
  const del = (p: string, ...rest: string[]) => deleteDoc(doc(db, p, ...rest));
  for (const c of u.classes) { // освобождаем место у учителя
    await del('classes', c, 'members', u.uid).catch(() => {});
    const t = all.find(k => k.code === c)?.teacherId;
    if (t) await updateDoc(doc(db, 'teachers', t), { used: increment(-1) }).catch(() => {});
  }
  for (const c of own) { await Promise.all(c.members.map(m => del('classes', c.code, 'members', m.uid))); await del('classes', c.code); }
  const sub = await Promise.all(['results', 'classes', 'study'].map(n => getDocs(collection(db, 'users', u.uid, n))));
  await Promise.all(sub.flatMap(s => s.docs.map(d => deleteDoc(d.ref))));
  await del('users', u.uid);
}
