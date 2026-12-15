// Калькулятор: безопасный разбор выражения (без eval). Работает полностью в браузере.
// Поддерживает: + − × ÷ ^ %, скобки, унарный минус, n!, π, e, Ans,
// sin cos tan asin acos atan (градусы/радианы), ln log √ ∛ abs, запись 6.67e-11 и 6.67×10^-11,
// неявное умножение: 2π, 3(4+1), (1+2)(3+4), 2sin30.

export type Angle = 'deg' | 'rad';
type Tok = { t: 'num'; v: number } | { t: 'op'; v: string } | { t: 'fn'; v: string } | { t: '(' } | { t: ')' };

const FNS = ['asin', 'acos', 'atan', 'sin', 'cos', 'tan', 'sqrt', 'cbrt', 'abs', 'ln', 'log'];

// Знаки, которые люди набирают по-разному, приводим к одному виду.
export const normalize = (s: string) => s
  .replace(/[×·∙*]/g, '*').replace(/[÷:/]/g, '/').replace(/[−–—]/g, '-')
  .replace(/,/g, '.').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/π|pi/gi, 'π')
  .replace(/sin⁻¹|arcsin/gi, 'asin').replace(/cos⁻¹|arccos/gi, 'acos').replace(/tan⁻¹|arctg|arctan/gi, 'atan')
  .replace(/tg/gi, 'tan').replace(/lg/gi, 'log').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\s+/g, '');

function tokenize(src: string, ans: number): Tok[] {
  const s = normalize(src), out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
    if (c === 'π') { out.push({ t: 'num', v: Math.PI }); i++; continue; }
    if (/^ans/i.test(s.slice(i))) { out.push({ t: 'num', v: ans }); i += 3; continue; }
    const fn = FNS.find(f => s.slice(i, i + f.length).toLowerCase() === f);
    if (fn) { out.push({ t: 'fn', v: fn }); i += fn.length; continue; }
    if (c === 'e' || c === 'E') { out.push({ t: 'num', v: Math.E }); i++; continue; }
    if ('+-*/^%!'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    if (c === '(' || c === '[') { out.push({ t: '(' }); i++; continue; }
    if (c === ')' || c === ']') { out.push({ t: ')' }); i++; continue; }
    throw new Error('char');
  }
  // Неявное умножение: между «значением» и «началом значения».
  const res: Tok[] = [];
  for (const tk of out) {
    const p = res[res.length - 1];
    const pEnds = p && (p.t === 'num' || p.t === ')' || (p.t === 'op' && (p.v === '!' || p.v === '%')));
    const starts = tk.t === 'num' || tk.t === '(' || tk.t === 'fn';
    if (pEnds && starts) res.push({ t: 'op', v: '*' });
    res.push(tk);
  }
  return res;
}

function fact(n: number) {
  if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error('fact');
  let r = 1; for (let k = 2; k <= n; k++) r *= k; return r;
}

