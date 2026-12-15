// Тема 24: колебательный контур. Энергия переходит из конденсатора в катушку и обратно.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, check, animator, playButton, arrow, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Тербелмелі контур: q(t) және i(t)', L: 'Индуктивтік L', C: 'Сыйымдылық C', damp: 'Кедергі бар (өшу)', we: 'Wэ', wm: 'Wм',
    hint: 'Зарядталған конденсатор катушка арқылы разрядталады. Ток артқанда катушкада магнит өрісі пайда болады, ал конденсатордың электр өрісі азаяды. Сосын катушка токты әрі қарай жүргізіп, конденсаторды кері зарядтайды. Период T = 2π√(LC). Мұнда тербеліс көзге көрінуі үшін баяулатылған.' },
  ru: { t: 'Колебательный контур: q(t) и i(t)', L: 'Индуктивность L', C: 'Ёмкость C', damp: 'Есть сопротивление (затухание)', we: 'Wэ', wm: 'Wм',
    hint: 'Заряженный конденсатор разряжается через катушку. Пока ток растёт, в катушке появляется магнитное поле, а электрическое поле конденсатора слабеет. Потом катушка продолжает гнать ток и перезаряжает конденсатор в обратную сторону. Период T = 2π√(LC). Здесь колебания замедлены, чтобы их было видно.' },
  en: { t: 'LC circuit: q(t) and i(t)', L: 'Inductance L', C: 'Capacitance C', damp: 'With resistance (damping)', we: 'Wₑ', wm: 'Wₘ',
    hint: 'A charged capacitor discharges through the coil. While the current grows, a magnetic field appears in the coil and the electric field of the capacitor weakens. Then the coil keeps driving the current and recharges the capacitor the other way. Period T = 2π√(LC). Here the oscillations are slowed down so you can see them.' },
};
const QM = 1, WIN = 2; // в периодах на графике

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let ph = 0, amp = QM, damp = false; // ph: фаза ωt
  const Lh = slider(ctl, L.L, 10, 200, 10, 50, x => `${x} мГн`, () => redraw());
  const Cf = slider(ctl, L.C, 1, 50, 1, 20, x => `${x} мкФ`, () => redraw());
  check(ctl, L.damp, v => { damp = v; amp = QM; });
  const out = info(ctl);
  const hist: [number, number][] = [];
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.2 : 0.48), (g, W, H) => {
    const P = pal(), q = amp * Math.cos(ph), i = -amp * Math.sin(ph);
    g.clearRect(0, 0, W, H);
    const wide = W >= 520, cl = 20, cr = wide ? W * 0.42 : W - 20, ct = 30, cb = wide ? H - 62 : H * 0.48;
    // контур
    g.strokeStyle = P.ink; g.lineWidth = 2; g.strokeRect(cl + 20, ct, cr - cl - 40, cb - ct);
    // конденсатор слева
    const px = cl + 20, py = (ct + cb) / 2, pw = 36;
    g.fillStyle = P.card; g.fillRect(px - 10, py - 16, 20, 32);
    g.lineWidth = 4; g.beginPath(); g.moveTo(px - pw / 2, py - 8); g.lineTo(px + pw / 2, py - 8); g.moveTo(px - pw / 2, py + 8); g.lineTo(px + pw / 2, py + 8); g.stroke();
    const n = Math.round(Math.abs(q) * 4);
    for (let k = 0; k < n; k++) {
      const x = px - pw / 2 + 4 + k * (pw - 8) / 3;
      text(g, q > 0 ? '+' : '−', x, py - 13, P.bad, 'center', sans(12, 700)); text(g, q > 0 ? '−' : '+', x, py + 22, P.c, 'center', sans(12, 700));
    }
    g.strokeStyle = alpha(P.bad, Math.abs(q)); g.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) { const x = px - pw / 2 + 6 + k * (pw - 12) / 3; g.beginPath(); g.moveTo(x, py - 5); g.lineTo(x, py + 5); g.stroke(); }
    text(g, 'C', px - pw / 2 - 8, py + 4, P.ink, 'right', sans(13, 700));
    // катушка справа
    const kx = cr - 20, k0 = py - 30, k1 = py + 30;
    g.fillStyle = P.card; g.fillRect(kx - 8, k0, 16, k1 - k0);
    g.strokeStyle = P.ink; g.lineWidth = 2;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(kx, k0 + 6 + k * 12, 6, -Math.PI / 2, Math.PI / 2); g.stroke(); }
    g.strokeStyle = alpha(P.ok, Math.abs(i)); g.lineWidth = 1.5;
    for (const r of [16, 26]) { g.beginPath(); g.ellipse(kx, py, r, 36, 0, 0, 7); g.stroke(); }
    text(g, 'L', kx + 34, py + 4, P.ink, 'left', sans(13, 700));
    // ток
    if (Math.abs(i) > 0.05) { const x0 = (cl + cr) / 2, d = Math.sign(i) * 22 * Math.abs(i) + Math.sign(i) * 8; arrow(g, x0 - d, ct, x0 + d, ct, P.or, 3, 9); text(g, 'i', x0, ct - 8, P.or, 'center', sans(13, 700)); }
    // энергия
    const we = q * q, wm = i * i, ex = wide ? cl + 30 : cl + 30, ey = cb + (wide ? 22 : 26), bw = (cr - cl - 60) / 2;
    g.fillStyle = alpha(P.bad, 0.8); g.fillRect(ex, ey, bw * we, 10); g.fillStyle = alpha(P.ok, 0.8); g.fillRect(ex + bw * we, ey, bw * wm, 10);
    g.strokeStyle = P.line2; g.lineWidth = 1; g.strokeRect(ex, ey, bw * amp * amp, 10);
    text(g, `${L.we} = q²/2C`, ex, ey + 24, P.bad, 'left', mono(10, 600)); text(g, `${L.wm} = Li²/2`, ex + bw * 2, ey + 24, P.ok, 'right', mono(10, 600));
    // график
    const gl = wide ? W * 0.5 + 10 : 34, gr = W - 10, gt = wide ? 20 : H * 0.7, gb = H - 16, mid = (gt + gb) / 2;
    g.strokeStyle = P.ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.moveTo(gl, mid); g.lineTo(gr, mid); g.stroke();
    const X = (p: number) => gr - (gr - gl) * (ph - p) / (WIN * 2 * Math.PI);
    const plot = (idx: 0 | 1, col: string) => { g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); hist.forEach(([p, a], k) => { const v = a * (idx ? -Math.sin(p) : Math.cos(p)), y = mid - (gb - gt) / 2 * 0.9 * v; k ? g.lineTo(X(p), y) : g.moveTo(X(p), y); }); g.stroke(); };
    plot(0, P.bad); plot(1, P.ok);
    text(g, 'q', gl + 6, gt + 8, P.bad, 'left', mono(12, 700)); text(g, 'i', gl + 20, gt + 8, P.ok, 'left', mono(12, 700)); text(g, 't', gr, mid - 6, P.ink, 'right', mono(11));
    const Lv = Lh.get() * 1e-3, Cv = Cf.get() * 1e-6, Tp = 2 * Math.PI * Math.sqrt(Lv * Cv);
    out.textContent = `T = 2π√(LC) = ${fmt(Tp * 1e3, 2)} мс · ν = 1/T = ${fmt(1 / Tp, 0)} Гц · ω = ${fmt(1 / Math.sqrt(Lv * Cv), 0)} рад/с`;
  });
  onTheme(redraw);
  const omegaVis = () => 2 * Math.PI / Math.min(8, Math.max(1.2, 3 * Math.sqrt(Lh.get() * Cf.get() / 1000))); // T на экране ∝ √(LC)
  const anim = animator(c, dt => {
    ph += omegaVis() * dt;
    if (damp) { amp *= Math.exp(-0.25 * dt); if (amp < 0.03) amp = QM; }
    hist.push([ph, amp]); while (hist.length && hist[0][0] < ph - WIN * 2 * Math.PI) hist.shift();
    redraw();
  });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { ph = 0; amp = QM; hist.length = 0; redraw(); };
  for (let k = 0; k <= 120; k++) hist.push([-WIN * 2 * Math.PI * (1 - k / 120), QM]);
  redraw();
}
