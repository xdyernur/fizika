// Firestore для карточек формул (грузится лениво): users/{uid}/me/cards { c: { id: карточка }, at } — см. lib/cards.ts.
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './fb';
import type { Deck } from './cards';
export const user = async () => { await auth.authStateReady(); return auth.currentUser; };
const ref = (uid: string) => doc(db, 'users', uid, 'me', 'cards');
export const getCards = async (uid: string) => { const s = await getDoc(ref(uid)); return s.exists() ? s.data().c : null; };
export const putCards = (uid: string, c: Deck) => setDoc(ref(uid), { c, at: Date.now() });
