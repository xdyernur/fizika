// Тема 16: силовые линии двух зарядов. Заряды можно перетаскивать.
import { LT, shell, type LabLang } from './i18n';
import { COL, fmt, canvas, seg, arrow, text, info } from './kit';

const T = {
  kk: { t: 'Екі зарядтың күш сызықтары', q2: 'Екінші заряд q₂:', rep: 'тебіледі', att: 'тартылады',
    hint: 'Зарядтарды саусақпен немесе тінтуірмен жылжытыңыз. Күш сызықтары оң зарядтан басталып, теріс зарядта аяқталады. Сызықтар жиі жерде өріс күштірек.' },
  ru: { t: 'Силовые линии двух зарядов', q2: 'Второй заряд q₂:', rep: 'отталкиваются', att: 'притягиваются',
    hint: 'Перетаскивайте заряды пальцем или мышью. Силовые линии начинаются на положительном заряде и заканчиваются на отрицательном. Где линии гуще, там поле сильнее.' },
  en: { t: 'Field lines of two charges', q2: 'Second charge q₂:', rep: 'repel', att: 'attract',
    hint: 'Drag the charges with your finger or mouse. Field lines start on the positive charge and end on the negative one. Where the lines are denser, the field is stronger.' },
};
const QS = [1, -1, 2, -2], WCM = 20;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  btns.remove();
  const ch = [{ x: 0.33, y: 0.5, q: 1 }, { x: 0.67, y: 0.5, q: -1 }];
  ctl.className = 'lab-row'; ctl.insertAdjacentHTML('beforeend', `<span>${L.q2}</span>`);
  seg(ctl, ['+q', '−q', '+2q', '−2q'], 1, i => { ch[1].q = QS[i]; redraw(); });
  const out = info(ctl);

  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 1 : 0.55), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const P = ch.map(q => ({ x: q.x * W, y: q.y * H, q: q.q }));
    const E = (x: number, y: number) => {
      let ex = 0, ey = 0;
      for (const p of P) { const dx = x - p.x, dy = y - p.y, r2 = dx * dx + dy * dy, r = Math.sqrt(r2) || 1e-6; ex += p.q * dx / (r2 * r); ey += p.q * dy / (r2 * r); }
      return [ex, ey];
    };
    const trace = (sx: number, sy: number, dir: number) => {
      const pts: [number, number][] = [[sx, sy]];
      let x = sx, y = sy, end: 'out' | 'q' | 'max' = 'max';
      for (let i = 0; i < 1500; i++) {
        const [ex, ey] = E(x, y), m = Math.hypot(ex, ey) || 1e-9;
        x += dir * 2.5 * ex / m; y += dir * 2.5 * ey / m; pts.push([x, y]);
        if (x < -40 || y < -40 || x > W + 40 || y > H + 40) { end = 'out'; break; }
        if (P.some(p => Math.sign(p.q) === -dir && Math.hypot(x - p.x, y - p.y) < 9)) { end = 'q'; break; }
      }
      return { pts, end };
    };
    g.strokeStyle = '#9DB2E8'; g.lineWidth = 1.4;
    const draw = (pts: [number, number][], dir: number) => {
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      const k = Math.floor(pts.length / 2);
      if (pts.length > 20) { const [a, b] = dir > 0 ? [pts[k - 3], pts[k]] : [pts[k], pts[k - 3]]; arrow(g, a[0], a[1], b[0], b[1], '#6F8FDB', 1.4, 7); g.strokeStyle = '#9DB2E8'; g.lineWidth = 1.4; }
    };
    for (const p of P) {
      const n = 12 * Math.abs(p.q), dir = Math.sign(p.q);
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n * 2 * Math.PI, r = trace(p.x + 10 * Math.cos(a), p.y + 10 * Math.sin(a), dir);
        // линии с отрицательного заряда рисуем, только если они уходят на край (иначе уже нарисованы с положительного)
        if (dir > 0 || r.end !== 'q') draw(r.pts, dir);
      }
    }
    for (const p of P) {
      const r = 11 + 3 * Math.abs(p.q);
      g.fillStyle = p.q > 0 ? COL.RED : COL.BLUE; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x - 6, p.y); g.lineTo(p.x + 6, p.y);
      if (p.q > 0) { g.moveTo(p.x, p.y - 6); g.lineTo(p.x, p.y + 6); } g.stroke();
    }
    const rcm = Math.hypot(P[0].x - P[1].x, P[0].y - P[1].y) / W * WCM;
    text(g, `r = ${fmt(rcm)} ${lang !== 'kk' ? 'см' : 'см'}`, 10, H - 10, COL.MUT);
    out.textContent = `F = k·|q₁q₂|/r² · ${ch[1].q > 0 ? L.rep : L.att}`;
  });

  let drag = -1;
  const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  c.style.cursor = 'grab';
  // прокрутка страницы работает, пока палец не на заряде
  c.addEventListener('touchstart', e => {
    const r = c.getBoundingClientRect(), t = e.touches[0];
    if (ch.some(q => Math.hypot(q.x * r.width - (t.clientX - r.left), q.y * r.height - (t.clientY - r.top)) < 34)) e.preventDefault();
  }, { passive: false });
  c.addEventListener('pointerdown', e => {
    const [x, y] = at(e), W = c.clientWidth, H = c.clientHeight;
    drag = ch.findIndex(q => Math.hypot((q.x - x) * W, (q.y - y) * H) < 34);
    if (drag >= 0) c.setPointerCapture(e.pointerId);
  });
  c.addEventListener('pointermove', e => {
    if (drag < 0) return;
    const [x, y] = at(e), o = ch[1 - drag], W = c.clientWidth, H = c.clientHeight;
    const nx = Math.max(0.05, Math.min(0.95, x)), ny = Math.max(0.06, Math.min(0.94, y));
    if (Math.hypot((nx - o.x) * W, (ny - o.y) * H) > 40) { ch[drag].x = nx; ch[drag].y = ny; redraw(); }
  });
  const up = () => { drag = -1; };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  redraw();
}
