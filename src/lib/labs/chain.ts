// Тема 30: цепная реакция деления. Регулирующие стержни поглощают нейтроны.
import { LT, shell, button, type LabLang } from './i18n';
import { COL, canvas, slider, animator, playButton, text, info } from './kit';

const T = {
  kk: { t: 'Тізбекті ядролық реакция', rods: 'Реттеуші стерженьдер жұтады', fire: 'Нейтрон жіберу', fis: 'бөлінулер', neu: 'нейтрондар',
    hint: 'Нейтрон уран ядросына тиіп, оны екі жарқышаққа бөледі, сонда 2–3 жаңа нейтрон шығады. Стерженьдер нейтрондарды көп жұтса, реакция сөнеді. Аз жұтса, ол ұлғаяды: бомбада осылай болады. Реакторда k ≈ 1 ұсталады.' },
  ru: { t: 'Цепная ядерная реакция', rods: 'Стержни поглощают', fire: 'Пустить нейтрон', fis: 'делений', neu: 'нейтронов',
    hint: 'Нейтрон попадает в ядро урана и делит его на два осколка, вылетают 2–3 новых нейтрона. Если стержни поглощают много нейтронов, реакция гаснет. Если мало, она разгоняется, как в бомбе. В реакторе держат k ≈ 1.' },
  en: { t: 'Nuclear chain reaction', rods: 'Rods absorb', fire: 'Fire a neutron', fis: 'fissions', neu: 'neutrons',
    hint: 'A neutron hits a uranium nucleus and splits it into two fragments; 2–3 new neutrons fly out. If the rods absorb many neutrons, the reaction dies out. If few, it speeds up, as in a bomb. A reactor keeps k ≈ 1.' },
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  type Nuc = { x: number; y: number; split: number };
  let nuc: Nuc[] = [], nn: { x: number; y: number; vx: number; vy: number }[] = [], fis = 0, flash: { x: number; y: number; a: number }[] = [];
  const rods = slider(ctl, L.rods, 0, 80, 5, 40, v => `${v}%`, () => {});
  const out = info(ctl);
  const { c, redraw } = canvas(stage, L.t, w => (w < 480 ? 0.9 : 0.5), (g, W, H) => {
    g.clearRect(0, 0, W, H);
    for (const q of nuc) {
      if (q.split) { g.fillStyle = COL.LINE2; g.beginPath(); g.arc(q.x * W - 4, q.y * H, 3, 0, 7); g.arc(q.x * W + 4, q.y * H, 3, 0, 7); g.fill(); }
      else { g.fillStyle = COL.OR; g.beginPath(); g.arc(q.x * W, q.y * H, 6, 0, 7); g.fill(); }
    }
    for (const f of flash) { g.fillStyle = `rgba(255,190,60,${f.a})`; g.beginPath(); g.arc(f.x * W, f.y * H, 18 * (1.4 - f.a), 0, 7); g.fill(); }
    g.fillStyle = COL.BLUE; for (const n of nn) { g.beginPath(); g.arc(n.x * W, n.y * H, 3, 0, 7); g.fill(); }
    text(g, `${fis} ${L.fis} · ${nn.length} ${L.neu}`, 10, H - 10, COL.INK, 'left', '600 12px "JetBrains Mono", monospace');
    out.textContent = `n + ²³⁵U → ¹⁴¹Ba + ⁹²Kr + 3n + ~200 МэВ`;
  });
  const anim = animator(c, dt => {
    const ar = c.clientWidth / c.clientHeight;
    for (const n of nn) { n.x += n.vx * dt; n.y += n.vy * dt * ar; }
    const kill = new Set<object>(), born: typeof nn = [];
    for (const n of nn) {
      if (n.x < 0 || n.x > 1 || n.y < 0 || n.y > 1) { kill.add(n); continue; }
      if (Math.random() < rods.get() / 100 * dt * 1.6) { kill.add(n); continue; }
      const q = nuc.find(q => !q.split && Math.hypot((q.x - n.x) * ar, q.y - n.y) < 0.022);
      if (q) {
        q.split = 1; fis++; kill.add(n); flash.push({ x: q.x, y: q.y, a: 1 });
        const k = Math.random() < 0.5 ? 2 : 3;
        for (let i = 0; i < k; i++) { const a = Math.random() * 7; born.push({ x: q.x, y: q.y, vx: Math.cos(a) * 0.22, vy: Math.sin(a) * 0.22 }); }
      }
    }
    nn = nn.filter(n => !kill.has(n)).concat(born).slice(-300);
    flash = flash.map(f => ({ ...f, a: f.a - dt * 2 })).filter(f => f.a > 0);
    redraw();
  });
  function reset() {
    nuc = []; nn = []; fis = 0; flash = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) nuc.push({ x: (i + 0.5 + (j % 2) * 0.5) / 14.5, y: (j + 0.5) / 9.5, split: 0 });
    redraw();
  }
  const fire = () => { anim.play(); nn.push({ x: 0.01, y: 0.5 + (Math.random() - 0.5) * 0.1, vx: 0.25, vy: 0 }); };
  button(btns, L.fire).onclick = fire;
  playButton(btns, anim, L.go, L.pause);
  button(btns, L.reset, true).onclick = reset;
  reset();
}
