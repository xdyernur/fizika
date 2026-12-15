// Напоминания в Telegram (бот @learningphysics_bot): запросы к Worker (папка worker/, файлы tg*.ts).
// Бот хранит только номер чата, язык и час напоминания. Подключение — только по желанию ученика.
import { AI_URL } from './ai-config';
import { load, save } from './store';

export const TG_BOT = 'learningphysics_bot';
async function call(path: string, body: unknown): Promise<any> {
  const { auth } = await import('./fb');
  await auth.authStateReady();
  const u = auth.currentUser;
  if (!u) throw Object.assign(new Error('auth'), { code: 'auth' });
  const r = await fetch(AI_URL + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (await u.getIdToken()) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j?.error || 'net'), { code: j?.error || 'net' });
  return j;
}
// min — минуты от полуночи (Алматы, шаг 15); days — биты дней недели: 1 = пн … 64 = вс, 0 = выкл.
export interface TgStatus { linked: boolean; min: number; days: number; lang: string }
export const tgStatus = (): Promise<TgStatus> => call('/tg/me', { act: 'status' });
export const tgLink = (lang: string): Promise<{ url: string }> => call('/tg/me', { act: 'link', lang });
export const tgSet = (min: number, days: number, lang: string): Promise<TgStatus> => call('/tg/me', { act: 'set', min, days, lang });
export const tgUnlink = () => call('/tg/me', { act: 'unlink' });
export const tgNews = (kk: string, ru: string): Promise<{ sent: number }> => call('/tg/news', { kk, ru });
export const tgAnswered = (code: string, id: string) => call('/tg/answered', { code, id }).catch(() => {});
// «Сегодня занимался» — раз в день с устройства, после 5 минут учёбы. Тогда вечернее напоминание не придёт.
export function tgSeen(day: string) {
  if (load('fz-tgs') === day) return;
  save('fz-tgs', day);
  call('/tg/me', { act: 'seen' }).catch(() => {});
}
