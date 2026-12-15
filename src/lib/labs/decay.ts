// Тема 29: закон радиоактивного распада. N = N₀·2^(−t/T).
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Жартылай ыдырау периоды', T: 'Жартылай ыдырау периоды T', left: 'қалды',
    hint: 'Әр ядро кездейсоқ ыдырайды, бірақ көп ядро болса, әр T уақыт сайын олардың жартысы қалады. Көк сызық — теория N = N₀·2^(−t/T), қызғылт сары сызық — тәжірибе.' },
  ru: { t: 'Период полураспада', T: 'Период полураспада T', left: 'осталось',
    hint: 'Каждое ядро распадается случайно, но когда ядер много, за каждый период T остаётся половина. Синяя линия это теория N = N₀·2^(−t/T), оранжевая это опыт.' },
  en: { t: 'Half-life', T: 'Half-life T', left: 'left',
    hint: 'Each nucleus decays randomly, but when there are many nuclei, half of them remain after every period T. The blue line is the theory N = N₀·2^(−t/T), the orange one is the experiment.' },
};
const N0 = 400, TM = 12;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let alive: boolean[] = [], t = 0, hist: [number, number][] = [];
  const Th = slider(ctl, L.T, 1, 4, 0.5, 2, v => `${fmt(v)} ${L.s}`, () => reset());
  const out = info(ctl);
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.2 : 0.45), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const wide = W >= 520, n = alive.filter(Boolean).length;
    // ядра 20×20
    const box = wide ? Math.min(H - 20, W * 0.42) : Math.min(W - 20, H * 0.48), s = box / 20, ox = 10, oy = 10;
    alive.forEach((a, i) => { g.fillStyle = a ? COL.OR : COL.LINE2; g.beginPath(); g.arc(ox + (i % 20 + 0.5) * s, oy + (Math.floor(i / 20) + 0.5) * s, s * 0.36, 0, 7); g.fill(); });
    // график
    const gl = wide ? box + 60 : 46, gr = W - 16, gt = wide ? 14 : box + 34, gb = H - 24;
    const X = (tt: number) => gl + (gr - gl) * tt / TM, Y = (v: number) => gb - (gb - gt) * v / N0;
    g.strokeStyle = COL.LINE; g.lineWidth = 1;
    for (let v = 0; v <= N0; v += 100) { g.beginPath(); g.moveTo(gl, Y(v)); g.lineTo(gr, Y(v)); g.stroke(); text(g, String(v), gl - 5, Y(v) + 4, COL.MUT, 'right'); }
    for (let k = 0; k <= TM; k += 2) text(g, String(k), X(k), gb + 14, COL.MUT, 'center');
    g.setLineDash([3, 4]); g.strokeStyle = COL.MUT;
    for (let k = 1; k * Th.get() <= TM; k++) { g.beginPath(); g.moveTo(X(k * Th.get()), gt); g.lineTo(X(k * Th.get()), gb); g.stroke(); text(g, `${k}T`, X(k * Th.get()), gt + 10, COL.MUT, 'center'); }
    g.setLineDash([]);
    g.strokeStyle = COL.INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.lineTo(gr, gb); g.stroke();
    text(g, 'N', gl + 5, gt + 22, COL.INK); text(g, 't, ' + L.s, gr, gb - 5, COL.INK, 'right');
    g.strokeStyle = COL.BLUE; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 100; i++) { const tt = TM * i / 100, v = N0 * 2 ** (-tt / Th.get()); i ? g.lineTo(X(tt), Y(v)) : g.moveTo(X(tt), Y(v)); } g.stroke();
    g.strokeStyle = COL.OR; g.lineWidth = 2.5; g.beginPath();
    hist.forEach(([tt, v], i) => (i ? g.lineTo(X(tt), Y(v)) : g.moveTo(X(tt), Y(v)))); g.stroke();
    out.textContent = `t = ${fmt(t)} ${L.s} · N = ${n} ${L.left} · ${lang !== 'kk' ? 'теория' : 'теория'} N₀·2^(−t/T) = ${Math.round(N0 * 2 ** (-t / Th.get()))}`;
  });
  const anim = animator(c, dt => {
    const p = 1 - 2 ** (-dt / Th.get());
    alive = alive.map(a => a && Math.random() > p);
    t = Math.min(TM, t + dt); hist.push([t, alive.filter(Boolean).length]);
    if (t >= TM) anim.pause();
    redraw();
  }, false);
  function reset() { alive = Array(N0).fill(true); t = 0; hist = [[0, N0]]; anim.pause(); redraw(); }
  playButton(btns, anim, L.go, L.pause).addEventListener('click', () => { if (anim.playing && t >= TM) reset(), anim.play(); });
  button(btns, L.reset, true).onclick = reset;
  reset();
}
