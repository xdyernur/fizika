// Режим проектора: крупно и широко, для показа в классе. localStorage 'fz-proj' = { on, z (масштаб 1.1–2.2) }.
// Класс .proj на <html> ставится ещё до отрисовки (скрипт в Base.astro), см. стили в styles.css.
import { load, save } from './store';
export const Z0 = 1.4, ZMIN = 1.1, ZMAX = 2.2;
export const proj = () => { const v = load('fz-proj') || {}; return { on: !!v.on, z: Math.min(ZMAX, Math.max(ZMIN, Number(v.z) || Z0)) }; };
export function apply() {
  const p = proj(), r = document.documentElement;
  r.classList.toggle('proj', p.on);
  r.style.setProperty('--pz', String(p.z));
  document.dispatchEvent(new CustomEvent('fz-proj', { detail: p }));
  dispatchEvent(new Event('resize')); // анимации подстраивают размер холста
}
export function setProj(on: boolean, z = proj().z) {
  save('fz-proj', { on, z: Math.round(Math.min(ZMAX, Math.max(ZMIN, z)) * 10) / 10 });
  if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  apply();
}
