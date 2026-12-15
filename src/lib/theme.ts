// Светлая / тёмная тема. Выбор хранится в localStorage `fz-theme` ('light' | 'dark'); нет записи — как на устройстве.
export type Theme = 'light' | 'dark';
export type ThemePref = Theme | 'auto';
const dev = (): Theme => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
export const themePref = (): ThemePref => {
  let t = null; try { t = localStorage.getItem('fz-theme'); } catch {}
  return t === 'dark' || t === 'light' ? t : 'auto';
};
export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  const m = document.querySelector<HTMLMetaElement>('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#131B29' : '#FFFFFF';
  const b = document.getElementById('thm'); if (b) b.setAttribute('aria-pressed', String(t === 'dark'));
  document.dispatchEvent(new CustomEvent('fz-theme', { detail: t })); // холсты анимаций перерисовываются
}
export function setThemePref(p: ThemePref) {
  try { if (p === 'auto') localStorage.removeItem('fz-theme'); else localStorage.setItem('fz-theme', p); } catch {}
  applyTheme(p === 'auto' ? dev() : p);
}
export function watchDeviceTheme() {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (themePref() === 'auto') applyTheme(dev()); });
}
