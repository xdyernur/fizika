// Тема 22: магнит в катушке. Ток индукции зависит от скорости изменения потока.
import { LT, shell, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Катушкадағы магнит: электромагниттік индукция', sp: 'Магнит жылдамдығы',
    hint: 'Магнит қозғалғанда ғана ток пайда болады. Магнит кіргенде және шыққанда гальванометр тілі әртүрлі жаққа ауытқиды. Жылдамырақ қозғалсаңыз, ЭҚК көбірек: ℰ = −ΔΦ/Δt. Магнитті қолмен де жылжытуға болады.' },
  ru: { t: 'Магнит в катушке: электромагнитная индукция', sp: 'Скорость магнита',
    hint: 'Ток появляется, только пока магнит движется. Когда магнит входит и выходит, стрелка гальванометра отклоняется в разные стороны. Чем быстрее движение, тем больше ЭДС: ℰ = −ΔΦ/Δt. Магнит можно двигать и рукой.' },
  en: { t: 'A magnet in a coil: electromagnetic induction', sp: 'Magnet speed',
    hint: 'A current appears only while the magnet moves. When the magnet enters and leaves, the galvanometer needle swings in opposite directions. The faster the motion, the larger the EMF: ℰ = −ΔΦ/Δt. You can also move the magnet by hand.' },
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let ph = 0, mx = -0.35, emf = 0, needle = 0, drag = false, lastX = mx;
  const sp = slider(ctl, L.sp, 0.2, 2, 0.1, 0.8, v => fmt(v), () => {});
  const out = info(ctl);
  const flux = (x: number) => 1 / (1 + (x / 0.12) ** 2) ** 1.5; // магнит в центре катушки — x = 0
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.85 : 0.45), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const cy = H * 0.38, cx = W * 0.6, U = W * 0.55, ch = H * 0.3, cw = W * 0.18;
    // катушка
    g.strokeStyle = '#B06A1F'; g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { const x = cx - cw / 2 + cw * i / 8; g.beginPath(); g.ellipse(x, cy, 6, ch / 2, 0, 0, 7); g.stroke(); }
    // провода к гальванометру
    const gx = cx, gy = H * 0.8, gr = Math.min(40, H * 0.14);
    g.strokeStyle = COL.INK; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(cx - cw / 2, cy + ch / 2); g.lineTo(cx - cw / 2, gy); g.lineTo(gx - gr, gy);
    g.moveTo(cx + cw / 2, cy + ch / 2); g.lineTo(cx + cw / 2, gy); g.lineTo(gx + gr, gy); g.stroke();
    // гальванометр
    g.fillStyle = COL.CARD; g.beginPath(); g.arc(gx, gy, gr, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    for (let k = -4; k <= 4; k++) { const a = -Math.PI / 2 + k * 0.3; g.beginPath(); g.moveTo(gx + Math.cos(a) * gr * 0.8, gy + Math.sin(a) * gr * 0.8); g.lineTo(gx + Math.cos(a) * gr * 0.95, gy + Math.sin(a) * gr * 0.95); g.stroke(); }
    const na = -Math.PI / 2 + Math.max(-1.3, Math.min(1.3, needle));
    g.strokeStyle = COL.RED; g.lineWidth = 2.5; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.cos(na) * gr * 0.85, gy + Math.sin(na) * gr * 0.85); g.stroke();
    text(g, 'G', gx, gy - 6, COL.INK, 'center', '700 12px Inter, sans-serif');
    // магнит
    const mw = W * 0.2, mh = ch * 0.45, px = cx + mx * U;
    g.fillStyle = COL.RED; g.fillRect(px - mw / 2, cy - mh / 2, mw / 2, mh);
    g.fillStyle = COL.BLUE; g.fillRect(px, cy - mh / 2, mw / 2, mh);
    text(g, 'N', px - mw / 4, cy + 5, '#fff', 'center', '700 15px Inter, sans-serif');
    text(g, 'S', px + mw / 4, cy + 5, '#fff', 'center', '700 15px Inter, sans-serif');
    // передний край витков поверх магнита
    g.strokeStyle = '#B06A1F'; g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { const x = cx - cw / 2 + cw * i / 8; g.beginPath(); g.ellipse(x, cy, 6, ch / 2, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); }
    out.textContent = `Φ = ${fmt(flux(mx), 2)} Φ₀ · ℰ = −ΔΦ/Δt = ${fmt(emf, 2)} ${lang !== 'kk' ? 'усл. ед.' : 'шартты бірл.'}`;
  });
  const step = (dt: number) => {
    if (!drag && anim.playing) { ph += dt * sp.get() * 2; mx = -0.35 * Math.cos(ph); }
    emf = dt > 0 ? -(flux(mx) - flux(lastX)) / dt * 0.12 : 0; lastX = mx;
    needle += (emf * 1.2 - needle) * Math.min(1, dt * 12);
    redraw();
  };
  const anim = animator(c, step);
  // магнит можно таскать: тогда цикл крутится, даже если «пауза»
  let raf = 0, last = 0;
  const manual = (ts: number) => { const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; step(dt); raf = drag || Math.abs(needle) > 0.01 ? requestAnimationFrame(manual) : 0; };
  const pos = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return ((e.clientX - r.left) - r.width * 0.6) / (r.width * 0.55); };
  c.style.cursor = 'grab';
  // прокрутка страницы не мешает, пока палец не на магните
  c.addEventListener('touchstart', e => {
    const r = c.getBoundingClientRect(), x = e.touches[0].clientX - r.left, y = e.touches[0].clientY - r.top;
    if (Math.abs(x - r.width * (0.6 + mx * 0.55)) < r.width * 0.12 && Math.abs(y - r.height * 0.38) < r.height * 0.15) e.preventDefault();
  }, { passive: false });
  c.addEventListener('pointerdown', e => { if (Math.abs(pos(e) - mx) > 0.25) return; drag = true; anim.pause(); c.setPointerCapture(e.pointerId); if (!raf) { last = 0; raf = requestAnimationFrame(manual); } });
  c.addEventListener('pointermove', e => { if (drag) mx = Math.max(-0.6, Math.min(0.6, pos(e))); });
  const up = () => { drag = false; };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  playButton(btns, anim, L.go, L.pause);
  redraw();
}
