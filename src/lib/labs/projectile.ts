// Тема 3: тело, брошенное под углом к горизонту.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, fmt, canvas, slider, animator, playButton, arrow, text, info } from './kit';

const T = {
  kk: { t: 'Көкжиекке бұрыш жасай лақтырылған дене', v: 'Жылдамдық υ₀', a: 'Бұрыш α', go: 'Лақтыру', tf: 'Ұшу уақыты', L: 'Қашықтық', H: 'Биіктік',
    hint: 'Бұрыш пен жылдамдықты өзгертіңіз. Нүктелер әр 0,25 с сайын қойылады. Көлденең жылдамдық υx өзгермейді, ал υy үнемі азаяды. 45° бұрышта қашықтық ең үлкен.' },
  ru: { t: 'Тело, брошенное под углом к горизонту', v: 'Скорость υ₀', a: 'Угол α', go: 'Бросить', tf: 'Время полёта', L: 'Дальность', H: 'Высота',
    hint: 'Меняйте угол и скорость. Точки ставятся каждые 0,25 с. Горизонтальная скорость υx не меняется, а υy всё время уменьшается. При 45° дальность наибольшая.' },
  en: { t: 'A body thrown at an angle to the horizontal', v: 'Speed υ₀', a: 'Angle α', go: 'Throw', tf: 'Flight time', L: 'Range', H: 'Height',
    hint: 'Change the angle and the speed. Dots are placed every 0.25 s. The horizontal velocity υx does not change, while υy keeps decreasing. At 45° the range is the largest.' },
};
const G = 10, XM = 95, YM = 48;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0;
  const v0 = slider(ctl, L.v, 5, 30, 1, 20, v => `${v} ${L.ms}`, () => reset());
  const al = slider(ctl, L.a, 5, 90, 5, 45, v => `${v}°`, () => reset());
  const out = info(ctl);
  const p = () => { const a = al.get() * Math.PI / 180, v = v0.get(); return { vx: v * Math.cos(a), vy: v * Math.sin(a) }; };
  const flight = () => 2 * p().vy / G;

  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.8 : 0.5), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const l = 40, b = H - 26, s = Math.min((W - l - 16) / XM, (b - 14) / YM);
    const X = (x: number) => l + x * s, Y = (y: number) => b - y * s;
    // сетка
    g.strokeStyle = COL.LINE; g.lineWidth = 1;
    for (let x = 0; x <= XM; x += 10) { g.beginPath(); g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(YM)); g.stroke(); text(g, String(x), X(x), b + 15, COL.MUT, 'center'); }
    for (let y = 0; y <= YM; y += 10) { g.beginPath(); g.moveTo(X(0), Y(y)); g.lineTo(X(XM), Y(y)); g.stroke(); text(g, String(y), l - 6, Y(y) + 4, COL.MUT, 'right'); }
    g.strokeStyle = COL.INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X(0), Y(YM)); g.lineTo(X(0), Y(0)); g.lineTo(X(XM), Y(0)); g.stroke();
    text(g, 'y, ' + L.m, X(0) + 6, Y(YM) + 10, COL.INK); text(g, 'x, ' + L.m, X(XM), b - 6, COL.INK, 'right');
    const { vx, vy } = p(), TF = flight(), at = (tt: number) => [vx * tt, vy * tt - G * tt * tt / 2];
    // ожидаемая траектория
    g.setLineDash([4, 5]); g.strokeStyle = COL.MUT; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i <= 60; i++) { const [x, y] = at(TF * i / 60); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }
    g.stroke(); g.setLineDash([]);
    // пройденная часть и стробоскоп
    g.strokeStyle = COL.BLUE; g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i <= 60; i++) { const [x, y] = at(t * i / 60); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }
    g.stroke();
    g.fillStyle = COL.BLUE;
    for (let k = 0.25; k < t; k += 0.25) { const [x, y] = at(k); g.beginPath(); g.arc(X(x), Y(y), 2.5, 0, 7); g.fill(); }
    // мяч и скорости
    const [x, y] = at(t), px = X(x), py = Y(y), k = 2.2, vyt = vy - G * t;
    arrow(g, px, py, px + vx * k, py, COL.OR, 2);
    arrow(g, px, py, px, py - vyt * k, COL.OR, 2);
    arrow(g, px, py, px + vx * k, py - vyt * k, COL.INK, 2.5);
    text(g, 'υx', px + vx * k + 4, py + 12, COL.OR, 'left', '600 12px Inter, sans-serif');
    if (Math.abs(vyt) > 1) text(g, 'υy', px - 6, py - vyt * k + 4, COL.OR, 'right', '600 12px Inter, sans-serif');
    g.fillStyle = COL.OR; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill();
    const Lr = vx * TF, Hm = vy * vy / (2 * G);
    out.textContent = `${L.tf} ${fmt(TF)} ${L.s} · ${L.L} ${fmt(Lr)} ${L.m} · ${L.H} ${fmt(Hm)} ${L.m}   (t = ${fmt(t)} ${L.s})`;
  });

  const anim = animator(c, dt => {
    t += dt;
    if (t >= flight()) { t = flight(); anim.pause(); }
    redraw();
  }, false);
  function reset() { t = 0; anim.pause(); redraw(); }
  playButton(btns, anim, L.go, L.pause).addEventListener('click', () => { if (anim.playing && t >= flight() - 1e-6) t = 0; });
  button(btns, L.reset, true).onclick = reset;
  redraw();
}
