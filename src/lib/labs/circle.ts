// Тема 3: равномерное движение по окружности.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';

const T = {
  kk: { t: 'Шеңбер бойымен бірқалыпты қозғалыс', R: 'Радиус R', P: 'Период T', v: 'жылдамдық υ', a: 'үдеу a',
    hint: 'Жылдамдық υ шеңберге жанама бағытталған, үдеу a центрге қарай бағытталған. Радиусты кішірейтіп, периодты азайтып, үдеудің қалай өсетінін қараңыз.' },
  ru: { t: 'Равномерное движение по окружности', R: 'Радиус R', P: 'Период T', v: 'скорость υ', a: 'ускорение a',
    hint: 'Скорость υ направлена по касательной, ускорение a к центру. Уменьшите радиус или период и посмотрите, как растёт ускорение.' },
  en: { t: 'Uniform circular motion', R: 'Radius R', P: 'Period T', v: 'velocity υ', a: 'acceleration a',
    hint: 'The velocity υ is directed along the tangent, the acceleration a toward the centre. Decrease the radius or the period and see how the acceleration grows.' },
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let phi = 0;
  const R = slider(ctl, L.R, 0.5, 2, 0.1, 1.5, v => `${fmt(v)} ${L.m}`, () => redraw());
  const P = slider(ctl, L.P, 1, 6, 0.5, 3, v => `${fmt(v)} ${L.s}`, () => redraw());
  const out = info(ctl);
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.9 : 0.5), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, rmax = Math.min(W, H) / 2 - 34, r = rmax * R.get() / 2;
    const v = 2 * Math.PI * R.get() / P.get(), a = v * v / R.get(), w = 2 * Math.PI / P.get();
    g.strokeStyle = COL.LINE; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, rmax, 0, 7); g.stroke();
    g.strokeStyle = COL.INK; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    g.fillStyle = COL.INK; g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fill();
    const px = cx + r * Math.cos(phi), py = cy - r * Math.sin(phi);
    g.setLineDash([3, 4]); g.strokeStyle = COL.MUT; g.beginPath(); g.moveTo(cx, cy); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
    text(g, 'R', (cx + px) / 2 + 6, (cy + py) / 2 - 4, COL.MUT, 'left', '600 13px Inter, sans-serif');
    const lv = 14 + v / 12.6 * 80, la = 10 + Math.min(1, a / 79) * Math.max(20, r - 10);
    const tx = -Math.sin(phi), ty = -Math.cos(phi);
    arrow(g, px, py, px + tx * lv, py + ty * lv, COL.BLUE, 3);
    arrow(g, px, py, px + (cx - px) / r * la, py + (cy - py) / r * la, COL.OR, 3);
    text(g, 'υ', px + tx * lv + 6, py + ty * lv, COL.BLUE, 'left', '700 14px Inter, sans-serif');
    text(g, 'a', px + (cx - px) / r * la + 6, py + (cy - py) / r * la - 6, COL.OR, 'left', '700 14px Inter, sans-serif');
    g.fillStyle = COL.INK; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill();
    out.textContent = `υ = 2πR/T = ${fmt(v, 2)} ${L.ms} · a = υ²/R = ${fmt(a, 2)} ${lang !== 'kk' ? 'м/с²' : 'м/с²'} · ω = ${fmt(w, 2)} ${lang !== 'kk' ? 'рад/с' : 'рад/с'} · ν = ${fmt(1 / P.get(), 2)} ${lang !== 'kk' ? 'Гц' : 'Гц'}`;
  });
  const anim = animator(c, dt => { phi += 2 * Math.PI / P.get() * dt; redraw(); });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { phi = 0; redraw(); };
  redraw();
}
