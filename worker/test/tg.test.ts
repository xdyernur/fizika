import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCmd, almatyDay, almatyHour, okHour, hookSecret, T } from '../src/tgcore.ts';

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

test('okHour accepts 0 (off) and 16..21 only', () => {
  for (const h of [0, 16, 19, 21]) assert.ok(okHour(h));
  for (const h of [15, 22, '19', -1, 19.5, null]) assert.ok(!okHour(h));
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
