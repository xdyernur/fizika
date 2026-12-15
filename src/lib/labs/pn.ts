// Тема 20: p-n-переход и диод. Дырки и электроны, запирающий слой, вольт-амперная характеристика.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'p-n ауысу және диод', U: 'Кернеу U', holes: 'кемтіктер (+)', els: 'электрондар (−)', zone: 'жабушы қабат',
    fwd: 'Тура қосу: ток өтеді', rev: 'Кері қосу: ток өтпейді', zero: 'Кернеу жоқ', vac: 'ВАС',
    hint: 'Жүгіртпені оңға жылжытсаңыз (тура қосу, p жаққа «+»), жабушы қабат жіңішкереді, кемтіктер мен электрондар бір-біріне қарай жүріп, кездескенде рекомбинацияланады. Ток шамамен 0,6 В-тан кейін күрт артады. Солға жылжытсаңыз (кері қосу), қабат кеңейеді және ток өтпейді. Диод токты тек бір бағытта өткізеді.' },
  ru: { t: 'p-n-переход и диод', U: 'Напряжение U', holes: 'дырки (+)', els: 'электроны (−)', zone: 'запирающий слой',
    fwd: 'Прямое включение: ток идёт', rev: 'Обратное включение: тока нет', zero: 'Напряжения нет', vac: 'ВАХ',
    hint: 'Сдвиньте ползунок вправо (прямое включение, «+» к p-области): запирающий слой сужается, дырки и электроны идут навстречу и, встретившись, рекомбинируют. Ток резко растёт после 0,6 В. Сдвиньте влево (обратное включение): слой расширяется, тока нет. Диод пропускает ток только в одну сторону.' },
  en: { t: 'p-n junction and diode', U: 'Voltage U', holes: 'holes (+)', els: 'electrons (−)', zone: 'depletion layer',
    fwd: 'Forward bias: current flows', rev: 'Reverse bias: no current', zero: 'No voltage', vac: 'I–V curve',
    hint: 'Move the slider to the right (forward bias, “+” to the p-region): the depletion layer narrows, holes and electrons move toward each other and recombine when they meet. The current rises sharply after 0.6 V. Move it to the left (reverse bias): the layer widens and there is no current. A diode passes current in one direction only.' },
};
const IMAX = 35;
const cur = (u: number) => (u <= 0 ? 0 : 3.2 * Math.log(1 + Math.exp((u - 0.6) / 0.04)) - 3.2 * Math.log(1 + Math.exp(-0.6 / 0.04)));
const width = (u: number) => 0.12 * Math.sqrt(Math.max(0.03, (0.7 - u) / 0.7));
type Pt = { x: number; y: number; vx: number; vy: number };

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  const U = slider(ctl, L.U, -3, 1, 0.05, 0, v => `${fmt(v, 2)} В`, () => redraw());
  const out = info(ctl);
  const mk = (h: boolean): Pt => { const w = width(U.get()); return { x: h ? Math.random() * (0.5 - w / 2) : 1 - Math.random() * (0.5 - w / 2), y: Math.random(), vx: 0, vy: 0 }; };
  const holes = Array.from({ length: 24 }, () => mk(true)), els = Array.from({ length: 24 }, () => mk(false));
  let flashes: { x: number; y: number; t: number }[] = [];
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.3 : 0.5), (g, W, H) => {
    const P = pal(), u = U.get(), I = cur(u), w = width(u);
    g.clearRect(0, 0, W, H);
    const wide = W >= 520;
    const xl = 20, xr = wide ? W * 0.6 : W - 20, yt = 30, yb = wide ? H * 0.58 : H * 0.36;
    const X = (x: number) => xl + (xr - xl) * x, Y = (y: number) => yt + 8 + (yb - yt - 16) * y;
    g.fillStyle = alpha(P.bad, 0.08); g.fillRect(xl, yt, (xr - xl) / 2, yb - yt);
    g.fillStyle = alpha(P.c, 0.08); g.fillRect(X(0.5), yt, (xr - xl) / 2, yb - yt);
    g.fillStyle = alpha(P.mut, 0.18); g.fillRect(X(0.5 - w / 2), yt, (xr - xl) * w, yb - yt);
    // неподвижные ионы в запирающем слое
    for (let x = 0.5 - 0.3; x < 0.5 + 0.3; x += 0.035) for (let y = 0.1; y < 1; y += 0.2) {
      if (Math.abs(x + 0.0175 - 0.5) > w / 2) continue;
      const neg = x + 0.0175 < 0.5;
      text(g, neg ? '⊖' : '⊕', X(x + 0.0175), Y(y) + 5, neg ? P.c : P.bad, 'center', sans(wide ? 14 : 11, 400));
    }
    g.strokeStyle = P.ink; g.lineWidth = 2; g.strokeRect(xl, yt, xr - xl, yb - yt);
    text(g, 'p', X(0.04), yt - 10, P.bad, 'left', sans(15, 800)); text(g, 'n', X(0.96), yt - 10, P.c, 'right', sans(15, 800));
    text(g, L.zone, X(0.5), yt - 10, P.mut, 'center', mono(11));
    holes.forEach(p => { g.strokeStyle = P.bad; g.lineWidth = 2; g.beginPath(); g.arc(X(p.x), Y(p.y), 5, 0, 7); g.stroke(); });
    els.forEach(p => { g.fillStyle = P.c; g.beginPath(); g.arc(X(p.x), Y(p.y), 4.5, 0, 7); g.fill(); });
    flashes.forEach(f => { g.fillStyle = `rgba(255,200,60,${1 - f.t / 0.4})`; g.beginPath(); g.arc(X(f.x), Y(f.y), 4 + f.t * 30, 0, 7); g.fill(); });
    // цепь и источник
    const wy = yb + (wide ? 40 : 34), mx = (xl + xr) / 2;
    g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(xl, (yt + yb) / 2); g.lineTo(xl - 10, (yt + yb) / 2); g.lineTo(xl - 10, wy); g.lineTo(mx - 10, wy);
    g.moveTo(mx + 10, wy); g.lineTo(xr + 10, wy); g.lineTo(xr + 10, (yt + yb) / 2); g.lineTo(xr, (yt + yb) / 2); g.stroke();
    if (Math.abs(u) > 0.001) {
      const left = u > 0; // «+» слева (к p) при прямом включении
      g.lineWidth = 3; g.beginPath(); g.moveTo(mx + (left ? -10 : 10), wy - 14); g.lineTo(mx + (left ? -10 : 10), wy + 14); g.stroke();
      g.lineWidth = 6; g.beginPath(); g.moveTo(mx + (left ? 10 : -10), wy - 7); g.lineTo(mx + (left ? 10 : -10), wy + 7); g.stroke();
      text(g, '+', mx + (left ? -22 : 22), wy - 10, P.bad, 'center', sans(15, 800)); text(g, '−', mx + (left ? 22 : -22), wy - 10, P.c, 'center', sans(15, 800));
    }
    text(g, `I ${I < 0.05 ? '≈ 0' : '= ' + fmt(I, 1)} мА`, xr, wy + 22, P.ink, 'right', mono(12, 700));
    text(g, u > 0.001 ? L.fwd : u < -0.001 ? L.rev : L.zero, xl, wy + 22, u > 0.5 ? P.ok : P.ink, 'left', sans(13, 700));
    // ВАХ
    const gl = wide ? W * 0.68 : 48, gr = W - 14, gt = wide ? 30 : H * 0.62, gb = H - 26;
    const GX = (v: number) => gl + (gr - gl) * (v + 3) / 4, GY = (i: number) => gb - (gb - gt) * i / IMAX;
    g.strokeStyle = P.line; g.lineWidth = 1;
    for (let v = -3; v <= 1; v++) { g.beginPath(); g.moveTo(GX(v), gt); g.lineTo(GX(v), gb); g.stroke(); text(g, String(v), GX(v), gb + 15, P.mut, 'center', mono(10)); }
    for (let i = 0; i <= 30; i += 10) text(g, String(i), gl - 5, GY(i) + 4, P.mut, 'right', mono(10));
    g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(GX(0), gt); g.lineTo(GX(0), gb); g.moveTo(gl, gb); g.lineTo(gr, gb); g.stroke();
    text(g, `${L.vac} · I, мА`, gl, gt - 8, P.ink, 'left', mono(11)); text(g, 'U, В', gr, gb - 6, P.ink, 'right', mono(11));
    g.strokeStyle = P.c; g.lineWidth = 2.5; g.beginPath();
    for (let k = 0; k <= 160; k++) { const v = -3 + 4 * k / 160; const y = GY(Math.min(IMAX, cur(v))); k ? g.lineTo(GX(v), y) : g.moveTo(GX(v), y); } g.stroke();
    g.fillStyle = P.or; g.beginPath(); g.arc(GX(u), GY(Math.min(IMAX, I)), 6, 0, 7); g.fill();
    out.textContent = `${L.zone}: ${Math.round(w / 0.12 * 100)}% · ${L.holes}, ${L.els}`;
  });
  onTheme(redraw);
  const move = (dt: number) => {
    const u = U.get(), I = cur(u), w = width(u), drift = Math.min(1, I / IMAX) * 0.5, open = I > 0.3;
    const step = (p: Pt, h: boolean) => {
      p.vx += (Math.random() - 0.5) * 2.4 * dt; p.vy += (Math.random() - 0.5) * 2.4 * dt; p.vx *= 0.96; p.vy *= 0.96;
      p.x += (p.vx + (h ? drift : -drift)) * dt; p.y += p.vy * dt;
      if (p.y < 0 || p.y > 1) { p.vy = -p.vy; p.y = Math.max(0, Math.min(1, p.y)); }
      const edge = h ? 0.5 - w / 2 : 0.5 + w / 2;
      if (h ? p.x < 0 : p.x > 1) { p.x = h ? 0 : 1; p.vx = -p.vx; }
      if (!open) { if (h ? p.x > edge : p.x < edge) { p.x = edge; p.vx = -Math.abs(p.vx) * (h ? 1 : -1); } }
      else if (h ? p.x > 0.5 + w / 2 + 0.04 : p.x < 0.5 - w / 2 - 0.04) {
        flashes.push({ x: p.x, y: p.y, t: 0 });
        p.x = h ? 0.01 : 0.99; p.y = Math.random(); p.vx = 0;
      }
    };
    holes.forEach(p => step(p, true)); els.forEach(p => step(p, false));
    flashes.forEach(f => (f.t += dt)); flashes = flashes.filter(f => f.t < 0.4);
  };
  const anim = animator(c, dt => { move(dt); redraw(); });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { U.set(0); redraw(); };
  for (let i = 0; i < 30; i++) move(0.03);
  redraw();
}
