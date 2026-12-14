// Администраторы сайта: видят всех пользователей, классы и результаты, могут блокировать и удалять аккаунты.
// Репозиторий публичный, поэтому храним не саму почту, а её SHA-256 (почта в нижнем регистре).
// ВАЖНО: тот же хэш должен стоять в firestore.rules (функция isAdmin), иначе база не отдаст данные.
// Получить хэш новой почты: printf '%s' 'mail@example.com' | sha256sum
export const adminHashes: string[] = ['bc80def9ea0a0ac6a9d747e32a0c1250c35ebf8adf47eadb451753dd05835bf1'];
export async function isAdminEmail(e?: string | null) {
  if (!e || !crypto?.subtle) return false;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e.trim().toLowerCase()));
  const hex = Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  return adminHashes.includes(hex);
}
