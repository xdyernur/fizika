// Тема 25: построение изображения в тонкой линзе.
import { LT, shell, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, seg, text, info } from './kit';

const T = {
  kk: { t: 'Линзадағы кескін', kinds: ['Жинағыш', 'Шашыратқыш'], d: 'Қашықтық d', F: 'Фокус F', cm: 'см',
    real: 'шын', virt: 'жалған', inv: 'төңкерілген', up: 'тура', big: 'үлкейтілген', small: 'кішірейтілген', same: 'өлшемі бірдей', none: 'Кескін жоқ: сәулелер параллель кетеді (d = F)',
    img: 'Кескін', hint: 'Нәрсені линзаға жақындатып, кескіннің қалай өзгеретінін қараңыз. d > 2F кезде кескін кішірейтілген, F < d < 2F кезде үлкейтілген, d < F кезде жалған (үзік сызықтар).' },
  ru: { t: 'Изображение в линзе', kinds: ['Собирающая', 'Рассеивающая'], d: 'Расстояние d', F: 'Фокус F', cm: 'см',
    real: 'действительное', virt: 'мнимое', inv: 'перевёрнутое', up: 'прямое', big: 'увеличенное', small: 'уменьшенное', same: 'того же размера', none: 'Изображения нет: лучи идут параллельно (d = F)',
    img: 'Изображение', hint: 'Приближайте предмет к линзе и смотрите, как меняется изображение. При d > 2F оно уменьшенное, при F < d < 2F увеличенное, при d < F мнимое (пунктир).' },
  en: { t: 'Image in a lens', kinds: ['Converging', 'Diverging'], d: 'Distance d', F: 'Focus F', cm: 'cm',
    real: 'real', virt: 'virtual', inv: 'inverted', up: 'upright', big: 'magnified', small: 'reduced', same: 'same size', none: 'No image: the rays go parallel (d = F)',
    img: 'Image', hint: 'Move the object closer to the lens and watch how the image changes. For d > 2F it is reduced, for F < d < 2F magnified, for d < F virtual (dashed).' },
};
const XW = 70;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  btns.remove();
  let conv = true;
  const segBox = document.createElement('div'); ctl.before(segBox);
  seg(segBox, L.kinds, 0, i => { conv = i === 0; redraw(); });
  const d = slider(ctl, L.d, 4, 60, 1, 35, v => `${v} ${L.cm}`, () => redraw());
  const F = slider(ctl, L.F, 8, 25, 1, 15, v => `${v} ${L.cm}`, () => redraw());
  const out = info(ctl);

  const { redraw } = canvas(stage, L.t, w => (w < 480 ? 0.8 : 0.45), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const s = (W - 20) / (2 * XW), cx = W / 2, cy = H / 2;
    const X = (x: number) => cx + x * s;
    const dd = d.get(), Ff = conv ? F.get() : -F.get();
    const g0 = Math.abs(dd - Ff) < 0.01 ? 1 : Math.abs(Ff / (dd - Ff)); // увеличение, чтобы изображение поместилось
    const hp = Math.min(H * 0.2, (H / 2 - 14) / Math.max(1, Math.min(g0, 6)));
    // ось, фокусы
    g.strokeStyle = COL.MUT; g.lineWidth = 1; g.beginPath(); g.moveTo(0, cy); g.lineTo(W, cy); g.stroke();
    for (const k of [-2, -1, 1, 2]) {
      const x = X(k * F.get()); g.fillStyle = COL.INK; g.beginPath(); g.arc(x, cy, 3, 0, 7); g.fill();
      text(g, (Math.abs(k) === 2 ? '2F' : 'F'), x, cy + 16, COL.INK, 'center');
    }
    // линза
    const lh = H * 0.42;
    g.strokeStyle = COL.BLUE; g.fillStyle = COL.BLUE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, cy - lh); g.lineTo(cx, cy + lh); g.stroke();
    for (const sg of [-1, 1]) {
      const y = cy + sg * lh, dy = conv ? -sg * 8 : sg * 8;
      g.beginPath(); g.moveTo(cx - 7, y + dy); g.lineTo(cx, y); g.lineTo(cx + 7, y + dy); g.stroke();
    }
    // предмет
    const ox = X(-dd);
    g.strokeStyle = COL.INK; g.fillStyle = COL.INK; g.lineWidth = 3;
    g.beginPath(); g.moveTo(ox, cy); g.lineTo(ox, cy - hp); g.stroke();
    g.beginPath(); g.moveTo(ox, cy - hp - 2); g.lineTo(ox - 6, cy - hp + 8); g.lineTo(ox + 6, cy - hp + 8); g.fill();
    // изображение: 1/F = 1/d + 1/f
    const inf = Math.abs(dd - Ff) < 0.01;
    const f = inf ? Infinity : dd * Ff / (dd - Ff), Gm = inf ? Infinity : f / dd;
    const ix = X(f), iy = cy + hp * Gm; // Gm > 0 — действительное, перевёрнутое
    const line = (x1: number, y1: number, x2: number, y2: number, dash = false, col: string = COL.OR) => {
      g.strokeStyle = col; g.lineWidth = dash ? 1.2 : 1.8; g.setLineDash(dash ? [5, 5] : []);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
    };
    const ext = (x1: number, y1: number, x2: number, y2: number) => { const k = (y2 - y1) / (x2 - x1); return [W, y1 + k * (W - x1)]; };
    const top = cy - hp;
    // луч 1: параллельно оси, затем через фокус
    line(ox, top, cx, top);
    const f1 = [X(Ff), cy]; // для рассеивающей Ff < 0: луч идёт как будто из левого фокуса
    let [ex, ey] = ext(f1[0], f1[1], cx, top);
    if (conv) [ex, ey] = ext(cx, top, f1[0], f1[1]);
    line(cx, top, ex, ey);
    // луч 2: через центр
    const [e2x, e2y] = ext(ox, top, cx, cy);
    line(ox, top, e2x, e2y);
    // луч 3: через передний фокус, затем параллельно (только для собирающей при d > F)
    if (conv && dd > Ff + 0.5) { const y3 = cy + hp * Ff / (dd - Ff); line(ox, top, cx, y3); line(cx, y3, W, y3); }
    if (!inf) {
      if (f < 0) { // мнимое: продолжения лучей назад
        line(cx, top, ix, iy, true, COL.MUT); line(ox, top, ix, iy, true, COL.MUT);
        if (!conv) line(cx, top, X(Ff), cy, true, COL.MUT);
      }
      g.strokeStyle = COL.OR; g.fillStyle = COL.OR; g.lineWidth = 3; g.setLineDash(f < 0 ? [5, 4] : []);
      g.beginPath(); g.moveTo(ix, cy); g.lineTo(ix, iy); g.stroke(); g.setLineDash([]);
      const up = iy < cy ? 1 : -1;
      g.beginPath(); g.moveTo(ix, iy - up * 2); g.lineTo(ix - 6, iy + up * 8); g.lineTo(ix + 6, iy + up * 8); g.fill();
    }
    if (inf) { out.textContent = L.none; return; }
    const kind = [f > 0 ? L.real : L.virt, Gm > 0 ? L.inv : L.up, Math.abs(Math.abs(Gm) - 1) < 0.03 ? L.same : Math.abs(Gm) > 1 ? L.big : L.small].join(', ');
    out.textContent = `1/F = 1/d + 1/f · f = ${fmt(f)} ${L.cm} · Γ = ${fmt(Math.abs(Gm), 2)} · ${L.img}: ${kind}`;
  });
  redraw();
}
