// Тема 11: эффект Доплера. Движущийся источник звука: впереди волны сжаты, позади растянуты.
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, canvas, slider, animator, playButton, text, info } from './kit';
import { pal, onTheme, alpha, mono, sans } from './theme';

const T = {
  kk: { t: 'Доплер эффектісі: қозғалатын дыбыс көзі', vs: 'Көз жылдамдығы u', f: 'Көз жиілігі ν₀', ahead: 'алдындағы бақылаушы', fw: 'алдында', bw: 'артында', behind: 'артындағы бақылаушы', hz: 'Гц', ms: 'м/с',
    hint: 'Көз әр толқынды алға жылжып шығарады, сондықтан алдында толқын ұзындығы қысқа, артында ұзын. Алдындағы бақылаушы жоғарырақ дыбыс естиді, артындағы төменірек. Мысалы, өтіп бара жатқан көліктің сиренасы осылай өзгереді. Дыбыс жылдамдығы υ = 340 м/с.' },
  ru: { t: 'Эффект Доплера: движущийся источник звука', vs: 'Скорость источника u', f: 'Частота источника ν₀', ahead: 'наблюдатель впереди', fw: 'впереди', bw: 'сзади', behind: 'наблюдатель сзади', hz: 'Гц', ms: 'м/с',
    hint: 'Источник испускает каждую следующую волну, сдвинувшись вперёд, поэтому впереди длина волны короче, а сзади длиннее. Наблюдатель впереди слышит более высокий звук, сзади более низкий. Так меняется звук сирены проезжающей машины. Скорость звука υ = 340 м/с.' },
  en: { t: 'Doppler effect: a moving sound source', vs: 'Source speed u', f: 'Source frequency ν₀', ahead: 'observer ahead', fw: 'ahead', bw: 'behind', behind: 'observer behind', hz: 'Hz', ms: 'm/s',
    hint: 'The source emits each next wave after moving forward, so ahead the wavelength is shorter and behind it is longer. An observer ahead hears a higher sound, one behind hears a lower sound. This is how the siren of a passing car changes. Speed of sound υ = 340 m/s.' },
};
const V = 340, CPX = 110, TV = 0.45; // скорость звука на экране, пикс/с; период волн на экране, с

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let t = 0, xs = 0, next = 0, waves: { x: number; t0: number }[] = [];
  const vs = slider(ctl, L.vs, 0, 300, 10, 120, x => `${x} ${L.ms}`, () => redraw());
  const f0 = slider(ctl, L.f, 200, 1000, 50, 500, x => `${x} ${L.hz}`, () => redraw());
  const out = info(ctl);
  const { c, redraw } = canvas(stage, L.t, w => (w < 520 ? 0.8 : 0.42), (g, W, H) => {
    const P = pal(), cy = H * 0.5, sx = W * 0.15 + xs;
    g.clearRect(0, 0, W, H);
    g.lineWidth = 2;
    for (const w of waves) {
      const r = (t - w.t0) * CPX; if (r <= 0) continue;
      g.strokeStyle = alpha(P.c, Math.max(0.08, 1 - r / (W * 0.9)));
      g.beginPath(); g.arc(w.x, cy, r, 0, 7); g.stroke();
    }
    g.fillStyle = P.or; g.beginPath(); g.arc(sx, cy, 9, 0, 7); g.fill();
    const ear = (x: number, lab: string, al: CanvasTextAlign) => {
      g.fillStyle = P.ink; g.beginPath(); g.arc(x, cy, 7, 0, 7); g.fill();
      text(g, lab, x, W < 520 ? H - 10 : cy + 26, P.ink, al, sans(12));
    };
    const nar = W < 520; ear(W - 14, nar ? L.fw : L.ahead, 'right'); ear(14, nar ? L.bw : L.behind, 'left');
    const fa = f0.get() * V / (V - vs.get()), fb = f0.get() * V / (V + vs.get());
    text(g, `ν = ${Math.round(fa)} ${L.hz}`, W - 14, cy - 18, P.ok, 'right', mono(12, 700));
    text(g, `ν = ${Math.round(fb)} ${L.hz}`, 14, cy - 18, P.bad, 'left', mono(12, 700));
    out.textContent = `λ₀ = υ/ν₀ = ${fmt(V / f0.get(), 2)} м · ${L.fw}: ν = ν₀·υ/(υ − u) = ${f0.get()}·340/(340 − ${vs.get()}) = ${Math.round(fa)} Гц · ${L.bw}: ν = ν₀·υ/(υ + u) = ${f0.get()}·340/(340 + ${vs.get()}) = ${Math.round(fb)} Гц`;
  });
  onTheme(redraw);
  const anim = animator(c, dt => {
    const W = c.clientWidth || 600;
    t += dt; xs += vs.get() / V * CPX * dt;
    if (W * 0.15 + xs > W * 0.85) { xs = 0; waves = []; next = t; }
    if (t >= next) { waves.push({ x: W * 0.15 + xs, t0: t }); next = t + TV; }
    waves = waves.filter(w => (t - w.t0) * CPX < W * 1.2);
    redraw();
  });
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => { t = 0; xs = 0; next = 0; waves = []; redraw(); };
  if (!anim.playing) { // статичная картинка: заранее «прокрутить» 3 с
    const W = stage.clientWidth || 600;
    for (let k = 0; k < 180; k++) { t += 1 / 60; xs += vs.get() / V * CPX / 60; if (t >= next) { waves.push({ x: W * 0.15 + xs, t0: t }); next = t + TV; } }
  }
  redraw();
}
