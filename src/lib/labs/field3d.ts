// Тема 21: магнитное поле прямого тока (3D). Линии — концентрические окружности.
import { Mesh, CylinderGeometry, ConeGeometry, MeshStandardMaterial, MeshBasicMaterial, LineLoop, BufferGeometry, Vector3, LineBasicMaterial, Group } from 'three';
import { LT, shell, button, type LabLang } from './i18n';
import { scene3d, playBtn3d } from './kit3d';

const T = {
  kk: { t: 'Түзу токтың магнит өрісі (3D)', flip: 'Токты кері бағыттау', up: 'Ток жоғары қарай: өріс сызықтары сағат тіліне қарсы (үстінен қарағанда)', down: 'Ток төмен қарай: өріс сызықтары сағат тілімен (үстінен қарағанда)',
    hint: 'Магнит индукциясының сызықтары сымды қоршаған тұйық шеңберлер. Бағыты бұранда (оң қол) ережесімен анықталады: бас бармақ ток бойымен, қалған саусақтар өріс бойымен. Сымнан алыстаған сайын өріс әлсірейді.' },
  ru: { t: 'Магнитное поле прямого тока (3D)', flip: 'Повернуть ток', up: 'Ток вверх: линии поля против часовой стрелки (если смотреть сверху)', down: 'Ток вниз: линии поля по часовой стрелке (если смотреть сверху)',
    hint: 'Линии магнитной индукции это замкнутые окружности вокруг провода. Направление по правилу буравчика (правой руки): большой палец по току, пальцы по полю. Чем дальше от провода, тем поле слабее.' },
  en: { t: 'Magnetic field of a straight current (3D)', flip: 'Reverse the current', up: 'Current up: field lines counterclockwise (viewed from above)', down: 'Current down: field lines clockwise (viewed from above)',
    hint: 'Magnetic field lines are closed circles around the wire. The direction follows the corkscrew (right-hand) rule: thumb along the current, fingers along the field. The farther from the wire, the weaker the field.' },
};

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  ctl.className = 'lab-f'; let dir = 1;
  const sc = scene3d(stage, lang, L.t, { dist: 13, pitch: 0.55 });
  if (!sc) return;
  sc.G.add(new Mesh(new CylinderGeometry(0.12, 0.12, 9, 16), new MeshStandardMaterial({ color: 0xB06A1F })));
  const cur = new Group(); sc.G.add(cur);
  for (const y of [-3, 0, 3]) { const c = new Mesh(new ConeGeometry(0.3, 0.6, 16), new MeshBasicMaterial({ color: 0xE8772E })); c.position.y = y + 1.2; cur.add(c); }
  const rings: { r: number; arrows: Mesh[] }[] = [];
  for (const y of [-2.2, 0, 2.2]) for (const r of [1, 2, 3.2]) {
    const pts = Array.from({ length: 64 }, (_, i) => new Vector3(r * Math.cos(i / 64 * 2 * Math.PI), y, r * Math.sin(i / 64 * 2 * Math.PI)));
    sc.G.add(new LineLoop(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({ color: 0x9DB2E8 })));
    const arrows = [0, 1, 2].map(() => { const m = new Mesh(new ConeGeometry(0.12, 0.34, 10), new MeshBasicMaterial({ color: 0x1F4FD1 })); m.position.y = y; sc.G.add(m); return m; });
    rings.push({ r, arrows });
  }
  let ph = 0;
  const place = () => {
    for (const { r, arrows } of rings) arrows.forEach((m, k) => {
      const a = dir * ph / r + k * 2 * Math.PI / 3; // ближе к проводу быстрее: поле сильнее
      m.position.x = r * Math.cos(a); m.position.z = -r * Math.sin(a);
      // конус смотрит по касательной; при токе вверх поле против часовой стрелки (вид сверху)
      m.rotation.set(0, 0, 0);
      m.rotation.order = 'YXZ'; m.rotation.y = a + (dir > 0 ? Math.PI : 0); m.rotation.x = Math.PI / 2;
    });
    cur.rotation.x = dir > 0 ? 0 : Math.PI;
    ctl.textContent = dir > 0 ? L.up : L.down;
  };
  sc.onTick(dt => { ph += dt * 1.6; place(); });
  playBtn3d(btns, sc, L.go, L.pause);
  button(btns, L.flip, true).onclick = () => { dir = -dir; place(); sc.render(); };
  place();
}
