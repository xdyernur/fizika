// Лабораторные работы во вкладке «Тренировка»: опыт на холсте, таблица измерений, расчёт и вывод.
// На тесты и прогресс тренировки не влияет: всё хранится отдельно в localStorage (labwork-{lang}-{n}).
import { canvas, slider, seg, animator, fmt } from '../labs/kit';
import { pal, onTheme, type Pal } from '../labs/theme';
import { markEn, watchUnits } from '../enunits';

export type Lang = 'kk' | 'ru' | 'en';
type Tx = Record<Lang, string>;
export type Row = Record<string, number>;
export interface Def {
  title: Tx; goal: Tx; equip: Tx; steps: Tx;
  param: { label: Tx; min: number; max: number; step: number; val: number; show: (v: number) => string };
  choose?: { labels: Record<Lang, string[]> }; // вариант опыта (например, жидкость), выбирается кнопками
  measure: (p: number, variant: number) => Row; // показания приборов (с небольшой погрешностью)
  cols: { k: string; label: string; d: number }[]; // столбцы таблицы (включая вычисленные)
  derive?: (r: Row) => Row;
  ask: { label: Tx; unit: string; value: (rows: Row[]) => number; tol: number; how: Tx };
  concl: { q: Tx; opts: Record<Lang, string[]>; a: number };
  plot?: { x: string; y: string; xl: string; yl: string; zero?: boolean };
  draw: (g: CanvasRenderingContext2D, W: number, H: number, P: Pal, p: number, r: Row, t: number, variant: number) => void;
  anim?: boolean; ratio?: number;
}
const UI = {
  kk: { k: 'Зертханалық жұмыс', goal: 'Мақсаты', equip: 'Құралдар', steps: 'Жұмыс барысы', rec: 'Өлшеуді жазу', clr: 'Кестені тазалау', read: 'Құралдардың көрсетуі',
    calc: 'Есептеу', concl: 'Қорытынды', chk: 'Тексеру', need: 'Алдымен кемінде 3 өлшеу жазыңыз.', full: 'Кесте толды (6 өлшеу).', ok: 'Дұрыс!', no: 'Тексеріп көріңіз.', nan: 'Санды енгізіңіз, мысалы 9,8',
    yours: 'Сіздің өлшеулеріңіз бойынша', done: 'Зертханалық жұмыс орындалды!', note: 'Бұл жұмыс тестке және жаттығу нәтижесіне әсер етпейді.' },
  ru: { k: 'Лабораторная работа', goal: 'Цель', equip: 'Оборудование', steps: 'Ход работы', rec: 'Записать измерение', clr: 'Очистить таблицу', read: 'Показания приборов',
    calc: 'Вычисление', concl: 'Вывод', chk: 'Проверить', need: 'Сначала запишите хотя бы 3 измерения.', full: 'Таблица заполнена (6 измерений).', ok: 'Верно!', no: 'Проверьте вычисления.', nan: 'Введите число, например 9,8',
    yours: 'По вашим измерениям', done: 'Лабораторная работа выполнена!', note: 'Эта работа не влияет на тест и на результат тренировки.' },
  en: { k: 'Lab work', goal: 'Aim', equip: 'Equipment', steps: 'Procedure', rec: 'Record a measurement', clr: 'Clear the table', read: 'Instrument readings',
    calc: 'Calculation', concl: 'Conclusion', chk: 'Check', need: 'First record at least 3 measurements.', full: 'The table is full (6 measurements).', ok: 'Correct!', no: 'Check your calculations.', nan: 'Enter a number, e.g. 9.8',
    yours: 'From your measurements', done: 'Lab work completed!', note: 'This work does not affect the test or the practice result.' },
};
const MAXR = 6;
export const noise = (x: number, rel = 0.01) => x * (1 + (Math.random() * 2 - 1) * rel);
export const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

