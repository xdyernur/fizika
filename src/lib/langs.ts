// Три языка по отдельности: интерфейс (часть адреса /kk/ или /ru/), темы с тренировкой и тесты.
// Выбор хранится в localStorage `fz-langs` = { th, ts }: 'kk' | 'ru' | 'en', или '' — как язык интерфейса.
// Адрес темы: /{интерфейс}/{n}/[{язык содержимого}/][practice/|test/] — сегмент языка есть, только если он другой.
import { load, save } from './store';
export type Lang = 'kk' | 'ru' | 'en';
export type LangPref = Lang | '';
export type Langs = { th: LangPref; ts: LangPref };
export const KEY = 'fz-langs';
const ok = (v: unknown): LangPref => (v === 'kk' || v === 'ru' || v === 'en' ? v : '');
export const getLangs = (): Langs => { const v = load(KEY) || {}; return { th: ok(v.th), ts: ok(v.ts) }; };
export const setLangs = (l: Langs) => save(KEY, { th: ok(l.th), ts: ok(l.ts) });
export const tHref = (base: string, ui: Lang, cl: Lang, n: number, kind = '') => `${base}/${ui}/${n}/${cl !== ui ? cl + '/' : ''}${kind}`;
// Ссылку на тему переписываем под выбранные языки (тест — по языку тестов, остальное — по языку тем).
export function fixTopicUrl(path: string, base: string, l = getLangs()): string | null {
  const m = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/(kk|ru|en)/(\\d+)/(?:(kk|ru|en)/)?(practice/|test/)?$`).exec(path);
  if (!m) return null;
  const ui = m[1] as Lang, kind = m[4] || '';
  const cl = (kind === 'test/' ? l.ts : l.th) || ui;
  return tHref(base, ui, cl, Number(m[2]), kind);
}
