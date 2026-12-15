// Тема 23: трансформатор. Переменный магнитный поток в сердечнике наводит ЭДС во вторичной обмотке.
import { LT, shell, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Трансформатор: кернеуді арттыру және азайту', n1: 'Бірінші реттік орам N₁', n2: 'Екінші реттік орам N₂', u1: 'Кернеу U₁', R: 'Жүктеме R', up: 'жоғарылатқыш', down: 'төмендеткіш', same: 'k = 1',
    hint: 'Бірінші реттік орамадағы айнымалы ток өзекте айнымалы магнит ағынын тудырады. Бұл ағын екі орамнан да өтеді, сондықтан әр орамда бір орамға бірдей ЭҚК пайда болады: U₂/U₁ = N₂/N₁. Идеал трансформаторда қуат сақталады: U₁I₁ = U₂I₂. Тұрақты токпен трансформатор жұмыс істемейді.' },
  ru: { t: 'Трансформатор: повышение и понижение напряжения', n1: 'Первичная обмотка N₁', n2: 'Вторичная обмотка N₂', u1: 'Напряжение U₁', R: 'Нагрузка R', up: 'повышающий', down: 'понижающий', same: 'k = 1',
    hint: 'Переменный ток в первичной обмотке создаёт в сердечнике переменный магнитный поток. Он пронизывает обе обмотки, поэтому в каждом витке наводится одинаковая ЭДС: U₂/U₁ = N₂/N₁. В идеальном трансформаторе мощность сохраняется: U₁I₁ = U₂I₂. На постоянном токе трансформатор не работает.' },
  en: { t: 'Transformer: stepping voltage up and down', n1: 'Primary winding N₁', n2: 'Secondary winding N₂', u1: 'Voltage U₁', R: 'Load R', up: 'step-up', down: 'step-down', same: 'k = 1',
    hint: 'Alternating current in the primary winding creates an alternating magnetic flux in the core. It passes through both windings, so the same EMF is induced in every turn: U₂/U₁ = N₂/N₁. In an ideal transformer power is conserved: U₁I₁ = U₂I₂. A transformer does not work on direct current.' },
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let ph = 0.6;
  const n1 = slider(ctl, L.n1, 100, 1000, 50, 500, x => String(x), () => redraw());
  const n2 = slider(ctl, L.n2, 50, 2000, 50, 1000, x => String(x), () => redraw());
  const u1 = slider(ctl, L.u1, 20, 240, 10, 220, x => `${x} В`, () => redraw());
  const R = slider(ctl, L.R, 10, 500, 10, 200, x => `${x} Ом`, () => redraw());
  const out = info(ctl);
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.05 : 0.5), (g, W, H) => {
    const P = pal(), U2 = u1.get() * n2.get() / n1.get(), I2 = U2 / R.get(), I1 = I2 * n2.get() / n1.get(), s = Math.sin(ph);
    g.clearRect(0, 0, W, H);
    const wide = W >= 520, top = 20, cl = wide ? W * 0.2 : W * 0.16, cr = wide ? W * 0.56 : W * 0.84, cb = wide ? H - 24 : H * 0.6, bw = 22;
    // сердечник
    g.fillStyle = P.mut; g.fillRect(cl, top, cr - cl, bw); g.fillRect(cl, cb - bw, cr - cl, bw); g.fillRect(cl, top, bw, cb - top); g.fillRect(cr - bw, top, bw, cb - top);
    // поток: бегущие штрихи, яркость по |Φ|
    g.strokeStyle = alpha(P.or, 0.25 + 0.75 * Math.abs(s)); g.lineWidth = 2; g.setLineDash([8, 8]); g.lineDashOffset = -ph * 30 * Math.sign(Math.cos(ph) || 1);
    g.strokeRect(cl + bw / 2, top + bw / 2, cr - cl - bw, cb - top - bw); g.setLineDash([]);
    text(g, 'Φ', (cl + cr) / 2, top + bw + 16, P.or, 'center', sans(14, 700));
    // обмотки
    const coil = (x: number, n: number, col: string) => {
      const k = Math.max(3, Math.min(18, Math.round(n / 100))), y0 = top + bw + 24, y1 = cb - bw - 10, dy = (y1 - y0) / k;
      g.strokeStyle = col; g.lineWidth = 3;
      for (let i = 0; i < k; i++) { g.beginPath(); g.ellipse(x + bw / 2, y0 + dy * (i + 0.5), bw / 2 + 10, Math.max(1, Math.min(5, dy / 2.2)), 0, 0, 7); g.stroke(); }
      return { y0, y1 };
    };
    const a = coil(cl, n1.get(), P.c), b = coil(cr - bw, n2.get(), P.ok);
    // источник ~ и лампа
    g.strokeStyle = P.ink; g.lineWidth = 1.5;
    const sx = cl - 34; g.beginPath(); g.moveTo(cl - 10, a.y0); g.lineTo(sx, a.y0); g.lineTo(sx, (a.y0 + a.y1) / 2 - 14); g.moveTo(sx, (a.y0 + a.y1) / 2 + 14); g.lineTo(sx, a.y1); g.lineTo(cl - 10, a.y1); g.stroke();
    g.beginPath(); g.arc(sx, (a.y0 + a.y1) / 2, 14, 0, 7); g.stroke(); text(g, '~', sx, (a.y0 + a.y1) / 2 + 5, P.ink, 'center', sans(16, 700));
    const lx = cr + 34, ly = (b.y0 + b.y1) / 2, glow = Math.min(1, U2 / 400) * Math.abs(s);
    g.beginPath(); g.moveTo(cr + 10, b.y0); g.lineTo(lx, b.y0); g.lineTo(lx, ly - 12); g.moveTo(lx, ly + 12); g.lineTo(lx, b.y1); g.lineTo(cr + 10, b.y1); g.stroke();
    g.fillStyle = alpha('#F5B400', 0.15 + 0.85 * glow); g.beginPath(); g.arc(lx, ly, 12, 0, 7); g.fill(); g.stroke();
    text(g, 'N₁', cl + bw / 2, cb + 16, P.c, 'center', mono(12, 700)); text(g, 'N₂', cr - bw / 2, cb + 16, P.ok, 'center', mono(12, 700));
    // графики u1(t), u2(t)
    const gl = wide ? W * 0.68 : 46, gr = W - 10, gt = wide ? 30 : H * 0.7, gb = H - 18, mid = (gt + gb) / 2, UM = Math.max(u1.get(), U2) * 1.1;
    g.strokeStyle = P.ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.moveTo(gl, mid); g.lineTo(gr, mid); g.stroke();
    const wave = (U: number, col: string) => { g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); for (let x = gl; x <= gr; x += 2) { const y = mid - (gb - gt) / 2 * U / UM * Math.sin(ph - (gr - x) / 18); x === gl ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); };
    wave(u1.get(), P.c); wave(U2, P.ok);
    text(g, 'u₁', gl + 4, gt + 4, P.c, 'left', mono(11, 700)); text(g, 'u₂', gl + 28, gt + 4, P.ok, 'left', mono(11, 700));
    const k = n1.get() / n2.get(), kind = k > 1 ? L.down : k < 1 ? L.up : L.same;
    text(g, kind, (cl + cr) / 2, cb + 18, P.ink, 'center', sans(12, 700));
    out.textContent = `k = N₁/N₂ = ${fmt(k, 2)} · U₂ = U₁·N₂/N₁ = ${fmt(U2, 0)} В · I₂ = U₂/R = ${fmt(I2, 2)} А · I₁ = I₂·N₂/N₁ = ${fmt(I1, 2)} А · P = ${fmt(U2 * I2, 0)} Вт`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => { ph = (ph + dt * 2.5) % (2 * Math.PI * 100); redraw(); });
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
