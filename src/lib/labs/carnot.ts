// Тема 15: цикл Карно. Газ под поршнем проходит две изотермы и две адиабаты.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Карно циклі: p–V диаграммасы', th: 'Қыздырғыш T₁', tc: 'Суытқыш T₂', l: 'л',
    st: ['1→2 изотермиялық ұлғаю: газ қыздырғыштан Q₁ алады', '2→3 адиабаталық ұлғаю: жылу алмасу жоқ, газ суиды', '3→4 изотермиялық сығылу: газ суытқышқа Q₂ береді', '4→1 адиабаталық сығылу: газ қызады'],
    heat: 'қыздырғыш', cool: 'суытқыш', ins: 'жылу оқшаулағыш', work: 'A = аудан',
    hint: 'Боялған аудан газдың бір циклдағы пайдалы жұмысына тең. ПӘК тек температураларға тәуелді: η = 1 − T₂/T₁. Қыздырғышты ыстықтау, ал суытқышты суығырақ етсеңіз, аудан мен ПӘК артады.' },
  ru: { t: 'Цикл Карно: диаграмма p–V', th: 'Нагреватель T₁', tc: 'Холодильник T₂', l: 'л',
    st: ['1→2 изотермическое расширение: газ получает Q₁ от нагревателя', '2→3 адиабатное расширение: теплообмена нет, газ остывает', '3→4 изотермическое сжатие: газ отдаёт Q₂ холодильнику', '4→1 адиабатное сжатие: газ нагревается'],
    heat: 'нагреватель', cool: 'холодильник', ins: 'теплоизоляция', work: 'A = площадь',
    hint: 'Закрашенная площадь равна полезной работе газа за один цикл. КПД зависит только от температур: η = 1 − T₂/T₁. Сделайте нагреватель горячее или холодильник холоднее, и площадь и КПД вырастут.' },
  en: { t: 'Carnot cycle: p–V diagram', th: 'Heater T₁', tc: 'Cooler T₂', l: 'L',
    st: ['1→2 isothermal expansion: the gas receives Q₁ from the heater', '2→3 adiabatic expansion: no heat exchange, the gas cools', '3→4 isothermal compression: the gas gives Q₂ to the cooler', '4→1 adiabatic compression: the gas heats up'],
    heat: 'heater', cool: 'cooler', ins: 'thermal insulation', work: 'A = area',
    hint: 'The shaded area equals the useful work of the gas in one cycle. The efficiency depends only on the temperatures: η = 1 − T₂/T₁. Make the heater hotter or the cooler colder, and both the area and the efficiency grow.' },
};
const K = 0.831, V1 = 1, V2 = 2; // p (кПа) = 0,831·T/V (л) для 0,1 моль

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let u = 0.4; // 0..4: номер участка + доля
  const th = slider(ctl, L.th, 400, 800, 20, 600, v => `${v} K`, () => redraw());
  const tc = slider(ctl, L.tc, 250, 380, 10, 300, v => `${v} K`, () => redraw());
  const out = info(ctl);
  const geo = () => { const r = (th.get() / tc.get()) ** 1.5; return { V3: V2 * r, V4: V1 * r }; };
  const state = (uu: number) => {
    const { V3, V4 } = geo(), Th = th.get(), Tc = tc.get();
    const k = Math.min(3, Math.floor(uu)), x = uu - k;
    let V: number, Tk: number;
    if (k === 0) { V = V1 * (V2 / V1) ** x; Tk = Th; }
    else if (k === 1) { V = V2 * (V3 / V2) ** x; Tk = Th * (V2 / V) ** (2 / 3); }
    else if (k === 2) { V = V3 * (V4 / V3) ** x; Tk = Tc; }
    else { V = V4 * (V1 / V4) ** x; Tk = Tc * (V4 / V) ** (2 / 3); }
    return { k, V, T: Tk, p: K * Tk / V };
  };
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.2 : 0.5), (g, W, H) => {
    const P = pal(), s = state(u), { V3 } = geo(), Vmax = V3 * 1.08, pmax = K * th.get() / V1 * 1.1;
    g.clearRect(0, 0, W, H);
    const wide = W >= 520;
    // цилиндр
    const cw = wide ? Math.min(150, W * 0.22) : W * 0.4, cl = wide ? 24 : (W - cw) / 2, ct = 20, cb = wide ? H - 70 : H * 0.3;
    const gh = (cb - ct - 14) * s.V / Vmax, gy = cb - gh;
    const hot = (s.T - tc.get()) / (th.get() - tc.get());
    g.fillStyle = alpha(hot > 0.5 ? P.bad : P.c, 0.15 + 0.2 * Math.abs(hot - 0.5)); g.fillRect(cl, gy, cw, gh);
    g.fillStyle = P.mut; g.fillRect(cl + 2, gy - 10, cw - 4, 10); g.fillRect(cl + cw / 2 - 4, ct - 14, 8, gy - ct + 4);
    g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(cl, ct); g.lineTo(cl, cb); g.lineTo(cl + cw, cb); g.lineTo(cl + cw, ct); g.stroke();
    text(g, `${Math.round(s.T)} K`, cl + cw / 2, cb - 10, P.ink, 'center', mono(12, 700));
    // резервуар под цилиндром
    const rc = s.k === 0 ? P.bad : s.k === 2 ? P.c : P.mut, rl = s.k === 0 ? `${L.heat} ${th.get()} K` : s.k === 2 ? `${L.cool} ${tc.get()} K` : L.ins;
    g.fillStyle = alpha(rc, 0.25); g.strokeStyle = rc; g.fillRect(cl - 10, cb + 6, cw + 20, 22); g.strokeRect(cl - 10, cb + 6, cw + 20, 22);
    text(g, rl, cl + cw / 2, cb + 21, P.ink, 'center', sans(12, 600));
    if (s.k === 0) { arrow(g, cl + cw / 2, cb + 50, cl + cw / 2, cb + 32, P.bad, 3); text(g, 'Q₁', cl + cw / 2 + 10, cb + 46, P.bad, 'left', sans(13, 700)); }
    if (s.k === 2) { arrow(g, cl + cw / 2, cb + 32, cl + cw / 2, cb + 50, P.c, 3); text(g, 'Q₂', cl + cw / 2 + 10, cb + 46, P.c, 'left', sans(13, 700)); }
    // диаграмма
    const gl = wide ? cl + cw + 64 : 52, gr = W - 16, gt = wide ? 30 : H * 0.5, gb = H - 30;
    const X = (v: number) => gl + (gr - gl) * v / Vmax, Y = (p: number) => gb - (gb - gt) * p / pmax;
    g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.lineTo(gr, gb); g.stroke();
    text(g, 'p, кПа', gl + 6, gt - 6, P.ink, 'left', mono(11)); text(g, `V, ${L.l}`, gr, gb - 6, P.ink, 'right', mono(11));
    const stepV = Math.max(1, Math.round(Vmax / 6));
    for (let v = 0; v <= Vmax; v += stepV) text(g, String(v), X(v), gb + 15, P.mut, 'center', mono(10));
    for (let p = 0; p <= pmax; p += 100) text(g, String(p), gl - 6, Y(p) + 4, P.mut, 'right', mono(10));
    // замкнутый цикл и его площадь
    const N = 40, pts: [number, number][] = [];
    for (let i = 0; i < 4 * N; i++) { const q = state(i / N); pts.push([X(q.V), Y(q.p)]); }
    g.fillStyle = alpha(P.or, 0.22); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = k === 0 ? P.bad : k === 2 ? P.c : P.mut; g.lineWidth = k === s.k ? 4 : 2; g.setLineDash(k % 2 ? [6, 4] : []);
      g.beginPath(); for (let i = 0; i <= N; i++) { const q = state(k + i / N - (i === N ? 1e-6 : 0)); i ? g.lineTo(X(q.V), Y(q.p)) : g.moveTo(X(q.V), Y(q.p)); } g.stroke();
    }
    g.setLineDash([]);
    [0, 1, 2, 3].forEach(k => { const q = state(k); text(g, String(k + 1), X(q.V) + 6, Y(q.p) - 6, P.ink, 'left', sans(13, 700)); });
    const mid = state(1.5), mid2 = state(3.5);
    if (wide) text(g, L.work, (X(mid.V) + X(mid2.V)) / 2, (Y(mid.p) + Y(mid2.p)) / 2 + 4, P.ink, 'center', sans(12, 700));
    g.fillStyle = P.or; g.beginPath(); g.arc(X(s.V), Y(s.p), 6, 0, 7); g.fill();
    const eta = 1 - tc.get() / th.get(), Q1 = 0.1 * 8.31 * th.get() * Math.log(V2 / V1);
    out.innerHTML = `<b>${L.st[s.k]}</b><br>η = 1 − T₂/T₁ = 1 − ${tc.get()}/${th.get()} = ${Math.round(eta * 100)}% · Q₁ = ${Math.round(Q1)} Дж · A = η·Q₁ = ${Math.round(eta * Q1)} Дж`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => { u = (u + dt / 2.2) % 4; redraw(); });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { u = 0; redraw(); };
  redraw();
}
