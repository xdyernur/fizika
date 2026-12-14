// Общая заготовка 3D сцены: рендерер, камера на орбите, вращение пальцем, пауза вне экрана.
import { WebGLRenderer, Scene, PerspectiveCamera, Group, AmbientLight, DirectionalLight } from 'three';
import { LT, reduced, type LabLang } from './i18n';

export function scene3d(stage: HTMLElement, lang: LabLang, label: string, opts: { dist?: number; yaw?: number; pitch?: number; ratio?: number } = {}) {
  const c = document.createElement('canvas');
  c.className = 'lab-3d'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label);
  stage.appendChild(c);
  let R: WebGLRenderer;
  try { R = new WebGLRenderer({ canvas: c, antialias: true, alpha: true }); }
  catch { stage.innerHTML = `<p class="lab-hint">${LT[lang].noGL}</p>`; return null; }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const S = new Scene(), C = new PerspectiveCamera(40, 4 / 3, 0.1, 500), G = new Group();
  S.add(G, new AmbientLight(0xffffff, 1.6));
  const sun = new DirectionalLight(0xffffff, 2.2); sun.position.set(5, 8, 6); S.add(sun);
  const st = { yaw: opts.yaw ?? -0.6, pitch: opts.pitch ?? 0.35, dist: opts.dist ?? 14 };
  const ratio = opts.ratio ?? 0.75;
  let vis = true, playing = !reduced(), prev = 0, tick: (dt: number) => void = () => {}, onPlay = () => {};
  const render = () => {
    C.position.set(st.dist * Math.sin(st.yaw) * Math.cos(st.pitch), st.dist * Math.sin(st.pitch), st.dist * Math.cos(st.yaw) * Math.cos(st.pitch));
    C.lookAt(0, 0, 0); R.render(S, C);
  };
  const size = () => { const w = c.clientWidth; if (!w) return; const h = w * ratio; c.style.aspectRatio = `1 / ${ratio}`; R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); render(); };
  const loop = (ts: number) => {
    requestAnimationFrame(loop);
    const dt = prev ? Math.min(0.05, (ts - prev) / 1000) : 0; prev = ts;
    if (!vis || document.hidden || !playing) return;
    tick(dt); render();
  };
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(c);
  new ResizeObserver(size).observe(c);
  let drag: [number, number] | null = null;
  c.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => {
    if (!drag) return;
    st.yaw -= (e.clientX - drag[0]) * 0.008;
    st.pitch = Math.max(-1.3, Math.min(1.3, st.pitch + (e.clientY - drag[1]) * 0.008));
    drag = [e.clientX, e.clientY]; render();
  });
  const end = () => { drag = null; };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  requestAnimationFrame(loop);
  return {
    S, G, C, R, render, size, st,
    onTick(f: (dt: number) => void) { tick = f; },
    get playing() { return playing; },
    setPlaying(p: boolean) { playing = p; onPlay(); },
    onPlayChange(f: () => void) { onPlay = f; f(); },
  };
}

export function playBtn3d(btns: HTMLElement, sc: NonNullable<ReturnType<typeof scene3d>>, go: string, pause: string) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn';
  b.onclick = () => sc.setPlaying(!sc.playing);
  btns.appendChild(b);
  sc.onPlayChange(() => { b.textContent = sc.playing ? pause : go; });
  return b;
}
