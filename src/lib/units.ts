// Проверка единиц в тренировке: ученик может написать ответ с единицей («36 км/ч», «2,5 kPa», «3·10^8 м/с»).
// Единицу переводим в СИ: если размерность не та (например, «м/с» вместо «м/с²») — подсвечиваем ошибку размерности;
// если та же, но с другой приставкой («км» вместо «м») — пересчитываем и сравниваем число.
// Без единицы ответ считается в единицах, указанных рядом с полем (как раньше).
// Размерность: степени [м, кг, с, А, К, моль].
type Dim = number[];
interface U { f: number; d: Dim }
const D = (m = 0, kg = 0, s = 0, A = 0, K = 0, mol = 0): Dim => [m, kg, s, A, K, mol];
const E = 1.602176634e-19;
const BASE: Record<string, U> = {};
const add = (names: string[], f: number, d: Dim) => names.forEach(n => (BASE[n] = { f, d }));
add(['м', 'm'], 1, D(1));
add(['г', 'g'], 1e-3, D(0, 1));
add(['т', 't'], 1e3, D(0, 1));
add(['с', 'c', 's', 'сек', 'sec'], 1, D(0, 0, 1));
add(['мин', 'min'], 60, D(0, 0, 1));
add(['ч', 'сағ', 'h'], 3600, D(0, 0, 1));
add(['А', 'A'], 1, D(0, 0, 0, 1));
add(['К', 'K'], 1, D(0, 0, 0, 0, 1));
add(['моль', 'mol'], 1, D(0, 0, 0, 0, 0, 1));
add(['Гц', 'Hz'], 1, D(0, 0, -1));
add(['Н', 'N'], 1, D(1, 1, -2));
add(['Па', 'Pa'], 1, D(-1, 1, -2));
add(['Дж', 'J'], 1, D(2, 1, -2));
add(['эВ', 'eV'], E, D(2, 1, -2));
add(['Вт', 'W'], 1, D(2, 1, -3));
add(['Кл', 'C'], 1, D(0, 0, 1, 1));
add(['В', 'V'], 1, D(2, 1, -3, -1));
add(['Ом', 'Ω', 'Ohm'], 1, D(2, 1, -3, -2));
add(['Ф', 'F'], 1, D(-2, -1, 4, 2));
add(['Тл', 'T'], 1, D(0, 1, -2, -1));
add(['Вб', 'Wb'], 1, D(2, 1, -2, -1));
add(['Гн', 'H'], 1, D(2, 1, -2, -2));
add(['л', 'L', 'l'], 1e-3, D(3));
add(['дптр', 'дптр.', 'D'], 1, D(-1));
add(['рад', 'rad'], 1, D());
const PRE: Record<string, number> = {
  'п': 1e-12, p: 1e-12, 'н': 1e-9, n: 1e-9, 'мк': 1e-6, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, 'м': 1e-3, m: 1e-3,
  'с': 1e-2, c: 1e-2, 'д': 1e-1, d: 1e-1, 'к': 1e3, k: 1e3, 'М': 1e6, M: 1e6, 'Г': 1e9, G: 1e9,
};
const LOW: Record<string, U> = {};
for (const [k, v] of Object.entries(BASE)) LOW[k.toLowerCase()] ??= v;
// Надстрочные цифры → обычные: «м/с²» → «м/с^2».
const SUP: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': '+' };
const unsup = (s: string) => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, m => '^' + [...m].map(c => SUP[c]).join(''));

