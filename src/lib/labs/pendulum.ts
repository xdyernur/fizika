// Тема 9: маятник и превращение энергии.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, check, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Маятник: потенциалдық және кинетикалық энергия', A: 'Бастапқы бұрыш', len: 'Жіп ұзындығы', fr: 'Ауа кедергісі',
    Ek: 'Eк', Ep: 'Eп', E: 'E', hint: 'Жүкті жоғарыдан жібереміз. Төменгі нүктеде Eп нөлге тең, бар энергия кинетикалық. Кедергі жоқ кезде толық энергия E тұрақты. «Ауа кедергісін» қоссаңыз, E азаяды: энергия жылуға айналады.' },
  ru: { t: 'Маятник: потенциальная и кинетическая энергия', A: 'Начальный угол', len: 'Длина нити', fr: 'Сопротивление воздуха',
    Ek: 'Eк', Ep: 'Eп', E: 'E', hint: 'Груз отпускают с высоты. В нижней точке Eп равна нулю, вся энергия кинетическая. Без сопротивления полная энергия E постоянна. Включите «Сопротивление воздуха», и E будет уменьшаться: энергия переходит в тепло.' },
  en: { t: 'Pendulum: potential and kinetic energy', A: 'Initial angle', len: 'String length', fr: 'Air resistance',
    Ek: 'Eₖ', Ep: 'Eₚ', E: 'E', hint: 'The weight is released from a height. At the lowest point Eₚ is zero and all the energy is kinetic. Without resistance the total energy E is constant. Turn on “Air resistance” and E will decrease: the energy turns into heat.' },
};
const G = 9.8, M = 1;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let th = 0, om = 0, fric = false;
  const A = slider(ctl, L.A, 10, 70, 5, 45, v => `${v}°`, () => reset());
  const Ln = slider(ctl, L.len, 0.5, 2, 0.1, 1.5, v => `${fmt(v)} ${L.m}`, () => reset());
  const out = info(ctl);
  const E0 = () => M * G * Ln.get() * (1 - Math.cos(A.get() * Math.PI / 180));

  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.75 : 0.5), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const barW = Math.min(170, W * 0.3), pw = W - barW;
    const len = Ln.get(), px = pw / 2, py = 24, lp = len / 2 * Math.min(H - 70, (pw / 2 - 20) / 0.94);
    const bx = px + lp * Math.sin(th), by = py + lp * Math.cos(th);
    // опора и дуга
    g.fillStyle = COL.INK; g.fillRect(px - 40, py - 6, 80, 5);
    const a0 = A.get() * Math.PI / 180;
    g.setLineDash([3, 4]); g.strokeStyle = COL.LINE; g.lineWidth = 1.5;
    g.beginPath(); g.arc(px, py, lp, Math.PI / 2 - a0, Math.PI / 2 + a0); g.stroke();
    g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + lp + 18); g.stroke(); g.setLineDash([]);
    // нулевой уровень
    g.strokeStyle = COL.MUT; g.lineWidth = 1; g.beginPath(); g.moveTo(px - lp * 0.9, py + lp + 14); g.lineTo(px + lp * 0.9, py + lp + 14); g.stroke();
    text(g, 'h = 0', px - lp * 0.9, py + lp + 28, COL.MUT, 'left');
    // высота
    const hpx = (py + lp) - by;
    if (hpx > 4) { g.strokeStyle = COL.OR; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx + 18, by); g.lineTo(bx + 18, py + lp); g.stroke(); text(g, 'h', bx + 23, by + hpx / 2 + 4, COL.OR, 'left', '600 13px Inter, sans-serif'); }
    g.strokeStyle = COL.INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(bx, by); g.stroke();
    g.fillStyle = COL.BLUE; g.beginPath(); g.arc(bx, by, 13, 0, 7); g.fill();
    // столбики энергии
    const e0 = E0(), h = len * (1 - Math.cos(th)), Ep = M * G * h, Ek = 0.5 * M * (len * om) ** 2, E = Ep + Ek;
    const bt = 30, bb = H - 34, bh = bb - bt, cw = (barW - 30) / 3;
    [[L.Ek, Ek, COL.BLUE], [L.Ep, Ep, COL.OR], [L.E, E, COL.INK]].forEach(([n, v, col], i) => {
      const x = pw + 10 + i * (cw + 5), hh = bh * Math.min(1, (v as number) / e0);
      g.fillStyle = COL.SOFT; g.fillRect(x, bt, cw, bh);
      g.fillStyle = col as string; g.fillRect(x, bb - hh, cw, hh);
      text(g, n as string, x + cw / 2, bb + 16, COL.INK, 'center', '600 13px Inter, sans-serif');
      text(g, fmt(v as number, 1), x + cw / 2, bt - 8, COL.MUT, 'center', (cw < 40 ? '9px' : '11px') + ' "JetBrains Mono", monospace');
    });
    out.textContent = `Eп = mgh = ${fmt(Ep, 2)} ${lang !== 'kk' ? 'Дж' : 'Дж'} · Eк = mυ²/2 = ${fmt(Ek, 2)} ${lang !== 'kk' ? 'Дж' : 'Дж'} · E = ${fmt(E, 2)} ${lang !== 'kk' ? 'Дж' : 'Дж'}   (m = 1 ${lang !== 'kk' ? 'кг' : 'кг'})`;
  });

  const anim = animator(c, dt => {
    const n = 20, h = dt / n, k = G / Ln.get(), b = fric ? 0.35 : 0;
    for (let i = 0; i < n; i++) { om += (-k * Math.sin(th) - b * om) * h; th += om * h; }
    redraw();
  });
  function reset() { th = A.get() * Math.PI / 180; om = 0; redraw(); }
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = reset;
  check(btns, L.fr, v => { fric = v; });
  reset();
}
