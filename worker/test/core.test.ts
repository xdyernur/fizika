import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifyIdToken } from '../src/auth.ts';
import { sections, pickTheory } from '../src/prompt.ts';

const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');

test('verifyIdToken: good, wrong aud, expired, bad signature', async () => {
  const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
  globalThis.fetch = (async () => new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'cache-control': 'max-age=100' } })) as any;
  const now = Math.floor(Date.now() / 1000);
  const sign = async (p: object) => {
    const h = enc({ alg: 'RS256', kid: 'k1' }) + '.' + enc(p);
    const s = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(h));
    return h + '.' + Buffer.from(s).toString('base64url');
  };
  const base = { aud: 'fizika-47642', iss: 'https://securetoken.google.com/fizika-47642', sub: 'u1', iat: now, auth_time: now, exp: now + 3600, email_verified: false, firebase: { sign_in_provider: 'google.com' } };
  assert.deepEqual(await verifyIdToken(await sign(base), 'fizika-47642'), { uid: 'u1', email: undefined, verified: true });
  assert.equal((await verifyIdToken(await sign({ ...base, firebase: { sign_in_provider: 'password' } }), 'fizika-47642'))?.verified, false);
  assert.equal(await verifyIdToken(await sign({ ...base, aud: 'other' }), 'fizika-47642'), null);
  assert.equal(await verifyIdToken(await sign({ ...base, exp: now - 100 }), 'fizika-47642'), null);
  const t = await sign(base);
  assert.equal(await verifyIdToken(t.slice(0, -4) + 'AAAA', 'fizika-47642'), null);
});

test('pickTheory picks relevant sections within budget', () => {
  const md = readFileSync(new URL('../../src/content/theory/05-ru.md', import.meta.url), 'utf8');
  const secs = sections(md);
  assert.ok(secs.length >= 4);
  assert.ok(!secs.some(s => /<svg/.test(s.text)));
  const th = pickTheory(secs, 'Как найти силу упругости пружины по закону Гука?', 3000);
  assert.match(th, /Гук/);
  assert.ok(th.length < 3000 + 600);
});

test('canUseAi: blocked, no profile, student access, teacher approval', async () => {
  const { canUseAi } = await import('../src/access.ts');
  const db: Record<string, { status: number; data?: any }> = {
    'users/blk': { status: 403 },
    'users/s1': { status: 200, data: { fields: { role: { stringValue: 'student' } } } },
    'access/s1': { status: 200, data: { fields: { code: { stringValue: 'ABC234' } } } },
    'classes/ABC234/members/s1': { status: 200 },
    'users/s2': { status: 200, data: { fields: { role: { stringValue: 'student' } } } },
    'users/s3': { status: 200, data: { fields: { role: { stringValue: 'student' } } } },
    'access/s3': { status: 200, data: { fields: { self: { booleanValue: true } } } },
    'users/t1': { status: 200, data: { fields: { role: { stringValue: 'teacher' } } } },
    'users/t2': { status: 200, data: { fields: { role: { stringValue: 'teacher' } } } },
    'teachers/t2': { status: 200 },
  };
  const get = async (p: string) => db[p] ?? { status: 404 };
  const r = async (u: string) => canUseAi(u, get);
  assert.deepEqual(await Promise.all(['blk', 'none', 's1', 's2', 's3', 't1', 't2'].map(r)), [false, false, true, false, true, false, true]);
});
