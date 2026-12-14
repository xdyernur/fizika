// Проверка токена входа Firebase (ID token, RS256) без сторонних библиотек.
// Ключи Google берём из JWKS и держим в памяти, пока не истечёт max-age.
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let jwks: { keys: Record<string, CryptoKey>; until: number } | null = null;

export interface FbUser { uid: string; email?: string; verified: boolean }

const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), c => c.charCodeAt(0));
const json = (s: string) => JSON.parse(new TextDecoder().decode(b64(s)));

async function keys(force = false) {
  if (jwks && !force && Date.now() < jwks.until) return jwks.keys;
  const r = await fetch(JWKS_URL);
  if (!r.ok) throw new Error('jwks ' + r.status);
  const age = Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1] || 3600);
  const body = (await r.json()) as { keys: (JsonWebKey & { kid: string })[] };
  const out: Record<string, CryptoKey> = {};
  for (const k of body.keys) {
    out[k.kid] = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  }
  jwks = { keys: out, until: Date.now() + age * 1000 };
  return out;
}

export async function verifyIdToken(token: string, project: string, now = Date.now() / 1000): Promise<FbUser | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let head: any, p: any;
  try { head = json(parts[0]); p = json(parts[1]); } catch { return null; }
  if (head.alg !== 'RS256' || !head.kid) return null;
  let ks = await keys();
  if (!ks[head.kid]) ks = await keys(true);
  const key = ks[head.kid];
  if (!key) return null;
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) return null;
  if (p.aud !== project || p.iss !== `https://securetoken.google.com/${project}`) return null;
  if (typeof p.sub !== 'string' || !p.sub || p.exp < now - 30 || p.iat > now + 300 || p.auth_time > now + 300) return null;
  const google = p.firebase?.sign_in_provider === 'google.com';
  return { uid: p.sub, email: p.email, verified: !!p.email_verified || google };
}
