// Хранилище бота (Durable Object Tg) на настоящем SQLite (node:sqlite) с поддельным Telegram.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Tg } from '../src/tg.ts';

function make() {
  const db = new DatabaseSync(':memory:');
  const sql = { exec: (q: string, ...a: any[]) => {
    const st = db.prepare(q);
    const rows = /^\s*(SELECT|WITH|PRAGMA)/i.test(q) ? st.all(...a) : (st.run(...a), []);
    return { toArray: () => rows };
  } };
  let alarm = 0;
  const ctx: any = { storage: { sql, setAlarm: (t: number) => { alarm = t; } } };
  const env = { TG_TOKEN: '1:TEST', TG_BOT: 'learningphysics_bot', TG_HOOK_URL: 'https://w/tg/hook', SITE_URL: 'https://s/fizika/' };
  const tg = new Tg(ctx, env as any);
  const sent: any[] = [];
  globalThis.fetch = (async (u: string, o: any) => { sent.push({ u: String(u), b: JSON.parse(o.body) }); return new Response('{}', { status: 200 }); }) as any;
  return { tg, sent, alarm: () => alarm, db };
}

test('link by one-time code, status, prefs, reminder only if not studied, stop', async () => {
  const { tg, sent } = make();
  const code = tg.newCode('u1', 'ru');
  assert.deepEqual(tg.status('u1'), { linked: false, min: 1140, days: 127, lang: '' });
  await tg.incoming(111, '/start ' + code, 'ru');
  assert.deepEqual(tg.status('u1'), { linked: true, min: 1140, days: 127, lang: 'ru' });
  // второй раз тот же код не работает
  await tg.incoming(222, '/start ' + code, 'kk');
  assert.equal(tg.count(), 1);
  await tg.alarm();
  assert.equal(sent.length, 2);
  assert.match(sent[0].b.text, /Готово/); assert.equal(sent[0].b.chat_id, 111);
  assert.match(sent[1].b.text, /ескірген/); assert.equal(sent[1].b.chat_id, 222);
  assert.ok(!JSON.stringify(sent).includes('u1'), 'uid не уходит в Telegram');

  // только по вторникам и пятницам в 20:30
  tg.setPrefs('u1', 20 * 60 + 30, (1 << 1) | (1 << 4));
  const at20 = Date.UTC(2026, 11, 15, 15, 30, 4); // вторник 20:30 Алматы (cron)
  assert.equal(tg.remindNow(Date.UTC(2026, 11, 15, 15, 15, 2)), 0); // 20:15 — ещё рано
  assert.equal(tg.remindNow(at20), 1);
  assert.equal(tg.remindNow(at20 + 15 * 60_000), 0); // второй раз за день не шлём
  assert.equal(tg.remindNow(Date.UTC(2026, 11, 16, 15, 30)), 0); // среда — не его день
  assert.equal(tg.remindNow(Date.UTC(2026, 11, 18, 15, 30)), 1); // пятница
  sent.length = 0; await tg.alarm();
  assert.match(sent[0].b.text, /не занимались/);
  assert.equal(sent[0].b.reply_markup.inline_keyboard[0][0].url, 'https://s/fizika/ru/');
  // занимался сегодня — не напоминаем
  tg.setPrefs('u1', 20 * 60 + 30, 127);
  const next = at20 + 7 * 86400_000;
  const realNow = Date.now; Date.now = () => next; tg.seen('u1'); Date.now = realNow;
  assert.equal(tg.remindNow(next), 0);
  // дни = 0 — выключено
  tg.setPrefs('u1', 20 * 60 + 30, 0);
  assert.equal(tg.remindNow(next + 86400_000), 0);

  await tg.incoming(111, '/stop', 'ru');
  assert.equal(tg.count(), 0);
});

test('news goes once per chat in its language; answered notifies once; 403 unlinks', async () => {
  const { tg, sent } = make();
  for (const [uid, chat, lang] of [['a', 1, 'kk'], ['b', 2, 'ru'], ['c', 3, 'ru']] as const) await tg.incoming(chat, '/start ' + tg.newCode(uid, lang), lang);
  await tg.alarm(); sent.length = 0;
  assert.equal(tg.news('Сәлем', ''), 3);
  await tg.alarm();
  assert.equal(sent.length, 3);
  assert.ok(sent.every(s => s.b.text.includes('Сәлем')));
  assert.match(sent.find(s => s.b.chat_id === 2).b.text, /Объявление/);
  sent.length = 0;
  assert.equal(tg.answered('b', 'q1', 7), true);
  assert.equal(tg.answered('b', 'q1', 7), false);
  assert.equal(tg.answered('zzz', 'q2', 7), false);
  // бот заблокирован учеником
  globalThis.fetch = (async () => new Response('{}', { status: 403 })) as any;
  await tg.alarm();
  assert.equal(tg.status('b').linked, false);
});

test('old rows (hour column only) are migrated to min/days', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec("CREATE TABLE links (uid TEXT PRIMARY KEY, chat INTEGER NOT NULL, lang TEXT NOT NULL, hour INTEGER NOT NULL, seen TEXT NOT NULL DEFAULT '', sent TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)");
  db.exec("INSERT INTO links VALUES ('a', 1, 'kk', 20, '', '', 1), ('b', 2, 'ru', 0, '', '', 1)");
  const sql = { exec: (q: string, ...a: any[]) => { const st = db.prepare(q); const rows = /^\s*(SELECT|WITH|PRAGMA)/i.test(q) ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
  const tg = new Tg({ storage: { sql, setAlarm() {} } } as any, {} as any);
  assert.deepEqual(tg.status('a'), { linked: true, min: 1200, days: 127, lang: 'kk' });
  assert.deepEqual(tg.status('b'), { linked: true, min: 1140, days: 0, lang: 'ru' });
});

test('help text for strangers, unknown chat stop is harmless', async () => {
  const { tg, sent } = make();
  await tg.incoming(9, 'hello', 'en');
  await tg.incoming(9, '/stop', 'ru');
  await tg.alarm();
  assert.match(sent[0].b.text, /@syernurr/);
  assert.equal(sent.length, 2);
});