// Рекурсивный спуск: expr = term {(+|-) term}; term = unary {(*|/) unary}; unary = -unary | power;
// power = postfix [^ unary]; postfix = primary {! | %}; primary = num | (expr) | fn primary-или-unary.
export function evaluate(src: string, angle: Angle = 'deg', ans = 0): number {
  const tk = tokenize(src, ans);
  if (!tk.length) throw new Error('empty');
  let i = 0;
  const peek = () => tk[i];
  const isOp = (v: string) => { const t = tk[i]; return !!t && t.t === 'op' && t.v === v; };
  const toRad = (x: number) => angle === 'deg' ? x * Math.PI / 180 : x;
  const fromRad = (x: number) => angle === 'deg' ? x * 180 / Math.PI : x;
  // Чтобы sin 30 давал ровно 0,5, а cos 90 ровно 0 — убираем «хвосты» вроде 6.1e-17.
  const clean = (x: number) => Math.abs(x) < 1e-15 ? 0 : parseFloat(x.toPrecision(14));
  const call = (f: string, x: number): number => {
    switch (f) {
      case 'sin': return clean(Math.sin(toRad(x)));
      case 'cos': return clean(Math.cos(toRad(x)));
      case 'tan': {
        if (angle === 'deg' && Math.abs(((x % 180) + 180) % 180 - 90) < 1e-12) throw new Error('dom');
        return clean(Math.tan(toRad(x)));
      }
      case 'asin': if (x < -1 || x > 1) throw new Error('dom'); return clean(fromRad(Math.asin(x)));
      case 'acos': if (x < -1 || x > 1) throw new Error('dom'); return clean(fromRad(Math.acos(x)));
      case 'atan': return clean(fromRad(Math.atan(x)));
      case 'sqrt': if (x < 0) throw new Error('dom'); return Math.sqrt(x);
      case 'cbrt': return Math.cbrt(x);
      case 'abs': return Math.abs(x);
      case 'ln': if (x <= 0) throw new Error('dom'); return Math.log(x);
      case 'log': if (x <= 0) throw new Error('dom'); return Math.log10(x);
    }
    throw new Error('fn');
  };
  const expr = (): number => {
    let v = term();
    while (isOp('+') || isOp('-')) { const o = (tk[i++] as { v: string }).v; const r = term(); v = o === '+' ? v + r : v - r; }
    return v;
  };
  const term = (): number => {
    let v = unary();
    while (isOp('*') || isOp('/')) {
      const o = (tk[i++] as { v: string }).v; const r = unary();
      if (o === '/' && r === 0) throw new Error('div0');
      v = o === '*' ? v * r : v / r;
    }
    return v;
  };
  const unary = (): number => {
    if (isOp('-')) { i++; return -unary(); }
    if (isOp('+')) { i++; return unary(); }
    return power();
  };
  const power = (): number => {
    const b = postfix();
    if (isOp('^')) { i++; const ex = unary(); const r = Math.pow(b, ex); if (Number.isNaN(r)) throw new Error('dom'); return r; }
    return b;
  };
  const postfix = (): number => {
    let v = primary();
    while (isOp('!') || isOp('%')) { const o = (tk[i++] as { v: string }).v; v = o === '!' ? fact(v) : v / 100; }
    return v;
  };
  const primary = (): number => {
    const t = peek();
    if (!t) throw new Error('end');
    if (t.t === 'num') { i++; return t.v; }
    if (t.t === '(') {
      i++; const v = expr();
      if (peek()?.t === ')') i++; // незакрытые скобки в конце закрываем сами
      else if (i < tk.length) throw new Error('paren');
      return v;
    }
    if (t.t === 'fn') {
      i++;
      // sin30, sin(30), sin-30, sin 2π: аргумент — «унарное» без умножения после него (sin30·2 = (sin30)·2).
      const arg = peek()?.t === '(' ? postfix() : (isOp('-') ? (i++, -postfix()) : postfix());
      return call(t.v, arg);
    }
    throw new Error('syntax');
  };
  const v = expr();
  if (i < tk.length) throw new Error('syntax');
  if (!Number.isFinite(v)) throw new Error('inf');
  return v;
}

// Вывод числа: до 10 значащих цифр; очень большие и малые — в виде 6,67·10⁻¹¹.
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
export function format(v: number, comma = typeof document === 'undefined' || document.documentElement.lang !== 'en'): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  let s: string;
  if (a >= 1e10 || a < 1e-6) {
    const [m, e] = v.toExponential(9).split('e');
    const mant = String(parseFloat(m));
    s = `${mant}·10${String(parseInt(e, 10)).replace(/[-\d]/g, d => SUP[d])}`;
  } else {
    s = String(parseFloat(v.toPrecision(10)));
  }
  return comma ? s.replace('.', ',') : s;
}

// Для копирования и подстановки в поле: обычная запись, которую понимает и калькулятор, и другие программы.
export function plain(v: number): string {
  const a = Math.abs(v);
  if (v !== 0 && (a >= 1e10 || a < 1e-6)) { const [m, e] = v.toExponential(9).split('e'); return `${parseFloat(m)}e${parseInt(e, 10)}`; }
  return String(parseFloat(v.toPrecision(10)));
}
