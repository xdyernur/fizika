// Тема 10: столкновение двух тележек. Импульс сохраняется.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, seg, animator, playButton, arrow, text, info } from './kit';

const T = {
  kk: { t: 'Арбашалардың соқтығысуы', kinds: ['Серпімді', 'Серпімсіз'], m1: 'm₁', v1: 'υ₁', m2: 'm₂', v2: 'υ₂', before: 'Дейін', after: 'Кейін',
    hint: 'Соқтығысуға дейінгі және кейінгі импульсті салыстырыңыз: p₁ + p₂ өзгермейді. Серпімсіз соқтығысуда арбашалар бірге жүреді, кинетикалық энергияның бір бөлігі жылуға айналады.' },
  ru: { t: 'Столкновение тележек', kinds: ['Упругий удар', 'Неупругий удар'], m1: 'm₁', v1: 'υ₁', m2: 'm₂', v2: 'υ₂', before: 'До', after: 'После',
    hint: 'Сравните импульс до и после удара: сумма p₁ + p₂ не меняется. При неупругом ударе тележки едут вместе, и часть кинетической энергии уходит в тепло.' },
  en: { t: 'Collision of carts', kinds: ['Elastic collision', 'Inelastic collision'], m1: 'm₁', v1: 'υ₁', m2: 'm₂', v2: 'υ₂', before: 'Before', after: 'After',
    hint: 'Compare the momentum before and after the collision: the sum p₁ + p₂ does not change. In an inelastic collision the carts move together, and part of the kinetic energy turns into heat.' },
};
const LEN = 10, CW = 1;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let elastic = true, x1 = 1.5, x2 = 6.5, u1 = 0, u2 = 0, hit = false;
  const segBox = document.createElement('div'); ctl.before(segBox);
  seg(segBox, L.kinds, 0, i => { elastic = i === 0; reset(); });
  const kg = (v: number) => `${v} кг`, ms = (v: number) => `${v} ${L.ms}`;
  const m1 = slider(ctl, L.m1, 1, 5, 1, 2, kg, () => reset()), v1 = slider(ctl, L.v1, -3, 3, 0.5, 2, ms, () => reset());
  const m2 = slider(ctl, L.m2, 1, 5, 1, 3, kg, () => reset()), v2 = slider(ctl, L.v2, -3, 3, 0.5, -1, ms, () => reset());
  const out = info(ctl);
  const after = () => {
    const a = m1.get(), b = m2.get(), p = v1.get(), q = v2.get();
    if (!elastic) { const u = (a * p + b * q) / (a + b); return [u, u]; }
    return [((a - b) * p + 2 * b * q) / (a + b), ((b - a) * q + 2 * a * p) / (a + b)];
  };
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.6 : 0.3), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const s = (W - 20) / LEN, X = (x: number) => 10 + x * s, gy = H * 0.7;
    g.fillStyle = COL.LINE; g.fillRect(0, gy, W, 5);
    const cart = (x: number, m: number, v: number, col: string, n: string) => {
      const w = CW * s, h = 22 + m * 4, l = X(x);
      g.fillStyle = col; g.beginPath(); g.roundRect(l, gy - h - 8, w, h, 5); g.fill();
      g.fillStyle = COL.INK; g.beginPath(); g.arc(l + w * 0.25, gy - 5, 5, 0, 7); g.arc(l + w * 0.75, gy - 5, 5, 0, 7); g.fill();
      text(g, `${n} ${m}кг`, l + w / 2, gy - h / 2 - 4, '#fff', 'center', '600 11px Inter, sans-serif');
      if (Math.abs(v) > 0.01) arrow(g, l + w / 2, gy - h - 18, l + w / 2 + v * 18, gy - h - 18, COL.INK, 2.2);
    };
    cart(x1, m1.get(), u1, COL.BLUE, '1'); cart(x2, m2.get(), u2, COL.OR, '2');
    const [a1, a2] = after(), p0 = m1.get() * v1.get() + m2.get() * v2.get(), p1 = m1.get() * a1 + m2.get() * a2;
    const E = (p: number, q: number) => (m1.get() * p * p + m2.get() * q * q) / 2;
    out.textContent = `${L.before}: p = ${fmt(p0)} кг·м/с, Eк = ${fmt(E(v1.get(), v2.get()))} Дж · ${L.after}: p = ${fmt(p1)} кг·м/с, Eк = ${fmt(E(a1, a2))} Дж (υ₁′ = ${fmt(a1)}, υ₂′ = ${fmt(a2)})`;
  });
  const anim = animator(c, dt => {
    x1 += u1 * dt; x2 += u2 * dt;
    if (!hit && x1 + CW >= x2 && u1 > u2) { [u1, u2] = after(); hit = true; x1 = Math.min(x1, x2 - CW); }
    if (x1 < -CW || x2 > LEN || x1 > LEN || x2 < -CW) anim.pause();
    redraw();
  }, false);
  function reset() { x1 = 1.5; x2 = 6.5; u1 = v1.get(); u2 = v2.get(); hit = false; anim.pause(); redraw(); }
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = reset;
  reset();
}
