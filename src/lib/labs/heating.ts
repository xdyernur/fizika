// Тема 14: нагрев льда до пара. График T(Q) со «ступеньками» плавления и кипения.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Мұздан буға дейін: T(Q) графигі', m: 'Масса m', pw: 'Қыздырғыш қуаты P', kg: 'кг', kw: 'кВт', min: 'мин',
    st: ['Мұз қызып жатыр', 'Мұз еріп жатыр (T өзгермейді)', 'Су қызып жатыр', 'Су қайнап жатыр (T өзгермейді)', 'Бу қызып жатыр'],
    hint: 'Қыздырғыш үздіксіз жылу береді, бірақ балқу мен қайнау кезінде температура өзгермейді: жылу молекулалар арасындағы байланысты үзуге жұмсалады. Ең ұзын «баспалдақ» қайнау: суды буға айналдыру үшін көп жылу керек. Массаны екі есе арттырсаңыз, барлық бөлік екі есе ұзарады.' },
  ru: { t: 'От льда до пара: график T(Q)', m: 'Масса m', pw: 'Мощность нагревателя P', kg: 'кг', kw: 'кВт', min: 'мин',
    st: ['Нагревается лёд', 'Лёд плавится (T не меняется)', 'Нагревается вода', 'Вода кипит (T не меняется)', 'Нагревается пар'],
    hint: 'Нагреватель всё время отдаёт тепло, но при плавлении и кипении температура не меняется: тепло идёт на разрыв связей между молекулами. Самая длинная «ступенька» это кипение: чтобы превратить воду в пар, нужно очень много тепла. Если удвоить массу, каждый участок станет вдвое длиннее.' },
  en: { t: 'From ice to steam: the T(Q) graph', m: 'Mass m', pw: 'Heater power P', kg: 'kg', kw: 'kW', min: 'min',
    st: ['Ice is heating', 'Ice is melting (T does not change)', 'Water is heating', 'Water is boiling (T does not change)', 'Steam is heating'],
    hint: 'The heater gives off heat all the time, but during melting and boiling the temperature does not change: the heat goes into breaking the bonds between molecules. The longest “step” is boiling: turning water into steam takes a lot of heat. If you double the mass, each part becomes twice as long.' },
};
// участки на 1 кг: [Q, кДж; T в начале; T в конце; формула]
const ST: [number, number, number, string][] = [[42, -20, 0, 'Q = cл·m·Δt'], [330, 0, 0, 'Q = λ·m'], [420, 0, 100, 'Q = cв·m·Δt'], [2300, 100, 100, 'Q = L·m'], [40, 100, 120, 'Q = cп·m·Δt']];
const PER = ST.reduce((a, s) => a + s[0], 0), QMAX = 2 * PER, TMIN = -30, TMAX = 130;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let Q = 0, time = 0;
  const m = slider(ctl, L.m, 0.5, 2, 0.5, 1, v => `${fmt(v)} ${L.kg}`, () => { Q = Math.min(Q, m.get() * PER); redraw(); });
  const pw = slider(ctl, L.pw, 0.5, 3, 0.5, 2, v => `${fmt(v)} ${L.kw}`, () => redraw());
  const out = info(ctl);
  // состояние при данном Q
  const at = (q: number, mm: number) => {
    let acc = 0;
    for (let i = 0; i < ST.length; i++) {
      const len = ST[i][0] * mm;
      if (q <= acc + len || i === ST.length - 1) { const x = Math.min(1, Math.max(0, (q - acc) / len)); return { i, x, T: ST[i][1] + (ST[i][2] - ST[i][1]) * x }; }
      acc += len;
    }
    return { i: 4, x: 1, T: 120 };
  };
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 1.2 : 0.52), (g, W, H) => {
    const P = pal(), mm = m.get(), s = at(Q, mm);
    g.clearRect(0, 0, W, H);
    const wide = W >= 520;
    // кастрюля
    const pw_ = wide ? Math.min(170, W * 0.26) : W * 0.42, pl = wide ? 24 : W * 0.2, pt = wide ? H * 0.3 : 46, pb = wide ? H - 60 : H * 0.34;
    const ice = s.i === 0 ? 1 : s.i === 1 ? 1 - s.x : 0, steam = s.i === 3 ? s.x : s.i === 4 ? 1 : 0, water = 1 - ice - steam;
    const full = (pb - pt) * 0.75 * mm / 2 + 14;
    if (water > 0.001) { const wl = full * water; g.fillStyle = alpha('#4F8FE8', P.dark ? 0.5 : 0.35); g.fillRect(pl, pb - wl, pw_, wl); }
    const nIce = Math.ceil(ice * 6 * mm);
    for (let k = 0; k < nIce; k++) {
      const cx = pl + 10 + (k % 4) * (pw_ - 20) / 4, cy = pb - 22 - Math.floor(k / 4) * 22 - (water > 0 ? full * water * 0.5 : 0);
      g.fillStyle = P.dark ? '#BFD6F0' : '#DCEBFA'; g.strokeStyle = '#7FA6D6'; g.lineWidth = 1.5; g.fillRect(cx, cy, 20, 20); g.strokeRect(cx, cy, 20, 20);
    }
    if (s.i === 3 && water > 0) for (let k = 0; k < 10; k++) { const ph = (time * 0.9 + k * 0.37) % 1, bx = pl + 10 + ((k * 53) % (pw_ - 20)); g.strokeStyle = alpha(P.card, 0.9); g.beginPath(); g.arc(bx, pb - ph * full * water, 3 + ph * 2, 0, 7); g.stroke(); }
    if (steam > 0) for (let k = 0; k < 6; k++) { const ph = (time * 0.5 + k / 6) % 1; g.fillStyle = alpha(P.mut, 0.35 * (1 - ph) * Math.min(1, steam * 3)); g.beginPath(); g.arc(pl + pw_ * (0.2 + 0.12 * k) + Math.sin(ph * 6 + k) * 6, pt - ph * 40, 8 + ph * 10, 0, 7); g.fill(); }
    g.strokeStyle = P.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(pl, pt); g.lineTo(pl, pb); g.lineTo(pl + pw_, pb); g.lineTo(pl + pw_, pt); g.stroke();
    // огонь: чем больше мощность, тем выше
    const fl = 6 + pw.get() * 6;
    for (let k = 0; k < 5; k++) { const fx = pl + pw_ * (0.15 + 0.175 * k), fh = fl * (0.8 + 0.2 * Math.sin(time * 9 + k)); g.fillStyle = alpha(P.or, 0.85); g.beginPath(); g.moveTo(fx - 7, pb + 6 + fl); g.quadraticCurveTo(fx, pb + 6 + fl - fh * 2, fx + 7, pb + 6 + fl); g.fill(); }
    // термометр
    const tx = pl + pw_ + 22, tT = pt - 10, tB = pb;
    const TY = (t: number) => tB - (tB - tT) * (t - TMIN) / (TMAX - TMIN);
    g.fillStyle = P.soft; g.strokeStyle = P.ink; g.lineWidth = 1.5; g.fillRect(tx - 5, tT, 10, tB - tT); g.strokeRect(tx - 5, tT, 10, tB - tT);
    g.fillStyle = P.bad; g.fillRect(tx - 3, TY(s.T), 6, tB - TY(s.T));
    text(g, `${Math.round(s.T)} °C`, tx + 10, TY(s.T) + 4, P.bad, 'left', mono(12, 700));
    // график T(Q)
    const gl = wide ? tx + 80 : 52, gr = W - 16, gt = wide ? 20 : H * 0.48, gb = H - 30;
    const X = (q: number) => gl + (gr - gl) * q / QMAX, Y = (t: number) => gb - (gb - gt) * (t - TMIN) / (TMAX - TMIN);
    g.strokeStyle = P.line; g.lineWidth = 1;
    for (let q = 0; q <= QMAX; q += 1000) { g.beginPath(); g.moveTo(X(q), gt); g.lineTo(X(q), gb); g.stroke(); text(g, String(q), X(q), gb + 15, P.mut, 'center', mono(10)); }
    for (const t of [-20, 0, 50, 100]) { g.beginPath(); g.moveTo(gl, Y(t)); g.lineTo(gr, Y(t)); g.stroke(); text(g, String(t), gl - 6, Y(t) + 4, P.mut, 'right', mono(10)); }
    g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(gl, gt); g.lineTo(gl, gb); g.lineTo(gr, gb); g.stroke();
    text(g, 'T, °C', gl + 6, gt + 10, P.ink, 'left', mono(11)); text(g, 'Q, кДж', gr, gb - 6, P.ink, 'right', mono(11));
    // полный путь пунктиром, пройденный сплошной линией
    const path = (upto: number) => { g.beginPath(); g.moveTo(X(0), Y(-20)); let acc = 0; for (const [q] of ST) { const qq = Math.min(upto, acc + q * mm); g.lineTo(X(qq), Y(at(qq, mm).T)); acc += q * mm; if (acc >= upto) break; } g.stroke(); };
    g.setLineDash([5, 4]); g.strokeStyle = P.line2; g.lineWidth = 2; path(mm * PER); g.setLineDash([]);
    g.strokeStyle = P.c; g.lineWidth = 3; path(Q);
    g.fillStyle = P.or; g.beginPath(); g.arc(X(Q), Y(s.T), 6, 0, 7); g.fill();
    text(g, L.st[s.i], gl + 8, gt + 28, P.ink, 'left', sans(14, 700));
    const tmin = Q / pw.get() / 60;
    out.textContent = `${lang === 'en' ? ['Q = c(ice)·m·Δt', 'Q = λ·m', 'Q = c(water)·m·Δt', 'Q = L·m', 'Q = c(steam)·m·Δt'][s.i] : ST[s.i][3]} · Q = ${Math.round(Q)} кДж · t = Q/P = ${fmt(tmin, 1)} ${L.min}`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => {
    time += dt;
    const end = m.get() * PER;
    Q = Math.min(end, Q + end / 16 * dt);
    redraw();
  });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { Q = 0; redraw(); };
  if (!anim.playing) Q = m.get() * PER * 0.55;
  redraw();
}
