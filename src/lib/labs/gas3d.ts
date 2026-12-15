// Тема 12: молекулы газа в сосуде (3D). Скорость растёт с температурой.
import { InstancedMesh, SphereGeometry, MeshStandardMaterial, BoxGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, Object3D, Color } from 'three';
import { LT, shell, type LabLang } from './i18n';
import { fmt, slider, info } from './kit';
import { scene3d, playBtn3d } from './kit3d';

const T = {
  kk: { t: 'Ыдыстағы газ молекулалары (3D)', T: 'Температура T', gas: 'азот N₂',
    hint: 'Температураны көтеріңіз: молекулалар тезірек қозғалады, қабырғаларға жиі әрі қатты соғылады, сондықтан қысым артады. Түсі жылдамдықты көрсетеді: көк баяу, қызғылт сары жылдам.' },
  ru: { t: 'Молекулы газа в сосуде (3D)', T: 'Температура T', gas: 'азот N₂',
    hint: 'Поднимите температуру: молекулы движутся быстрее, чаще и сильнее бьют в стенки, поэтому давление растёт. Цвет показывает скорость: синие медленные, оранжевые быстрые.' },
  en: { t: 'Gas molecules in a vessel (3D)', T: 'Temperature T', gas: 'nitrogen N₂',
    hint: 'Raise the temperature: the molecules move faster and hit the walls more often and harder, so the pressure grows. The colour shows the speed: blue ones are slow, orange ones are fast.' },
};
const N = 90, B = 3;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  const Tk = slider(ctl, L.T, 100, 1000, 10, 300, v => `${v} K`, () => upd());
  const out = info(ctl);
  const sc = scene3d(stage, lang, L.t, { dist: 12, pitch: 0.45 });
  if (!sc) return;
  sc.G.add(new LineSegments(new EdgesGeometry(new BoxGeometry(2 * B, 2 * B, 2 * B)), new LineBasicMaterial({ color: 0x5A6577 })));
  const mesh = new InstancedMesh(new SphereGeometry(0.13, 12, 8), new MeshStandardMaterial({ color: 0xffffff }), N);
  sc.G.add(mesh);
  // скорости по распределению: модуль случайный около среднего
  const P = Array.from({ length: N }, () => {
    const d = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], m = Math.hypot(...d) || 1, k = 0.4 + Math.random() * 1.2;
    return { p: [(Math.random() * 2 - 1) * B, (Math.random() * 2 - 1) * B, (Math.random() * 2 - 1) * B], d: d.map(x => x / m * k) };
  });
  const o = new Object3D(), cBlue = new Color(0x1F4FD1), cOr = new Color(0xE8772E), col = new Color();
  P.forEach((q, i) => { col.copy(cBlue).lerp(cOr, Math.min(1, Math.max(0, (Math.hypot(...q.d) - 0.4) / 1.2))); mesh.setColorAt(i, col); });
  const place = () => { P.forEach((q, i) => { o.position.set(q.p[0], q.p[1], q.p[2]); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
  function upd() {
    const v = Math.sqrt(3 * 8.31 * Tk.get() / 0.028);
    out.textContent = `${L.gas}: υ = √(3RT/M) = ${Math.round(v)} ${L.ms} · E = 3/2·kT = ${fmt(1.5 * 1.38 * Tk.get() / 100, 2)}·10⁻²¹ Дж`;
    sc!.render();
  }
  sc.onTick(dt => {
    const s = 2.2 * Math.sqrt(Tk.get() / 300) * dt;
    for (const q of P) for (let a = 0; a < 3; a++) {
      q.p[a] += q.d[a] * s;
      if (q.p[a] > B - 0.13) { q.p[a] = B - 0.13; q.d[a] = -Math.abs(q.d[a]); }
      if (q.p[a] < -B + 0.13) { q.p[a] = -B + 0.13; q.d[a] = Math.abs(q.d[a]); }
    }
    place();
  });
  playBtn3d(btns, sc, L.go, L.pause);
  place(); upd();
}
