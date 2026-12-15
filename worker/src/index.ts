// ИИ-помощник сайта «Общая физика»: Cloudflare Worker + Workers AI (бесплатный план).
// POST /chat  { lang, topic, messages: [{ role: 'user'|'assistant', content }] }
//   Authorization: Bearer <Firebase ID token>
// Ответ: { reply, left } или { error: 'auth'|'verify'|'access'|'limit'|'gap'|'busy'|'bad' }
import { DurableObject } from 'cloudflare:workers';
import { verifyIdToken } from './auth';
import { canUseAi, restGet } from './access';
import { sections, pickTheory, systemPrompt, type Lang } from './prompt';
import { topics } from '../../src/lib/topics';
import { tgRoute, tgCron, type TgVars } from './tgroute';
export { Tg } from './tg';

export interface Env extends TgVars {
  AI: Ai;
  LIMITS: DurableObjectNamespace<Limits>;
  MODEL: string;
  FALLBACK_MODEL: string;
  FIREBASE_PROJECT: string;
  ALLOWED_ORIGINS: string;
  THEORY_URL: string;
  USER_DAY: string;
  SITE_DAY: string;
  SITE_NEURONS: string;
  PRICES: string;
  GAP_SEC: string;
}

type Msg = { role: 'user' | 'assistant'; content: string };
const MAX_MSG = 1200, MAX_HISTORY = 6;

