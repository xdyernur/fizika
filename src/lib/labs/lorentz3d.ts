// Тема 21: сила Лоренца (3D). Заряд в однородном магнитном поле движется по окружности или по винтовой линии.
import { Mesh, SphereGeometry, ConeGeometry, CylinderGeometry, MeshStandardMaterial, MeshBasicMaterial, Line, BufferGeometry, BufferAttribute, Vector3, LineBasicMaterial, Group, Quaternion } from 'three';
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, slider, seg, info } from './kit';
import { scene3d, playBtn3d } from './kit3d';

const T = {
  kk: { t: 'Лоренц күші: магнит өрісіндегі заряд (3D)', v: 'Жылдамдық υ', B: 'Индукция B', a: 'υ мен B арасындағы бұрыш α', pos: 'q > 0', neg: 'q < 0',
    hint: 'Сахнаны тартып бұрыңыз. Лоренц күші F = qυB sin α жылдамдыққа перпендикуляр (сарғыш нұсқар), сондықтан ол жылдамдық модулін өзгертпейді, тек бағытын бұрады. α = 90° болса, бөлшек шеңбер сызады: r = mυ/(qB). Басқа бұрышта бөлшек өріс бойымен де жылжиды, траектория бұрандалы сызық болады. Зарядтың таңбасы айналу бағытын өзгертеді. Есептеу протон үшін.' },
  ru: { t: 'Сила Лоренца: заряд в магнитном поле (3D)', v: 'Скорость υ', B: 'Индукция B', a: 'Угол α между υ и B', pos: 'q > 0', neg: 'q < 0',
    hint: 'Потяните, чтобы повернуть сцену. Сила Лоренца F = qυB sin α перпендикулярна скорости (оранжевая стрелка), поэтому она не меняет модуль скорости, а только поворачивает её. При α = 90° частица движется по окружности радиуса r = mυ/(qB). При другом угле частица смещается и вдоль поля, траектория становится винтовой линией. Знак заряда меняет направление вращения. Расчёт для протона.' },
  en: { t: 'Lorentz force: a charge in a magnetic field (3D)', v: 'Speed υ', B: 'Induction B', a: 'Angle α between υ and B', pos: 'q > 0', neg: 'q < 0',
    hint: 'Drag to rotate the scene. The Lorentz force F = qυB sin α is perpendicular to the velocity (orange arrow), so it does not change the speed, it only turns the velocity. At α = 90° the particle moves in a circle of radius r = mυ/(qB). At another angle the particle also drifts along the field, and the path becomes a helix. The sign of the charge changes the direction of rotation. Calculated for a proton.' },
};
const M = 1.67e-27, Q = 1.6e-19, MAXP = 3000, YMAX = 4;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  let sgn = 1;
  seg(btns, [L.pos, L.neg], 0, i => { sgn = i ? -1 : 1; restart(); });
  const v = slider(ctl, L.v, 1, 5, 0.5, 3, x => `${fmt(x)}·10⁵ м/с`, () => restart());
  const B = slider(ctl, L.B, 5, 20, 1, 10, x => `${x} мТл`, () => restart());
  const a = slider(ctl, L.a, 10, 90, 5, 70, x => `${x}°`, () => restart());
  const out = info(ctl);
  const sc = scene3d(stage, lang, L.t, { dist: 14, pitch: 0.4, yaw: -0.7, ratio: 0.62 });
  if (!sc) return;
  // поле B вдоль +y
  const lineM = new LineBasicMaterial({ color: 0x9DB2E8, transparent: true, opacity: 0.6 }), coneG = new ConeGeometry(0.1, 0.3, 8), coneM = new MeshBasicMaterial({ color: 0x1F4FD1 });
  for (const x of [-3, 0, 3]) for (const z of [-3, 0, 3]) {
    sc.G.add(new Line(new BufferGeometry().setFromPoints([new Vector3(x, -YMAX - 0.5, z), new Vector3(x, YMAX + 0.5, z)]), lineM));
    const cn = new Mesh(coneG, coneM); cn.position.set(x, YMAX + 0.5, z); sc.G.add(cn);
  }
  const ball = new Mesh(new SphereGeometry(0.22, 18, 12), new MeshStandardMaterial({ color: 0xD9573B }));
  sc.G.add(ball);
  const pos = new Float32Array(MAXP * 3), tg = new BufferGeometry(); tg.setAttribute('position', new BufferAttribute(pos, 3)); tg.setDrawRange(0, 0);
  sc.G.add(new Line(tg, new LineBasicMaterial({ color: 0xE8772E })));
  const arrow3 = (color: number) => {
    const g = new Group(), m = new MeshBasicMaterial({ color });
    const sh = new Mesh(new CylinderGeometry(0.05, 0.05, 1, 8), m); sh.position.y = 0.5;
    const tp = new Mesh(new ConeGeometry(0.15, 0.36, 10), m); tp.position.y = 1.1;
    g.add(sh, tp); sc.G.add(g); return g;
  };
  const vA = arrow3(0x1A8A52), fA = arrow3(0xE8772E), up = new Vector3(0, 1, 0), qt = new Quaternion();
  const aim = (g: Group, at: Vector3, dir: Vector3, len: number) => { g.position.copy(at); qt.setFromUnitVectors(up, dir.clone().normalize()); g.quaternion.copy(qt); g.scale.set(1, len, 1); };
  let phi = 0, n = 0;
  const geom = () => {
    const r = M * v.get() * 1e5 / (Q * B.get() * 1e-3); // м
    const al = a.get() * Math.PI / 180, R = Math.min(3.2, Math.max(0.3, r * 8 * Math.sin(al)));
    return { r, R, pitchPerRad: R / Math.tan(al), al };
  };
  const at = (p: number) => { const { R, pitchPerRad } = geom(); return new Vector3(R * Math.sin(p), -YMAX + pitchPerRad * p, -sgn * R * Math.cos(p)); };
  const place = () => {
    const P = at(phi), { al } = geom();
    ball.position.copy(P);
    const vel = new Vector3(Math.cos(phi) * Math.sin(al), Math.cos(al), sgn * Math.sin(phi) * Math.sin(al));
    const F = new Vector3(-Math.sin(phi), 0, sgn * Math.cos(phi)); // к оси спирали
    aim(vA, P, vel, 1.2); aim(fA, P, F, 0.6 + 0.6 * Math.sin(al));
  };
  function restart() {
    phi = 0; n = 0; tg.setDrawRange(0, 0); place(); upd();
    if (!sc!.playing) { for (let k = 0; k < 400; k++) step(1 / 60); place(); } // статичная картинка
    sc!.render();
  }
  function step(dt: number) {
    phi += 2 * (B.get() / 10) * dt;
    if (at(phi).y > YMAX || phi > 6 * Math.PI) { phi = 0; n = 0; }
    const P = at(phi); pos.set([P.x, P.y, P.z], (n % MAXP) * 3); n = Math.min(MAXP - 1, n + 1); tg.setDrawRange(0, n); tg.attributes.position.needsUpdate = true;
  }
  function upd() {
    const { r, al } = geom(), Vv = v.get() * 1e5, Bv = B.get() * 1e-3;
    out.textContent = `F = qυB sin α = ${fmt(Q * Vv * Bv * Math.sin(al) * 1e16, 2)}·10⁻¹⁶ Н · r = mυ sin α/(qB) = ${fmt(r * Math.sin(al) * 100, 1)} см · T = 2πm/(qB) = ${fmt(2 * Math.PI * M / (Q * Bv) * 1e6, 2)} мкс`;
  }
  sc.onTick(dt => { step(dt); place(); });
  playBtn3d(btns, sc, L.go, L.pause);
  button(btns, L.reset, true).onclick = () => restart();
  restart();
}
