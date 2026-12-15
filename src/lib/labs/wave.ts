// Тема 11: бегущая волна. Частицы колеблются на месте, а волна бежит.
import { LT, shell, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, seg, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Механикалық толқын', kinds: ['Көлденең', 'Бойлық'], lam: 'Толқын ұзындығы λ', nu: 'Жиілік ν',
    hint: 'Қызыл бөлшекті бақылаңыз: ол толқынмен бірге кетпейді, тек орнында тербеледі. Толқын энергияны тасымалдайды, затты емес. υ = λν.' },
  ru: { t: 'Механическая волна', kinds: ['Поперечная', 'Продольная'], lam: 'Длина волны λ', nu: 'Частота ν',
    hint: 'Следите за красной частицей: она не уходит вместе с волной, а колеблется на месте. Волна переносит энергию, а не вещество. υ = λν.' },
  en: { t: 'Mechanical wave', kinds: ['Transverse', 'Longitudinal'], lam: 'Wavelength λ', nu: 'Frequency ν',
    hint: 'Watch the red particle: it does not travel with the wave but oscillates in place. A wave carries energy, not matter. υ = λν.' },
};
const XW = 10, N = 41;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0, trans = true;
  const segBox = document.createElement('div'); ctl.before(segBox);
  seg(segBox, L.kinds, 0, i => { trans = i === 0; redraw(); });
  const lam = slider(ctl, L.lam, 2, 8, 0.5, 4, v => `${fmt(v)} ${L.m}`, () => redraw());
  const nu = slider(ctl, L.nu, 0.2, 1.5, 0.1, 0.5, v => `${fmt(v)} Гц`, () => redraw());
  const out = info(ctl);
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.7 : 0.36), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const l = 16, r = W - 16, cy = H * 0.48, A = H * 0.24, X = (x: number) => l + (r - l) * x / XW;
    const ph = (x: number) => 2 * Math.PI * (x / lam.get() - nu.get() * t);
    g.strokeStyle = COL.LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(l, cy); g.lineTo(r, cy); g.stroke();
    if (trans) {
      g.strokeStyle = '#9DB2E8'; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i <= 200; i++) { const x = XW * i / 200; i ? g.lineTo(X(x), cy - A * Math.sin(ph(x))) : g.moveTo(X(x), cy - A * Math.sin(ph(x))); } g.stroke();
    }
    for (let i = 0; i < N; i++) {
      const x0 = XW * i / (N - 1), s = Math.sin(ph(x0));
      const px = trans ? X(x0) : X(x0) - s * (r - l) / (N - 1) * 1.2, py = trans ? cy - A * s : cy;
      g.fillStyle = i === 20 ? COL.RED : COL.BLUE;
      if (trans) { g.beginPath(); g.arc(px, py, i === 20 ? 7 : 4.5, 0, 7); g.fill(); }
      else { g.fillRect(px - 2, cy - A * 0.8, i === 20 ? 5 : 3, A * 1.6); }
    }
    // λ
    const y = H - 18, x1 = X(0.5), x2 = X(0.5 + lam.get());
    g.strokeStyle = COL.OR; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x1, y - 6); g.lineTo(x1, y + 2); g.moveTo(x1, y - 2); g.lineTo(x2, y - 2); g.moveTo(x2, y - 6); g.lineTo(x2, y + 2); g.stroke();
    text(g, 'λ', (x1 + x2) / 2, y - 8, COL.OR, 'center', '700 14px Inter, sans-serif');
    out.textContent = `υ = λν = ${fmt(lam.get())} · ${fmt(nu.get())} = ${fmt(lam.get() * nu.get(), 2)} ${L.ms} · T = 1/ν = ${fmt(1 / nu.get(), 2)} ${L.s}`;
  });
  const anim = animator(c, dt => { t += dt; redraw(); });
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
