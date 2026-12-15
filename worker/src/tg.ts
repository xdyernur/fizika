// Напоминания в Telegram (бот @learningphysics_bot). Всё бесплатно: Worker + Durable Object + Cron Trigger.
//
// Приватность (на сайте учатся школьники):
// - привязка только по желанию: ученик сам нажимает «Подключить» на сайте и «Start» в боте;
// - храним только uid аккаунта сайта, номер чата Telegram, язык и час напоминания;
//   имя, телефон, ник и оценки не храним и боту не передаём;
// - отключить: кнопкой на сайте или командой /stop в боте (запись удаляется сразу).
//
// Ключ бота — секрет TG_TOKEN в настройках Worker (в репозитории его нет).
import { DurableObject } from 'cloudflare:workers';

export interface TgEnv { TG_TOKEN?: string; TG_BOT: string; TG_HOOK_URL: string; SITE_URL: string }

import { T, almatyDay, almatyMin, almatyWeekday, DEF_MIN, ALL_DAYS, parseCmd, rnd, sha, hookSecret, type L } from './tgcore';
export { okTime, sha, hookSecret } from './tgcore';

const CODE_TTL = 10 * 60_000;
const BATCH = 25; // сообщений за один запуск (лимит бесплатного плана — 50 внешних запросов)

