// Тема 24: электромагнитная волна в 3D. Three.js грузится только вместе с этим блоком.
import { WebGLRenderer, Scene, PerspectiveCamera, Group, BufferGeometry, BufferAttribute, LineSegments, Line, LineBasicMaterial, Vector3, Mesh, ConeGeometry, MeshBasicMaterial } from 'three';
import { LT, shell, button, reduced, type LabLang } from './i18n';

export function mount(el: HTMLElement, lang: LabLang) {
  const L = LT[lang];
  const { stage, ctl, btns } = shell(el, lang, L.t2, L.hint2);
  ctl.className = 'lab-leg';
  ctl.innerHTML = `<span><i style="background:#1F4FD1"></i>${L.E}</span><span><i style="background:#E8772E"></i>${L.B}</span>`;
  const c = document.createElement('canvas');
  c.className = 'lab-3d'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', L.t2);
  stage.appendChild(c);

  let R: WebGLRenderer;
  try { R = new WebGLRenderer({ canvas: c, antialias: true, alpha: true }); }
  catch { stage.innerHTML = `<p class="lab-hint">${L.noGL}</p>`; return; }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const S = new Scene(), C = new PerspectiveCamera(40, 4 / 3, 0.1, 100), G = new Group();
  S.add(G);
  const N = 48, X0 = -6, X1 = 6;
  const segs = (col: number) => {
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(N * 6), 3));
    G.add(new LineSegments(geo, new LineBasicMaterial({ color: col }))); return geo;
  };
  const curve = (col: number) => {
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3));
    G.add(new Line(geo, new LineBasicMaterial({ color: col }))); return geo;
  };
  const eL = segs(0x1F4FD1), bL = segs(0xE8772E), eC = curve(0x1F4FD1), bC = curve(0xE8772E);
  G.add(new Line(new BufferGeometry().setFromPoints([new Vector3(X0 - 0.5, 0, 0), new Vector3(X1 + 1, 0, 0)]), new LineBasicMaterial({ color: 0x8090a8 })));
  const cone = new Mesh(new ConeGeometry(0.15, 0.45, 16), new MeshBasicMaterial({ color: 0x8090a8 }));
  cone.rotation.z = -Math.PI / 2; cone.position.x = X1 + 1; G.add(cone);

  let ph = 0, yaw = -0.6, pitch = 0.35, side = false, play = !reduced(), vis = true, prev = performance.now();
  function upd() {
    const e = eL.attributes.position.array as Float32Array, b = bL.attributes.position.array as Float32Array;
    const ec = eC.attributes.position.array as Float32Array, bc = bC.attributes.position.array as Float32Array;
    for (let i = 0; i < N; i++) {
      const x = X0 + (X1 - X0) * i / (N - 1), A = 1.6 * Math.sin(x * 1.1 - ph);
      e.set([x, 0, 0, x, A, 0], i * 6); b.set([x, 0, 0, x, 0, A], i * 6);
      ec.set([x, A, 0], i * 3); bc.set([x, 0, A], i * 3);
    }
    [eL, bL, eC, bC].forEach(q => (q.attributes.position.needsUpdate = true));
  }
  function render() {
    C.position.set(14 * Math.sin(yaw) * Math.cos(pitch), 14 * Math.sin(pitch), 14 * Math.cos(yaw) * Math.cos(pitch));
    C.lookAt(0, 0, 0); upd(); R.render(S, C);
  }
  function size() {
    const w = c.clientWidth, h = w * 0.75;
    if (!w) return;
    R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); render();
  }
  function loop(ts: number) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - prev) / 1000); prev = ts;
    if (!vis || document.hidden || !play) return;
    ph += dt * 2.2; render();
  }
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(c);
  new ResizeObserver(size).observe(c);

  let drag: [number, number] | null = null;
  c.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => {
    if (!drag) return;
    yaw -= (e.clientX - drag[0]) * 0.008;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - drag[1]) * 0.008));
    drag = [e.clientX, e.clientY]; render();
  });
  const end = () => { drag = null; };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);

  const go = button(btns, play ? L.pause : L.go), sv = button(btns, L.side, true);
  go.onclick = () => { play = !play; go.textContent = play ? L.pause : L.go; };
  sv.onclick = () => { side = !side; yaw = side ? 0 : -0.6; pitch = side ? 0 : 0.35; sv.textContent = side ? L.angle : L.side; render(); };
  size(); requestAnimationFrame(loop);
}
