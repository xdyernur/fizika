// Тема 13: изопроцессы. Газ под поршнем и диаграмма p–V.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, seg, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Поршень астындағы газ және p–V диаграммасы', procs: ['Изотермиялық', 'Изобаралық', 'Изохоралық'], laws: ['T = const, pV = const', 'p = const, V/T = const', 'V = const, p/T = const'],
    V: 'Көлем V', T: 'Температура T', l: 'л', hint: 'Процесті таңдап, жүгіртпені жылжытыңыз. Нүкте p–V диаграммасында сызық сызады: изотерма гипербола, изобара көлденең түзу, изохора тік түзу. Температура жоғары болса, молекулалар тезірек қозғалады.' },
  ru: { t: 'Газ под поршнем и диаграмма p–V', procs: ['Изотермический', 'Изобарный', 'Изохорный'], laws: ['T = const, pV = const', 'p = const, V/T = const', 'V = const, p/T = const'],
    V: 'Объём V', T: 'Температура T', l: 'л', hint: 'Выберите процесс и двигайте ползунок. Точка рисует линию на диаграмме p–V: изотерма это гипербола, изобара горизонтальная прямая, изохора вертикальная. Чем выше температура, тем быстрее молекулы.' },
  en: { t: 'Gas under a piston and the p–V diagram', procs: ['Isothermal', 'Isobaric', 'Isochoric'], laws: ['T = const, pV = const', 'p = const, V/T = const', 'V = const, p/T = const'],
    V: 'Volume V', T: 'Temperature T', l: 'L', hint: 'Choose a process and move the slider. The point draws a line on the p–V diagram: an isotherm is a hyperbola, an isobar is a horizontal line, an isochore is a vertical one. The higher the temperature, the faster the molecules.' },
};
const NU = 0.08, RG = 8.31, VMAX = 4, PMAX = 500, NP = 46;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let proc = 0, V = 2, Tk = 300, trace: [number, number][] = [];
  const pres = () => NU * RG * Tk / (V / 1000) / 1000; // кПа
  const pts = Array.from({ length: NP }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 7 }));

  const segBox = document.createElement('div'); ctl.before(segBox);
  seg(segBox, L.procs, 0, i => { proc = i; setup(); });
  const s = slider(ctl, L.V, 0.5, 4, 0.1, 2, v => '', () => apply());
  const lab = ctl.querySelector('label')!;
  const out = info(ctl);
  function setup() {
    trace = [];
    if (proc === 2) { lab.textContent = L.T; s.el.min = '100'; s.el.max = '900'; s.el.step = '10'; s.set(Tk); }
    else { lab.textContent = L.V; s.el.min = '0.5'; s.el.max = '4'; s.el.step = '0.1'; s.set(V); }
    apply();
  }
  function apply() {
    const v = s.get(), p = pres();
    if (proc === 0) V = v;
    else if (proc === 1) { V = v; Tk = p * 1000 * (V / 1000) / (NU * RG); }
    else Tk = v;
    (s.el.nextElementSibling as HTMLElement).textContent = proc === 2 ? `${Math.round(Tk)} K` : `${fmt(V)} ${L.l}`;
    trace.push([V, pres()]);
    redraw();
  }

  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.15 : 0.5), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const wide = W >= 520;
    // цилиндр
    const cw = wide ? Math.min(200, W * 0.3) : W * 0.5, chH = wide ? H - 40 : H * 0.42 - 20;
    const cx = wide ? 20 : (W - cw) / 2, cy = 16, gh = chH * V / VMAX, gy = cy + chH - gh;
    g.fillStyle = COL.SOFT; g.fillRect(cx, cy, cw, chH);
    g.fillStyle = COL.C2; g.fillRect(cx, gy, cw, gh);
    g.strokeStyle = COL.INK; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + chH); g.lineTo(cx + cw, cy + chH); g.lineTo(cx + cw, cy); g.stroke();
    g.fillStyle = COL.MUT; g.fillRect(cx + 2, gy - 12, cw - 4, 12); g.fillRect(cx + cw / 2 - 5, cy - 10, 10, gy - 12 - cy + 10);
    g.fillStyle = COL.BLUE;
    pts.forEach(q => { g.beginPath(); g.arc(cx + 6 + q.x * (cw - 12), gy + 6 + q.y * (gh - 12), 3.2, 0, 7); g.fill(); });
    const tc = Tk > 450 ? COL.RED : Tk < 200 ? COL.BLUE : COL.INK;
    text(g, `${Math.round(Tk)} K`, cx + cw / 2, cy + chH + 18, tc, 'center', '600 13px "JetBrains Mono", monospace');
    // диаграмма
    const gl = wide ? cx + cw + 60 : 52, gr = W - 16, gt = wide ? 16 : H * 0.42 + 24, gb = H - 28;
    const X = (v: number) => gl + (gr - gl) * v / VMAX, Y = (p: number) => gb - (gb - gt) * Math.min(p, PMAX) / PMAX;
    g.strokeStyle = COL.LINE; g.lineWidth = 1;
    for (let v = 0; v <= VMAX; v++) { g.beginPath(); g.moveTo(X(v), gt); g.lineTo(X(v), gb); g.stroke(); text(g, String(v), X(v), gb + 15, COL.MUT, 'center'); }
    for (let p = 0; p <= PMAX; p += 100) { g.beginPath(); g.moveTo(gl, Y(p)); g.lineTo(gr, Y(p)); g.stroke(); text(g, String(p), gl - 6, Y(p) + 4, COL.MUT, 'right'); }
    g.strokeStyle = COL.INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.lineTo(gr, gb); g.stroke();
    text(g, `p, ${lang !== 'kk' ? 'кПа' : 'кПа'}`, gl + 6, gt + 10, COL.INK); text(g, `V, ${L.l}`, gr, gb - 6, COL.INK, 'right');
    g.save(); g.beginPath(); g.rect(gl, gt, gr - gl, gb - gt); g.clip();
    // линия процесса
    g.setLineDash([5, 5]); g.strokeStyle = COL.OR; g.lineWidth = 1.5; g.beginPath();
    if (proc === 0) { for (let i = 0; i <= 80; i++) { const v = 0.3 + (VMAX - 0.3) * i / 80, p = NU * RG * Tk / v; i ? g.lineTo(X(v), Y(p)) : g.moveTo(X(v), Y(p)); } }
    else if (proc === 1) { g.moveTo(gl, Y(pres())); g.lineTo(gr, Y(pres())); }
    else { g.moveTo(X(V), gt); g.lineTo(X(V), gb); }
    g.stroke(); g.setLineDash([]);
    g.strokeStyle = COL.BLUE; g.lineWidth = 3; g.beginPath();
    trace.forEach(([v, p], i) => (i ? g.lineTo(X(v), Y(p)) : g.moveTo(X(v), Y(p)))); g.stroke();
    g.fillStyle = COL.OR; g.beginPath(); g.arc(X(V), Y(pres()), 6, 0, 7); g.fill();
    g.restore();
    out.textContent = `${L.laws[proc]} · p = ${Math.round(pres())} ${lang !== 'kk' ? 'кПа' : 'кПа'} · V = ${fmt(V)} ${L.l} · T = ${Math.round(Tk)} K`;
  });

  const anim = animator(c, dt => {
    const sp = 0.9 * Math.sqrt(Tk / 300) * dt;
    pts.forEach(q => {
      q.x += Math.cos(q.a) * sp; q.y += Math.sin(q.a) * sp * 2 / V;
      if (q.x < 0 || q.x > 1) { q.a = Math.PI - q.a; q.x = Math.max(0, Math.min(1, q.x)); }
      if (q.y < 0 || q.y > 1) { q.a = -q.a; q.y = Math.max(0, Math.min(1, q.y)); }
    });
    redraw();
  });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { V = 2; Tk = 300; setup(); };
  setup();
}
