// Тема 6: уравнение Бернулли. В узкой части трубы вода течёт быстрее, а давление там меньше.
import { LT, shell, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono } from './theme';

const T = {
  kk: { t: 'Бернулли теңдеуі: тар жерде жылдамдық үлкен, қысым аз', v: 'Кең жердегі жылдамдық υ₁', r: 'Қималар қатынасы S₁/S₂', ms: 'м/с',
    hint: 'Су сығылмайды, сондықтан бір секундта әр қимадан бірдей көлем өтеді: S₁υ₁ = S₂υ₂. Тар жерде су жылдамырақ ағады. Бернулли теңдеуі бойынша p + ρυ²/2 тұрақты, сондықтан тар жерде қысым аз. Манометрлік түтіктердегі су бағаналарын салыстырыңыз.' },
  ru: { t: 'Уравнение Бернулли: где узко, там быстро и давление меньше', v: 'Скорость в широкой части υ₁', r: 'Отношение сечений S₁/S₂', ms: 'м/с',
    hint: 'Вода несжимаема, поэтому за секунду через любое сечение проходит одинаковый объём: S₁υ₁ = S₂υ₂. В узкой части вода течёт быстрее. По уравнению Бернулли p + ρυ²/2 постоянно, поэтому в узкой части давление меньше. Сравните высоту воды в манометрических трубках.' },
  en: { t: 'Bernoulli’s equation: where it is narrow, the flow is fast and the pressure is lower', v: 'Speed in the wide part υ₁', r: 'Area ratio S₁/S₂', ms: 'm/s',
    hint: 'Water is incompressible, so the same volume passes through any cross-section per second: S₁υ₁ = S₂υ₂. In the narrow part the water flows faster. By Bernoulli’s equation p + ρυ²/2 is constant, so the pressure is lower in the narrow part. Compare the water heights in the manometer tubes.' },
};
const RHO = 1000, G = 10, P1 = 10000; // Па, избыточное давление в широкой части

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  const v1 = slider(ctl, L.v, 0.2, 1.5, 0.1, 0.8, x => `${fmt(x)} ${L.ms}`, () => redraw());
  const r = slider(ctl, L.r, 1, 3, 0.25, 2, x => fmt(x, 2), () => redraw());
  const out = info(ctl);
  const dots = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), lane: (i % 7 + 0.5) / 7 }));
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 0.85 : 0.45), (g, W, H) => {
    const P = pal(), ra = r.get(), u1 = v1.get(), u2 = u1 * ra, p2 = P1 - RHO * (u2 * u2 - u1 * u1) / 2;
    g.clearRect(0, 0, W, H);
    const h1 = Math.min(70, H * 0.22), cy = H - h1 - 28, l = 10, rr = W - 10;
    const half = (x: number) => { // полувысота трубы в точке x
      const f = (x - l) / (rr - l);
      const s = f < 0.3 ? 0 : f < 0.42 ? (f - 0.3) / 0.12 : f < 0.58 ? 1 : f < 0.7 ? (0.7 - f) / 0.12 : 0;
      const sm = s * s * (3 - 2 * s);
      return h1 / (1 + (ra - 1) * sm);
    };
    // вода в трубе
    g.beginPath(); for (let x = l; x <= rr; x += 4) g.lineTo(x, cy - half(x)); for (let x = rr; x >= l; x -= 4) g.lineTo(x, cy + half(x)); g.closePath();
    g.fillStyle = alpha(P.c, P.dark ? 0.3 : 0.16); g.fill();
    g.strokeStyle = P.ink; g.lineWidth = 2;
    g.beginPath(); for (let x = l; x <= rr; x += 4) g.lineTo(x, cy - half(x)); g.stroke();
    g.beginPath(); for (let x = l; x <= rr; x += 4) g.lineTo(x, cy + half(x)); g.stroke();
    // частицы
    g.fillStyle = P.c;
    for (const d of dots) { const x = l + d.x * (rr - l), hh = half(x); g.beginPath(); g.arc(x, cy - hh + 2 * hh * d.lane, 2.4, 0, 7); g.fill(); }
    // манометры
    const scale = (cy - h1 - 26) / 1.2; // пикселей на метр водяного столба
    const tube = (x: number, p: number, lab: string) => {
      const top = cy - half(x), hp = Math.max(0, p / (RHO * G)) * scale;
      g.fillStyle = alpha(P.c, 0.5); g.fillRect(x - 5, top - hp, 10, hp);
      g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 6, 14); g.lineTo(x - 6, top); g.moveTo(x + 6, 14); g.lineTo(x + 6, top); g.stroke();
      text(g, `${lab} = ${fmt(p / 1000, 1)} кПа`, x + 10, Math.max(26, top - hp + 4), P.ink, 'left', mono(11, 600));
    };
    tube(l + (rr - l) * 0.14, P1, 'p₁'); tube(l + (rr - l) * 0.5, p2, 'p₂');
    text(g, `υ₁ = ${fmt(u1)} м/с`, l + (rr - l) * 0.14, cy + h1 + 18, P.ink, 'center', mono(11));
    text(g, `υ₂ = ${fmt(u2)} м/с`, l + (rr - l) * 0.5, cy + h1 + 18, P.ink, 'center', mono(11));
    out.textContent = `υ₂ = υ₁·S₁/S₂ = ${fmt(u2, 2)} м/с · p₁ − p₂ = ρ(υ₂² − υ₁²)/2 = ${Math.round(P1 - p2)} Па · h = p/(ρg)`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => {
    const W = c.clientWidth || 600, l = 10, rr = W - 10, h1 = 1;
    for (const d of dots) {
      const f = d.x, s = f < 0.3 ? 0 : f < 0.42 ? (f - 0.3) / 0.12 : f < 0.58 ? 1 : f < 0.7 ? (0.7 - f) / 0.12 : 0, sm = s * s * (3 - 2 * s);
      const sp = v1.get() * (1 + (r.get() - 1) * sm) * h1; // м/с
      d.x += sp * dt * 120 / (rr - l); if (d.x > 1) d.x -= 1;
    }
    redraw();
  });
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
