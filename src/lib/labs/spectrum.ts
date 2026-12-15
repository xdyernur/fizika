// Тема 26: спектр белого света. Призма (дисперсия) и дифракционная решётка. Порядок цветов у них обратный.
import { LT, shell, type LabLang } from './i18n';
import { fmt, canvas, slider, seg, text, info } from './kit';
import { pal, onTheme, mono, sans } from './theme';

const T = {
  kk: { t: 'Ақ жарықтың спектрі: призма және дифракциялық тор', prism: 'Призма', grat: 'Тор', i: 'Түсу бұрышы i', N: 'Тордың сызықтары, 1 мм-де', screen: 'экран',
    hint: 'Призмада сыну көрсеткіші толқын ұзындығына тәуелді (дисперсия): күлгін сәуле көбірек сынады, қызыл аз. Торда керісінше: d sin φ = kλ бойынша қызыл сәуле көбірек ауытқиды. Тордың ортасында (k = 0) ақ жолақ қалады. Режимдерді ауыстырып, түстердің ретін салыстырыңыз.' },
  ru: { t: 'Спектр белого света: призма и дифракционная решётка', prism: 'Призма', grat: 'Решётка', i: 'Угол падения i', N: 'Штрихов решётки на 1 мм', screen: 'экран',
    hint: 'В призме показатель преломления зависит от длины волны (дисперсия): фиолетовый луч преломляется сильнее, красный слабее. У решётки наоборот: по формуле d sin φ = kλ красный отклоняется сильнее. В центре решётки (k = 0) остаётся белая полоса. Переключите режим и сравните порядок цветов.' },
  en: { t: 'Spectrum of white light: a prism and a diffraction grating', prism: 'Prism', grat: 'Grating', i: 'Angle of incidence i', N: 'Grating lines per 1 mm', screen: 'screen',
    hint: 'In a prism the refractive index depends on the wavelength (dispersion): violet light is refracted more, red less. A grating does the opposite: by the formula d sin φ = kλ, red is deflected more. At the centre of the grating (k = 0) a white band remains. Switch the mode and compare the order of the colours.' },
};
const LAM = [700, 620, 580, 530, 470, 420]; // нм
const col = (l: number) => `hsl(${Math.round(270 * (700 - l) / 300)}, 95%, 52%)`;
const nOf = (l: number) => 1.6 + 9000 / (l * l); // флинт: n(700) ≈ 1,618, n(420) ≈ 1,651
type V = [number, number];
const refr = (d: V, nrm: V, eta: number): V | null => { // nrm против d, eta = n1/n2
  const ci = -(d[0] * nrm[0] + d[1] * nrm[1]), k = 1 - eta * eta * (1 - ci * ci);
  if (k < 0) return null;
  const a = eta, b = eta * ci - Math.sqrt(k);
  return [a * d[0] + b * nrm[0], a * d[1] + b * nrm[1]];
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let mode = 0;
  seg(btns, [L.prism, L.grat], 0, m => { mode = m; show(); redraw(); });
  const iS = slider(ctl, L.i, 30, 70, 1, 50, x => `${x}°`, () => redraw());
  const nS = slider(ctl, L.N, 100, 600, 50, 300, x => String(x), () => redraw());
  const out = info(ctl);
  const trio = (e: HTMLElement) => [e, e.previousElementSibling as HTMLElement, e.nextElementSibling as HTMLElement];
  const show = () => { trio(iS.el).forEach(e => (e.style.display = mode ? 'none' : '')); trio(nS.el).forEach(e => (e.style.display = mode ? '' : 'none')); };
  show();
  const { redraw } = canvas(stage, L.t, w => (w < 520 ? 0.8 : 0.45), (g, W, H) => {
    const P = pal();
    g.clearRect(0, 0, W, H);
    g.fillStyle = P.dark ? '#05070c' : '#1b2233'; g.fillRect(0, 0, W, H); // тёмная комната, чтобы были видны цвета
    g.globalCompositeOperation = 'lighter';
    if (mode === 0) {
      const s = Math.min(W * 0.32, H * 0.75), cx = W * 0.4, by = H * 0.5 + s * 0.38;
      const A: V = [cx, by - s * 0.866], B: V = [cx - s / 2, by], C: V = [cx + s / 2, by];
      const M: V = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      const n1: V = [-0.866, -0.5]; // наружная нормаль левой грани
      const i = iS.get() * Math.PI / 180, ang = Math.atan2(-n1[1], -n1[0]) - i; // луч к грани под углом i к нормали
      const d0: V = [Math.cos(ang), Math.sin(ang)], st: V = [M[0] - d0[0] * W, M[1] - d0[1] * W];
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(st[0], st[1]); g.lineTo(M[0], M[1]); g.stroke();
      const devs: number[] = [];
      for (const l of LAM) {
        const n = nOf(l), d1 = refr(d0, n1, 1 / n); if (!d1) continue;
        // пересечение с правой гранью AC
        const e: V = [C[0] - A[0], C[1] - A[1]], den = d1[0] * e[1] - d1[1] * e[0];
        const tt = ((A[0] - M[0]) * e[1] - (A[1] - M[1]) * e[0]) / den, Q: V = [M[0] + d1[0] * tt, M[1] + d1[1] * tt];
        const d2 = refr(d1, [-0.866, 0.5], n); // внутренняя нормаль правой грани, направленная навстречу лучу
        g.strokeStyle = col(l); g.lineWidth = 2;
        g.beginPath(); g.moveTo(M[0], M[1]); g.lineTo(Q[0], Q[1]); g.stroke();
        if (!d2) continue;
        g.beginPath(); g.moveTo(Q[0], Q[1]); g.lineTo(Q[0] + d2[0] * W, Q[1] + d2[1] * W); g.stroke();
        devs.push((Math.atan2(d2[1], d2[0]) - ang) * 180 / Math.PI);
      }
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(180,210,255,0.18)'; g.strokeStyle = 'rgba(220,235,255,0.8)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.closePath(); g.fill(); g.stroke();
      const d = devs.length ? `δкр = ${fmt(devs[0])}° · δфиол = ${fmt(devs[devs.length - 1])}°` : '—';
      out.textContent = `n(700 нм) = ${fmt(nOf(700), 3)} · n(420 нм) = ${fmt(nOf(420), 3)} · ${d}`;
      text(g, `60°`, A[0], A[1] + 26, '#fff', 'center', mono(11));
    } else {
      const gx = W * 0.25, sxx = W - 30, cy = H / 2, d = 1e-3 / nS.get(), Lp = sxx - gx;
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, cy); g.lineTo(sxx, cy); g.stroke();
      const parts: string[] = [];
      for (const k of [-2, -1, 1, 2]) for (const l of LAM) {
        const sn = k * l * 1e-9 / d; if (Math.abs(sn) >= 1) continue;
        const ph = Math.asin(sn), y = cy - Lp * Math.tan(ph);
        if (y < 4 || y > H - 4) continue;
        g.strokeStyle = col(l); g.globalAlpha = 0.85; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx, cy); g.lineTo(sxx, y); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = col(l); g.fillRect(sxx, y - 2, 12, 4);
      }
      for (const l of [700, 420]) { const sn = l * 1e-9 / d; if (sn < 1) parts.push(`φ₁(${l} нм) = ${fmt(Math.asin(sn) * 180 / Math.PI)}°`); }
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#fff'; g.fillRect(sxx, cy - 3, 12, 6);
      g.strokeStyle = 'rgba(220,235,255,0.9)'; g.lineWidth = 3; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(gx, cy - H * 0.3); g.lineTo(gx, cy + H * 0.3); g.stroke(); g.setLineDash([]);
      text(g, 'k = 0', sxx - 4, cy - 8, '#fff', 'right', mono(11)); text(g, L.screen, sxx + 6, H - 8, '#fff', 'center', sans(11));
      out.textContent = `d = 1/N = ${fmt(d * 1e6, 2)} мкм · d sin φ = kλ · ${parts.join(' · ')}`;
    }
    g.globalCompositeOperation = 'source-over';
  });
  onTheme(redraw);
  redraw();
}
