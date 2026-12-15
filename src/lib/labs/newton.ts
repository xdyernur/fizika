// Тема 4: второй закон Ньютона. Тележку тянут силой F, мешает трение.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';

const T = {
  kk: { t: 'Ньютонның екінші заңы: a = F/m', F: 'Тарту күші F', m: 'Масса m', mu: 'Үйкеліс μ', rest: 'Дене орнынан қозғалмайды: F ≤ μmg',
    hint: 'Күшті арттырсаңыз үдеу артады, массаны арттырсаңыз азаяды. Тарту күші үйкеліс күшінен аз болса, дене тыныштықта қалады.' },
  ru: { t: 'Второй закон Ньютона: a = F/m', F: 'Сила тяги F', m: 'Масса m', mu: 'Трение μ', rest: 'Тело не сдвигается: F ≤ μmg',
    hint: 'Больше сила, больше ускорение. Больше масса, меньше ускорение. Если сила тяги не больше силы трения, тело стоит на месте.' },
  en: { t: 'Newton’s second law: a = F/m', F: 'Pulling force F', m: 'Mass m', mu: 'Friction μ', rest: 'The body does not move: F ≤ μmg',
    hint: 'More force, more acceleration. More mass, less acceleration. If the pulling force is not greater than friction, the body stays at rest.' },
};
const G = 10;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let x = 0, v = 0;
  const F = slider(ctl, L.F, 0, 40, 1, 20, v => `${v} Н`, () => redraw());
  const m = slider(ctl, L.m, 1, 10, 1, 4, v => `${v} кг`, () => redraw());
  const mu = slider(ctl, L.mu, 0, 0.6, 0.05, 0.2, v => fmt(v, 2), () => redraw());
  const out = info(ctl);
  const forces = () => {
    const mg = m.get() * G, fmax = mu.get() * mg, f = v > 1e-6 ? fmax : Math.min(F.get(), fmax);
    return { mg, f, a: v > 1e-6 || F.get() > fmax ? (F.get() - f) / m.get() : 0 };
  };
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.75 : 0.42), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const gy = H * 0.66, cx = W * 0.45, k = 3.2, { mg, f, a } = forces();
    // земля с бегущими штрихами
    g.fillStyle = COL.LINE; g.fillRect(0, gy, W, 6);
    g.strokeStyle = COL.MUT; g.lineWidth = 1;
    const off = (x * 40) % 30;
    for (let s = -off; s < W; s += 30) { g.beginPath(); g.moveTo(s, gy + 6); g.lineTo(s - 8, gy + 16); g.stroke(); }
    // тележка
    const bw = 60 + m.get() * 6, bh = 34 + m.get() * 2;
    g.fillStyle = COL.BLUE; g.beginPath(); g.roundRect(cx - bw / 2, gy - bh - 10, bw, bh, 6); g.fill();
    g.fillStyle = COL.INK; g.beginPath(); g.arc(cx - bw / 3, gy - 6, 7, 0, 7); g.arc(cx + bw / 3, gy - 6, 7, 0, 7); g.fill();
    text(g, `${m.get()} кг`, cx, gy - bh / 2 - 6, '#fff', 'center', '600 13px Inter, sans-serif');
    const my = gy - bh / 2 - 10;
    arrow(g, cx + bw / 2, my, cx + bw / 2 + F.get() * k, my, COL.BLUE, 3);
    if (F.get()) text(g, 'F', cx + bw / 2 + F.get() * k + 6, my + 4, COL.BLUE, 'left', '700 14px Inter, sans-serif');
    if (f > 0.01) { arrow(g, cx - bw / 2, gy - 2, cx - bw / 2 - f * k, gy - 2, COL.OR, 3); text(g, 'Fүйк'.replace('үйк', lang !== 'kk' ? 'тр' : 'үйк'), cx - bw / 2 - f * k - 6, gy - 8, COL.OR, 'right', '700 13px Inter, sans-serif'); }
    const vk = Math.min(1.4, 40 / mg);
    arrow(g, cx, gy - bh / 2 - 10, cx, gy - bh / 2 - 10 + mg * vk, COL.MUT, 2); text(g, 'mg', cx + 6, gy - bh / 2 + mg * vk - 4, COL.MUT, 'left', '600 12px Inter, sans-serif');
    arrow(g, cx, gy - bh - 10, cx, gy - bh - 10 - mg * vk, COL.MUT, 2); text(g, 'N', cx + 6, gy - bh - 10 - mg * vk + 10, COL.MUT, 'left', '600 12px Inter, sans-serif');
    out.textContent = a === 0 && v < 1e-6 ? L.rest + ` (${F.get()} ≤ ${fmt(mu.get() * mg)} Н)` :
      `a = (F − μmg)/m = (${F.get()} − ${fmt(f)})/${m.get()} = ${fmt(a, 2)} м/с² · υ = ${fmt(v)} ${L.ms}`;
  });
  const anim = animator(c, dt => {
    const { a } = forces(); v = Math.max(0, v + a * dt); x += v * dt;
    if (v > 40) anim.pause();
    redraw();
  }, false);
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { x = 0; v = 0; anim.pause(); redraw(); };
  redraw();
}
