// Тема 8: работа и мощность. Кран поднимает груз, работа равна площади под графиком F(s).
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Жұмыс және қуат: кран жүкті көтереді', m: 'Масса m', h: 'Биіктік h', time: 'Уақыт t', area: 'A = аудан', kg: 'кг', s: 'с',
    hint: 'Кран жүкті тұрақты жылдамдықпен көтереді, сондықтан тарту күші F = mg. Жұмыс F(s) графигінің астындағы ауданға тең: A = F·s = mgh. Уақытты азайтсаңыз жұмыс өзгермейді, ал қуат P = A/t артады.' },
  ru: { t: 'Работа и мощность: кран поднимает груз', m: 'Масса m', h: 'Высота h', time: 'Время t', area: 'A = площадь', kg: 'кг', s: 'с',
    hint: 'Кран поднимает груз равномерно, поэтому сила тяги F = mg. Работа равна площади под графиком F(s): A = F·s = mgh. Если уменьшить время, работа не меняется, а мощность P = A/t растёт.' },
  en: { t: 'Work and power: a crane lifts a load', m: 'Mass m', h: 'Height h', time: 'Time t', area: 'A = area', kg: 'kg', s: 's',
    hint: 'The crane lifts the load uniformly, so the pulling force F = mg. The work equals the area under the F(s) graph: A = F·s = mgh. If you decrease the time, the work does not change, but the power P = A/t grows.' },
};
const G = 10, HMAX = 20, FMAX = 2000;
const J = (x: number) => (x >= 1000 ? `${fmt(x / 1000, 1)} кДж` : `${Math.round(x)} Дж`);
const W_ = (x: number) => (x >= 1000 ? `${fmt(x / 1000, 2)} кВт` : `${Math.round(x)} Вт`);

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let p = 0, wait = 0; // p: доля пути 0..1
  const m = slider(ctl, L.m, 10, 200, 10, 80, v => `${v} ${L.kg}`, () => restart());
  const h = slider(ctl, L.h, 2, 20, 1, 12, v => `${v} м`, () => restart());
  const tt = slider(ctl, L.time, 2, 20, 1, 8, v => `${v} ${L.s}`, () => redraw());
  const out = info(ctl);
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.15 : 0.5), (g, W, H) => {
    const P = pal(), F = m.get() * G, hh = h.get(), s = p * hh, A = F * hh, Pw = A / tt.get();
    g.clearRect(0, 0, W, H);
    const wide = W >= 520;
    // кран
    const cl = wide ? 30 : W * 0.15, cw = wide ? Math.min(220, W * 0.36) : W * 0.7, ct = 30, cb = wide ? H - 30 : H * 0.46;
    const Y = (z: number) => cb - (cb - ct - 40) * z / HMAX;
    g.strokeStyle = P.line; g.lineWidth = 1;
    for (let z = 0; z <= HMAX; z += 5) { g.beginPath(); g.moveTo(cl + 52, Y(z)); g.lineTo(cl + cw, Y(z)); g.stroke(); text(g, `${z} м`, cl + 34, Y(z) - 3, P.mut, 'right', mono(10)); }
    g.fillStyle = P.or; g.fillRect(cl + 40, ct, 10, cb - ct); g.fillRect(cl + 40, ct, cw - 40, 8);
    const hx = cl + cw - 40, by = Y(s);
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(hx, ct + 8); g.lineTo(hx, by - 24); g.stroke();
    const bw = 22 + m.get() / 200 * 26;
    g.fillStyle = alpha(P.c, 0.25); g.strokeStyle = P.c; g.lineWidth = 2;
    g.fillRect(hx - bw / 2, by - 24, bw, 24); g.strokeRect(hx - bw / 2, by - 24, bw, 24);
    text(g, `${m.get()}`, hx, by - 8, P.ink, 'center', mono(11, 600));
    g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(cl, cb); g.lineTo(cl + cw, cb); g.stroke();
    // цель
    g.setLineDash([4, 4]); g.strokeStyle = P.ok; g.beginPath(); g.moveTo(hx - 34, Y(hh)); g.lineTo(hx + 34, Y(hh)); g.stroke(); g.setLineDash([]);
    arrow(g, hx + bw / 2 + 12, by - 12, hx + bw / 2 + 12, by - 12 - 12 - 30 * F / FMAX, P.c, 2.5, 8);
    text(g, 'F', hx + bw / 2 + 20, by - 30, P.c, 'left', sans(13, 700));
    text(g, `t = ${fmt(p * tt.get())} ${L.s}`, cl + 60, ct + 26, P.ink, 'left', mono(12, 600));
    // график F(s)
    const gl = wide ? cl + cw + 70 : 60, gr = W - 16, gt = wide ? 24 : H * 0.54, gb = H - 30;
    const X = (z: number) => gl + (gr - gl) * z / HMAX, FY = (f: number) => gb - (gb - gt) * f / FMAX;
    g.strokeStyle = P.line; g.lineWidth = 1;
    for (let z = 0; z <= HMAX; z += 5) { g.beginPath(); g.moveTo(X(z), gt); g.lineTo(X(z), gb); g.stroke(); text(g, String(z), X(z), gb + 15, P.mut, 'center', mono(10)); }
    for (let f = 0; f <= FMAX; f += 500) { g.beginPath(); g.moveTo(gl, FY(f)); g.lineTo(gr, FY(f)); g.stroke(); text(g, String(f), gl - 6, FY(f) + 4, P.mut, 'right', mono(10)); }
    g.fillStyle = alpha(P.c, 0.28); g.fillRect(X(0), FY(F), X(s) - X(0), gb - FY(F));
    g.setLineDash([5, 4]); g.strokeStyle = P.c; g.lineWidth = 1.5; g.strokeRect(X(0), FY(F), X(hh) - X(0), gb - FY(F)); g.setLineDash([]);
    g.strokeStyle = P.c; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0), FY(F)); g.lineTo(X(hh), FY(F)); g.stroke();
    if (X(s) - X(0) > 90) text(g, L.area, (X(0) + X(s)) / 2, (FY(F) + gb) / 2 + 4, P.ink, 'center', sans(13, 700));
    g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.lineTo(gr, gb); g.stroke();
    text(g, 'F, Н', gl + 6, gt + 10, P.ink, 'left', mono(11)); text(g, 's, м', gr, gb - 6, P.ink, 'right', mono(11));
    out.textContent = `F = mg = ${F} Н · A = mgh = ${J(A)} · P = A/t = ${W_(Pw)}`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => {
    if (p >= 1) { wait += dt; if (wait > 1.5) { p = 0; wait = 0; } }
    else p = Math.min(1, p + dt / tt.get());
    redraw();
  });
  function restart() { p = anim.playing ? 0 : 1; wait = 0; redraw(); }
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { p = 0; wait = 0; redraw(); };
  restart();
}
