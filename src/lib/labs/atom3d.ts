// Тема 29: атом водорода по Бору (3D). Переход вниз — фотон излучается, вверх — поглощается.
import { Mesh, SphereGeometry, MeshStandardMaterial, MeshBasicMaterial, LineLoop, Line, BufferGeometry, BufferAttribute, Vector3, LineBasicMaterial, Color } from 'three';
import { LT, shell, type LabLang } from './i18n';
import { fmt, seg, info } from './kit';
import { scene3d, playBtn3d } from './kit3d';
import { nmColor } from './interference';

const T = {
  kk: { t: 'Бор бойынша сутегі атомы (3D)', lvl: 'Электрон деңгейі n:', emit: 'шығарылды', abs: 'жұтылды', uv: 'ультракүлгін (Лайман)', ir: 'инфрақызыл (Пашен)',
    hint: 'Деңгейді таңдаңыз. Электрон төменгі деңгейге көшкенде фотон шығарады, жоғарыға көшу үшін фотонды жұтуы керек. Фотон энергиясы hν = Eₙ − Eₖ. Балмер сериясы (2-деңгейге көшу) көрінетін жарық береді.' },
  ru: { t: 'Атом водорода по Бору (3D)', lvl: 'Уровень электрона n:', emit: 'излучён', abs: 'поглощён', uv: 'ультрафиолет (Лайман)', ir: 'инфракрасный (Пашен)',
    hint: 'Выберите уровень. При переходе вниз электрон излучает фотон, а чтобы подняться, должен поглотить фотон. Энергия фотона hν = Eₙ − Eₖ. Серия Бальмера (переходы на 2-й уровень) даёт видимый свет.' },
  en: { t: 'Bohr model of the hydrogen atom (3D)', lvl: 'Electron level n:', emit: 'emitted', abs: 'absorbed', uv: 'ultraviolet (Lyman)', ir: 'infrared (Paschen)',
    hint: 'Choose a level. When the electron moves down it emits a photon; to move up it must absorb a photon. Photon energy hν = Eₙ − Eₖ. The Balmer series (transitions to level 2) gives visible light.' },
};
const E = (n: number) => -13.6 / (n * n), RAD = (n: number) => 0.7 * n * n * 0.55 + 0.4;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  ctl.className = 'lab-row'; ctl.insertAdjacentHTML('beforeend', `<span>${L.lvl}</span>`);
  const out = info(ctl);
  const sc = scene3d(stage, lang, L.t, { dist: 17, pitch: 0.75 });
  if (!sc) return;
  sc.G.add(new Mesh(new SphereGeometry(0.35, 24, 16), new MeshStandardMaterial({ color: 0xC2410C })));
  for (let n = 1; n <= 4; n++) {
    const r = RAD(n), pts = Array.from({ length: 96 }, (_, i) => new Vector3(r * Math.cos(i / 96 * 2 * Math.PI), 0, r * Math.sin(i / 96 * 2 * Math.PI)));
    sc.G.add(new LineLoop(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({ color: 0xB9C4D6 })));
  }
  const e = new Mesh(new SphereGeometry(0.18, 16, 12), new MeshBasicMaterial({ color: 0x1F4FD1 })); sc.G.add(e);
  // фотон — волнистая линия, летит от атома
  const NP = 60, pp = new Float32Array(NP * 3), pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(pp, 3));
  const pmat = new LineBasicMaterial({ color: 0xffffff }), photon = new Line(pg, pmat); photon.visible = false; photon.frustumCulled = false; sc.G.add(photon);
  let n = 1, rr = RAD(1), ang = 0, ph = { on: false, d: 0, dir: 1, ox: 0, oz: 0, ax: 1, az: 0, k: 6 };
  const go = (m: number) => {
    if (m === n) return;
    const dE = E(m) - E(n), nm = 1240 / Math.abs(dE), down = m < n;
    const [r, g, b] = nm < 380 ? [150, 80, 220] : nm > 750 ? [140, 30, 30] : nmColor(nm);
    pmat.color = new Color(r / 255, g / 255, b / 255);
    const a = ang + 0.3; ph = { on: true, d: down ? 0 : 9, dir: down ? 1 : -1, ox: rr * Math.cos(a), oz: rr * Math.sin(a), ax: Math.cos(a), az: Math.sin(a), k: 40 / nm * 30 };
    photon.visible = true;
    const band = nm < 380 ? L.uv : nm > 750 ? L.ir : `${Math.round(nm)} нм`;
    out.textContent = `n = ${n} → ${m} · hν = |E${m} − E${n}| = ${fmt(Math.abs(dE), 2)} эВ · λ = ${Math.round(nm)} нм (${band}) · ${down ? L.emit : L.abs}`;
    n = m; if (!sc!.playing) { rr = RAD(n); placeE(); drawPhoton(); sc!.render(); }
  };
  seg(ctl, ['1', '2', '3', '4'], 0, i => go(i + 1));
  const placeE = () => e.position.set(rr * Math.cos(ang), 0, rr * Math.sin(ang));
  const drawPhoton = () => {
    for (let i = 0; i < NP; i++) {
      const s = ph.d + i * 0.06, w = Math.sin(i * 0.06 * ph.k * 2) * 0.25;
      pp.set([ph.ox + ph.ax * s - ph.az * w, w * 0.6, ph.oz + ph.az * s + ph.ax * w], i * 3);
    }
    pg.attributes.position.needsUpdate = true;
  };
  sc.onTick(dt => {
    rr += (RAD(n) - rr) * Math.min(1, dt * 5);
    ang += dt * 3 / (rr * Math.sqrt(rr));
    placeE();
    if (ph.on) { ph.d += ph.dir * dt * 4; if (ph.d > 10 || ph.d < 0) { ph.on = false; photon.visible = false; } drawPhoton(); }
  });
  playBtn3d(btns, sc, L.go, L.pause);
  placeE();
  out.textContent = `E₁ = −13,6 эВ · Eₙ = −13,6/n² эВ`;
}
