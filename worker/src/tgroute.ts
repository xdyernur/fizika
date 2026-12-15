// Маршруты Telegram в Worker. Сайт шлёт запросы с токеном входа Firebase; бот — вебхук с секретным заголовком.
//   POST /tg/hook                       — сообщения боту (только от Telegram, проверяем X-Telegram-Bot-Api-Secret-Token)
//   POST /tg/me   { act: 'status' | 'link' | 'set' | 'unlink' | 'seen', min?, days?, lang? }
//   POST /tg/news { kk, ru }            — только админ: разослать объявление
//   POST /tg/answered { code, id }      — только учитель этого класса: «учитель ответил на ваш вопрос»
import { verifyIdToken } from './auth';
import { canUseAi, restGet } from './access';
import { hookSecret, okTime, sha } from './tgcore';
import type { Tg, TgEnv } from './tg';
import { adminHashes } from '../../src/lib/admin';

export interface TgVars extends TgEnv { TG: DurableObjectNamespace<Tg>; FIREBASE_PROJECT: string }
type Out = (body: unknown, status?: number) => Response;
const stub = (env: TgVars) => env.TG.get(env.TG.idFromName('global'));

export async function tgCron(env: TgVars) {
  if (!env.TG_TOKEN) return;
  const s = stub(env);
  await s.ensureHook().catch(e => console.log('tg hook', String(e)));
  console.log('tg remind', await s.remindNow());
}

export async function tgRoute(req: Request, env: TgVars, path: string, out: Out): Promise<Response> {
  if (path === '/tg/hook') {
    if (!env.TG_TOKEN || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== (await hookSecret(env.TG_TOKEN))) return new Response('no', { status: 403 });
    const u: any = await req.json().catch(() => null);
    const m = u?.message;
    // Только личные чаты; группы и каналы игнорируем.
    if (m?.chat?.type === 'private' && Number.isSafeInteger(m.chat.id)) await stub(env).incoming(m.chat.id, m.text, String(m.from?.language_code || ''));
    return new Response('ok');
  }
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const user = token ? await verifyIdToken(token, env.FIREBASE_PROJECT).catch(() => null) : null;
  if (!user) return out({ error: 'auth' }, 401);
  if (!user.verified) return out({ error: 'verify' }, 403);
  let b: any;
  try { b = await req.json(); } catch { return out({ error: 'bad' }, 400); }
  if (!env.TG_TOKEN) return out({ error: 'off' }, 503);
  const s = stub(env);

  if (path === '/tg/me') {
    const lang = b?.lang === 'ru' || b?.lang === 'kk' || b?.lang === 'en' ? b.lang : undefined;
    switch (b?.act) {
      case 'status': return out(await s.status(user.uid));
      case 'seen': await s.seen(user.uid); return out({ ok: true });
      case 'unlink': await s.unlink(user.uid); return out({ ok: true });
      case 'set':
        if (!okTime(b.min, b.days)) return out({ error: 'bad' }, 400);
        return out(await s.setPrefs(user.uid, b.min, b.days, lang));
      case 'link': {
        // Подключать могут те, у кого есть доступ к сайту (как и к Aqyl AI).
        if (!(await canUseAi(user.uid, restGet(env.FIREBASE_PROJECT, token)).catch(() => false))) return out({ error: 'access' }, 403);
        const h = await s.ensureHook();
        if (h !== 'ok') console.log('tg hook', h);
        const code = await s.newCode(user.uid, lang || 'kk');
        return out({ url: `https://t.me/${env.TG_BOT}?start=${code}` });
      }
    }
    return out({ error: 'bad' }, 400);
  }

  if (path === '/tg/news') {
    if (!user.email || !adminHashes.includes(await sha(user.email.trim().toLowerCase()))) return out({ error: 'access' }, 403);
    const kk = typeof b?.kk === 'string' ? b.kk.trim() : '', ru = typeof b?.ru === 'string' ? b.ru.trim() : '';
    if (!kk && !ru) return out({ error: 'bad' }, 400);
    return out({ sent: await s.news(kk, ru) });
  }

  if (path === '/tg/answered') {
    const code = String(b?.code || ''), id = String(b?.id || '');
    if (!/^[A-Z2-9]{6}$/.test(code) || !/^[A-Za-z0-9]{1,40}$/.test(id)) return out({ error: 'bad' }, 400);
    // Проверяем по Firestore токеном самого учителя: он учитель этого класса, и на вопрос есть ответ.
    const get = restGet(env.FIREBASE_PROJECT, token);
    const c = await get(`classes/${code}`);
    if (c.status !== 200 || c.data?.fields?.teacherId?.stringValue !== user.uid) return out({ error: 'access' }, 403);
    const q = await get(`classes/${code}/qs/${id}`);
    const f = q.data?.fields;
    const uid = f?.uid?.stringValue, n = Number(f?.n?.integerValue);
    if (q.status !== 200 || !uid || !f?.a?.stringValue || !(n >= 1 && n <= 30)) return out({ error: 'bad' }, 400);
    return out({ sent: await s.answered(uid, id, n) });
  }
  return out({ error: 'bad' }, 404);
}
