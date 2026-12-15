// Тема 20: электролиз раствора CuSO₄. Ионы меди идут к катоду, масса меди m = kIt.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Электролиз: мыс катодқа шөгеді', I: 'Ток күші I', cat: 'катод (−)', an: 'анод (+)', min: 'мин',
    hint: 'CuSO₄ ерітіндісінде оң Cu²⁺ иондары катодқа, теріс SO₄²⁻ иондары анодқа қозғалады. Катодта мыс шөгеді. Фарадейдің бірінші заңы: m = kIt, мұнда мыс үшін k = M/(nF) = 3,3·10⁻⁷ кг/Кл. Мұнда 1 секунд 1 минутқа тең.' },
  ru: { t: 'Электролиз: медь оседает на катоде', I: 'Сила тока I', cat: 'катод (−)', an: 'анод (+)', min: 'мин',
    hint: 'В растворе CuSO₄ положительные ионы Cu²⁺ движутся к катоду, отрицательные SO₄²⁻ к аноду. На катоде оседает медь. Первый закон Фарадея: m = kIt, для меди k = M/(nF) = 3,3·10⁻⁷ кг/Кл. Здесь 1 секунда равна 1 минуте.' },
  en: { t: 'Electrolysis: copper deposits on the cathode', I: 'Current I', cat: 'cathode (−)', an: 'anode (+)', min: 'min',
    hint: 'In a CuSO₄ solution, positive Cu²⁺ ions move to the cathode and negative SO₄²⁻ ions to the anode. Copper deposits on the cathode. Faraday’s first law: m = kIt; for copper k = M/(nF) = 3.3·10⁻⁷ kg/C. Here 1 second equals 1 minute.' },
};
const K = 3.3e-7, SPEED = 60; // кг/Кл; симулированных секунд за 1 с

type Ion = { x: number; y: number; pos: boolean };
export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let ts = 0; // симулированное время, с
  const I = slider(ctl, L.I, 0.5, 5, 0.5, 2, x => `${fmt(x)} А`, () => redraw());
  const out = info(ctl);
  const ions: Ion[] = Array.from({ length: 36 }, (_, i) => ({ x: Math.random(), y: Math.random(), pos: i % 2 === 0 }));
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 0.85 : 0.48), (g, W, H) => {
    const P = pal(), m = K * I.get() * ts;
    g.clearRect(0, 0, W, H);
    const bl = W * 0.12, br = W * 0.88, bt = H * 0.3, bb = H - 14;
    // раствор и сосуд
    g.fillStyle = alpha(P.c, P.dark ? 0.22 : 0.12); g.fillRect(bl, bt + 12, br - bl, bb - bt - 12);
    g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(bl, bt); g.lineTo(bl, bb); g.lineTo(br, bb); g.lineTo(br, bt); g.stroke();
    // электроды
    const ew = 14, cx = bl + 26, ax = br - 26 - ew, et = bt - 10, eb = bb - 20;
    const layer = ts > 0 ? Math.min(14, 1.5 + m * 1e3 * 4) : 0; // толщина слоя меди, пикс
    g.fillStyle = P.mut; g.fillRect(cx, et, ew, eb - et); g.fillRect(ax, et, ew, eb - et);
    g.fillStyle = '#C77A2A'; g.fillRect(cx + ew, bt + 12, layer, eb - bt - 12);
    text(g, L.cat, cx + ew / 2, et - 8, P.ink, 'center', sans(12, 700)); text(g, L.an, ax + ew / 2, et - 8, P.ink, 'center', sans(12, 700));
    // провода и источник
    g.strokeStyle = P.ink; g.lineWidth = 1.5; const wy = 16;
    g.beginPath(); g.moveTo(cx + ew / 2, et - 22); g.lineTo(cx + ew / 2, wy); g.lineTo(W / 2 - 8, wy); g.moveTo(W / 2 + 8, wy); g.lineTo(ax + ew / 2, wy); g.lineTo(ax + ew / 2, et - 22); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 8, wy - 10); g.lineTo(W / 2 - 8, wy + 10); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 + 6, wy - 5); g.lineTo(W / 2 + 6, wy + 5); g.stroke();
    text(g, '−', W / 2 - 18, wy - 6, P.ink, 'center', sans(13, 700)); text(g, '+', W / 2 + 18, wy - 6, P.ink, 'center', sans(13, 700));
    // ионы
    const il = cx + ew + layer + 6, ir = ax - 6, it = bt + 20, ib = eb - 4;
    for (const o of ions) {
      const x = il + (ir - il) * o.x, y = it + (ib - it) * o.y;
      g.fillStyle = o.pos ? '#C77A2A' : P.c; g.beginPath(); g.arc(x, y, o.pos ? 6 : 7, 0, 7); g.fill();
      text(g, o.pos ? '+' : '−', x, y + 4, '#fff', 'center', sans(11, 700));
    }
    text(g, `Cu²⁺`, il + 4, bb - 4, '#C77A2A', 'left', mono(11, 700)); text(g, `SO₄²⁻`, ir - 4, bb - 4, P.c, 'right', mono(11, 700));
    const mins = ts / 60;
    text(g, `t = ${fmt(mins, 0)} ${L.min}`, W / 2, wy + 34, P.ink, 'center', mono(12, 600));
    out.textContent = `q = It = ${fmt(I.get() * ts, 0)} Кл · m = kIt = ${fmt(m * 1e3, 2)} г (k = 3,3·10⁻⁷ кг/Кл, t = ${fmt(ts, 0)} с)`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => {
    ts += dt * SPEED; if (ts > 3600 * 2) ts = 0;
    const s = 0.05 * I.get() * dt;
    for (const o of ions) {
      o.x += (o.pos ? -s : s) + (Math.random() - 0.5) * 0.01; o.y += (Math.random() - 0.5) * 0.02;
      o.y = Math.min(1, Math.max(0, o.y));
      if (o.x < 0 || o.x > 1) { o.x = o.pos ? 0.6 + Math.random() * 0.4 : Math.random() * 0.4; o.y = Math.random(); } // ион разрядился, на его место пришёл новый
    }
    redraw();
  });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { ts = 0; redraw(); };
  if (!anim.playing) ts = 1800;
  redraw();
}
