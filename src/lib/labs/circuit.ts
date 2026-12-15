// Тема 18: закон Ома. Электроны бегут по цепи, амперметр и вольтметр показывают I и U.
import { LT, shell, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';

const T = {
  kk: { t: 'Ом заңы: тізбектегі ток', U: 'Кернеу U', R: 'Кедергі R', cur: 'ток бағыты', el: 'электрондар',
    hint: 'Кернеуді арттырсаңыз ток артады, кедергіні арттырсаңыз азаяды: I = U/R. Электрондар «−» полюстен «+» полюске қарай қозғалады, ал токтың бағыты керісінше алынған.' },
  ru: { t: 'Закон Ома: ток в цепи', U: 'Напряжение U', R: 'Сопротивление R', cur: 'направление тока', el: 'электроны',
    hint: 'Больше напряжение, больше ток. Больше сопротивление, меньше ток: I = U/R. Электроны движутся от «−» к «+», а за направление тока принято обратное.' },
  en: { t: 'Ohm’s law: current in a circuit', U: 'Voltage U', R: 'Resistance R', cur: 'current direction', el: 'electrons',
    hint: 'Higher voltage, larger current. Higher resistance, smaller current: I = U/R. Electrons move from “−” to “+”, and the opposite direction is taken as the direction of the current.' },
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let s = 0;
  const U = slider(ctl, L.U, 0, 12, 0.5, 6, v => `${fmt(v)} В`, () => redraw());
  const R = slider(ctl, L.R, 1, 20, 1, 4, v => `${v} Ом`, () => redraw());
  const out = info(ctl);
  const I = () => U.get() / R.get();
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.85 : 0.5), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const l = W * 0.12, r = W * 0.88, t = H * 0.16, b = H * 0.72;
    // путь по прямоугольнику по часовой стрелке от батареи (лево-низ)
    const per = 2 * (r - l + b - t);
    const at = (d: number) => {
      d = ((d % per) + per) % per;
      if (d < b - t) return [l, b - d];
      d -= b - t; if (d < r - l) return [l + d, t];
      d -= r - l; if (d < b - t) return [r, t + d];
      d -= b - t; return [r - d, b];
    };
    g.strokeStyle = COL.INK; g.lineWidth = 3; g.strokeRect(l, t, r - l, b - t);
    // батарея слева
    const by = (t + b) / 2;
    g.fillStyle = COL.CARD; g.fillRect(l - 14, by - 16, 28, 32);
    g.lineWidth = 3; g.beginPath(); g.moveTo(l - 16, by - 8); g.lineTo(l + 16, by - 8); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(l - 8, by + 8); g.lineTo(l + 8, by + 8); g.stroke();
    text(g, '+', l - 26, by - 4, COL.RED, 'center', '700 16px Inter, sans-serif');
    text(g, '−', l - 26, by + 14, COL.BLUE, 'center', '700 16px Inter, sans-serif');
    // резистор справа, светится от мощности
    const P = U.get() * I(), glow = Math.min(1, P / 40);
    g.fillStyle = `rgba(232,119,46,${0.15 + glow * 0.85})`; g.strokeStyle = COL.INK; g.lineWidth = 2;
    g.fillRect(r - 12, by - 34, 24, 68); g.strokeRect(r - 12, by - 34, 24, 68);
    text(g, 'R', r + 20, by + 4, COL.INK, 'left', '700 14px Inter, sans-serif');
    // амперметр сверху
    const ax = (l + r) / 2;
    g.fillStyle = COL.CARD; g.beginPath(); g.arc(ax, t, 18, 0, 7); g.fill(); g.stroke();
    text(g, 'A', ax, t + 5, COL.INK, 'center', '700 15px Inter, sans-serif');
    text(g, `${fmt(I(), 2)} A`, ax, t - 26, COL.INK, 'center', '600 13px "JetBrains Mono", monospace');
    // вольтметр параллельно резистору
    const vx = r - 60;
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(r, by - 46); g.lineTo(vx, by - 46); g.lineTo(vx, by + 46); g.lineTo(r, by + 46); g.stroke();
    g.fillStyle = COL.CARD; g.beginPath(); g.arc(vx, by, 18, 0, 7); g.fill(); g.stroke();
    text(g, 'V', vx, by + 5, COL.INK, 'center', '700 15px Inter, sans-serif');
    text(g, `${fmt(U.get())} В`, vx - 26, by + 4, COL.INK, 'right', '600 13px "JetBrains Mono", monospace');
    // ток идёт по часовой стрелке (от «+»), электроны движутся против неё
    g.fillStyle = COL.BLUE;
    const n = 28;
    for (let i = 0; i < n; i++) { const [x, y] = at(per * i / n - s); g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
    // стрелка тока на нижнем проводе: справа налево
    arrow(g, l + 100, b + 22, l + 40, b + 22, COL.OR, 2);
    text(g, 'I', l + 70, b + 40, COL.OR, 'center', '700 13px Inter, sans-serif');
    text(g, `● ${L.el}`, l, H - 8, COL.BLUE); text(g, `← I: ${L.cur}`, r, H - 8, COL.OR, 'right');
    out.textContent = `I = U/R = ${fmt(U.get())}/${R.get()} = ${fmt(I(), 2)} A · P = UI = ${fmt(P, 1)} Вт`;
  });
  const anim = animator(c, dt => { s += dt * I() * 25; redraw(); });
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
