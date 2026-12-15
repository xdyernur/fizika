// Отправка результата теста в аккаунт. Firebase грузится только если пользователь входил на сайт.
import { authEnabled } from './firebase-config';
import { load } from './store';

export async function syncResult(storeKey: string, score: number, total: number, wrong?: number[]): Promise<boolean> {
  const m = /^result-(kk|ru|en)-(\d+)$/.exec(storeKey);
  const who = load('fz-who');
  if (!authEnabled || !m || !who || who.role !== 'student') return false;
  try {
    const a = await import('./account');
    const u = await a.waitUser();
    if (!u) return false;
    await a.recordResult(u.uid, Number(m[2]), m[1], score, total, Date.now(), wrong);
    return true;
  } catch { return false; }
}