// ---------- Лимиты: один объект на весь сайт, данные в SQLite ----------
export class Limits extends DurableObject<Env> {
  sql: SqlStorage;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL, last INTEGER NOT NULL)');
  }
  // Списывает один вопрос. Возвращает остаток на сегодня или причину отказа.
  take(uid: string, userDay: number, siteDay: number, gapSec: number, siteNeurons = Infinity): { ok: true; left: number } | { ok: false; why: 'limit' | 'gap' | 'busy' } {
    const day = new Date().toISOString().slice(0, 10); // сутки по UTC, как и лимит Workers AI
    const now = Date.now();
    const get = (k: string) => {
      const r = this.sql.exec<{ day: string; n: number; last: number }>('SELECT day, n, last FROM hits WHERE k = ?', k).toArray()[0];
      return r && r.day === day ? r : { day, n: 0, last: r?.last ?? 0 };
    };
    const u = get('u:' + uid), s = get('site');
    if (u.n >= userDay) return { ok: false, why: 'limit' };
    if (now - u.last < gapSec * 1000) return { ok: false, why: 'gap' };
    if (s.n >= siteDay || this.spent(day) >= siteNeurons) return { ok: false, why: 'busy' };
    const put = (k: string, n: number) => this.sql.exec('INSERT OR REPLACE INTO hits (k, day, n, last) VALUES (?, ?, ?, ?)', k, day, n, now);
    put('u:' + uid, u.n + 1);
    put('site', s.n + 1);
    // Старые записи (прошлые дни) не нужны.
    this.sql.exec('DELETE FROM hits WHERE day < ?', day);
    return { ok: true, left: userDay - u.n - 1 };
  }
  stats() {
    const day = new Date().toISOString().slice(0, 10);
    const site = this.sql.exec<{ day: string; n: number }>("SELECT day, n FROM hits WHERE k = 'site'").toArray()[0];
    return { day, questions: site && site.day === day ? site.n : 0, neurons: this.spent(day), recent: this.recent() };
  }
  // Нейроны Workers AI, потраченные за сутки (хранятся как строка 'neurons', n = нейроны).
  spent(day = new Date().toISOString().slice(0, 10)): number {
    const r = this.sql.exec<{ day: string; n: number }>("SELECT day, n FROM hits WHERE k = 'neurons'").toArray()[0];
    return r && r.day === day ? r.n : 0;
  }
  // Последние 30 ответов: модель, токены, нейроны, время (без текста и без пользователей).
  note(model: string, usage: any, neurons: number, ms: number) {
    this.sql.exec('CREATE TABLE IF NOT EXISTS usage_log (at INTEGER, model TEXT, inp INTEGER, out INTEGER, neurons REAL, ms INTEGER)');
    this.sql.exec('INSERT INTO usage_log VALUES (?, ?, ?, ?, ?, ?)', Date.now(), model.split('/').pop()!,
      Number(usage?.prompt_tokens ?? usage?.input_tokens ?? -1), Number(usage?.completion_tokens ?? usage?.output_tokens ?? -1), Math.round(neurons * 10) / 10, ms);
    this.sql.exec('DELETE FROM usage_log WHERE at NOT IN (SELECT at FROM usage_log ORDER BY at DESC LIMIT 30)');
  }
  recent() {
    this.sql.exec('CREATE TABLE IF NOT EXISTS usage_log (at INTEGER, model TEXT, inp INTEGER, out INTEGER, neurons REAL, ms INTEGER)');
    return this.sql.exec('SELECT * FROM usage_log ORDER BY at DESC').toArray().map((r: any) => ({ ...r, at: new Date(r.at).toISOString().slice(11, 19) }));
  }
  addNeurons(x: number) {
    const day = new Date().toISOString().slice(0, 10);
    this.sql.exec("INSERT OR REPLACE INTO hits (k, day, n, last) VALUES ('neurons', ?, ?, ?)", day, this.spent(day) + Math.ceil(x), Date.now());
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

// Нейроны за ответ по usage модели. Если usage нет — грубая оценка 80 нейронов.
function neurons(env: Env, model: string, usage: any): number {
  const row = env.PRICES.split(',').map(x => x.split('=')).find(([m]) => m === model);
  const [pin, pout] = (row?.[1] || '30000/80000').split('/').map(Number);
  const i = Number(usage?.prompt_tokens ?? usage?.input_tokens), o = Number(usage?.completion_tokens ?? usage?.output_tokens);
  if (!Number.isFinite(i) || !Number.isFinite(o)) return 80;
  return (i * pin + o * pout) / 1e6;
}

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
    // Сколько вопросов и нейронов потрачено сегодня (без личных данных).
    if (url.pathname === '/stats' && req.method === 'GET') {
      const st = await env.LIMITS.get(env.LIMITS.idFromName('global')).stats();
      return out({ ...st, budget: Number(env.SITE_NEURONS) || 9500 });
    }
    // Telegram: вебхук бота (без Origin) и запросы сайта (с Origin).
    if (url.pathname.startsWith('/tg/') && req.method === 'POST') {
      if (url.pathname !== '/tg/hook' && H['Access-Control-Allow-Origin'] === 'null') return out({ error: 'bad' }, 403);
      return tgRoute(req, env, url.pathname, out);
    }
    if (url.pathname !== '/chat' || req.method !== 'POST') return out({ error: 'bad' }, 404);
    if (H['Access-Control-Allow-Origin'] === 'null') return out({ error: 'bad' }, 403);

    // 1) Кто спрашивает
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const user = token ? await verifyIdToken(token, env.FIREBASE_PROJECT).catch(() => null) : null;
    if (!user) return out({ error: 'auth' }, 401);
    if (!user.verified) return out({ error: 'verify' }, 403);
    // Заблокированные, без профиля, ученики без доступа и неодобренные учителя — не тратят общий лимит.
    if (!(await canUseAi(user.uid, restGet(env.FIREBASE_PROJECT, token)).catch(() => false))) return out({ error: 'access' }, 403);

    // 2) Что спрашивает
    let body: any;
    try { body = await req.json(); } catch { return out({ error: 'bad' }, 400); }
    const lang: Lang = body?.lang === 'ru' || body?.lang === 'en' ? body.lang : 'kk';
    const n = Number(body?.topic);
    // topic 0 — общие вопросы по физике (страницы без темы).
    const tp = n === 0 ? { n: 0, kk: 'Жалпы физика (жалпы сұрақтар)', ru: 'Общая физика (общие вопросы)', en: 'General physics (general questions)' } : topics.find(t => t.n === n);
    const raw: Msg[] = Array.isArray(body?.messages) ? body.messages : [];
    const msgs = raw
      .filter(m => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .slice(-MAX_HISTORY)
      .map(m => ({ role: m.role, content: m.content.slice(0, MAX_MSG) }));
    if (!tp || !msgs.length || msgs[msgs.length - 1].role !== 'user') return out({ error: 'bad' }, 400);

    // 3) Лимиты
    const lim = env.LIMITS.get(env.LIMITS.idFromName('global'));
    const t = await lim.take(user.uid, Number(env.USER_DAY) || 30, Number(env.SITE_DAY) || 1000, Number(env.GAP_SEC) || 4, Number(env.SITE_NEURONS) || 9500);
    if (!t.ok) return out({ error: t.why }, 429);

    // 4) Вопрос к ИИ
    const q = msgs.filter(m => m.role === 'user').slice(-2).map(m => m.content).join('\n');
    const th = n === 0
      ? 'Темы курса:\n' + topics.map(t => `${t.n}. ${t[lang]}`).join('\n')
      : pickTheory(await theory(env, lang, n), q);
    const messages = [{ role: 'system', content: systemPrompt(lang, tp[lang], th) }, ...msgs];
    for (const model of [env.MODEL, env.FALLBACK_MODEL].filter(Boolean)) {
      try {
        const t0 = Date.now();
        // Gemma 4 по умолчанию «думает» перед ответом: это долго и дорого. Для помощника выключаем.
        const extra = model.includes('gemma-4') ? { chat_template_kwargs: { enable_thinking: false } } : {};
        const res = await env.AI.run(model as any, { messages, max_tokens: 1200, temperature: 0.3, ...extra } as any);
        const used = neurons(env, model, (res as any)?.usage);
        await lim.addNeurons(used);
        await lim.note(model, (res as any)?.usage, used, Date.now() - t0);
        console.log('ai ok', model, JSON.stringify((res as any)?.usage ?? null), 'neurons', used.toFixed(1));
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
  // Каждые 15 минут: напоминания тем, у кого наступило выбранное время (по Алматы).
  async scheduled(_c: ScheduledController, env: Env, ctx: ExecutionContext) { ctx.waitUntil(tgCron(env)); },
} satisfies ExportedHandler<Env>;
