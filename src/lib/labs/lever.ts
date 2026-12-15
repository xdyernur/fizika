// Тема 7: рычаг. Равновесие, когда моменты сил равны: m₁d₁ = m₂d₂.
import { LT, shell, type LabLang } from './i18n';
import { COL, canvas, slider, animator, text, info } from './kit';

const T = {
  kk: { t: 'Иінтірек: күш моменттерінің ережесі', m1: 'Сол жақ m₁', d1: 'Иін d₁', m2: 'Оң жақ m₂', d2: 'Иін d₂', eq: 'Тепе-теңдік', l: 'сол жақ ауыр', r: 'оң жақ ауыр',
    hint: 'Иінтірек тепе-теңдікте болуы үшін M₁ = M₂ болуы керек, яғни m₁d₁ = m₂d₂. Мысалы, 2 кг жүкті 3 бөлікке, 3 кг жүкті 2 бөлікке іліп көріңіз.' },
  ru: { t: 'Рычаг: правило моментов', m1: 'Слева m₁', d1: 'Плечо d₁', m2: 'Справа m₂', d2: 'Плечо d₂', eq: 'Равновесие', l: 'перевешивает левая сторона', r: 'перевешивает правая сторона',
    hint: 'Рычаг в равновесии, когда M₁ = M₂, то есть m₁d₁ = m₂d₂. Например, повесьте 2 кг на 3 деление, а 3 кг на 2 деление.' },
  en: { t: 'Lever: the law of moments', m1: 'Left m₁', d1: 'Arm d₁', m2: 'Right m₂', d2: 'Arm d₂', eq: 'Balance', l: 'the left side is heavier', r: 'the right side is heavier',
    hint: 'A lever is in balance when M₁ = M₂, that is m₁d₁ = m₂d₂. For example, hang 2 kg on mark 3 and 3 kg on mark 2.' },
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  btns.remove();
  let ang = 0;
  const kg = (v: number) => `${v} кг`, dv = (v: number) => `${v}`;
  const m1 = slider(ctl, L.m1, 1, 6, 1, 2, kg, () => go()), d1 = slider(ctl, L.d1, 1, 5, 1, 3, dv, () => go());
  const m2 = slider(ctl, L.m2, 1, 6, 1, 3, kg, () => go()), d2 = slider(ctl, L.d2, 1, 5, 1, 4, dv, () => go());
  const out = info(ctl);
  const target = () => { const M = m2.get() * d2.get() - m1.get() * d1.get(); return Math.max(-0.28, Math.min(0.28, M * 0.03)); };
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.7 : 0.42), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.36, u = Math.min(W * 0.085, 60), cs = Math.cos(ang), sn = Math.sin(ang);
    const P = (d: number) => [cx + d * u * cs, cy + d * u * sn];
    // опора
    g.fillStyle = COL.INK; g.beginPath(); g.moveTo(cx, cy + 4); g.lineTo(cx - 18, cy + 40); g.lineTo(cx + 18, cy + 40); g.fill();
    g.fillRect(cx - 40, cy + 40, 80, 4);
    // балка
    g.strokeStyle = '#8A6A3F'; g.lineWidth = 9; g.lineCap = 'round';
    const [ax, ay] = P(-5.4), [bx, by] = P(5.4);
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.lineCap = 'butt';
    for (let d = -5; d <= 5; d++) { const [x, y] = P(d); g.fillStyle = d ? COL.CARD : COL.INK; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); if (d) text(g, String(Math.abs(d)), x, y - 10, COL.MUT, 'center'); }
    // грузы
    const wt = (d: number, mm: number, col: string) => {
      const [x, y] = P(d), s = 14 + mm * 4, hy = y + 26;
      g.strokeStyle = COL.INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, hy); g.stroke();
      g.fillStyle = col; g.fillRect(x - s / 2, hy, s, s);
      text(g, `${mm}`, x, hy + s / 2 + 4, '#fff', 'center', '700 12px Inter, sans-serif');
    };
    wt(-d1.get(), m1.get(), COL.BLUE); wt(d2.get(), m2.get(), COL.OR);
    const M1 = m1.get() * d1.get(), M2 = m2.get() * d2.get();
    out.textContent = `M₁ = m₁gd₁ ∝ ${M1} · M₂ = m₂gd₂ ∝ ${M2} · ` + (M1 === M2 ? L.eq : M1 > M2 ? L.l : L.r);
  });
  const anim = animator(c, dt => {
    const tg = target(); ang += (tg - ang) * Math.min(1, dt * 6);
    redraw(); if (Math.abs(tg - ang) < 1e-4) { ang = tg; anim.pause(); }
  }, false);
  const go = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) { ang = target(); redraw(); } else anim.play(); };
  ang = target(); redraw();
}
