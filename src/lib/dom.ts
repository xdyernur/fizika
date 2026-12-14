// Мини-помощник для построения DOM без фреймворка.
type Kids = (Node | string | null | undefined | false)[];
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, any> = {}, ...kids: Kids): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k in el && k !== 'list') (el as any)[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c != null && c !== false) el.append(c);
  return el;
}
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
export const busy = async <T>(btn: HTMLButtonElement, fn: () => Promise<T>) => {
  // Пока идёт действие: кнопка неактивна и крутится значок загрузки (см. .is-busy в style.css).
  btn.disabled = true; btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
  try { return await fn(); } finally { btn.disabled = false; btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy'); }
};
export function errText(e: any, L: Record<string, string>): string {
  const c: string = e?.code || '';
  if (c === 'blocked') return L.errBlocked;
  if (c === 'class-full') return L.errFull;
  if (c.includes('invalid-email')) return L.errEmail;
  if (c.includes('weak-password')) return L.errPass;
  if (c.includes('email-already-in-use')) return L.errExists;
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return L.errWrong;
  if (c.includes('too-many-requests')) return L.errMany;
  if (c.includes('popup-closed') || c.includes('cancelled-popup')) return L.errPopup;
  if (c.includes('network') || c.includes('unavailable')) return L.errNet;
  console.error(e);
  return L.errGeneric;
}