export function mount(el: HTMLElement, def: Def, lang: Lang, key: string) {
  const U = UI[lang];
  if (lang === 'en') { markEn(); watchUnits(el); }
  type St = { rows: Row[]; v: number; calc?: number; ok1?: boolean; ok2?: boolean };
  let st: St = { rows: [], v: 0 };
  try { st = { ...st, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch {}
  const save = () => { try { localStorage.setItem(key, JSON.stringify(st)); } catch {} };
  el.innerHTML = `<div class="lab-k">${U.k}</div><div class="lab-t">${def.title[lang]}</div>
    <p class="lw-p"><b>${U.goal}:</b> ${def.goal[lang]}</p><p class="lw-p"><b>${U.equip}:</b> ${def.equip[lang]}</p>
    <details class="lw-steps"><summary>${U.steps}</summary><div>${def.steps[lang]}</div></details>
    <div class="lab-stage"></div><div class="lab-ctl"></div><div class="lab-f mono lw-read"></div><div class="lab-btns"></div>
    <p class="lw-msg"></p><div class="lw-tw"><table class="lw-tab"></table></div><div class="lw-plot"></div>
    <div class="lw-box"><b>${U.calc}</b><p>${def.ask.label[lang]}</p><form class="numf lw-calc"><input type="text" inputmode="decimal" autocomplete="off" aria-label="${U.calc}"><span class="unit">${def.ask.unit}</span><button class="btn" type="submit">${U.chk}</button></form><p class="fb lw-fb1"></p></div>
    <div class="lw-box"><b>${U.concl}</b><p>${def.concl.q[lang]}</p><div class="opts lw-opts">${def.concl.opts[lang].map((o, i) => `<label class="opt"><input type="radio" name="${key}" value="${i}"><span class="L">${'ABCD'[i]}</span><span>${o}</span></label>`).join('')}</div><p class="fb lw-fb2"></p></div>
    <p class="lw-done" hidden>✅ ${U.done}</p><p class="lab-hint">${U.note}</p>`;
  const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const stage = q('.lab-stage'), ctl = q('.lab-ctl'), btns = q('.lab-btns'), read = q('.lw-read'), msg = q('.lw-msg'), tab = q<HTMLTableElement>('.lw-tab');
  let t = 0, cur: Row = {};
  if (def.choose) seg(btns, def.choose.labels[lang], st.v, i => { st.v = i; st.rows = []; st.calc = undefined; st.ok1 = false; save(); remeasure(); table(); });
  const ps = slider(ctl, def.param.label[lang], def.param.min, def.param.max, def.param.step, def.param.val, def.param.show, () => remeasure());
  const full = (r: Row) => ({ ...r, ...(def.derive ? def.derive(r) : {}) });
  function remeasure() { cur = full(def.measure(ps.get(), st.v)); readout(); redraw(); }
  const readout = () => { read.textContent = `${U.read}: ` + def.cols.filter(c => c.k in cur && !(def.derive && c.k in def.derive(cur))).map(c => `${c.label} = ${fmt(cur[c.k], c.d)}`).join(' · '); };
  const { c, redraw } = canvas(stage, def.title[lang], w => def.ratio ?? (w < 520 ? 0.75 : 0.42), (g, W, H) => { g.clearRect(0, 0, W, H); def.draw(g, W, H, pal(), ps.get(), cur, t, st.v); });
  onTheme(redraw);
  if (def.anim) animator(c, dt => { t += dt; redraw(); });
  const rec = document.createElement('button'); rec.type = 'button'; rec.className = 'btn'; rec.textContent = U.rec; btns.prepend(rec);
  const clr = document.createElement('button'); clr.type = 'button'; clr.className = 'btn ghost'; clr.textContent = U.clr; btns.appendChild(clr);
  rec.onclick = () => {
    if (st.rows.length >= MAXR) { msg.textContent = U.full; return; }
    st.rows.push(cur); msg.textContent = ''; save(); table(); remeasure();
  };
  clr.onclick = () => { st.rows = []; st.calc = undefined; st.ok1 = false; save(); table(); msg.textContent = ''; q('.lw-fb1').textContent = ''; };
  function table() {
    tab.innerHTML = `<thead><tr><th>№</th>${def.cols.map(c => `<th>${c.label}</th>`).join('')}</tr></thead><tbody>${
      st.rows.map((r, i) => `<tr><td>${i + 1}</td>${def.cols.map(c => `<td class="mono">${fmt(r[c.k], c.d)}</td>`).join('')}</tr>`).join('') ||
      `<tr><td colspan="${def.cols.length + 1}" class="mut">—</td></tr>`}</tbody>`;
    plot();
  }
  // график по точкам из таблицы (если задан)
  const pbox = q('.lw-plot');
  let plotRedraw = () => {};
  if (def.plot) {
    const pl = def.plot;
    plotRedraw = canvas(pbox, pl.yl, w => (w < 520 ? 0.6 : 0.32), (g, W, H) => {
      const P = pal(), l = 52, r = W - 14, tp = 14, b = H - 30, rows = st.rows;
      g.clearRect(0, 0, W, H);
      const xs = rows.map(o => o[pl.x]), ys = rows.map(o => o[pl.y]);
      const xm = Math.max(1e-9, ...xs, pl.zero ? 0 : 0) * 1.15, ym = Math.max(1e-9, ...ys) * 1.15;
      const X = (v: number) => l + (r - l) * v / xm, Y = (v: number) => b - (b - tp) * v / ym;
      g.strokeStyle = P.line; g.lineWidth = 1;
      for (let k = 1; k <= 4; k++) { g.beginPath(); g.moveTo(l, Y(ym * k / 4.6)); g.lineTo(r, Y(ym * k / 4.6)); g.stroke(); }
      g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(l, tp); g.lineTo(l, b); g.lineTo(r, b); g.stroke();
      g.fillStyle = P.ink; g.font = '11px "JetBrains Mono", monospace'; g.textAlign = 'left'; g.fillText(pl.yl, l + 6, tp + 8); g.textAlign = 'right'; g.fillText(pl.xl, r, b - 6);
      g.textAlign = 'right'; g.fillStyle = P.mut; g.fillText(fmt(ym / 1.15, ym < 10 ? 2 : 0), l - 6, Y(ym / 1.15) + 4); g.fillText('0', l - 6, b + 4);
      g.textAlign = 'center'; g.fillText(fmt(xm / 1.15, xm < 10 ? 2 : 0), X(xm / 1.15), b + 16);
      if (rows.length >= 2) { // прямая по методу наименьших квадратов
        const n = xs.length, sx = xs.reduce((a, v) => a + v, 0), sy = ys.reduce((a, v) => a + v, 0), sxx = xs.reduce((a, v) => a + v * v, 0), sxy = xs.reduce((a, v, i) => a + v * ys[i], 0);
        const den = n * sxx - sx * sx;
        if (Math.abs(den) > 1e-12) {
          const k = (n * sxy - sx * sy) / den, b0 = (sy - k * sx) / n;
          const x0 = pl.zero ? 0 : Math.min(...xs) * 0.9, x1 = xm / 1.1;
          g.strokeStyle = P.or; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(x0), Y(k * x0 + b0)); g.lineTo(X(x1), Y(k * x1 + b0)); g.stroke(); g.setLineDash([]);
        }
      }
      g.fillStyle = P.c; rows.forEach((o, i) => { g.beginPath(); g.arc(X(xs[i]), Y(ys[i]), 5, 0, 7); g.fill(); });
    }).redraw;
  }
  function plot() { plotRedraw(); }
  // вычисление
  const f1 = q('.lw-fb1'), inp = q<HTMLInputElement>('.lw-calc input');
  q<HTMLFormElement>('.lw-calc').onsubmit = e => {
    e.preventDefault();
    if (st.rows.length < 3) { f1.textContent = U.need; f1.className = 'fb lw-fb1 no'; return; }
    const v = parseFloat(inp.value.replace(',', '.').replace('−', '-'));
    if (!isFinite(v)) { f1.textContent = U.nan; f1.className = 'fb lw-fb1 no'; return; }
    const want = def.ask.value(st.rows), ok = Math.abs(v - want) <= Math.abs(want) * def.ask.tol;
    st.calc = v; st.ok1 = ok; save();
    f1.className = 'fb lw-fb1 ' + (ok ? 'yes' : 'no');
    f1.innerHTML = ok ? `${U.ok} ${U.yours}: ${fmt(want, 2)} ${def.ask.unit}.` : `${U.no} ${def.ask.how[lang]}`;
    done();
  };
  if (st.calc != null) inp.value = lang === 'en' ? String(st.calc) : String(st.calc).replace('.', ',');
  // вывод
  const f2 = q('.lw-fb2');
  el.querySelectorAll<HTMLInputElement>('.lw-opts input').forEach(r => {
    if (st.ok2 && +r.value === def.concl.a) r.checked = true;
    r.onchange = () => { const ok = +r.value === def.concl.a; st.ok2 = ok; save(); f2.className = 'fb lw-fb2 ' + (ok ? 'yes' : 'no'); f2.textContent = ok ? U.ok : U.no; done(); };
  });
  function done() { q('.lw-done').hidden = !(st.ok1 && st.ok2); }
  remeasure(); table(); done();
  if (st.ok1) { f1.className = 'fb lw-fb1 yes'; f1.textContent = U.ok; }
  if (st.ok2) { f2.className = 'fb lw-fb2 yes'; f2.textContent = U.ok; }
}