function atom(tok: string): U | null {
  if (BASE[tok]) return BASE[tok];
  for (const p of ['мк', ...Object.keys(PRE)]) {
    if (tok.length > p.length && tok.startsWith(p)) {
      const b = BASE[tok.slice(p.length)] ?? LOW[tok.slice(p.length).toLowerCase()];
      if (b) return { f: b.f * PRE[p], d: b.d };
    }
  }
  return LOW[tok.toLowerCase()] ?? null; // «дж», «н», «вт» — написали маленькой буквой
}
// Единица → множитель к СИ и размерность. null — не смогли разобрать (тогда единицу не проверяем).
export function parseUnit(raw: string): U | null {
  let s = unsup(raw.trim()).replace(/\s*\^\s*/g, '^').replace(/−/g, '-');
  let f = 1;
  // Множитель впереди: «· 10¹⁴ Гц», «×10^-3 м».
  const sc = /^[·*×x]?\s*10\^([-+]?\d+)\s*/.exec(s);
  if (sc) { f = 10 ** Number(sc[1]); s = s.slice(sc[0].length); }
  const d = D();
  if (!s) return { f, d };
  const parts = s.split('/');
  for (let pi = 0; pi < parts.length; pi++) {
    const toks = parts[pi].split(/[·*.\s⋅]+/).filter(Boolean);
    if (!toks.length) return null;
    for (const t of toks) {
      const m = /^([^\^\d]+)(?:\^?([-+]?\d+))?$/.exec(t);
      if (!m) return null;
      const u = atom(m[1]);
      if (!u) return null;
      const e = (m[2] ? Number(m[2]) : 1) * (pi ? -1 : 1);
      f *= u.f ** e;
      u.d.forEach((x, i) => (d[i] += x * e));
    }
  }
  return { f, d };
}
const sameDim = (a: Dim, b: Dim) => a.every((x, i) => x === b[i]);

// Ответ ученика: число (можно «12 000», «2,5», «3e8», «3·10^8») и, по желанию, единица после него.
export function splitAnswer(raw: string): { v: number; unit: string } | null {
  const s = unsup(raw.trim()).replace(/−/g, '-').replace(/,/g, '.');
  const m = /^([-+]?(?:\d{1,3}(?: \d{3})+|\d+)(?:\.\d+)?|[-+]?\.\d+)(?:\s*(?:[eE]([-+]?\d+)|[·*×x]\s*10\s*\^\s*([-+]?\d+)))?\s*(.*)$/.exec(s);
  if (!m) return null;
  let v = Number(m[1].replace(/ /g, ''));
  const ex = m[2] ?? m[3];
  if (ex != null) v *= 10 ** Number(ex);
  if (Number.isNaN(v)) return null;
  return { v, unit: m[4].trim() };
}

const SUPR: Record<string, string> = Object.fromEntries(Object.entries(SUP).map(([k, v]) => [v, k]));
const resup = (s: string) => s.replace(/\^([-+]?\d+)/g, (_, e) => [...e].map((c: string) => SUPR[c]).join(''));
export type Verdict = { r: 'ok' | 'no' | 'nan' | 'dim' | 'unk'; got?: string };
// ans — верный ответ в единицах `unit` (той, что показана рядом с полем).
export function checkNum(raw: string, ans: number, tol: number, unit = ''): Verdict {
  const a = splitAnswer(raw);
  if (!raw.trim() || !a) return { r: 'nan' };
  const near = (x: number, y: number) => (y === 0 ? Math.abs(x) < 1e-9 : Math.abs(x - y) <= Math.abs(y) * tol);
  const want = unit ? parseUnit(unit) : null;
  if (!a.unit) {
    // Без единицы: число в показанных единицах; для «· 10ⁿ …» принимаем и полное число (3e8 вместо 3).
    const m = /^[·*×x]?\s*10\^([-+]?\d+)/.exec(unsup(unit).replace(/\s*\^\s*/g, '^'));
    return { r: near(a.v, ans) || (!!m && near(a.v, ans * 10 ** Number(m[1]))) ? 'ok' : 'no' };
  }
  const got = parseUnit(a.unit);
  // Показанная единица не физическая («ядер», «%», «°») или ученик написал её же — сравниваем только число.
  if (!want || a.unit.replace(/\s/g, '') === unit.replace(/\s/g, '')) {
    if (want && got && !sameDim(got.d, want.d)) return { r: 'dim', got: resup(a.unit) };
    return { r: near(a.v, ans) ? 'ok' : 'no' };
  }
  if (!got) return { r: 'unk', got: resup(a.unit) }; // единицу не узнали — просим написать иначе (это не ошибка)
  if (!sameDim(got.d, want.d)) return { r: 'dim', got: resup(a.unit) };
  return { r: near(a.v * got.f, ans * want.f) ? 'ok' : 'no' };
}
