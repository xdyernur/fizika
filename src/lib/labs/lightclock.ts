// Тема 27: «световые часы». В движущемся поезде свет идёт по диагонали, поэтому часы тикают медленнее.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Жарық сағаты: уақыттың баяулауы', v: 'Пойыз жылдамдығы v', still: 'Платформадағы сағат (қозғалмайды)', moving: 'Пойыздағы сағат (қозғалады)', ticks: 'соғу',
    hint: 'Жарық сағатында жарық екі айна арасында шағылысады, бір барып-келу бір «соғу» болады. Платформадағы бақылаушы үшін пойыздағы жарық қиғаш жолмен жүреді: жол ұзын, ал жарық жылдамдығы c бірдей, сондықтан сағат баяу соғады. Вагон қозғалыс бағытында қысқарады. Жылдамдықты c-ға жақындатып көріңіз.' },
  ru: { t: 'Световые часы: замедление времени', v: 'Скорость поезда v', still: 'Часы на платформе (покоятся)', moving: 'Часы в поезде (движутся)', ticks: 'тики',
    hint: 'В световых часах свет бегает между двумя зеркалами, один «туда и обратно» это один тик. Для наблюдателя на платформе свет в поезде идёт по диагонали: путь длиннее, а скорость света c та же, поэтому часы тикают медленнее. Вагон сокращается в направлении движения. Попробуйте приблизить скорость к c.' },
  en: { t: 'Light clock: time dilation', v: 'Train speed v', still: 'Clock on the platform (at rest)', moving: 'Clock on the train (moving)', ticks: 'ticks',
    hint: 'In a light clock, light bounces between two mirrors; one round trip is one tick. For an observer on the platform, the light in the train travels along a diagonal: the path is longer, but the speed of light c is the same, so the clock ticks slower. The carriage is contracted in the direction of motion. Try bringing the speed close to c.' },
};
const TAU0 = 1.2; // с на один тик

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0, trail: [number, number][] = [], lastX = 0;
  const v = slider(ctl, L.v, 0, 0.95, 0.05, 0.6, x => `${fmt(x, 2)} c`, () => { t = 0; trail = []; redraw(); });
  const out = info(ctl);
  const gam = () => 1 / Math.sqrt(1 - v.get() ** 2);
  const yOf = (f: number, top: number, bot: number) => (f < 0.5 ? bot - (bot - top) * f * 2 : top + (bot - top) * (f - 0.5) * 2);
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.1 : 0.55), (g, W, H) => {
    const P = pal(), gm = gam(), ph = H / 2;
    g.clearRect(0, 0, W, H);
    const Lm = ph * 0.5, cpx = 2 * Lm / TAU0;
    const clock = (x: number, top: number, wid: number, f: number, n: number, label: string, col: string) => {
      const bot = top + Lm;
      g.fillStyle = alpha(col, 0.08); g.strokeStyle = col; g.lineWidth = 2; g.fillRect(x - wid / 2, top - 14, wid, Lm + 28); g.strokeRect(x - wid / 2, top - 14, wid, Lm + 28);
      g.fillStyle = P.mut; g.fillRect(x - 18, top - 6, 36, 5); g.fillRect(x - 18, bot + 1, 36, 5);
      g.fillStyle = '#F5B400'; g.beginPath(); g.arc(x, yOf(f, top, bot), 5, 0, 7); g.fill();
      text(g, label, 12, top - 32, P.ink, 'left', sans(13, 700));
      text(g, `${L.ticks}: ${n}`, 12, top - 16, col, 'left', mono(13, 700));
    };
    // верх: часы на платформе
    const top1 = 54;
    clock(W * 0.5, top1, 70, (t / TAU0) % 1, Math.floor(t / TAU0), L.still, P.ink);
    g.strokeStyle = P.line2; g.lineWidth = 2; g.beginPath(); g.moveTo(0, top1 + Lm + 20); g.lineTo(W, top1 + Lm + 20); g.stroke();
    // низ: поезд
    const top2 = ph + 54, car0 = Math.min(220, W * 0.36), car = car0 / gm, span = W + car;
    const cx = ((W * 0.15 + v.get() * cpx * t) % span) - car / 2;
    const f2 = (t / (gm * TAU0)) % 1;
    if (cx < lastX) trail = [];
    lastX = cx;
    trail.push([cx, yOf(f2, top2, top2 + Lm)]); if (trail.length > 400) trail.shift();
    g.strokeStyle = alpha('#F5B400', 0.8); g.lineWidth = 2; g.beginPath(); trail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    clock(cx, top2, car, f2, Math.floor(t / (gm * TAU0)), L.moving, P.c);
    g.strokeStyle = P.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(0, top2 + Lm + 20); g.lineTo(W, top2 + Lm + 20); g.stroke();
    for (const k of [-0.3, 0.3]) { g.fillStyle = P.ink; g.beginPath(); g.arc(cx + k * car, top2 + Lm + 20, 6, 0, 7); g.fill(); }
    out.innerHTML = `γ = 1/√(1 − v²/c²) = ${fmt(gm, 2)} · τ = γτ₀ = ${fmt(gm * TAU0, 2)} с (τ₀ = ${fmt(TAU0)} с) · l = l₀/γ = ${Math.round(100 / gm)}% l₀`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => { t += dt; redraw(); });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { t = 0; trail = []; redraw(); };
  if (!anim.playing) t = 0.35;
  redraw();
}
