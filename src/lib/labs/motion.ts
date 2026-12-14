// Тема 1: равномерное движение. Машина едет по дороге, снизу рисуется график x(t).
import { LT, shell, button, type LabLang } from './i18n';
import { COL, onTheme } from './kit';

const TMAX = 10, XMAX = 50;

export function mount(el: HTMLElement, lang: LabLang) {
  const L = LT[lang];
  const { stage, ctl, btns } = shell(el, lang, L.t1, L.hint1);
  const c = document.createElement('canvas');
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', L.t1);
  stage.appendChild(c);
  const g = c.getContext('2d')!;
  const slider = (id: string, label: string, min: number, max: number, step: number, val: number) => {
    ctl.insertAdjacentHTML('beforeend', `<label for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output class="mono" for="${id}"></output>`);
    return ctl.querySelector<HTMLInputElement>('#' + id)!;
  };
  const vI = slider('lab-v', L.speed, -5, 5, 0.5, 3);
  const xI = slider('lab-x0', L.start, 0, 40, 1, 5);
  const outs = ctl.querySelectorAll('output');
  const fx = document.createElement('div'); fx.className = 'lab-f mono'; ctl.after(fx);
  const go = button(btns, L.go), rs = button(btns, L.reset, true);

  let t = 0, run = false, last = 0, trail: [number, number][] = [];
  const v = () => +vI.value, x0 = () => +xI.value, pos = () => x0() + v() * t;

  function size() {
    const w = c.clientWidth, d = Math.min(devicePixelRatio || 1, 2), k = w < 480 ? 0.85 : 0.5;
    c.width = w * d; c.height = w * k * d; c.style.height = w * k + 'px';
    g.setTransform(d, 0, 0, d, 0, 0); draw();
  }
  function draw() {
    const W = c.clientWidth, H = c.clientHeight;
    if (!W) return;
    g.clearRect(0, 0, W, H);
    const Lx = 40, R = W - 14, rx = (x: number) => Lx + (R - Lx) * x / XMAX, roadY = H * 0.24;
    // дорога и шкала
    g.fillStyle = COL.LINE; g.fillRect(Lx, roadY + 16, R - Lx, 6);
    g.font = '11px "JetBrains Mono", monospace'; g.fillStyle = COL.MUT; g.textAlign = 'center';
    for (let x = 0; x <= XMAX; x += 10) { g.fillRect(rx(x) - 0.5, roadY + 22, 1, 6); g.fillText(String(x), rx(x), roadY + 40); }
    g.textAlign = 'left'; g.fillText(L.road, Lx, roadY - 38);
    // машина
    const x = pos(), cx = rx(Math.max(-2, Math.min(XMAX + 2, x))), dir = v() < 0 ? -1 : 1;
    g.save(); g.translate(cx, roadY); g.scale(dir, 1);
    g.fillStyle = COL.BLUE; g.beginPath(); g.roundRect(-22, -8, 44, 18, 5); g.fill();
    g.beginPath(); g.roundRect(-12, -20, 22, 14, 4); g.fill();
    g.fillStyle = '#fff'; g.fillRect(-8, -17, 7, 8); g.fillRect(1, -17, 6, 8);
    g.fillStyle = COL.INK; g.beginPath(); g.arc(-12, 11, 5, 0, 7); g.arc(12, 11, 5, 0, 7); g.fill();
    g.restore();
    // стрелка скорости
    if (v()) {
      const a = cx, b = cx + dir * (16 + Math.abs(v()) * 6), y = roadY - 30;
      g.strokeStyle = COL.OR; g.fillStyle = COL.OR; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke();
      g.beginPath(); g.moveTo(b, y); g.lineTo(b - dir * 8, y - 5); g.lineTo(b - dir * 8, y + 5); g.fill();
      g.font = '600 13px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('υ', (a + b) / 2, y - 8);
    }
    // график x(t)
    const top = H * 0.46, bot = H - 30, gy = (xx: number) => bot - (bot - top) * xx / XMAX, gx = (tt: number) => Lx + (R - Lx) * tt / TMAX;
    g.strokeStyle = COL.LINE; g.lineWidth = 1; g.fillStyle = COL.MUT; g.font = '11px "JetBrains Mono", monospace';
    for (let k = 0; k <= XMAX; k += 10) { g.beginPath(); g.moveTo(Lx, gy(k)); g.lineTo(R, gy(k)); g.stroke(); g.textAlign = 'right'; g.fillText(String(k), Lx - 6, gy(k) + 4); }
    g.textAlign = 'center'; for (let k = 0; k <= TMAX; k += 2) g.fillText(String(k), gx(k), bot + 16);
    g.strokeStyle = COL.INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(Lx, top - 6); g.lineTo(Lx, bot); g.lineTo(R, bot); g.stroke();
    g.fillStyle = COL.INK; g.textAlign = 'left'; g.fillText('x, ' + L.m, Lx + 6, top + 4);
    g.textAlign = 'right'; g.fillText('t, ' + L.s, R, bot - 6);
    g.save(); g.beginPath(); g.rect(Lx, top - 6, R - Lx, bot - top + 6); g.clip();
    g.strokeStyle = COL.BLUE; g.lineWidth = 3; g.beginPath();
    trail.forEach(([tt, xx], i) => i ? g.lineTo(gx(tt), gy(xx)) : g.moveTo(gx(tt), gy(xx))); g.stroke();
    g.fillStyle = COL.OR; g.beginPath(); g.arc(gx(t), gy(x), 5, 0, 7); g.fill();
    g.setLineDash([4, 4]); g.strokeStyle = COL.OR; g.lineWidth = 1;
    g.beginPath(); g.moveTo(gx(t), gy(x)); g.lineTo(Lx, gy(x)); g.stroke(); g.restore();
    const fmt = (n: number) => n.toFixed(1).replace('.', ',');
    fx.textContent = `x = ${x0()} ${v() < 0 ? '−' : '+'} ${String(Math.abs(v())).replace('.', ',')}·t = ${fmt(x)} ${L.m}   (t = ${fmt(t)} ${L.s})`;
  }
  const label = () => { go.textContent = run ? L.pause : L.go; };
  function reset() { t = 0; trail = [[0, pos()]]; run = false; label(); draw(); }
  function step(ts: number) {
    if (!run) return;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts; t += dt;
    if (t >= TMAX) { t = TMAX; run = false; label(); }
    trail.push([t, pos()]); draw();
    if (run) requestAnimationFrame(step);
  }
  go.onclick = () => {
    if (t >= TMAX) reset();
    run = !run; label();
    if (run) { last = performance.now(); requestAnimationFrame(step); }
  };
  rs.onclick = reset;
  const upd = () => { outs[0].textContent = `${vI.value.replace('.', ',')} ${L.ms}`; outs[1].textContent = `${xI.value} ${L.m}`; reset(); };
  vI.oninput = xI.oninput = upd;
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) { run = false; label(); } });
  new ResizeObserver(size).observe(c);
  onTheme(draw);
  upd();
}
