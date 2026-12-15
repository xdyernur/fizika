// Тема 19: мощность тока. Две лампы (40 Вт и 100 Вт) последовательно и параллельно.
import { LT, shell, type LabLang } from './i18n';
import { fmt, canvas, slider, seg, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Қай шам жарығырақ жанады?', modes: ['Тізбектей', 'Параллель'], U: 'Кернеу U', rated: 'номинал',
    hint: 'Шамдар 220 В-қа есептелген: 40 Вт және 100 Вт. Параллель жалғағанда әр шамға толық кернеу түседі, сондықтан 100 Вт-тық шам жарығырақ. Тізбектей жалғағанда ток бірдей, ал P = I²R, сондықтан кедергісі үлкен 40 Вт-тық шам жарығырақ жанады! Джоуль–Ленц заңы: Q = I²Rt.' },
  ru: { t: 'Какая лампа горит ярче?', modes: ['Последовательно', 'Параллельно'], U: 'Напряжение U', rated: 'номинал',
    hint: 'Лампы рассчитаны на 220 В: 40 Вт и 100 Вт. При параллельном соединении на каждую лампу приходится полное напряжение, поэтому ярче лампа на 100 Вт. При последовательном ток одинаковый, а P = I²R, поэтому ярче горит лампа 40 Вт, у неё сопротивление больше! Закон Джоуля–Ленца: Q = I²Rt.' },
  en: { t: 'Which bulb shines brighter?', modes: ['In series', 'In parallel'], U: 'Voltage U', rated: 'rated',
    hint: 'The bulbs are rated for 220 V: 40 W and 100 W. In parallel each bulb gets the full voltage, so the 100 W bulb is brighter. In series the current is the same and P = I²R, so the 40 W bulb is brighter because its resistance is larger! Joule–Lenz law: Q = I²Rt.' },
};
const PN = [40, 100], R = PN.map(p => 220 * 220 / p); // 1210 и 484 Ом

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let mode = 0; const ph = [0, 0, 0];
  const box = document.createElement('div'); ctl.before(box);
  seg(box, L.modes, 0, i => { mode = i; redraw(); });
  const U = slider(ctl, L.U, 0, 220, 10, 220, v => `${v} В`, () => redraw());
  const out = info(ctl);
  const calc = () => {
    const u = U.get();
    if (mode === 0) { const I = u / (R[0] + R[1]); return { I: [I, I], P: R.map(r => I * I * r), It: I }; }
    const I = R.map(r => u / r); return { I, P: R.map(r => u * u / r), It: I[0] + I[1] };
  };
  const bulb = (g: CanvasRenderingContext2D, x: number, y: number, Pw: number, i: number) => {
    const P = pal(), b = Math.min(1, Pw / 100) ** 0.6, r = 22;
    if (b > 0.02) { const gr = g.createRadialGradient(x, y, 2, x, y, r * 3.2); gr.addColorStop(0, `rgba(255,214,90,${0.9 * b})`); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 3.2, 0, 7); g.fill(); }
    g.fillStyle = P.card; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = `rgba(255,214,90,${b})`; g.fill();
    g.strokeStyle = P.ink; g.lineWidth = 2; g.stroke();
    g.strokeStyle = b > 0.3 ? '#C2410C' : P.mut; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 12, y + 6);
    for (let k = 0; k < 6; k++) g.lineTo(x - 10 + k * 4, y + (k % 2 ? -6 : 2)); g.lineTo(x + 12, y + 6); g.stroke();
    text(g, g.canvas.clientWidth < 480 ? `${PN[i]} Вт` : `${PN[i]} Вт ${L.rated}`, x, y + r + 16, P.mut, 'center', mono(11));
    text(g, `P = ${fmt(Pw, 1)} Вт`, x, y - r - 10, P.ink, 'center', mono(12, 700));
  };
  // точки на проводе: электроны движутся по ломаной
  const dots = (g: CanvasRenderingContext2D, path: [number, number][], s: number, col: string) => {
    const segs = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), tot = segs.reduce((a, b) => a + b, 0);
    g.fillStyle = col;
    for (let d = ((s % 26) + 26) % 26; d < tot; d += 26) {
      let k = 0, dd = d; while (dd > segs[k]) dd -= segs[k++];
      const f = dd / segs[k], [x1, y1] = path[k], [x2, y2] = path[k + 1];
      g.beginPath(); g.arc(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 3, 0, 7); g.fill();
    }
  };
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.95 : 0.55), (g, W, H) => {
    const P = pal(), r = calc();
    g.clearRect(0, 0, W, H);
    const l = W * 0.1, rr = W * 0.9, t = H * 0.2, m = H * 0.55, b = H * 0.86, bx = W / 2;
    g.strokeStyle = P.ink; g.lineWidth = 3;
    const line = (p: [number, number][]) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const dc = alpha(P.c, 0.85);
    let b1: [number, number], b2: [number, number];
    if (mode === 0) {
      const loop: [number, number][] = [[l, b], [l, t], [rr, t], [rr, b], [l, b]];
      line(loop); dots(g, loop, ph[0], dc);
      b1 = [l + (rr - l) * 0.27, t]; b2 = [l + (rr - l) * 0.73, t];
    } else {
      const br1: [number, number][] = [[l, m], [l, t], [rr, t], [rr, m]], br2: [number, number][] = [[l, m], [rr, m]], main: [number, number][] = [[rr, m], [rr, b], [l, b], [l, m]];
      line(br1); line(br2); line(main);
      dots(g, br1, ph[0], dc); dots(g, br2, ph[1], dc); dots(g, main, ph[2], dc);
      g.fillStyle = P.ink; [[l, m], [rr, m]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); });
      b1 = [bx, t]; b2 = [bx, m];
    }
    // источник на нижнем проводе
    g.fillStyle = P.card; g.fillRect(bx - 18, b - 18, 36, 36);
    g.strokeStyle = P.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(bx - 4, b - 16); g.lineTo(bx - 4, b + 16); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(bx + 6, b - 9); g.lineTo(bx + 6, b + 9); g.stroke();
    text(g, `U = ${U.get()} В`, bx, b + 34 > H ? b - 26 : b + 34, P.ink, 'center', mono(12, 700));
    bulb(g, b1[0], b1[1], r.P[0], 0); bulb(g, b2[0], b2[1], r.P[1], 1);
    const win = r.P[0] > r.P[1] + 0.01 ? 0 : r.P[1] > r.P[0] + 0.01 ? 1 : -1;
    if (win >= 0 && U.get() > 0) text(g, '★', (win ? b2 : b1)[0] + 34, (win ? b2 : b1)[1] - 18, P.or, 'center', sans(18, 700));
    out.innerHTML = (mode === 0
      ? `I = U/(R₁+R₂) = ${fmt(r.It, 3)} A · P = I²R`
      : `I₁ = ${fmt(r.I[0], 3)} A, I₂ = ${fmt(r.I[1], 3)} A · P = U²/R`)
      + `<br>R₁ = ${Math.round(R[0])} Ом, R₂ = ${Math.round(R[1])} Ом · Q₁ = ${Math.round(r.P[0] * 60)} Дж, Q₂ = ${Math.round(r.P[1] * 60)} Дж ${lang !== 'kk' ? 'за 1 мин' : '1 минутта'}`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => { const r = calc(), k = 220; if (mode === 0) ph[0] += dt * r.It * k; else { ph[0] += dt * r.I[0] * k; ph[1] += dt * r.I[1] * k; ph[2] += dt * r.It * k; } redraw(); });
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
