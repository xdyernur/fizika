// Тема 23: генератор переменного тока (3D). Рамка вращается между полюсами магнита, ЭДС рисует синусоиду.
import { Mesh, BoxGeometry, ConeGeometry, CylinderGeometry, MeshStandardMaterial, MeshBasicMaterial, Line, BufferGeometry, Vector3, LineBasicMaterial, Group } from 'three';
import { LT, shell, type LabLang } from './i18n';
import { fmt, canvas, slider, text, info } from './kit';
import { scene3d, playBtn3d } from './kit3d';
import { pal, onTheme, mono } from './theme';

const T = {
  kk: { t: 'Айнымалы ток генераторы (3D)', nu: 'Айналу жиілігі ν', B: 'Индукция B', hz: 'Гц', flux: 'ағын Φ', emf: 'ЭҚК e',
    hint: 'Рамканы тартып бұрыңыз. Рамка айналғанда ол арқылы өтетін магнит ағыны Φ = BS cos ωt өзгереді, сондықтан ЭҚК пайда болады: e = NBSω sin ωt. Рамка өріс сызықтарына параллель тұрғанда (ағын нөлге тең) ЭҚК ең үлкен. Мұнда рамка көзге көрінуі үшін баяу айналады, ал электр желісінде жиілік 50 Гц.' },
  ru: { t: 'Генератор переменного тока (3D)', nu: 'Частота вращения ν', B: 'Индукция B', hz: 'Гц', flux: 'поток Φ', emf: 'ЭДС e',
    hint: 'Потяните, чтобы повернуть сцену. Когда рамка вращается, магнитный поток через неё Φ = BS cos ωt меняется, и возникает ЭДС: e = NBSω sin ωt. ЭДС максимальна, когда плоскость рамки параллельна линиям поля (поток при этом равен нулю). Здесь рамка вращается медленно, чтобы было видно, а в электросети частота 50 Гц.' },
  en: { t: 'AC generator (3D)', nu: 'Rotation frequency ν', B: 'Induction B', hz: 'Hz', flux: 'flux Φ', emf: 'EMF e',
    hint: 'Drag to rotate the scene. When the frame rotates, the magnetic flux through it, Φ = BS cos ωt, changes and an EMF appears: e = NBSω sin ωt. The EMF is maximal when the plane of the frame is parallel to the field lines (the flux is zero then). Here the frame rotates slowly so you can see it; in the mains the frequency is 50 Hz.' },
};
const N = 100, S = 0.01, WIN = 4; // витков, площадь рамки м², окно графика с

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  const nu = slider(ctl, L.nu, 0.25, 1, 0.05, 0.5, v => `${fmt(v, 2)} ${L.hz}`, () => upd());
  const B = slider(ctl, L.B, 0.2, 1, 0.1, 0.6, v => `${fmt(v)} Тл`, () => upd());
  const out = info(ctl);
  const sc = scene3d(stage, lang, L.t, { dist: 16, pitch: 0.35, yaw: -0.5, ratio: 0.6 });
  if (!sc) return;
  // полюса магнита
  const nPole = new Mesh(new BoxGeometry(2, 4.4, 4.4), new MeshStandardMaterial({ color: 0xD9573B })); nPole.position.x = -5;
  const sPole = new Mesh(new BoxGeometry(2, 4.4, 4.4), new MeshStandardMaterial({ color: 0x3F6FD8 })); sPole.position.x = 5;
  sc.G.add(nPole, sPole);
  // линии поля от N к S
  const lineM = new LineBasicMaterial({ color: 0x9DB2E8 }), coneG = new ConeGeometry(0.12, 0.34, 8), coneM = new MeshBasicMaterial({ color: 0x1F4FD1 });
  for (const y of [-1.5, 0, 1.5]) for (const z of [-1.5, 0, 1.5]) {
    sc.G.add(new Line(new BufferGeometry().setFromPoints([new Vector3(-4, y, z), new Vector3(4, y, z)]), lineM));
    const cn = new Mesh(coneG, coneM); cn.rotation.z = -Math.PI / 2; cn.position.set(3.2, y, z); sc.G.add(cn);
  }
  // рамка
  const frame = new Group(), cu = new MeshStandardMaterial({ color: 0xC77A2A, metalness: 0.5, roughness: 0.4 });
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new Mesh(new BoxGeometry(w, h, d), cu); m.position.set(x, y, z); frame.add(m); };
  bar(0.16, 3.2, 0.16, 0, 0, -1.8); bar(0.16, 3.2, 0.16, 0, 0, 1.8); bar(0.16, 0.16, 3.76, 0, 1.6, 0); bar(0.16, 0.16, 3.76, 0, -1.6, 0);
  // нормаль к рамке
  const nArrow = new Group();
  const shaft = new Mesh(new CylinderGeometry(0.05, 0.05, 2.2, 8), new MeshBasicMaterial({ color: 0xE8772E })); shaft.rotation.z = -Math.PI / 2; shaft.position.x = 1.1;
  const tip = new Mesh(new ConeGeometry(0.16, 0.4, 10), new MeshBasicMaterial({ color: 0xE8772E })); tip.rotation.z = -Math.PI / 2; tip.position.x = 2.3;
  nArrow.add(shaft, tip); frame.add(nArrow);
  const axle = new Mesh(new CylinderGeometry(0.06, 0.06, 6, 8), new MeshStandardMaterial({ color: 0x888888 }));
  sc.G.add(frame, axle);
  let th = 0, t = 0; const hist: [number, number][] = [];
  const emfMax = () => N * B.get() * S * 2 * Math.PI * nu.get();
  // график e(t) и Φ(t)
  const { redraw } = canvas(stage, L.t, w => (w < 480 ? 0.5 : 0.3), (g, W, H) => {
    const P = pal(), l = 44, r = W - 10, tp = 14, bt = H - 20, mid = (tp + bt) / 2, EM = 6.3;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = P.line; g.lineWidth = 1;
    for (const e of [-6, -3, 3, 6]) { const y = mid - (bt - tp) / 2 * e / EM; g.beginPath(); g.moveTo(l, y); g.lineTo(r, y); g.stroke(); text(g, String(e), l - 6, y + 4, P.mut, 'right', mono(10)); }
    g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.moveTo(l, tp); g.lineTo(l, bt); g.moveTo(l, mid); g.lineTo(r, mid); g.stroke();
    text(g, `e, В`, l + 6, tp + 6, P.ink, 'left', mono(11)); text(g, 't', r, mid - 6, P.ink, 'right', mono(11));
    const X = (tt: number) => r - (r - l) * (t - tt) / WIN;
    const plot = (k: 1 | 2, col: string, dash: number[]) => {
      g.strokeStyle = col; g.lineWidth = k === 1 ? 2.5 : 1.6; g.setLineDash(dash); g.beginPath();
      hist.forEach(([tt, a], i) => { const v = emfMax() * (k === 1 ? Math.sin(a) : Math.cos(a)); const y = mid - (bt - tp) / 2 * v / EM; i ? g.lineTo(X(tt), y) : g.moveTo(X(tt), y); });
      g.stroke(); g.setLineDash([]);
    };
    plot(2, P.mut, [4, 4]); plot(1, P.c, []);
    const e = emfMax() * Math.sin(th);
    g.fillStyle = P.or; g.beginPath(); g.arc(r, mid - (bt - tp) / 2 * e / EM, 5, 0, 7); g.fill();
    text(g, `— ${L.emf}   - - ${L.flux}`, r, bt + 14, P.mut, 'right', mono(10));
  });
  onTheme(redraw);
  function upd() {
    out.textContent = `ω = 2πν = ${fmt(2 * Math.PI * nu.get(), 2)} рад/с · εm = NBSω = ${fmt(emfMax(), 2)} В · e = ${fmt(emfMax() * Math.sin(th), 2)} В (N = ${N}, S = ${fmt(S * 1e4, 0)} см²)`;
    redraw();
  }
  const place = () => { frame.rotation.y = -th; };
  sc.onTick(dt => {
    t += dt; th = (th + 2 * Math.PI * nu.get() * dt) % (2 * Math.PI);
    hist.push([t, th]); while (hist.length && hist[0][0] < t - WIN) hist.shift();
    place(); upd();
  });
  playBtn3d(btns, sc, L.go, L.pause);
  // начальная картинка без движения: заполнить график заранее
  for (let k = 0; k < 120; k++) { t += WIN / 120; th = (th + 2 * Math.PI * nu.get() * WIN / 120) % (2 * Math.PI); hist.push([t, th]); }
  place(); upd(); sc.render();
}
