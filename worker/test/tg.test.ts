import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCmd, almatyDay, almatyHour, almatyMin, almatyWeekday, okTime, hookSecret, T } from '../src/tgcore.ts';

test('parseCmd: start with code, stop, anything else = help', () => {
  assert.deepEqual(parseCmd('/start AbCd2345EfGh6789'), { k: 'start', code: 'AbCd2345EfGh6789' });
  assert.deepEqual(parseCmd('/start@learningphysics_bot AbCd2345EfGh6789'), { k: 'start', code: 'AbCd2345EfGh6789' });
  assert.deepEqual(parseCmd('/start'), { k: 'help' });
  assert.deepEqual(parseCmd('/start bad-code!'), { k: 'help' });
  assert.deepEqual(parseCmd('/stop'), { k: 'stop' });
  assert.deepEqual(parseCmd('привет'), { k: 'help' });
  assert.deepEqual(parseCmd(undefined), { k: 'help' });
});

test('Almaty time is UTC+5', () => {
  const t = Date.UTC(2026, 11, 15, 20, 30); // 20:30 UTC = 01:30 next day in Almaty
  assert.equal(almatyDay(t), '2026-12-16');
  assert.equal(almatyHour(t), 1);
  assert.equal(almatyHour(Date.UTC(2026, 11, 15, 14, 0)), 19);
});

test('Almaty minute of day and weekday (0 = Monday)', () => {
  const t = Date.UTC(2026, 11, 15, 14, 45); // вторник 19:45 в Алматы
  assert.equal(almatyMin(t), 19 * 60 + 45);
  assert.equal(almatyWeekday(t), 1);
  assert.equal(almatyWeekday(Date.UTC(2026, 11, 20, 20, 0)), 0); // вс 20:00 UTC = пн 01:00 Алматы
});

test('okTime: minutes in 15-min steps, days bitmask 0..127', () => {
  assert.ok(okTime(0, 0)); assert.ok(okTime(19 * 60 + 45, 127)); assert.ok(okTime(1425, 2));
  for (const [m, d] of [[10, 1], [1440, 1], [-15, 1], ['600', 1], [600, 128], [600, -1], [600, 1.5]]) assert.ok(!okTime(m, d));
});

test('hook secret is stable, token-dependent and Telegram-safe', async () => {
  const a = await hookSecret('1:AAA'), b = await hookSecret('1:AAB');
  assert.equal(a, await hookSecret('1:AAA'));
  assert.notEqual(a, b);
  assert.match(a, /^[0-9a-f]{48}$/);
});

test('texts exist in both languages and mention admin contact', () => {
  assert.deepEqual(Object.keys(T.kk).sort(), Object.keys(T.ru).sort());
  assert.match(T.kk.help, /@syernurr/); assert.match(T.ru.help, /@syernurr/);
});
