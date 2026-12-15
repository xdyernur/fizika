// Тема 26: опыт Юнга. Две щели, волны складываются, на экране полосы.
import { LT, shell, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Юнг тәжірибесі: жарық интерференциясы', lam: 'Толқын ұзындығы λ', d: 'Саңылаулар арасы d', screen: 'экран',
    hint: 'Екі саңылаудан шыққан толқындар қосылады. Жол айырымы λ-ға еселі болса, жарық жолақ, жарты λ-ға тақ еселі болса, қараңғы жолақ. λ үлкейсе немесе d кішірейсе, жолақтар кеңейеді.' },
  ru: { t: 'Опыт Юнга: интерференция света', lam: 'Длина волны λ', d: 'Расстояние между щелями d', screen: 'экран',
    hint: 'Волны от двух щелей складываются. Где разность хода равна целому числу λ, светлая полоса, где нечётному числу λ/2, тёмная. Больше λ или меньше d, полосы шире.' },
  en: { t: 'Young’s experiment: interference of light', lam: 'Wavelength λ', d: 'Slit separation d', screen: 'screen',
    hint: 'The waves from the two slits add up. Where the path difference is a whole number of λ, there is a bright fringe; where it is an odd number of λ/2, a dark one. Larger λ or smaller d gives wider fringes.' },
};
// цвет по длине волны (нм)
export function nmColor(nm: number): [number, number, number] {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return [r * 255, g * 255, b * 255];
}

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0;
  const lam = slider(ctl, L.lam, 400, 700, 10, 550, v => `${v} нм`, () => redraw());
  const d = slider(ctl, L.d, 2, 8, 0.5, 4, v => `${fmt(v)} ${lang !== 'kk' ? 'усл.' : 'шарт.'}`, () => redraw());
  const out = info(ctl);
  const GW = 150, GH = 84, img = new ImageData(GW, GH), off = document.createElement('canvas');
  off.width = GW; off.height = GH;
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.75 : 0.5), (g, W, H) => {
    const sw = W - 70, [cr, cg, cb] = nmColor(lam.get());
    // волна в сетке GW×GH: щели на левом краю, по вертикали в центре
    const k = 2 * Math.PI / (lam.get() / 75), half = d.get() * 4, y1 = GH / 2 - half, y2 = GH / 2 + half, ph = t * 6;
    const px = img.data;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const r1 = Math.hypot(x, y - y1), r2 = Math.hypot(x, y - y2);
      const a = (Math.cos(k * r1 - ph) / Math.sqrt(r1 + 4) + Math.cos(k * r2 - ph) / Math.sqrt(r2 + 4)) * 2.2;
      const v = Math.max(0, Math.min(1, 0.5 + a * 0.5)), i = (y * GW + x) * 4;
      px[i] = 14 + v * cr * 0.95; px[i + 1] = 26 + v * cg * 0.95; px[i + 2] = 43 + v * cb * 0.95; px[i + 3] = 255;
    }
    off.getContext('2d')!.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, sw, H);
    // преграда со щелями
    g.fillStyle = COL.INK; g.fillRect(0, 0, 6, H);
    g.fillStyle = '#fff'; for (const y of [y1, y2]) g.fillRect(0, y / GH * H - 2, 6, 4);
    // экран: интенсивность по кругу с учётом расстояния
    const sx = W - 70;
    g.fillStyle = '#000'; g.fillRect(sx, 0, 70, H);
    for (let y = 0; y < H; y++) {
      const gy = y / H * GH, r1 = Math.hypot(GW, gy - y1), r2 = Math.hypot(GW, gy - y2);
      const I = Math.cos(k * (r1 - r2) / 2) ** 2;
      g.fillStyle = `rgb(${cr * I},${cg * I},${cb * I})`; g.fillRect(sx + 6, y, 30, 1);
      g.fillStyle = COL.OR; g.fillRect(sx + 40, y, 1 + I * 26, 1);
    }
    text(g, L.screen, sx + 35, H - 6, '#fff', 'center');
    out.textContent = `Δd = kλ — max · Δd = (2k+1)λ/2 — min · λ = ${lam.get()} нм`;
  });
  const anim = animator(c, dt => { t += dt; redraw(); });
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
