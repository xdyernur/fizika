// Firestore для закладок/ошибок, жалоб на вопросы и объявлений админа (грузится лениво).
//   users/{uid}/me/state   { last, marks, mist, ma, xa }       — см. lib/mine.ts
//   reports/{id}           { k, cl, n, i, text, uid, name, at } — «Сообщить об ошибке в вопросе», читает только админ
//   news/{id}              { kk, ru, at }                       — объявления админа, видят все вошедшие
import { doc, getDoc, setDoc, addDoc, deleteDoc, collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { auth, db } from './fb';
import { load } from './store';
import type { Mine } from './mine';
export const user = async () => { await auth.authStateReady(); return auth.currentUser; };
const st = (uid: string) => doc(db, 'users', uid, 'me', 'state');
export const getState = async (uid: string) => { const s = await getDoc(st(uid)); return s.exists() ? s.data() : null; };
export const putState = (uid: string, m: Mine) => setDoc(st(uid), { last: m.last, marks: m.marks, mist: m.mist, ma: m.ma, xa: m.xa });

export interface Report { id: string; k: 't' | 'p'; cl: string; n: number; i: number; text: string; uid: string; name: string; at: number }
export async function sendReport(r: { k: 't' | 'p'; cl: string; n: number; i: number; text: string }) {
  const u = await user();
  if (!u) throw new Error('auth');
  await addDoc(collection(db, 'reports'), { ...r, text: r.text.trim().slice(0, 500), uid: u.uid, name: String(load('fz-who')?.name || '').slice(0, 60), at: Date.now() });
}
export const listReports = async (): Promise<Report[]> =>
  (await getDocs(query(collection(db, 'reports'), orderBy('at', 'desc'), limit(200)))).docs.map(d => ({ id: d.id, ...d.data() } as Report));
export const delReport = (id: string) => deleteDoc(doc(db, 'reports', id));

export interface News { id: string; kk: string; ru: string; at: number }
export const listNews = async (n = 20): Promise<News[]> =>
  (await getDocs(query(collection(db, 'news'), orderBy('at', 'desc'), limit(n)))).docs.map(d => ({ id: d.id, ...d.data() } as News));
export const postNews = (kk: string, ru: string) => addDoc(collection(db, 'news'), { kk: kk.trim().slice(0, 1000), ru: ru.trim().slice(0, 1000), at: Date.now() });
export const delNews = (id: string) => deleteDoc(doc(db, 'news', id));
