// Тема 28: фотоэффект. Электроны вылетают, только если hν больше работы выхода.
import { LT, shell, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { nmColor } from './interference';

const T = {
  kk: { t: 'Фотоэффект', nu: 'Жиілік ν', I: 'Жарық қарқындылығы', none: 'Фотоэффект жоқ: hν < A', uv: 'ультракүлгін', metal: 'натрий, A = 2,3 эВ',
    hint: 'Жиілік аз болса, жарық қаншалықты жарқын болса да электрон ұшып шықпайды. Жиілікті арттырсаңыз, электрондар жылдамырақ ұшады. Қарқындылық тек электрон санын өзгертеді. Эйнштейн теңдеуі: hν = A + Eк.' },
  ru: { t: 'Фотоэффект', nu: 'Частота ν', I: 'Яркость света', none: 'Фотоэффекта нет: hν < A', uv: 'ультрафиолет', metal: 'натрий, A = 2,3 эВ',
    hint: 'При малой частоте электроны не вылетают, как ни увеличивай яркость. С ростом частоты электроны летят быстрее. Яркость меняет только число электронов. Уравнение Эйнштейна: hν = A + Eк.' },
  en: { t: 'Photoelectric effect', nu: 'Frequency ν', I: 'Light brightness', none: 'No photoelectric effect: hν < A', uv: 'ultraviolet', metal: 'sodium, A = 2.3 eV',
    hint: 'At a low frequency no electrons fly out, however bright the light. As the frequency grows, the electrons fly faster. Brightness changes only the number of electrons. Einstein’s equation: hν = A + Eₖ.' },
};
const A = 2.3, H_EV = 4.136e-15;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let es: { x: number; y: number; vx: number; vy: number }[] = [], acc = 0, t = 0;
  const nu = slider(ctl, L.nu, 4, 15, 0.5, 7, v => `${fmt(v)}·10¹⁴ Гц`, () => redraw());
  const I = slider(ctl, L.I, 1, 10, 1, 5, v => String(v), () => redraw());
  const out = info(ctl);
  const hv = () => H_EV * nu.get() * 1e14;
  const nm = () => 3e8 / (nu.get() * 1e14) * 1e9;
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.75 : 0.45), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const px = W * 0.28, top = H * 0.15, bot = H * 0.85;
    // пластина
    g.fillStyle = '#9AA3B2'; g.fillRect(px - 14, top, 14, bot - top);
    text(g, L.metal, px - 7, bot + 16, COL.MUT, 'center');
    // лампа и лучи
    const n = nm(), [r, gg, b] = n < 380 ? [150, 80, 220] : nmColor(n);
    const lx = W * 0.06, ly = top + 10;
    g.fillStyle = `rgb(${r},${gg},${b})`; g.beginPath(); g.arc(lx, ly, 12, 0, 7); g.fill();
    g.strokeStyle = `rgba(${r},${gg},${b},${0.25 + I.get() * 0.06})`; g.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      const ty = top + (bot - top) * (k + 0.5) / 5, ph = t * 12;
      g.beginPath();
      for (let s = 0; s <= 1; s += 0.02) { const x = lx + (px - 14 - lx) * s, y = ly + (ty - ly) * s, w = Math.sin(s * 40 - ph) * 3; s ? g.lineTo(x + w, y) : g.moveTo(x, y); }
      g.stroke();
    }
    text(g, n < 380 ? `${Math.round(n)} нм · ${L.uv}` : `${Math.round(n)} нм`, lx - 6, top - 12, COL.INK);
    // электроны
    g.fillStyle = COL.BLUE;
    for (const e of es) { g.beginPath(); g.arc(e.x * W, e.y * H, 3.5, 0, 7); g.fill(); }
    const Ek = hv() - A;
    out.textContent = Ek <= 0 ? `hν = ${fmt(hv(), 2)} эВ < A · ${L.none}` : `hν = A + Eк → Eк = ${fmt(hv(), 2)} − ${fmt(A, 1)} = ${fmt(Ek, 2)} эВ`;
  });
  const anim = animator(c, dt => {
    t += dt;
    const Ek = hv() - A;
    if (Ek > 0) {
      acc += dt * I.get() * 6;
      while (acc > 1) {
        acc--; const sp = Math.sqrt(Ek) * 0.18, a = (Math.random() - 0.5) * 1.6;
        es.push({ x: 0.28, y: 0.15 + Math.random() * 0.7, vx: sp * Math.cos(a), vy: sp * Math.sin(a) * 0.8 });
      }
    }
    es.forEach(e => { e.x += e.vx * dt; e.y += e.vy * dt; });
    es = es.filter(e => e.x < 1.02 && e.y > -0.02 && e.y < 1.02).slice(-200);
    redraw();
  });
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
