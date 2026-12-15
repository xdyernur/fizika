// Тема 6: закон Архимеда. Кубик опускают в жидкость: он плавает или тонет.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, seg, animator, playButton, arrow, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Архимед заңы: батады ма, жүзе ме?', body: 'Дене', liq: 'Сұйық',
    mats: ['Тығын', 'Ағаш', 'Мұз', 'Кірпіш', 'Алюминий', 'Темір'], liqs: ['Керосин', 'Су', 'Сынап'],
    float: 'жүзіп жүр', sink: 'түбіне батты', moving: 'қозғалып жатыр', under: 'батқан бөлігі',
    hint: 'Денені және сұйықты таңдаңыз. Дене ауырлық күші mg мен Архимед күші Fₐ теңескенде жүзеді. Дененің тығыздығы сұйықтың тығыздығынан аз болса жүзеді, көп болса батады. Мұз суда жүзеді, ал керосинде батады. Темір сынапта жүзеді.' },
  ru: { t: 'Закон Архимеда: утонет или поплывёт?', body: 'Тело', liq: 'Жидкость',
    mats: ['Пробка', 'Дерево', 'Лёд', 'Кирпич', 'Алюминий', 'Железо'], liqs: ['Керосин', 'Вода', 'Ртуть'],
    float: 'плавает', sink: 'утонуло, лежит на дне', moving: 'движется', under: 'погружено',
    hint: 'Выберите тело и жидкость. Тело плавает, когда сила тяжести mg уравновешена силой Архимеда Fₐ. Если плотность тела меньше плотности жидкости, оно плавает, если больше, тонет. Лёд плавает в воде, но тонет в керосине. Железо плавает в ртути.' },
  en: { t: 'Archimedes’ principle: will it sink or float?', body: 'Body', liq: 'Liquid',
    mats: ['Cork', 'Wood', 'Ice', 'Brick', 'Aluminium', 'Iron'], liqs: ['Kerosene', 'Water', 'Mercury'],
    float: 'floats', sink: 'sank, lies on the bottom', moving: 'moving', under: 'submerged',
    hint: 'Choose a body and a liquid. A body floats when gravity mg is balanced by the buoyant force Fₐ. If the body’s density is less than the liquid’s, it floats; if greater, it sinks. Ice floats in water but sinks in kerosene. Iron floats in mercury.' },
};
const RHO_B = [240, 600, 900, 1800, 2700, 7800], RHO_L = [800, 1000, 13600];
const LIQ_COL = ['#E9C46A', '#4F8FE8', '#9AA3AE'];
const A = 0.1, D = 0.32, G = 10; // ребро кубика и глубина сосуда, м

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let mi = 2, li = 1, d = -0.05, v = 0;
  const row = (lab: string) => { const r = document.createElement('div'); r.className = 'lab-row'; r.innerHTML = `<span>${lab}</span>`; ctl.before(r); return r; };
  seg(row(L.body), L.mats, mi, i => { mi = i; drop(); });
  seg(row(L.liq), L.liqs, li, i => { li = i; drop(); });
  ctl.remove();
  const out = info(btns); btns.before(out);
  const forces = () => {
    const rb = RHO_B[mi], rl = RHO_L[li], s = Math.max(0, Math.min(A, d));
    const mg = rb * A ** 3 * G, Fa = rl * G * A * A * s;
    return { rb, rl, s, mg, Fa, N: d >= D - 1e-6 ? Math.max(0, mg - Fa) : 0 };
  };
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.95 : 0.55), (g, W, H) => {
    const P = pal(), f = forces();
    g.clearRect(0, 0, W, H);
    const tw = Math.min(W * 0.62, 340), tl = (W - tw) / 2, k = (H * 0.62) / D, top = H * 0.3, bot = top + D * k;
    // жидкость и сосуд
    g.fillStyle = alpha(LIQ_COL[li], P.dark ? 0.35 : 0.28); g.fillRect(tl, top, tw, bot - top);
    g.strokeStyle = alpha(LIQ_COL[li], 0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(tl, top); g.lineTo(tl + tw, top); g.stroke();
    g.strokeStyle = P.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(tl, top - 40); g.lineTo(tl, bot); g.lineTo(tl + tw, bot); g.lineTo(tl + tw, top - 40); g.stroke();
    text(g, L.liqs[li] + ` · ρ = ${RHO_L[li]} кг/м³`, tl + 8, bot - 10, P.ink, 'left', mono(12));
    // кубик
    const a = A * k, x = W / 2 - a / 2, y = top + d * k - a;
    g.fillStyle = P.card; g.fillRect(x, y, a, a);
    g.fillStyle = alpha(P.or, 0.2 + 0.6 * Math.min(1, f.rb / 7800)); g.fillRect(x, y, a, a);
    g.strokeStyle = P.ink; g.lineWidth = 2; g.strokeRect(x, y, a, a);
    // погружённая часть
    if (f.s > 0) { g.fillStyle = alpha(LIQ_COL[li], 0.35); g.fillRect(x, top, a, f.s * k); }
    text(g, `ρ = ${f.rb}`, x, y - 6, P.ink, 'left', mono(10, 600));
    // силы
    const len = (F: number) => Math.min(110, 11 * Math.sqrt(F));
    const cx = W / 2, cy = y + a / 2;
    arrow(g, cx - 10, cy, cx - 10, cy + len(f.mg), P.or, 3, 10);
    text(g, `mg = ${fmt(f.mg)} Н`, cx - a / 2 - 8, cy + len(f.mg), P.or, 'right', mono(12, 600));
    if (f.Fa > 0.01) { arrow(g, cx + 10, cy, cx + 10, cy - len(f.Fa), P.c, 3, 10); text(g, `Fₐ = ${fmt(f.Fa)} Н`, cx + a / 2 + 8, cy - len(f.Fa) + 10, P.c, 'left', mono(12, 600)); }
    if (f.N > 0.01) { arrow(g, cx + 24, y + a, cx + 24, y + a - len(f.N), P.ok, 3, 10); text(g, `N = ${fmt(f.N)} Н`, cx + a / 2 + 8, y + a - 6, P.ok, 'left', mono(12, 600)); }
    const still = Math.abs(v) < 0.003;
    const state = !still ? L.moving : d >= D - 1e-6 ? L.sink : L.float;
    text(g, `${L.mats[mi]}: ${state}`, W / 2, 22, P.ink, 'center', sans(15, 700));
    out.textContent = `ρ = ${f.rb} ${f.rb < f.rl ? '<' : '>'} ρж = ${f.rl} кг/м³ · Fₐ = ρж·g·Vпогр = ${fmt(f.Fa)} Н · ${L.under} ${Math.round(f.s / A * 100)}%`;
  });
  onTheme(redraw);
  const step = (dt: number) => {
    for (let i = 0; i < 8; i++) {
      const h = dt / 8, f = forces(), m = f.rb * A ** 3;
      const drag = 6 * (f.s / A) + 0.2;
      v += ((f.mg - f.Fa) / m - drag * v) * h; d += v * h;
      if (d >= D) { d = D; if (v > 0) v = 0; }
    }
  };
  const anim = animator(c, dt => { step(dt * 0.6); redraw(); });
  function drop() { d = -0.05; v = 0; if (!anim.playing) { for (let i = 0; i < 400; i++) step(0.02); } redraw(); }
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = drop;
  drop();
}
