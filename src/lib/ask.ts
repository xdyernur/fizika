// «Вопрос учителю» под темой (Firestore, грузится лениво):
//   classes/{code}/qs/{id} { n, text, uid, name, at, open, a?, aBy?, aAt? }
// Пишет ученик класса; отвечает учитель класса; читают все ученики класса и учитель (правила в firestore.rules).
import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where, limit } from 'firebase/firestore';
import { db } from './fb';
import { user } from './extra';
import { joinedClasses, myClasses, type ClassInfo } from './account';
import { load } from './store';
export interface Ask { id: string; code: string; n: number; text: string; uid: string; name: string; at: number; open: boolean; a?: string; aBy?: string; aAt?: number }
const col = (code: string) => collection(db, 'classes', code, 'qs');
const map = (code: string, d: any): Ask => ({ id: d.id, code, ...d.data() });
export const me = user;
export async function classes(): Promise<{ role: string; list: ClassInfo[] }> {
  const u = await user(); if (!u) return { role: '', list: [] };
  const role = load('fz-who')?.role || '';
  return { role, list: role === 'teacher' ? await myClasses(u.uid) : await joinedClasses(u.uid) };
}
export async function topicAsks(codes: string[], n: number): Promise<Ask[]> {
  const all = await Promise.all(codes.map(c => getDocs(query(col(c), where('n', '==', n), limit(200))).then(s => s.docs.map(d => map(c, d)))));
  return all.flat().sort((a, b) => b.at - a.at);
}
export async function openAsks(codes: string[]): Promise<Ask[]> {
  const all = await Promise.all(codes.map(c => getDocs(query(col(c), where('open', '==', true), limit(200))).then(s => s.docs.map(d => map(c, d)))));
  return all.flat().sort((a, b) => a.at - b.at);
}
export async function ask(code: string, n: number, text: string) {
  const u = await user(); if (!u) throw new Error('auth');
  await addDoc(col(code), { n, text: text.trim().slice(0, 1000), uid: u.uid, name: String(load('fz-who')?.name || '').slice(0, 60), at: Date.now(), open: true });
}
export const answer = (code: string, id: string, a: string) =>
  updateDoc(doc(db, 'classes', code, 'qs', id), { a: a.trim().slice(0, 2000), aBy: String(load('fz-who')?.name || '').slice(0, 60), aAt: Date.now(), open: false });
export const remove = (code: string, id: string) => deleteDoc(doc(db, 'classes', code, 'qs', id));
