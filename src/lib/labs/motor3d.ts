// Тема 21: электродвигатель постоянного тока (3D). Сила Ампера поворачивает рамку, коллектор меняет направление тока.
import { Mesh, BoxGeometry, ConeGeometry, CylinderGeometry, MeshStandardMaterial, MeshBasicMaterial, Line, BufferGeometry, Vector3, LineBasicMaterial, Group } from 'three';
import { LT, shell, type LabLang } from './i18n';
import { fmt, slider, info } from './kit';
import { scene3d, playBtn3d } from './kit3d';

const T = {
  kk: { t: 'Тұрақты ток электрқозғалтқышы (3D)', I: 'Ток күші I', B: 'Индукция B',
    hint: 'Сахнаны тартып бұрыңыз. Магнит өрісіндегі токты өткізгішке Ампер күші әсер етеді: F = BIl (сарғыш нұсқар). Рамканың екі қабырғасына күштер қарама-қарсы бағытталған, сондықтан рамка айналады. Жарты айналым сайын коллектор токтың бағытын өзгертеді, сондықтан рамка бір жаққа айнала береді. Ток пен индукцияны арттырсаңыз, қозғалтқыш тезірек айналады.' },
  ru: { t: 'Электродвигатель постоянного тока (3D)', I: 'Сила тока I', B: 'Индукция B',
    hint: 'Потяните, чтобы повернуть сцену. На проводник с током в магнитном поле действует сила Ампера F = BIl (оранжевые стрелки). На две стороны рамки силы направлены противоположно, поэтому рамка поворачивается. Каждые пол-оборота коллектор меняет направление тока, и рамка продолжает вращаться в одну сторону. Чем больше ток и индукция, тем быстрее вращается двигатель.' },
  en: { t: 'DC electric motor (3D)', I: 'Current I', B: 'Induction B',
    hint: 'Drag to rotate the scene. A current-carrying conductor in a magnetic field feels the Ampère force F = BIl (orange arrows). On the two sides of the frame the forces point opposite ways, so the frame turns. Every half turn the commutator reverses the current, and the frame keeps rotating in one direction. The larger the current and induction, the faster the motor turns.' },
};
const R = 1.8, HL = 3.2, LEN = 0.2, N = 50, S = 0.2 * 0.2; // для расчёта: сторона рамки 20 см, N витков

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  const I = slider(ctl, L.I, 0.5, 5, 0.5, 2, v => `${fmt(v)} А`, () => upd());
  const B = slider(ctl, L.B, 0.1, 1, 0.1, 0.5, v => `${fmt(v)} Тл`, () => upd());
  const out = info(ctl);
  const sc = scene3d(stage, lang, L.t, { dist: 13.5, pitch: 0.45, yaw: -0.4, ratio: 0.62 });
  if (!sc) return;
  // магниты: N слева, S справа, поле вдоль +x
  const nP = new Mesh(new BoxGeometry(1.6, 4.4, 4.4), new MeshStandardMaterial({ color: 0xD9573B })); nP.position.x = -4.6;
  const sP = new Mesh(new BoxGeometry(1.6, 4.4, 4.4), new MeshStandardMaterial({ color: 0x3F6FD8 })); sP.position.x = 4.6;
  sc.G.add(nP, sP);
  const lineM = new LineBasicMaterial({ color: 0x9DB2E8, transparent: true, opacity: 0.7 }), coneG = new ConeGeometry(0.1, 0.3, 8), coneM = new MeshBasicMaterial({ color: 0x1F4FD1 });
  for (const y of [-1.4, 1.4]) for (const z of [-1.4, 0, 1.4]) {
    sc.G.add(new Line(new BufferGeometry().setFromPoints([new Vector3(-3.8, y, z), new Vector3(3.8, y, z)]), lineM));
    const cn = new Mesh(coneG, coneM); cn.rotation.z = -Math.PI / 2; cn.position.set(3.4, y, z); sc.G.add(cn);
  }
  // рамка: вертикальные стороны при x = ±R, ось вращения y
  const frame = new Group(), cu = new MeshStandardMaterial({ color: 0xC77A2A, metalness: 0.5, roughness: 0.4 });
  const bar = (w: number, h: number, d: number, x: number, y: number) => { const m = new Mesh(new BoxGeometry(w, h, d), cu); m.position.set(x, y, 0); frame.add(m); };
  bar(0.16, HL, 0.16, -R, 0); bar(0.16, HL, 0.16, R, 0); bar(2 * R + 0.16, 0.16, 0.16, 0, HL / 2); bar(2 * R + 0.16, 0.16, 0.16, 0, -HL / 2);
  // коллектор: два полукольца на оси
  const half = (a: number, c: number) => { const m = new Mesh(new CylinderGeometry(0.35, 0.35, 0.5, 16, 1, false, a, Math.PI * 0.9), new MeshStandardMaterial({ color: c, metalness: 0.6, roughness: 0.3 })); m.position.y = -HL / 2 - 0.9; frame.add(m); };
  half(0.05 * Math.PI, 0xC77A2A); half(1.05 * Math.PI, 0xB0702A);
  const axle = new Mesh(new CylinderGeometry(0.05, 0.05, HL + 3, 8), new MeshStandardMaterial({ color: 0x888888 })); axle.position.y = -0.6;
  sc.G.add(frame, axle);
  // щётки (неподвижные)
  for (const s of [-1, 1]) { const b = new Mesh(new BoxGeometry(0.3, 0.3, 0.3), new MeshStandardMaterial({ color: 0x333333 })); b.position.set(0, -HL / 2 - 0.9, s * 0.5); sc.G.add(b); }
  // стрелки силы и тока в мировых координатах
  const arrow3 = (color: number, len: number) => {
    const g = new Group(), m = new MeshBasicMaterial({ color });
    const sh = new Mesh(new CylinderGeometry(0.06, 0.06, len, 8), m); sh.position.y = len / 2;
    const tp = new Mesh(new ConeGeometry(0.18, 0.45, 10), m); tp.position.y = len + 0.2;
    g.add(sh, tp); sc.G.add(g); return g;
  };
  const F = [arrow3(0xE8772E, 1.6), arrow3(0xE8772E, 1.6)], Ia = [arrow3(0x1A8A52, 0.6), arrow3(0x1A8A52, 0.6)];
  let th = 0.3;
  const place = () => {
    frame.rotation.y = th;
    for (const k of [0, 1]) {
      const lx = k ? R : -R, x = lx * Math.cos(th), z = -lx * Math.sin(th), right = x >= 0;
      // сторона справа: ток вверх (+y), сила −z; сторона слева: ток вниз, сила +z (коллектор)
      const f = F[k], ia = Ia[k], sF = 0.8 + 0.7 * I.get() * B.get() / 5;
      f.position.set(x, 0, z); f.rotation.set(right ? -Math.PI / 2 : Math.PI / 2, 0, 0); f.scale.set(1, sF, 1);
      ia.position.set(x, right ? -0.3 : 0.3, z); ia.rotation.set(right ? 0 : Math.PI, 0, 0);
    }
  };
  function upd() {
    const Fv = B.get() * I.get() * LEN, Mm = N * B.get() * I.get() * S, phi = Math.abs(Math.cos(th));
    out.textContent = `F = BIl = ${fmt(Fv, 2)} Н (l = 20 см) · M = NBIS·|cos α| = ${fmt(Mm * phi, 2)} Н·м · Mmax = ${fmt(Mm, 2)} Н·м (N = ${N})`;
  }
  sc.onTick(dt => {
    const w = 0.35 * I.get() * B.get() * (0.55 + 0.45 * Math.abs(Math.cos(th)));
    th = (th + w * dt * 3) % (2 * Math.PI); place(); upd();
  });
  playBtn3d(btns, sc, L.go, L.pause);
  place(); upd(); sc.render();
}
