// ИИ-помощник сайта «Физика 11»: Cloudflare Worker + Workers AI (бесплатный план).
// POST /chat  { lang, topic, messages: [{ role: 'user'|'assistant', content }] }
//   Authorization: Bearer <Firebase ID token>
// Ответ: { reply, left } или { error: 'auth'|'verify'|'limit'|'gap'|'busy'|'bad' }
import { DurableObject } from 'cloudflare:workers';
import { verifyIdToken } from './auth';
import { sections, pickTheory, systemPrompt, type Lang } from './prompt';
import { topics } from '../../src/lib/topics';

export interface Env {
  AI: Ai;
  LIMITS: DurableObjectNamespace<Limits>;
  MODEL: string;
  FALLBACK_MODEL: string;
  FIREBASE_PROJECT: string;
  ALLOWED_ORIGINS: string;
  THEORY_URL: string;
  USER_DAY: string;
  SITE_DAY: string;
  GAP_SEC: string;
}

type Msg = { role: 'user' | 'assistant'; content: string };
const MAX_MSG = 1200, MAX_HISTORY = 8;

// ---------- Лимиты: один объект на весь сайт, данные в SQLite ----------
export class Limits extends DurableObject<Env> {
  sql: SqlStorage;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL, last INTEGER NOT NULL)');
  }
  // Списывает один вопрос. Возвращает остаток на сегодня или причину отказа.
  take(uid: string, userDay: number, siteDay: number, gapSec: number): { ok: true; left: number } | { ok: false; why: 'limit' | 'gap' | 'busy' } {
    const day = new Date().toISOString().slice(0, 10); // сутки по UTC, как и лимит Workers AI
    const now = Date.now();
    const get = (k: string) => {
      const r = this.sql.exec<{ day: string; n: number; last: number }>('SELECT day, n, last FROM hits WHERE k = ?', k).toArray()[0];
      return r && r.day === day ? r : { day, n: 0, last: r?.last ?? 0 };
    };
    const u = get('u:' + uid), s = get('site');
    if (u.n >= userDay) return { ok: false, why: 'limit' };
    if (now - u.last < gapSec * 1000) return { ok: false, why: 'gap' };
    if (s.n >= siteDay) return { ok: false, why: 'busy' };
    const put = (k: string, n: number) => this.sql.exec('INSERT OR REPLACE INTO hits (k, day, n, last) VALUES (?, ?, ?, ?)', k, day, n, now);
    put('u:' + uid, u.n + 1);
    put('site', s.n + 1);
    // Старые записи (прошлые дни) не нужны.
    this.sql.exec('DELETE FROM hits WHERE day < ?', day);
    return { ok: true, left: userDay - u.n - 1 };
  }
  // Вернуть вопрос, если ИИ не ответил (ошибка не по вине ученика).
  refund(uid: string) {
    for (const k of ['u:' + uid, 'site']) this.sql.exec('UPDATE hits SET n = MAX(n - 1, 0) WHERE k = ?', k);
  }
}

// ---------- Теория темы (из репозитория сайта, с кэшем) ----------
const theoryMem = new Map<string, { secs: ReturnType<typeof sections>; until: number }>();
async function theory(env: Env, lang: Lang, n: number) {
  const key = `${String(n).padStart(2, '0')}-${lang}`;
  const m = theoryMem.get(key);
  if (m && Date.now() < m.until) return m.secs;
  const r = await fetch(env.THEORY_URL + key + '.md', { cf: { cacheTtl: 3600, cacheEverything: true } });
  const secs = r.ok ? sections(await r.text()) : [];
  theoryMem.set(key, { secs, until: Date.now() + 3600_000 });
  return secs;
}

// ---------- Ответ модели (поддерживает оба формата ответа Workers AI) ----------
function textOf(out: any): string {
  if (typeof out === 'string') return out;
  if (typeof out?.response === 'string') return out.response;
  const c = out?.choices?.[0]?.message?.content;
  if (typeof c === 'string') return c;
  if (typeof out?.output_text === 'string') return out.output_text;
  const parts = out?.output?.flatMap?.((o: any) => o?.content ?? []) ?? [];
  return parts.map((p: any) => p?.text ?? '').join('');
}
// Убираем «размышления» моделей, если они попали в текст.
const tidy = (s: string) => s.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => `$${t.trim()}$`).trim();

function cors(env: Env, origin: string | null): Record<string, string> {
  const ok = origin && env.ALLOWED_ORIGINS.split(',').map(s => s.trim()).includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin! : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin');
    const H = cors(env, origin);
    const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...H, 'Content-Type': 'application/json; charset=utf-8' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
    if (url.pathname === '/' && req.method === 'GET') return out({ ok: true, service: 'fizika-ai' });
    if (url.pathname !== '/chat' || req.method !== 'POST') return out({ error: 'bad' }, 404);
    if (H['Access-Control-Allow-Origin'] === 'null') return out({ error: 'bad' }, 403);

    // 1) Кто спрашивает
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const user = token ? await verifyIdToken(token, env.FIREBASE_PROJECT).catch(() => null) : null;
    if (!user) return out({ error: 'auth' }, 401);
    if (!user.verified) return out({ error: 'verify' }, 403);

    // 2) Что спрашивает
    let body: any;
    try { body = await req.json(); } catch { return out({ error: 'bad' }, 400); }
    const lang: Lang = body?.lang === 'ru' ? 'ru' : 'kk';
    const n = Number(body?.topic);
    // topic 0 — общие вопросы по физике (страницы без темы).
    const tp = n === 0 ? { n: 0, kk: 'Физика 11 сыныбы (жалпы сұрақтар)', ru: 'Физика 11 класса (общие вопросы)' } : topics.find(t => t.n === n);
    const raw: Msg[] = Array.isArray(body?.messages) ? body.messages : [];
    const msgs = raw
      .filter(m => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .slice(-MAX_HISTORY)
      .map(m => ({ role: m.role, content: m.content.slice(0, MAX_MSG) }));
    if (!tp || !msgs.length || msgs[msgs.length - 1].role !== 'user') return out({ error: 'bad' }, 400);

    // 3) Лимиты
    const lim = env.LIMITS.get(env.LIMITS.idFromName('global'));
    const t = await lim.take(user.uid, Number(env.USER_DAY) || 30, Number(env.SITE_DAY) || 300, Number(env.GAP_SEC) || 4);
    if (!t.ok) return out({ error: t.why }, 429);

    // 4) Вопрос к ИИ
    const q = msgs.filter(m => m.role === 'user').slice(-2).map(m => m.content).join('\n');
    const th = n === 0
      ? 'Темы курса:\n' + topics.map(t => `${t.n}. ${t[lang]}`).join('\n')
      : pickTheory(await theory(env, lang, n), q);
    const messages = [{ role: 'system', content: systemPrompt(lang, tp[lang], th) }, ...msgs];
    for (const model of [env.MODEL, env.FALLBACK_MODEL].filter(Boolean)) {
      try {
        const res = await env.AI.run(model as any, { messages, max_tokens: 2000, temperature: 0.3 } as any);
        const reply = tidy(textOf(res));
        if (reply) return out({ reply, left: t.left });
        console.log('ai empty', model, JSON.stringify(res).slice(0, 800));
      } catch (e) {
        console.log('ai error', model, String(e));
      }
    }
    await lim.refund(user.uid);
    return out({ error: 'busy' }, 503);
  },
} satisfies ExportedHandler<Env>;
