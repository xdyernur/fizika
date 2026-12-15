// «Разбор ошибки» после теста: по выбранному и правильному вариантам угадываем типовую ошибку.
// Считается при сборке сайта (в тесте подсказок нет; разбор показывается только после сдачи).
// Коды: sign, x2, x4, x36, sqrt, x10:k, swap, unit, num, prop, dir, multi, gen. К коду добавляется :more или :less (ответ больше или меньше верного).

// Число из варианта: «72 км/ч», «$3\cdot10^{5}$ Па», «-2,5 м/с²». Возвращает значение и «остаток» (единицы), если число одно.
function num(raw: string): { v: number; rest: string } | null {
  const s = raw.replace(/\{,\}/g, ',').replace(/(^|[^\d.,}])10\^\{?([−-]?\d+)\}?/g, '$11·10^{$2}').replace(/\$/g, ' ').replace(/\\,|\;|~/g, ' ').replace(/\\(?:text|mathrm)\{([^}]*)\}/g, '$1').trim();
  const re = /(^|[^\w^{])([−-]?\d+(?:[.,]\d+)?)(?:\s*(?:·|\\cdot|×|\\times|\*)\s*10\^\{?([−-]?\d+)\}?)?/g;
  const all = [...s.matchAll(re)];
  if (all.length !== 1) return null;
  const m = all[0];
  if (/\\(?:sqrt|frac|pi)|√|π/.test(s)) return null;
  const v = parseFloat(m[2].replace('−', '-').replace(',', '.')) * (m[3] ? 10 ** Number(m[3].replace('−', '-')) : 1);
  const rest = (s.slice(0, m.index) + s.slice(m.index! + m[0].length)).replace(/\s+/g, ' ').trim();
  return Number.isFinite(v) ? { v, rest } : null;
}
const nums = (s: string) => (s.match(/\d/g) || []).length > 0;
const PROP = /(увелич|уменьш|не измен|не меня|артады|артты|кемиді|кеміді|өзгермейді|өзгермеді|есе|increase|decrease|not change|unchanged|times|twice|halve)/i;
const DIR = /(восток|запад|север|юг|вверх|вниз|влево|вправо|к нам|от нас|шығыс|батыс|солтүстік|оңтүстік|жоғары|төмен|солға|оңға|бізге|бізден|\beast|\bwest|\bnorth|\bsouth|\bup\b|\bdown\b|\bleft\b|\bright\b|toward us|away from us|into the page|out of the page)/i;
const near = (a: number, b: number) => Math.abs(a - b) <= 0.03 * Math.abs(b);
// Вариант — набор номеров утверждений: «1 и 3», «1, 2», «тек 2», «только 1».
const isSet = (s: string) => /^(?:(?:тек|только|барлығы|все|only|all)\s*)?\d(?:\s*(?:,|и|және|мен|және|and|;)\s*\d)*$/i.test(s.trim());

export function classify(chosen: string, right: string): string {
  if (isSet(chosen) && isSet(right)) return 'multi';
  // Те же значения, но в другом порядке («2 м; 4 м» вместо «4 м; 2 м»): перепутаны величины.
  const parts = (x: string) => x.split(';').map(t => t.replace(/\s+/g, ' ').trim());
  const pa = parts(chosen), pb = parts(right);
  if (pa.length > 1 && pa.length === pb.length && pa.join('|') !== pb.join('|') && [...pa].sort().join('|') === [...pb].sort().join('|')) return 'swap';
  if (PROP.test(chosen) && PROP.test(right)) return 'prop';
  if (DIR.test(chosen) && DIR.test(right)) return 'dir';
  const a = num(chosen), b = num(right);
  if ((!a || !b) && nums(chosen) && nums(right) && !/[a-zа-яәіңғүұқөһ]{4,}/i.test((chosen + right).replace(/\\[a-z]+/g, ''))) return 'num';
  if (a && b && a.v === b.v && a.rest !== b.rest) return 'unit'; // то же число, другие единицы (В и кВ, мм и м)
  if (a && b && a.rest === b.rest && (a.v === 0 || b.v === 0)) return 'num';
  if (!a || !b || a.rest !== b.rest || b.v === 0 || a.v === 0) return 'gen';
  const r = a.v / b.v;
  const d = Math.abs(r) > 1 ? 'more' : 'less';
  if (near(r, -1)) return 'sign';
  const q = Math.abs(r) >= 1 ? Math.abs(r) : 1 / Math.abs(r);
  if (near(q, 2)) return `x2:${d}`;
  if (near(q, 4)) return `x4:${d}`;
  if (near(q, 3.6)) return 'x36';
  if (near(q, Math.SQRT2)) return `sqrt:${d}`;
  const k = Math.round(Math.log10(q));
  if (k >= 1 && near(q, 10 ** k)) return `x10:${d}:${10 ** k}`;
  return 'num';
}
