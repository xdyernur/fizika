// Тема 1: лодка переправляется через реку. Скорость лодки относительно воды складывается со скоростью течения.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Қайық өзеннен өтеді: жылдамдықтарды қосу', v: 'Қайық жылдамдығы υ₁ (суға қатысты)', u: 'Ағыс жылдамдығы υ₂', a: 'Бұрыш α (ағысқа қарсы)', shore: 'жаға', drift: 'ығысу', ms: 'м/с',
    hint: 'Қайық сумен бірге ағады, сондықтан жағаға қатысты жылдамдығы υ₁ мен υ₂ векторларының қосындысы: υ = υ₁ + υ₂. α = 0 болса, қайық ең тез өтеді, бірақ ағыс оны төмен ығыстырады. Қайықты ағысқа қарсы бұрсаңыз (sin α = υ₂/υ₁), ол тура қарсы жағаға жетеді, бірақ ұзағырақ жүзеді.' },
  ru: { t: 'Лодка переплывает реку: сложение скоростей', v: 'Скорость лодки υ₁ (относительно воды)', u: 'Скорость течения υ₂', a: 'Угол α (против течения)', shore: 'берег', drift: 'снос', ms: 'м/с',
    hint: 'Лодку несёт вода, поэтому её скорость относительно берега равна векторной сумме: υ = υ₁ + υ₂. При α = 0 лодка переплывает быстрее всего, но течение сносит её вниз. Если повернуть лодку против течения (sin α = υ₂/υ₁), она придёт точно напротив, но плыть будет дольше.' },
  en: { t: 'A boat crosses a river: adding velocities', v: 'Boat speed υ₁ (relative to water)', u: 'Current speed υ₂', a: 'Angle α (upstream)', shore: 'bank', drift: 'drift', ms: 'm/s',
    hint: 'The water carries the boat, so its velocity relative to the bank is the vector sum υ = υ₁ + υ₂. At α = 0 the boat crosses fastest, but the current carries it downstream. If you turn the boat upstream (sin α = υ₂/υ₁), it arrives exactly opposite, but the crossing takes longer.' },
};
const D = 120; // ширина реки, м

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0, wait = 0, flow = 0;
  const v = slider(ctl, L.v, 1, 5, 0.5, 3, x => `${fmt(x)} ${L.ms}`, () => reset());
  const u = slider(ctl, L.u, 0, 4, 0.5, 2, x => `${fmt(x)} ${L.ms}`, () => reset());
  const a = slider(ctl, L.a, -60, 80, 5, 0, x => `${x}°`, () => reset());
  const out = info(ctl);
  const kin = () => {
    const al = a.get() * Math.PI / 180, vy = v.get() * Math.cos(al), vx = u.get() - v.get() * Math.sin(al);
    return { vx, vy, T: D / vy };
  };
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 0.95 : 0.5), (g, W, H) => {
    const P = pal(), { vx, vy, T: tc } = kin();
    g.clearRect(0, 0, W, H);
    const top = 30, bot = H - 30, k = (bot - top) / D, x0 = W * 0.35;
    // вода и берега
    g.fillStyle = alpha(P.c, P.dark ? 0.18 : 0.1); g.fillRect(0, top, W, bot - top);
    g.fillStyle = alpha(P.ok, 0.25); g.fillRect(0, 0, W, top); g.fillRect(0, bot, W, H - bot);
    text(g, L.shore, 8, top - 10, P.ink, 'left', sans(12)); text(g, L.shore, 8, H - 10, P.ink, 'left', sans(12));
    // струи течения
    g.strokeStyle = alpha(P.c, 0.45); g.lineWidth = 1.5;
    for (let r = 0; r < 5; r++) {
      const y = top + (bot - top) * (r + 0.5) / 5;
      for (let x = ((flow * k * 8 + r * 37) % 90) - 90; x < W; x += 90) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y); g.stroke(); }
    }
    // путь и точка напротив
    const tt = Math.min(t, tc), bx = x0 + vx * tt * k, by = bot - vy * tt * k;
    g.setLineDash([4, 4]); g.strokeStyle = P.mut; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0, bot); g.lineTo(x0, top); g.stroke();
    g.strokeStyle = P.or; g.beginPath(); g.moveTo(x0, bot); g.lineTo(x0 + vx * tc * k, top); g.stroke(); g.setLineDash([]);
    g.strokeStyle = P.or; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, bot); g.lineTo(bx, by); g.stroke();
    // лодка: нос смотрит туда, куда гребёт
    const al = a.get() * Math.PI / 180;
    g.save(); g.translate(bx, by); g.rotate(-al);
    g.fillStyle = P.or; g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(8, 0, 6, 10); g.lineTo(-6, 10); g.quadraticCurveTo(-8, 0, 0, -14); g.fill();
    g.restore();
    // векторы скоростей
    const s = 14;
    arrow(g, bx, by, bx - v.get() * Math.sin(al) * s, by - v.get() * Math.cos(al) * s, P.c, 2.5, 8);
    arrow(g, bx, by, bx + u.get() * s, by, P.mut, 2.5, 8);
    arrow(g, bx, by, bx + vx * s, by - vy * s, P.ok, 3, 9);
    text(g, 'υ₁', bx - v.get() * Math.sin(al) * s - 10, by - v.get() * Math.cos(al) * s, P.c, 'right', sans(13, 700));
    text(g, 'υ₂', bx + u.get() * s + 4, by + 14, P.mut, 'left', sans(13, 700));
    // снос
    const sx = vx * tc;
    text(g, `${L.drift} ${fmt(sx, 0)} м`, x0 + sx * k / 2, top + 16, P.or, 'center', mono(11, 600));
    text(g, `t = ${fmt(tt)} с`, W - 10, bot - 10, P.ink, 'right', mono(12, 600));
    out.textContent = `d = ${D} м · t = d/(υ₁ cos α) = ${fmt(tc)} с · s = (υ₂ − υ₁ sin α)·t = ${fmt(sx, 0)} м · υ = ${fmt(Math.hypot(vx, vy), 2)} м/с`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => {
    flow += dt * u.get();
    const tc = kin().T;
    if (t >= tc) { wait += dt; if (wait > 1.5) { t = 0; wait = 0; } } else t += dt * tc / 5; // любая переправа за ~5 с
    redraw();
  });
  function reset() { t = anim.playing ? 0 : kin().T; wait = 0; redraw(); }
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { t = 0; wait = 0; redraw(); };
  reset();
}
