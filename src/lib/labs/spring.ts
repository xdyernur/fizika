// Тема 11: пружинный маятник и график x(t).
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Серіппелі маятник және x(t) графигі', m: 'Масса m', k: 'Қатаңдық k',
    hint: 'Масса артса, тербеліс баяулайды, серіппе қатаңырақ болса, жиілейді. Период T = 2π√(m/k), амплитудаға тәуелді емес.' },
  ru: { t: 'Пружинный маятник и график x(t)', m: 'Масса m', k: 'Жёсткость k',
    hint: 'Больше масса, колебания медленнее. Жёстче пружина, колебания чаще. Период T = 2π√(m/k) не зависит от амплитуды.' },
  en: { t: 'Spring pendulum and the x(t) graph', m: 'Mass m', k: 'Stiffness k',
    hint: 'More mass, slower oscillations. A stiffer spring, faster oscillations. The period T = 2π√(m/k) does not depend on the amplitude.' },
};
const TW = 6;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0;
  const m = slider(ctl, L.m, 0.1, 2, 0.1, 0.5, v => `${fmt(v)} кг`, () => reset());
  const k = slider(ctl, L.k, 5, 100, 5, 20, v => `${v} Н/м`, () => reset());
  const out = info(ctl);
  const per = () => 2 * Math.PI * Math.sqrt(m.get() / k.get()), x = (tt: number) => Math.cos(2 * Math.PI * tt / per());
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.9 : 0.5), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const top = 20, sh = H * 0.36, cy = top + sh / 2, cx = W / 2, A = Math.min(W * 0.28, 150);
    // стена, пружина, груз
    g.fillStyle = COL.INK; g.fillRect(16, top, 6, sh);
    g.fillStyle = COL.LINE; g.fillRect(16, top + sh - 4, W - 32, 4);
    const bx = cx + A * x(t), n = 14;
    g.strokeStyle = COL.MUT; g.lineWidth = 2; g.beginPath(); g.moveTo(22, cy);
    for (let i = 1; i < n; i++) g.lineTo(22 + (bx - 30 - 22) * i / n, cy + (i % 2 ? -12 : 12));
    g.lineTo(bx - 30, cy); g.stroke();
    g.fillStyle = COL.BLUE; g.fillRect(bx - 30, cy - 22, 60, 44);
    text(g, `${fmt(m.get())} кг`, bx, cy + 4, '#fff', 'center', '600 12px Inter, sans-serif');
    g.setLineDash([3, 4]); g.strokeStyle = COL.MUT; g.lineWidth = 1;
    for (const p of [-A, 0, A]) { g.beginPath(); g.moveTo(cx + p, top); g.lineTo(cx + p, top + sh); g.stroke(); }
    g.setLineDash([]);
    text(g, '−A', cx - A, top + sh + 14, COL.MUT, 'center'); text(g, '0', cx, top + sh + 14, COL.MUT, 'center'); text(g, 'A', cx + A, top + sh + 14, COL.MUT, 'center');
    // график
    const gl = 40, gr = W - 16, gt = top + sh + 30, gb = H - 22, gm = (gt + gb) / 2;
    const X = (tt: number) => gl + (gr - gl) * tt / TW, Y = (v: number) => gm - v * (gb - gt) / 2 * 0.9;
    g.strokeStyle = COL.LINE; for (let s = 0; s <= TW; s++) { g.beginPath(); g.moveTo(X(s), gt); g.lineTo(X(s), gb); g.stroke(); text(g, String(s), X(s), gb + 14, COL.MUT, 'center'); }
    g.strokeStyle = COL.INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.moveTo(gl, gm); g.lineTo(gr, gm); g.stroke();
    text(g, 'x', gl + 5, gt + 10, COL.INK); text(g, 't, ' + L.s, gr, gm - 6, COL.INK, 'right');
    const tw = t % TW;
    g.strokeStyle = COL.BLUE; g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i <= 200; i++) { const tt = tw * i / 200; i ? g.lineTo(X(tt), Y(x(tt + t - tw))) : g.moveTo(X(tt), Y(x(tt + t - tw))); } g.stroke();
    g.fillStyle = COL.OR; g.beginPath(); g.arc(X(tw), Y(x(t)), 5, 0, 7); g.fill();
    out.textContent = `T = 2π√(m/k) = ${fmt(per(), 2)} ${L.s} · ν = 1/T = ${fmt(1 / per(), 2)} Гц`;
  });
  const anim = animator(c, dt => { t += dt; redraw(); });
  function reset() { t = 0; redraw(); }
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = reset;
  redraw();
}