// ---------- Хранилище: один объект на весь сайт (SQLite) ----------
export class Tg extends DurableObject<TgEnv> {
  sql: SqlStorage;
  constructor(ctx: DurableObjectState, env: TgEnv) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS links (uid TEXT PRIMARY KEY, chat INTEGER NOT NULL, lang TEXT NOT NULL, hour INTEGER NOT NULL, seen TEXT NOT NULL DEFAULT '', sent TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)`);
    // v2: своё время (минуты от полуночи по Алматы, шаг 15) и дни недели (биты: 1 = пн … 64 = вс; 0 = выкл).
    const cols = this.sql.exec<{ name: string }>('PRAGMA table_info(links)').toArray().map(c => c.name);
    if (!cols.includes('min')) {
      this.sql.exec('ALTER TABLE links ADD COLUMN min INTEGER NOT NULL DEFAULT -1');
      this.sql.exec('ALTER TABLE links ADD COLUMN days INTEGER NOT NULL DEFAULT 127');
      this.sql.exec('UPDATE links SET min = CASE WHEN hour > 0 THEN hour * 60 ELSE 1140 END, days = CASE WHEN hour > 0 THEN 127 ELSE 0 END WHERE min = -1');
    }
    this.sql.exec('CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, uid TEXT NOT NULL, lang TEXT NOT NULL, until INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS queue (id INTEGER PRIMARY KEY AUTOINCREMENT, chat INTEGER NOT NULL, text TEXT NOT NULL, url TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }
  private one<R extends Record<string, SqlStorageValue>>(q: string, ...a: any[]) { return this.sql.exec<R>(q, ...a).toArray()[0]; }

  // Одноразовый код для ссылки t.me/<бот>?start=<код>. Старые коды этого ученика удаляем.
  newCode(uid: string, lang: L): string {
    const now = Date.now();
    this.sql.exec('DELETE FROM codes WHERE uid = ? OR until < ?', uid, now);
    const code = rnd(16);
    this.sql.exec('INSERT INTO codes VALUES (?, ?, ?, ?)', code, uid, lang, now + CODE_TTL);
    return code;
  }
  status(uid: string) {
    const r = this.one<{ min: number; days: number; lang: string }>('SELECT min, days, lang FROM links WHERE uid = ?', uid);
    return r ? { linked: true, min: r.min, days: r.days, lang: r.lang } : { linked: false, min: DEF_MIN, days: ALL_DAYS, lang: '' };
  }
  setPrefs(uid: string, min: number, days: number, lang?: L) {
    // Время поменяли — сегодняшнее напоминание снова возможно (если новый час ещё впереди).
    this.sql.exec("UPDATE links SET min = ?, days = ?, sent = '', lang = COALESCE(?, lang) WHERE uid = ?", min, days, lang ?? null, uid);
    return this.status(uid);
  }
  unlink(uid: string) { this.sql.exec('DELETE FROM links WHERE uid = ?', uid); }
  // Ученик занимался сегодня (сайт сообщает после ~5 минут учёбы) — напоминание сегодня не нужно.
  seen(uid: string) { this.sql.exec('UPDATE links SET seen = ? WHERE uid = ?', almatyDay(), uid); }

  // Входящее сообщение боту.
  async incoming(chat: number, text: unknown, hint: string) {
    const c = parseCmd(text);
    const lg: L = hint.startsWith('ru') ? 'ru' : 'kk';
    if (c.k === 'start') {
      const r = this.one<{ uid: string; lang: string; until: number }>('SELECT uid, lang, until FROM codes WHERE code = ?', c.code);
      this.sql.exec('DELETE FROM codes WHERE code = ?', c.code);
      if (!r || r.until < Date.now()) return this.say(chat, T[lg].badCode);
      const lang = (r.lang === 'ru' ? 'ru' : 'kk') as L;
      const old = this.one<{ min: number; days: number }>('SELECT min, days FROM links WHERE uid = ?', r.uid);
      this.sql.exec('INSERT OR REPLACE INTO links (uid, chat, lang, hour, min, days, seen, sent, at) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?)',
        r.uid, chat, lang, old?.min ?? DEF_MIN, old?.days ?? ALL_DAYS, '', '', Date.now());
      return this.say(chat, T[lang].linked);
    }
    const mine = this.one<{ lang: string }>('SELECT lang FROM links WHERE chat = ?', chat);
    const lang = (mine?.lang as L) || lg;
    if (c.k === 'stop') { this.sql.exec('DELETE FROM links WHERE chat = ?', chat); return this.say(chat, T[lang].stopped); }
    return this.say(chat, T[lang].help);
  }

  // Ставит напоминания тем, у кого наступило выбранное время в выбранный день и кто сегодня ещё не занимался.
  // Cron срабатывает каждые 15 минут; берём всех, чьё время попало в последние 15 минут.
  remindNow(now = Date.now()) {
    const day = almatyDay(now), m = almatyMin(now), bit = 1 << almatyWeekday(now);
    this.sql.exec("DELETE FROM kv WHERE k LIKE 'a:%' AND v < ?", almatyDay(now - 60 * 86400_000));
    const rows = this.sql.exec<{ uid: string; chat: number; lang: string }>(
      'SELECT uid, chat, lang FROM links WHERE min <= ? AND min > ? AND (days & ?) != 0 AND seen != ? AND sent != ?', m, m - 15, bit, day, day).toArray();
    for (const r of rows) {
      this.sql.exec('UPDATE links SET sent = ? WHERE uid = ?', day, r.uid);
      this.enqueue(r.chat, T[r.lang === 'ru' ? 'ru' : 'kk'].remind, this.env.SITE_URL + (r.lang === 'ru' ? 'ru/' : 'kk/'));
    }
    return rows.length;
  }
  // Объявление админа всем подключённым (каждому на его языке; если текста на его языке нет — другой).
  news(kk: string, ru: string) {
    const rows = this.sql.exec<{ chat: number; lang: string }>('SELECT DISTINCT chat, lang FROM links').toArray();
    const seen = new Set<number>();
    for (const r of rows) {
      if (seen.has(r.chat)) continue; seen.add(r.chat);
      const ruL = r.lang === 'ru';
      const body = (ruL ? ru || kk : kk || ru).slice(0, 1000);
      this.enqueue(r.chat, `${T[ruL ? 'ru' : 'kk'].news}\n\n${body}`, this.env.SITE_URL + (ruL ? 'ru/' : 'kk/'));
    }
    return seen.size;
  }
  // «Учитель ответил на ваш вопрос». Один раз на вопрос.
  answered(uid: string, qid: string, n: number) {
    const r = this.one<{ chat: number; lang: string }>('SELECT chat, lang FROM links WHERE uid = ?', uid);
    if (!r) return false;
    if (this.one('SELECT v FROM kv WHERE k = ?', 'a:' + qid)) return false;
    this.sql.exec('INSERT INTO kv VALUES (?, ?)', 'a:' + qid, almatyDay());
    const lang: L = r.lang === 'ru' ? 'ru' : 'kk';
    this.enqueue(r.chat, T[lang].answer.replace('{n}', String(n)), `${this.env.SITE_URL}${lang}/${n}/`);
    return true;
  }
  count() { return Number(this.one<{ n: number }>('SELECT COUNT(*) AS n FROM links')?.n ?? 0); }

  private say(chat: number, text: string) { this.enqueue(chat, text); }
  private enqueue(chat: number, text: string, url?: string) {
    this.sql.exec('INSERT INTO queue (chat, text, url) VALUES (?, ?, ?)', chat, text, url ?? null);
    this.ctx.storage.setAlarm(Date.now() + 200);
  }

  // Отправка очереди порциями (каждый запуск будильника — отдельный лимит запросов).
  async alarm() {
    const token = this.env.TG_TOKEN;
    if (!token) return;
    const rows = this.sql.exec<{ id: number; chat: number; text: string; url: string | null }>('SELECT id, chat, text, url FROM queue ORDER BY id LIMIT ?', BATCH).toArray();
    for (const r of rows) {
      const lang = this.one<{ lang: string }>('SELECT lang FROM links WHERE chat = ?', r.chat)?.lang === 'ru' ? 'ru' : 'kk';
      const body: any = { chat_id: r.chat, text: r.text, link_preview_options: { is_disabled: true } };
      if (r.url) body.reply_markup = { inline_keyboard: [[{ text: T[lang].open, url: r.url }]] };
      let res: Response | null = null;
      try { res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch {}
      if (res?.status === 429) { // Telegram просит подождать
        const wait = Number(((await res.json().catch(() => ({}))) as any)?.parameters?.retry_after) || 5;
        this.ctx.storage.setAlarm(Date.now() + wait * 1000);
        return;
      }
      // Ученик заблокировал бота или удалил чат — отвязываем, больше не пишем.
      if (res?.status === 403) this.sql.exec('DELETE FROM links WHERE chat = ?', r.chat);
      this.sql.exec('DELETE FROM queue WHERE id = ?', r.id);
    }
    if (this.one('SELECT id FROM queue LIMIT 1')) this.ctx.storage.setAlarm(Date.now() + 1100);
  }

  // Вебхук бота: ставим сами, если ключ появился или поменялся (пользователю ничего настраивать не нужно).
  async ensureHook(): Promise<string> {
    const token = this.env.TG_TOKEN;
    if (!token) return 'no-token';
    const want = (await sha('v1:' + token + this.env.TG_HOOK_URL)).slice(0, 16);
    if (this.one<{ v: string }>("SELECT v FROM kv WHERE k = 'hook'")?.v === want) return 'ok';
    const r = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: this.env.TG_HOOK_URL, secret_token: await hookSecret(token), allowed_updates: ['message'], drop_pending_updates: true }),
    }).catch(() => null);
    if (!r?.ok) return 'hook-fail ' + (r?.status ?? 'net');
    this.sql.exec("INSERT OR REPLACE INTO kv VALUES ('hook', ?)", want);
    return 'ok';
  }
}
