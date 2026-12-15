// Тема 5: спутник и космические скорости (3D).
import { Mesh, SphereGeometry, MeshStandardMaterial, MeshBasicMaterial, BufferGeometry, BufferAttribute, Line, LineBasicMaterial } from 'three';
import { LT, shell, button, type LabLang } from './i18n';
import { fmt, slider, info } from './kit';
import { scene3d, playBtn3d } from './kit3d';

const T = {
  kk: { t: 'Жер серігі және ғарыштық жылдамдықтар (3D)', v: 'Бастапқы жылдамдық', fall: 'Жерге құлайды', circ: 'шеңбер орбита (≈ υ₁)', ell: 'эллипс орбита', esc: 'Жерден біржола кетеді (υ ≥ υ₂)', launch: 'Ұшыру',
    hint: 'Серікті 200 км биіктіктен көлденең ұшырамыз. υ₁ ≈ 7,8 км/с кезде шеңбер бойымен айналады, одан көп болса эллипс, ал υ₂ ≈ 11,0 км/с болса Жерден кетеді. Көріністі саусақпен бұрыңыз.' },
  ru: { t: 'Спутник и космические скорости (3D)', v: 'Начальная скорость', fall: 'падает на Землю', circ: 'круговая орбита (≈ υ₁)', ell: 'эллиптическая орбита', esc: 'улетает от Земли (υ ≥ υ₂)', launch: 'Запустить',
    hint: 'Спутник запускают горизонтально с высоты 200 км. При υ₁ ≈ 7,8 км/с он летит по кругу, при большей скорости по эллипсу, а при υ₂ ≈ 11,0 км/с улетает. Поворачивайте вид пальцем.' },
  en: { t: 'A satellite and cosmic velocities (3D)', v: 'Initial speed', fall: 'falls to the Earth', circ: 'circular orbit (≈ υ₁)', ell: 'elliptical orbit', esc: 'escapes from the Earth (υ ≥ υ₂)', launch: 'Launch',
    hint: 'The satellite is launched horizontally from a height of 200 km. At υ₁ ≈ 7.8 km/s it flies in a circle, at a higher speed along an ellipse, and at υ₂ ≈ 11.0 km/s it escapes. Rotate the view with your finger.' },
};
const GM = 398600, RE = 6371, R0 = RE + 200, SC = 1 / 1000; // км → единицы сцены
const NT = 4000;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = { ...LT[lang], ...T[lang] };
  const { stage, ctl, btns } = shell(el, lang, L.t, L.hint);
  const v = slider(ctl, L.v, 6, 12, 0.1, 7.8, x => `${fmt(x)} км/с`, () => launch());
  const out = info(ctl);
  const sc = scene3d(stage, lang, L.t, { dist: 58, yaw: 0, pitch: 1.2 });
  if (!sc) return;
  sc.G.add(new Mesh(new SphereGeometry(RE * SC, 48, 32), new MeshStandardMaterial({ color: 0x2f6fd1, roughness: 0.8 })));
  const sat = new Mesh(new SphereGeometry(0.6, 16, 12), new MeshBasicMaterial({ color: 0xE8772E })); sc.G.add(sat);
  const pos = new Float32Array(NT * 3), geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(pos, 3));
  const trail = new Line(geo, new LineBasicMaterial({ color: 0xE8772E })); trail.frustumCulled = false; sc.G.add(trail);
  let x = 0, y = 0, vx = 0, vy = 0, n = 0, done = false;
  function launch(user = true) {
    x = R0; y = 0; vx = 0; vy = v.get(); n = 0; done = false; geo.setDrawRange(0, 0);
    const v1 = Math.sqrt(GM / R0), v2 = Math.sqrt(2 * GM / R0), s = v.get();
    const kind = s < v1 - 0.05 ? L.fall : s < v1 + 0.05 ? L.circ : s < v2 ? L.ell : L.esc;
    out.textContent = `υ₁ = √(GM/r) = ${fmt(v1, 2)} км/с · υ₂ = √2·υ₁ = ${fmt(v2, 2)} км/с · ${kind}`;
    put(); sc!.render(); if (user) sc!.setPlaying(true);
  }
  function put() { sat.position.set(x * SC, 0, -y * SC); }
  sc.onTick(dt => {
    if (done) return;
    const steps = 60, h = dt * 900 / steps; // 900 c модели за 1 с
    for (let i = 0; i < steps; i++) {
      const r = Math.hypot(x, y), a = -GM / (r * r * r);
      vx += a * x * h; vy += a * y * h; x += vx * h; y += vy * h;
      if (r < RE) { done = true; break; }
      if (r > 60000) { done = true; break; }
    }
    if (n < NT) { pos.set([x * SC, 0, -y * SC], n * 3); n++; geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; }
    put();
  });
  playBtn3d(btns, sc, L.go, L.pause);
  button(btns, L.launch, true).onclick = () => launch();
  launch(false);
}
