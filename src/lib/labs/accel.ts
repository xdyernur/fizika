// Тема 2: равноускоренное движение. Графики υ(t) и x(t), площадь под υ(t) — перемещение.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';

const T = {
  kk: { t: 'Үдемелі қозғалыс: υ(t) және x(t) графиктері', v0: 'Бастапқы υ₀', a: 'Үдеу a',
    hint: 'Үдеуді теріс етсеңіз, дене тежеледі, тоқтайды, сосын кері жүреді. υ(t) графигінің астындағы боялған аудан орын ауыстыруға тең.' },
  ru: { t: 'Равноускоренное движение: графики υ(t) и x(t)', v0: 'Начальная υ₀', a: 'Ускорение a',
    hint: 'Сделайте ускорение отрицательным: тело тормозит, останавливается и едет обратно. Закрашенная площадь под графиком υ(t) равна перемещению.' },
  en: { t: 'Uniformly accelerated motion: graphs υ(t) and x(t)', v0: 'Initial υ₀', a: 'Acceleration a',
    hint: 'Make the acceleration negative: the body slows down, stops and moves back. The shaded area under the υ(t) graph equals the displacement.' },
};
const TM = 8;
const nice = (lo: number, hi: number) => { const st = [1, 2, 5, 10, 20, 25, 50, 100].find(s => (hi - lo) / s <= 6) || 100; return { lo: Math.floor(lo / st) * st, hi: Math.ceil(hi / st) * st, st }; };

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0;
  const v0 = slider(ctl, L.v0, -10, 10, 1, 2, v => `${v} ${L.ms}`, () => reset());
  const ac = slider(ctl, L.a, -3, 3, 0.5, 1.5, v => `${fmt(v)} м/с²`, () => reset());
  const out = info(ctl);
  const vt = (tt: number) => v0.get() + ac.get() * tt, xt = (tt: number) => v0.get() * tt + ac.get() * tt * tt / 2;

  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.25 : 0.6), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const wide = W >= 520;
    // диапазоны
    let xl = 0, xh = 0, vl = 0, vh = 0;
    for (let i = 0; i <= 40; i++) { const tt = TM * i / 40, x = xt(tt), v = vt(tt); xl = Math.min(xl, x); xh = Math.max(xh, x); vl = Math.min(vl, v); vh = Math.max(vh, v); }
    const XR = nice(xl, Math.max(xh, xl + 5)), VR = nice(vl, Math.max(vh, vl + 2));
    // дорога
    const rl = 40, rr = W - 16, ry = 44, RX = (x: number) => rl + (rr - rl) * (x - XR.lo) / (XR.hi - XR.lo);
    g.fillStyle = COL.LINE; g.fillRect(rl, ry + 12, rr - rl, 5);
    for (let x = XR.lo; x <= XR.hi; x += XR.st) text(g, String(x), RX(x), ry + 32, COL.MUT, 'center');
    const cx = RX(xt(t)), v = vt(t);
    g.fillStyle = COL.BLUE; g.beginPath(); g.roundRect(cx - 16, ry - 6, 32, 14, 4); g.fill();
    g.fillStyle = COL.INK; g.beginPath(); g.arc(cx - 9, ry + 9, 4, 0, 7); g.arc(cx + 9, ry + 9, 4, 0, 7); g.fill();
    if (Math.abs(v) > 0.05) arrow(g, cx, ry - 16, cx + v * 3.2, ry - 16, COL.OR, 2.2);
    // две панели
    const top = 100, pad = 34;
    const panels = wide
      ? [{ l: 46, r: W / 2 - 14, t: top, b: H - 26 }, { l: W / 2 + 40, r: W - 16, t: top, b: H - 26 }]
      : [{ l: 46, r: W - 16, t: top, b: top + (H - top) / 2 - pad }, { l: 46, r: W - 16, t: top + (H - top) / 2 + 6, b: H - 26 }];
    const plot = (p: typeof panels[0], R: ReturnType<typeof nice>, f: (tt: number) => number, name: string, area: boolean) => {
      const X = (tt: number) => p.l + (p.r - p.l) * tt / TM, Y = (y: number) => p.b - (p.b - p.t) * (y - R.lo) / (R.hi - R.lo);
      g.strokeStyle = COL.LINE; g.lineWidth = 1;
      for (let y = R.lo; y <= R.hi + 1e-9; y += R.st) { g.beginPath(); g.moveTo(p.l, Y(y)); g.lineTo(p.r, Y(y)); g.stroke(); text(g, String(y), p.l - 5, Y(y) + 4, COL.MUT, 'right'); }
      for (let k = 0; k <= TM; k += 2) text(g, String(k), X(k), p.b + 14, COL.MUT, 'center');
      g.strokeStyle = COL.INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(p.l, p.t); g.lineTo(p.l, p.b); g.lineTo(p.r, p.b); g.stroke();
      g.beginPath(); g.moveTo(p.l, Y(0)); g.lineTo(p.r, Y(0)); g.stroke();
      text(g, name, p.l + 5, p.t + 10, COL.INK); text(g, 't, ' + L.s, p.r, p.b - 5, COL.INK, 'right');
      if (area) {
        g.beginPath(); g.moveTo(X(0), Y(0));
        for (let i = 0; i <= 50; i++) { const tt = t * i / 50; g.lineTo(X(tt), Y(f(tt))); }
        g.lineTo(X(t), Y(0)); g.closePath(); g.fillStyle = 'rgba(31,79,209,.16)'; g.fill();
      }
      g.setLineDash([4, 4]); g.strokeStyle = COL.MUT; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i <= 60; i++) { const tt = TM * i / 60; i ? g.lineTo(X(tt), Y(f(tt))) : g.moveTo(X(tt), Y(f(tt))); } g.stroke(); g.setLineDash([]);
      g.strokeStyle = COL.BLUE; g.lineWidth = 3; g.beginPath();
      for (let i = 0; i <= 60; i++) { const tt = t * i / 60; i ? g.lineTo(X(tt), Y(f(tt))) : g.moveTo(X(tt), Y(f(tt))); } g.stroke();
      g.fillStyle = COL.OR; g.beginPath(); g.arc(X(t), Y(f(t)), 5, 0, 7); g.fill();
    };
    plot(panels[0], VR, vt, 'υ, ' + L.ms, true);
    plot(panels[1], XR, xt, 'x, ' + L.m, false);
    out.textContent = `υ = υ₀ + at = ${fmt(v)} ${L.ms} · x = υ₀t + at²/2 = ${fmt(xt(t))} ${L.m}   (t = ${fmt(t)} ${L.s})`;
  });
  const anim = animator(c, dt => { t = Math.min(TM, t + dt); if (t >= TM) anim.pause(); redraw(); }, false);
  function reset() { t = 0; anim.pause(); redraw(); }
  playButton(btns, anim, L.go, L.pause).addEventListener('click', () => { if (anim.playing && t >= TM) t = 0; });
  button(btns, L.reset, true).onclick = reset;
  redraw();
}
