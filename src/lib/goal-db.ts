// Firestore для цели недели, значков и недельных снимков (грузится лениво): users/{uid}/me/goal { min, at, b, h } — см. lib/streak.ts.
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './fb';
import type { Goal } from './streak';
export const user = async () => { await auth.authStateReady(); return auth.currentUser; };
const ref = (uid: string) => doc(db, 'users', uid, 'me', 'goal');
export const getGoal = async (uid: string) => { const s = await getDoc(ref(uid)); return s.exists() ? (s.data() as Goal) : null; };
export const putGoal = (uid: string, g: Goal) => setDoc(ref(uid), { min: g.min, tq: g.tq, pq: g.pq, at: g.at, b: g.b, h: g.h, w: g.w });
