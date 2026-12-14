// Кто может пользоваться помощником: проверяем по Firestore (REST, токеном самого пользователя,
// поэтому действуют те же правила firestore.rules). Заблокированный администратором,
// пользователь без профиля и ученик без доступа (нет класса и нет разрешения админа) — не могут.
// Учитель — только одобренный. Результат держим в памяти 10 минут, чтобы не тратить чтения.
const memo = new Map<string, { ok: boolean; until: number }>();
const TTL = 10 * 60_000;

type Get = (path: string) => Promise<{ status: number; data?: any }>;

export function restGet(project: string, token: string): Get {
  const base = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/`;
  return async (path) => {
    const r = await fetch(base + path, { headers: { Authorization: 'Bearer ' + token } });
    return { status: r.status, data: r.ok ? await r.json() : undefined };
  };
}

const str = (d: any, k: string) => d?.fields?.[k]?.stringValue as string | undefined;
const bool = (d: any, k: string) => d?.fields?.[k]?.booleanValue === true;

export async function canUseAi(uid: string, get: Get, now = Date.now()): Promise<boolean> {
  const m = memo.get(uid);
  if (m && now < m.until) return m.ok;
  const ok = await check(uid, get);
  memo.set(uid, { ok, until: now + TTL });
  if (memo.size > 5000) memo.clear();
  return ok;
}

async function check(uid: string, get: Get): Promise<boolean> {
  // users/{uid}: 200 — профиль есть; 403 — заблокирован (правила запрещают); 404 — профиля нет.
  const u = await get(`users/${uid}`);
  if (u.status !== 200) return false;
  const role = str(u.data, 'role');
  if (role === 'teacher') return (await get(`teachers/${uid}`)).status === 200;
  if (role !== 'student') return false;
  const a = await get(`access/${uid}`);
  if (a.status !== 200) return false;
  if (bool(a.data, 'self')) return true;
  const code = str(a.data, 'code');
  return !!code && /^[A-Z2-9]{6}$/.test(code) && (await get(`classes/${code}/members/${uid}`)).status === 200;
}
