// Тема 17: плоский конденсатор (3D). Площадь, расстояние, напряжение и диэлектрик меняют C, q, E, W.
import { Mesh, BoxGeometry, SphereGeometry, ConeGeometry, MeshStandardMaterial, MeshBasicMaterial, Line, BufferGeometry, Vector3, LineBasicMaterial, Group } from 'three';
import { LT, shell, type LabLang } from './i18n';
import { fmt, slider, seg, check, info } from './kit';
import { scene3d, playBtn3d } from './kit3d';

const T = {
  kk: { t: 'Жазық конденсатор (3D)', S: 'Аудан S', d: 'Ара қашықтық d', U: 'Кернеу U', diel: ['Ауа, ε = 1', 'Шыны, ε = 7'], off: 'Ток көзінен ажырату',
    hint: 'Конденсаторды тартып бұрыңыз. Жоғарғы астар оң (қызыл), төменгісі теріс (көк), сызықтар өріс кернеулігін көрсетеді. Ток көзіне қосулы кезде U тұрақты: диэлектрик енгізсеңіз заряд q артады. Ажыратылған кезде q тұрақты: диэлектрик енгізсеңіз U мен E кемиді.' },
  ru: { t: 'Плоский конденсатор (3D)', S: 'Площадь S', d: 'Расстояние d', U: 'Напряжение U', diel: ['Воздух, ε = 1', 'Стекло, ε = 7'], off: 'Отключить от источника',
    hint: 'Потяните, чтобы повернуть конденсатор. Верхняя пластина заряжена положительно (красная), нижняя отрицательно (синяя), линии показывают поле. Пока конденсатор подключён к источнику, U постоянно: если вставить диэлектрик, заряд q вырастет. Если отключить, постоянен q: диэлектрик уменьшит U и E.' },
  en: { t: 'Parallel-plate capacitor (3D)', S: 'Area S', d: 'Distance d', U: 'Voltage U', diel: ['Air, ε = 1', 'Glass, ε = 7'], off: 'Disconnect from the source',
    hint: 'Drag to rotate the capacitor. The upper plate is charged positively (red), the lower negatively (blue); the lines show the field. While the capacitor is connected to the source, U is constant: inserting a dielectric increases the charge q. If you disconnect it, q is constant: the dielectric decreases U and E.' },
};
const E0 = 8.85e-12;
const nice = (x: number, u: string[]) => { const ex = [1e-12, 1e-9, 1e-6, 1e-3, 1]; for (let i = ex.length - 1; i >= 0; i--) if (Math.abs(x) >= ex[i] || i === 0) return `${fmt(x / ex[i], x / ex[i] < 10 ? 2 : 1)} ${u[i]}`; return ''; };

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let eps = 1, off = false, qFixed = 0;
  const box = document.createElement('div'); box.className = 'lab-row'; ctl.before(box);
  seg(box, L.diel, 0, i => { eps = i ? 7 : 1; upd(); });
  check(box, L.off, v => { if (v) qFixed = calc().q; off = v; U.el.disabled = v; upd(); });
  const S = slider(ctl, L.S, 100, 400, 25, 200, v => `${v} см²`, () => upd());
  const d = slider(ctl, L.d, 2, 10, 1, 4, v => `${v} мм`, () => upd());
  const U = slider(ctl, L.U, 20, 200, 10, 100, v => `${v} В`, () => upd());
  const out = info(ctl);
  const calc = () => {
    const C = eps * E0 * S.get() * 1e-4 / (d.get() * 1e-3);
    const q = off ? qFixed : C * U.get(), u = q / C;
    return { C, q, u, E: u / (d.get() * 1e-3), W: q * u / 2 };
  };
  const sc = scene3d(stage, lang, L.t, { dist: 15, pitch: 0.42, yaw: -0.7 });
  if (!sc) return;
  const plateG = new BoxGeometry(1, 0.16, 1), dotG = new SphereGeometry(0.11, 10, 8), coneG = new ConeGeometry(0.09, 0.26, 8);
  const top = new Mesh(plateG, new MeshStandardMaterial({ color: 0xD9826A, metalness: 0.3, roughness: 0.5 }));
  const bot = new Mesh(plateG, new MeshStandardMaterial({ color: 0x6F95E8, metalness: 0.3, roughness: 0.5 }));
  const slab = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0x8FD3C1, transparent: true, opacity: 0.35 }));
  const pos = new MeshBasicMaterial({ color: 0xC2410C }), neg = new MeshBasicMaterial({ color: 0x1F4FD1 }), arrowM = new MeshBasicMaterial({ color: 0xE8772E });
  const lineM = new LineBasicMaterial({ color: 0x9DB2E8 });
  const dyn = new Group();
  sc.G.add(top, bot, slab, dyn);
  let cones: Mesh[] = [], gap = 2;
  function upd() {
    const r = calc(), a = Math.sqrt(S.get()) / 3; gap = d.get() * 0.5;
    top.scale.set(a, 1, a); bot.scale.set(a, 1, a); top.position.y = gap / 2 + 0.08; bot.position.y = -gap / 2 - 0.08;
    slab.visible = eps > 1; slab.scale.set(a * 0.98, gap * 0.98, a * 0.98);
    dyn.children.forEach(o => { if (o instanceof Line) o.geometry.dispose(); });
    dyn.clear(); cones = [];
    // заряды на пластинах: чем больше q, тем гуще
    const nq = Math.max(2, Math.min(10, Math.round(Math.sqrt(r.q * 1e9) * 1.4)));
    for (let i = 0; i < nq; i++) for (let j = 0; j < nq; j++) {
      const x = (i + 0.5) / nq * a - a / 2, z = (j + 0.5) / nq * a - a / 2;
      const p = new Mesh(dotG, pos); p.position.set(x, gap / 2 - 0.02, z); dyn.add(p);
      const n = new Mesh(dotG, neg); n.position.set(x, -gap / 2 + 0.02, z); dyn.add(n);
    }
    // линии поля: чем больше E, тем гуще
    const nl = Math.max(2, Math.min(8, Math.round(2 + 6 * r.E / 1e5)));
    for (let i = 0; i < nl; i++) for (let j = 0; j < nl; j++) {
      const x = (i + 0.5) / nl * a * 0.9 - a * 0.45, z = (j + 0.5) / nl * a * 0.9 - a * 0.45;
      dyn.add(new Line(new BufferGeometry().setFromPoints([new Vector3(x, gap / 2, z), new Vector3(x, -gap / 2, z)]), lineM));
      const cn = new Mesh(coneG, arrowM); cn.rotation.x = Math.PI; cn.position.set(x, 0, z); cn.userData.ph = Math.random(); dyn.add(cn); cones.push(cn);
    }
    (U.el.nextElementSibling as HTMLElement).textContent = `${fmt(r.u, 0)} В`;
    out.innerHTML = `C = εε₀S/d = ${nice(r.C, ['пФ', 'нФ', 'мкФ', 'мФ', 'Ф'])} · q = CU = ${nice(r.q, ['пКл', 'нКл', 'мкКл', 'мКл', 'Кл'])}<br>E = U/d = ${fmt(r.E / 1000, 1)} кВ/м · W = CU²/2 = ${nice(r.W, ['пДж', 'нДж', 'мкДж', 'мДж', 'Дж'])}`;
    place(); sc!.render();
  }
  let t = 0;
  const place = () => cones.forEach(cn => { const f = (t * 0.5 + cn.userData.ph) % 1; cn.position.y = gap / 2 - 0.2 - f * (gap - 0.4); });
  sc.onTick(dt => { t += dt; place(); });
  playBtn3d(btns, sc, L.go, L.pause);
  upd();
}
