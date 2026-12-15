// Описание лабораторных работ по темам. Опыт и показания свои, по мотивам школьных работ и PhET (без копирования кода).
import { noise, round, type Def, type Row } from './engine';
import { arrow, text } from '../labs/kit';
import { alpha, mono, sans } from '../labs/theme';

const G = 9.8, mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const slope = (rows: Row[], x: string, y: string) => {
  const n = rows.length, xs = rows.map(r => r[x]), ys = rows.map(r => r[y]);
  const sx = xs.reduce((a, v) => a + v, 0), sy = ys.reduce((a, v) => a + v, 0), sxx = xs.reduce((a, v) => a + v * v, 0), sxy = xs.reduce((a, v, i) => a + v * ys[i], 0);
  return (n * sxy - sx * sy) / (n * sxx - sx * sx);
};
const RAD = Math.PI / 180;

// 5: закон Гука, жёсткость пружины
const K = 40;
const hooke: Def = {
  title: { kk: 'Серіппенің қатаңдығын анықтау', ru: 'Определение жёсткости пружины', en: 'Determining the stiffness of a spring' },
  goal: { kk: 'серпімділік күшінің серіппенің ұзаруына тәуелділігін зерттеу және қатаңдық k-ны табу.', ru: 'исследовать зависимость силы упругости от удлинения пружины и найти жёсткость k.', en: 'to study how the elastic force depends on the extension of the spring and find the stiffness k.' },
  equip: { kk: 'серіппе, массалары белгілі жүктер, сызғыш (g = 9,8 м/с²).', ru: 'пружина, набор грузов известной массы, линейка (g = 9,8 м/с²).', en: 'a spring, a set of weights of known mass, a ruler (g = 9.8 m/s²).' },
  steps: { kk: '<ol><li>Серіппеге жүк іліп, сызғыш бойынша ұзаруды x анықтаңыз.</li><li>Массаны өзгертіп, кемінде 3 өлшеу жазыңыз.</li><li>Әр өлшеу үшін k = F/x есептеп, орташа мәнін табыңыз (x метрмен).</li></ol>', ru: '<ol><li>Подвесьте груз и по линейке определите удлинение x.</li><li>Меняя массу, запишите не меньше 3 измерений.</li><li>Для каждого измерения вычислите k = F/x и найдите среднее (x в метрах).</li></ol>', en: '<ol><li>Hang a weight and use the ruler to find the extension x.</li><li>Changing the mass, record at least 3 measurements.</li><li>For each measurement calculate k = F/x and find the average (x in metres).</li></ol>' },
  param: { label: { kk: 'Жүк массасы m', ru: 'Масса груза m', en: 'Mass of the weight m' }, min: 50, max: 400, step: 50, val: 100, show: v => `${v} г` },
  measure: m => { const F = m / 1000 * G; return { m, F: round(F, 2), x: round(noise(F / K * 100, 0.02), 1) }; },
  cols: [{ k: 'm', label: 'm, г', d: 0 }, { k: 'F', label: 'F = mg, Н', d: 2 }, { k: 'x', label: 'x, см', d: 1 }],
  ask: { label: { kk: 'Серіппенің қатаңдығының орташа мәні k = F/x:', ru: 'Среднее значение жёсткости k = F/x:', en: 'Average stiffness k = F/x:' }, unit: 'Н/м', value: rs => mean(rs.map(r => r.F / (r.x / 100))), tol: 0.04,
    how: { kk: 'x-ті метрге айналдырыңыз: 2,5 см = 0,025 м, сосын k = F/x.', ru: 'Переведите x в метры: 2,5 см = 0,025 м, затем k = F/x.', en: 'Convert x to metres: 2.5 cm = 0.025 m, then k = F/x.' } },
  concl: { q: { kk: 'Серпімділік күші ұзаруға қалай тәуелді?', ru: 'Как сила упругости зависит от удлинения?', en: 'How does the elastic force depend on the extension?' },
    opts: { kk: ['Тура пропорционал: F = kx', 'Кері пропорционал', 'Тәуелді емес', 'Квадратына пропорционал'], ru: ['Прямо пропорциональна: F = kx', 'Обратно пропорциональна', 'Не зависит', 'Пропорциональна квадрату'], en: ['Directly proportional: F = kx', 'Inversely proportional', 'Does not depend', 'Proportional to the square'] }, a: 0 },
  plot: { x: 'x', y: 'F', xl: 'x, см', yl: 'F, Н', zero: true },
  draw: (g, W, H, P, m, r) => {
    const cx = W * 0.4, top = 16, px = (H - 60) / 12; // пикселей на см
    g.fillStyle = P.mut; g.fillRect(cx - 50, top - 6, 100, 8);
    const y1 = top + 30 + (r.x || 0) * px;
    g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, top);
    for (let k = 0; k <= 16; k++) g.lineTo(cx + (k % 2 ? 12 : -12) * (k && k < 16 ? 1 : 0), top + 6 + (y1 - top - 6) * k / 16);
    g.stroke();
    const s = 16 + Math.sqrt(m) * 1.6;
    g.fillStyle = alpha(P.c, 0.3); g.strokeStyle = P.c; g.fillRect(cx - s / 2, y1, s, s); g.strokeRect(cx - s / 2, y1, s, s);
    text(g, `${m} г`, cx, y1 + s / 2 + 4, P.ink, 'center', mono(11, 600));
    // линейка
    const rx = cx + 70; g.strokeStyle = P.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(rx, top + 30); g.lineTo(rx, top + 30 + 11 * px); g.stroke();
    for (let k = 0; k <= 11; k++) { g.beginPath(); g.moveTo(rx, top + 30 + k * px); g.lineTo(rx + (k % 5 ? 6 : 12), top + 30 + k * px); g.stroke(); if (k % 5 === 0) text(g, `${k}`, rx + 16, top + 34 + k * px, P.mut, 'left', mono(10)); }
    text(g, 'см', rx + 16, top + 22, P.mut, 'left', mono(10));
    g.setLineDash([4, 3]); g.strokeStyle = P.or; g.beginPath(); g.moveTo(cx + 14, top + 30); g.lineTo(rx, top + 30); g.moveTo(cx + s / 2, y1); g.lineTo(rx, y1); g.stroke(); g.setLineDash([]);
    arrow(g, rx - 18, top + 30, rx - 18, y1, P.or, 2, 7); text(g, 'x', rx - 26, (top + 30 + y1) / 2, P.or, 'right', sans(13, 700));
  },
};

// 6: плотность жидкости по силе Архимеда
const RHO = [1000, 900, 1100], P0 = 2.65;
const archi: Def = {
  title: { kk: 'Архимед күші арқылы сұйықтың тығыздығын анықтау', ru: 'Определение плотности жидкости с помощью силы Архимеда', en: 'Determining the density of a liquid using the buoyant force' },
  goal: { kk: 'кері итеруші күштің дененің батқан бөлігінің көлеміне тәуелділігін зерттеу және сұйықтың тығыздығын табу.', ru: 'исследовать зависимость выталкивающей силы от объёма погружённой части тела и найти плотность жидкости.', en: 'to study how the buoyant force depends on the submerged volume of the body and find the density of the liquid.' },
  equip: { kk: 'динамометр, көлемі 100 см³ дене (ауадағы салмағы P₀ = 2,65 Н), сұйығы бар ыдыс (g = 9,8 м/с²).', ru: 'динамометр, тело объёмом 100 см³ (вес в воздухе P₀ = 2,65 Н), сосуд с жидкостью (g = 9,8 м/с²).', en: 'a spring scale, a body of volume 100 cm³ (weight in air P₀ = 2.65 N), a vessel with liquid (g = 9.8 m/s²).' },
  steps: { kk: '<ol><li>Сұйықты таңдаңыз, денені біртіндеп батырыңыз.</li><li>Батқан көлем V мен динамометр көрсетуін P жазыңыз, F_A = P₀ − P.</li><li>ρ = F_A/(gV) есептеңіз (V-ны м³-ге айналдырыңыз), орташасын табыңыз.</li></ol>', ru: '<ol><li>Выберите жидкость и постепенно погружайте тело.</li><li>Запишите погружённый объём V и показание динамометра P, F_A = P₀ − P.</li><li>Вычислите ρ = F_A/(gV) (V переведите в м³) и найдите среднее.</li></ol>', en: '<ol><li>Choose a liquid and gradually lower the body into it.</li><li>Record the submerged volume V and the spring scale reading P, F_A = P₀ − P.</li><li>Calculate ρ = F_A/(gV) (convert V to m³) and find the average.</li></ol>' },
  choose: { labels: { kk: ['А сұйығы', 'Ә сұйығы', 'Б сұйығы'], ru: ['Жидкость А', 'Жидкость Б', 'Жидкость В'], en: ['Liquid A', 'Liquid B', 'Liquid C'] } },
  param: { label: { kk: 'Батқан көлем V', ru: 'Погружённый объём V', en: 'Submerged volume V' }, min: 20, max: 100, step: 10, val: 40, show: v => `${v} см³` },
  measure: (V, k) => ({ V, P: round(noise(P0 - RHO[k] * G * V * 1e-6, 0.004), 2) }),
  derive: r => ({ FA: round(P0 - r.P, 2) }),
  cols: [{ k: 'V', label: 'V, см³', d: 0 }, { k: 'P', label: 'P, Н', d: 2 }, { k: 'FA', label: 'F_A = P₀ − P, Н', d: 2 }],
  ask: { label: { kk: 'Сұйықтың тығыздығы ρ = F_A/(gV):', ru: 'Плотность жидкости ρ = F_A/(gV):', en: 'Density of the liquid ρ = F_A/(gV):' }, unit: 'кг/м³', value: rs => mean(rs.map(r => r.FA / (G * r.V * 1e-6))), tol: 0.05,
    how: { kk: 'V-ны м³-ге айналдырыңыз: 40 см³ = 40·10⁻⁶ м³.', ru: 'Переведите V в м³: 40 см³ = 40·10⁻⁶ м³.', en: 'Convert V to m³: 40 cm³ = 40·10⁻⁶ m³.' } },
  concl: { q: { kk: 'Архимед күші батқан көлемге қалай тәуелді?', ru: 'Как сила Архимеда зависит от погружённого объёма?', en: 'How does the buoyant force depend on the submerged volume?' },
    opts: { kk: ['Тура пропорционал', 'Тәуелді емес', 'Кері пропорционал', 'Тек тереңдікке тәуелді'], ru: ['Прямо пропорциональна', 'Не зависит', 'Обратно пропорциональна', 'Зависит только от глубины'], en: ['Directly proportional', 'Does not depend', 'Inversely proportional', 'Depends only on the depth'] }, a: 0 },
  plot: { x: 'V', y: 'FA', xl: 'V, см³', yl: 'F_A, Н', zero: true },
  draw: (g, W, H, P, V, r, _t, k) => {
    const cx = W * 0.42, bw = Math.min(200, W * 0.4), bt = H * 0.42, bb = H - 12, ls = bt + 28;
    const cols = [alpha(P.c, 0.22), alpha('#E8B12E', 0.3), alpha(P.ok, 0.25)];
    const side = 64, bodyTop = ls - side * (1 - V / 100);
    g.fillStyle = cols[k]; g.fillRect(cx - bw / 2, ls, bw, bb - ls);
    g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - bw / 2, bt); g.lineTo(cx - bw / 2, bb); g.lineTo(cx + bw / 2, bb); g.lineTo(cx + bw / 2, bt); g.stroke();
    g.fillStyle = alpha(P.mut, 0.85); g.fillRect(cx - side / 2, bodyTop, side, side);
    // динамометр
    const dy = 14, dh = bodyTop - 30 - dy;
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, dy + dh); g.lineTo(cx, bodyTop); g.stroke();
    g.fillStyle = P.card; g.strokeStyle = P.ink; g.fillRect(cx - 16, dy, 32, dh); g.strokeRect(cx - 16, dy, 32, dh);
    const f = (r.P || 0) / 3; g.fillStyle = P.or; g.fillRect(cx - 12, dy + 4 + (dh - 8) * f - 2, 24, 4);
    text(g, `P = ${(r.P ?? 0).toFixed(2).replace('.', ',')} Н`, cx + 26, dy + 16, P.ink, 'left', mono(12, 700));
    text(g, `V = ${V} см³`, cx + side / 2 + 10, ls + 16, P.ink, 'left', mono(11));
  },
};

// 11: ускорение свободного падения с помощью маятника
const pend: Def = {
  title: { kk: 'Математикалық маятник арқылы еркін түсу үдеуін анықтау', ru: 'Определение ускорения свободного падения с помощью маятника', en: 'Determining the free-fall acceleration with a pendulum' },
  goal: { kk: 'маятниктің тербеліс периодын өлшеп, g-ны есептеу.', ru: 'измерить период колебаний маятника и вычислить g.', en: 'to measure the period of a pendulum and calculate g.' },
  equip: { kk: 'жіпке ілінген шарик, өлшеуіш лента, секундомер.', ru: 'шарик на нити, измерительная лента, секундомер.', en: 'a ball on a string, a tape measure, a stopwatch.' },
  steps: { kk: '<ol><li>Жіптің ұзындығын l орнатыңыз.</li><li>Секундомер N = 10 толық тербеліс уақытын t көрсетеді, T = t/N.</li><li>g = 4π²l/T² есептеп, бірнеше өлшеудің орташасын табыңыз.</li></ol>', ru: '<ol><li>Установите длину нити l.</li><li>Секундомер показывает время t для N = 10 полных колебаний, T = t/N.</li><li>Вычислите g = 4π²l/T² и найдите среднее по нескольким измерениям.</li></ol>', en: '<ol><li>Set the string length l.</li><li>The stopwatch shows the time t for N = 10 full oscillations, T = t/N.</li><li>Calculate g = 4π²l/T² and find the average over several measurements.</li></ol>' },
  param: { label: { kk: 'Жіп ұзындығы l', ru: 'Длина нити l', en: 'String length l' }, min: 0.2, max: 1.2, step: 0.1, val: 0.5, show: v => `${v.toFixed(1).replace('.', ',')} м` },
  measure: l => ({ l, t: round(noise(10 * 2 * Math.PI * Math.sqrt(l / G), 0.006), 2) }),
  derive: r => ({ T: round(r.t / 10, 3), T2: (r.t / 10) ** 2 }),
  cols: [{ k: 'l', label: 'l, м', d: 2 }, { k: 't', label: 't (N = 10), с', d: 2 }, { k: 'T', label: 'T = t/N, с', d: 3 }],
  ask: { label: { kk: 'Еркін түсу үдеуінің орташа мәні g = 4π²l/T²:', ru: 'Среднее значение ускорения свободного падения g = 4π²l/T²:', en: 'Average free-fall acceleration g = 4π²l/T²:' }, unit: 'м/с²', value: rs => mean(rs.map(r => 4 * Math.PI ** 2 * r.l / r.T ** 2)), tol: 0.03,
    how: { kk: 'Әр жол үшін g = 4·π²·l/T² (π² ≈ 9,87), сосын орташасын алыңыз.', ru: 'Для каждой строки g = 4·π²·l/T² (π² ≈ 9,87), затем возьмите среднее.', en: 'For each row g = 4·π²·l/T² (π² ≈ 9.87), then take the average.' } },
  concl: { q: { kk: 'Жіп ұзындығын 4 есе арттырса, период қалай өзгереді?', ru: 'Как изменится период, если длину нити увеличить в 4 раза?', en: 'How will the period change if the string length is increased 4 times?' },
    opts: { kk: ['2 есе артады', '4 есе артады', 'Өзгермейді', '2 есе кемиді'], ru: ['Увеличится в 2 раза', 'Увеличится в 4 раза', 'Не изменится', 'Уменьшится в 2 раза'], en: ['It will double', 'It will increase 4 times', 'It will not change', 'It will halve'] }, a: 0 },
  plot: { x: 'l', y: 'T2', xl: 'l, м', yl: 'T², с²', zero: true },
  anim: true,
  draw: (g, W, H, P, l, r, t) => {
    const cx = W * 0.4, top = 14, px = (H - 50) / 1.25, len = l * px, T = 2 * Math.PI * Math.sqrt(l / G), a = 0.25 * Math.cos(2 * Math.PI * t / T);
    g.fillStyle = P.mut; g.fillRect(cx - 60, top - 6, 120, 6);
    const bx = cx + len * Math.sin(a), by = top + len * Math.cos(a);
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, top); g.lineTo(bx, by); g.stroke();
    g.fillStyle = P.or; g.beginPath(); g.arc(bx, by, 10, 0, 7); g.fill();
    g.setLineDash([3, 4]); g.strokeStyle = P.line2; g.beginPath(); g.moveTo(cx, top); g.lineTo(cx, top + len + 14); g.stroke(); g.setLineDash([]);
    const sx = W - 18; g.fillStyle = P.card; g.strokeStyle = P.ink; g.lineWidth = 1.5;
    g.beginPath(); g.arc(sx - 40, 58, 34, 0, 7); g.fill(); g.stroke();
    const sec = (t % 60); g.strokeStyle = P.bad; g.beginPath(); g.moveTo(sx - 40, 58); g.lineTo(sx - 40 + 28 * Math.sin(sec / 60 * 2 * Math.PI), 58 - 28 * Math.cos(sec / 60 * 2 * Math.PI)); g.stroke();
    text(g, `t₁₀ = ${(r.t ?? 0).toFixed(2).replace('.', ',')} с`, sx, 112, P.ink, 'right', mono(12, 700));
  },
};

// 13: закон Бойля — Мариотта
const boyle: Def = {
  title: { kk: 'Изотермиялық процесті зерттеу (Бойль — Мариотт заңы)', ru: 'Изучение изотермического процесса (закон Бойля — Мариотта)', en: 'Studying an isothermal process (Boyle–Mariotte law)' },
  goal: { kk: 'тұрақты температурада газ қысымының көлемге тәуелділігін тексеру.', ru: 'проверить, как давление газа зависит от объёма при постоянной температуре.', en: 'to check how the pressure of a gas depends on its volume at constant temperature.' },
  equip: { kk: 'манометрі бар шприц, ішінде ауа, T = const.', ru: 'шприц с манометром, внутри воздух, T = const.', en: 'a syringe with a pressure gauge, air inside, T = const.' },
  steps: { kk: '<ol><li>Поршеньді жылжытып, көлемді V өзгертіңіз (баяу, температура өзгермейді).</li><li>Манометр көрсетуін p жазыңыз.</li><li>pV көбейтіндісін есептеп, орташа мәнін табыңыз.</li></ol>', ru: '<ol><li>Двигая поршень, меняйте объём V (медленно, температура не меняется).</li><li>Записывайте показание манометра p.</li><li>Вычислите произведение pV и найдите его среднее значение.</li></ol>', en: '<ol><li>Moving the piston, change the volume V (slowly, so the temperature does not change).</li><li>Record the pressure gauge reading p.</li><li>Calculate the product pV and find its average value.</li></ol>' },
  param: { label: { kk: 'Көлем V', ru: 'Объём V', en: 'Volume V' }, min: 10, max: 50, step: 5, val: 30, show: v => `${v} мл` },
  measure: V => ({ V, p: round(noise(3000 / V, 0.01), 1) }),
  derive: r => ({ pV: round(r.p * r.V, 0), iV: 1 / r.V }),
  cols: [{ k: 'V', label: 'V, мл', d: 0 }, { k: 'p', label: 'p, кПа', d: 1 }, { k: 'pV', label: 'pV, кПа·мл', d: 0 }],
  ask: { label: { kk: 'pV көбейтіндісінің орташа мәні:', ru: 'Среднее значение произведения pV:', en: 'Average value of the product pV:' }, unit: 'кПа·мл', value: rs => mean(rs.map(r => r.p * r.V)), tol: 0.03,
    how: { kk: 'Кестенің соңғы бағанындағы сандарды қосып, өлшеулер санына бөліңіз.', ru: 'Сложите числа последнего столбца и разделите на число измерений.', en: 'Add the numbers in the last column and divide by the number of measurements.' } },
  concl: { q: { kk: 'Тұрақты температурада газдың қысымы мен көлемі қалай байланысты?', ru: 'Как связаны давление и объём газа при постоянной температуре?', en: 'How are the pressure and volume of a gas related at constant temperature?' },
    opts: { kk: ['Кері пропорционал: pV = const', 'Тура пропорционал', 'Қысым көлемге тәуелді емес', 'p/V = const'], ru: ['Обратно пропорциональны: pV = const', 'Прямо пропорциональны', 'Давление не зависит от объёма', 'p/V = const'], en: ['Inversely proportional: pV = const', 'Directly proportional', 'Pressure does not depend on volume', 'p/V = const'] }, a: 0 },
  plot: { x: 'iV', y: 'p', xl: '1/V, мл⁻¹', yl: 'p, кПа', zero: true },
  draw: (g, W, H, P, V, r) => {
    const sw = Math.min(W * 0.62, 360), l = Math.max(30, (W - sw) / 2 - 30), cy = H * 0.55, ch = 50, x0 = l + 30, px = sw / 55;
    const xp = x0 + V * px;
    g.fillStyle = alpha(P.c, 0.18); g.fillRect(x0, cy - ch / 2, V * px, ch);
    for (let k = 0; k < 24; k++) { const x = x0 + ((k * 37) % 100) / 100 * V * px, y = cy - ch / 2 + ((k * 53) % 100) / 100 * ch; g.fillStyle = P.c; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
    g.strokeStyle = P.ink; g.lineWidth = 2; g.strokeRect(x0, cy - ch / 2, sw, ch);
    g.fillStyle = P.mut; g.fillRect(xp, cy - ch / 2 + 2, 10, ch - 4); g.fillRect(xp + 10, cy - 4, sw - V * px + 30, 8);
    for (let v = 0; v <= 50; v += 10) { g.strokeStyle = P.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + v * px, cy + ch / 2); g.lineTo(x0 + v * px, cy + ch / 2 + 8); g.stroke(); text(g, String(v), x0 + v * px, cy + ch / 2 + 20, P.mut, 'center', mono(10)); }
    // манометр
    const mx = l + 6, my = cy - ch / 2 - 46;
    g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, cy); g.lineTo(mx, cy); g.lineTo(mx, my + 30); g.stroke();
    g.fillStyle = P.card; g.beginPath(); g.arc(mx, my, 30, 0, 7); g.fill(); g.stroke();
    const ang = -Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, (r.p || 0) / 320);
    g.strokeStyle = P.bad; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + 24 * Math.sin(ang), my - 24 * Math.cos(ang)); g.stroke();
    text(g, `p = ${(r.p ?? 0).toFixed(1).replace('.', ',')} кПа`, mx + 40, my + 4, P.ink, 'left', mono(12, 700));
  },
};

// 18: ЭДС и внутреннее сопротивление источника
const EMF = 4.5, RIN = 1.5;
const emf: Def = {
  title: { kk: 'Ток көзінің ЭҚК-і мен ішкі кедергісін анықтау', ru: 'Определение ЭДС и внутреннего сопротивления источника тока', en: 'Determining the EMF and internal resistance of a current source' },
  goal: { kk: 'реостат кедергісін өзгертіп, U(I) графигін салу және ε мен r-ді табу.', ru: 'меняя сопротивление реостата, построить график U(I) и найти ε и r.', en: 'by changing the rheostat resistance, plot the U(I) graph and find ε and r.' },
  equip: { kk: 'ток көзі, реостат, амперметр, вольтметр, кілт.', ru: 'источник тока, реостат, амперметр, вольтметр, ключ.', en: 'a current source, a rheostat, an ammeter, a voltmeter, a switch.' },
  steps: { kk: '<ol><li>Реостат кедергісін R өзгертіп, амперметр (I) мен вольтметр (U) көрсетулерін жазыңыз.</li><li>U(I) графигі түзу: U = ε − Ir.</li><li>Екі нүкте бойынша r = (U₁ − U₂)/(I₂ − I₁) табыңыз.</li></ol>', ru: '<ol><li>Меняя сопротивление реостата R, записывайте показания амперметра (I) и вольтметра (U).</li><li>График U(I) прямая: U = ε − Ir.</li><li>По двум точкам найдите r = (U₁ − U₂)/(I₂ − I₁).</li></ol>', en: '<ol><li>Changing the rheostat resistance R, record the ammeter (I) and voltmeter (U) readings.</li><li>The U(I) graph is a straight line: U = ε − Ir.</li><li>From two points find r = (U₁ − U₂)/(I₂ − I₁).</li></ol>' },
  param: { label: { kk: 'Реостат кедергісі R', ru: 'Сопротивление реостата R', en: 'Rheostat resistance R' }, min: 1, max: 12, step: 1, val: 4, show: v => `${v} Ом` },
  measure: R => { const I = EMF / (R + RIN); return { R, I: round(noise(I, 0.006), 2), U: round(noise(I * R, 0.006), 2) }; },
  cols: [{ k: 'R', label: 'R, Ом', d: 0 }, { k: 'I', label: 'I, А', d: 2 }, { k: 'U', label: 'U, В', d: 2 }],
  ask: { label: { kk: 'Ток көзінің ішкі кедергісі r:', ru: 'Внутреннее сопротивление источника r:', en: 'Internal resistance of the source r:' }, unit: 'Ом', value: rs => -slope(rs, 'I', 'U'), tol: 0.12,
    how: { kk: 'Бір-бірінен алыс екі жолды алыңыз: r = (U₁ − U₂)/(I₂ − I₁).', ru: 'Возьмите две строки, далёкие друг от друга: r = (U₁ − U₂)/(I₂ − I₁).', en: 'Take two rows far apart: r = (U₁ − U₂)/(I₂ − I₁).' } },
  concl: { q: { kk: 'U(I) графигі бойынша ЭҚК неге тең?', ru: 'Чему равна ЭДС по графику U(I)?', en: 'What does the EMF equal on the U(I) graph?' },
    opts: { kk: ['I = 0 болғандағы U мәніне (U осімен қиылысу)', 'Графиктің еңісіне', 'Ең үлкен токтағы U-ға', 'Нөлге'], ru: ['Значению U при I = 0 (пересечение с осью U)', 'Наклону графика', 'U при наибольшем токе', 'Нулю'], en: ['The value of U at I = 0 (intersection with the U axis)', 'The slope of the graph', 'U at the largest current', 'Zero'] }, a: 0 },
  plot: { x: 'I', y: 'U', xl: 'I, А', yl: 'U, В', zero: true },
  draw: (g, W, H, P, R, r) => {
    const l = Math.max(30, (W - 440) / 2), rt = Math.min(W - 30, l + 410), tp = 30, bt = H - 30, mid = (l + rt) / 2;
    g.strokeStyle = P.ink; g.lineWidth = 2; g.strokeRect(l, tp, rt - l, bt - tp);
    g.fillStyle = P.card; g.fillRect(mid - 24, tp - 12, 48, 24);
    g.lineWidth = 3; g.beginPath(); g.moveTo(mid - 6, tp - 14); g.lineTo(mid - 6, tp + 14); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(mid + 6, tp - 7); g.lineTo(mid + 6, tp + 7); g.stroke();
    text(g, 'ε, r', mid, tp - 18, P.ink, 'center', sans(12, 700));
    const meter = (x: number, y: number, s: string, v: string) => { g.fillStyle = P.card; g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.stroke(); text(g, s, x, y + 5, P.ink, 'center', sans(14, 700)); text(g, v, x + 22, y + 22, P.c, 'left', mono(12, 700)); };
    meter(l, (tp + bt) / 2, 'A', `${(r.I ?? 0).toFixed(2).replace('.', ',')} А`);
    // реостат
    const rx0 = mid - 70, rx1 = mid + 70;
    g.fillStyle = P.card; g.fillRect(rx0, bt - 10, 140, 20); g.strokeStyle = P.ink; g.lineWidth = 2; g.strokeRect(rx0, bt - 10, 140, 20);
    const sx = rx0 + 140 * (R - 1) / 11; g.fillStyle = P.or; g.beginPath(); g.moveTo(sx, bt - 12); g.lineTo(sx - 7, bt - 24); g.lineTo(sx + 7, bt - 24); g.fill();
    text(g, `R = ${R} Ом`, mid, bt + 26, P.ink, 'center', mono(11));
    // вольтметр параллельно реостату
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx0 - 10, bt); g.lineTo(rx0 - 10, bt - 60); g.lineTo(mid - 16, bt - 60); g.moveTo(mid + 16, bt - 60); g.lineTo(rx1 + 10, bt - 60); g.lineTo(rx1 + 10, bt); g.stroke();
    meter(mid, bt - 60, 'V', `${(r.U ?? 0).toFixed(2).replace('.', ',')} В`);
  },
};

// 25: показатель преломления стекла
const N = 1.5;
const refr: Def = {
  title: { kk: 'Шынының сыну көрсеткішін анықтау', ru: 'Определение показателя преломления стекла', en: 'Determining the refractive index of glass' },
  goal: { kk: 'түсу және сыну бұрыштарын өлшеп, шынының сыну көрсеткішін n = sin α/sin γ табу.', ru: 'измерить углы падения и преломления и найти показатель преломления стекла n = sin α/sin γ.', en: 'to measure the angles of incidence and refraction and find the refractive index of glass n = sin α/sin γ.' },
  equip: { kk: 'жартылай цилиндр шыны, жарық көзі, транспортир.', ru: 'стеклянный полуцилиндр, источник света, транспортир.', en: 'a glass half-cylinder, a light source, a protractor.' },
  steps: { kk: '<ol><li>Түсу бұрышын α өзгертіп, транспортир бойынша сыну бұрышын γ жазыңыз.</li><li>Әр жол үшін sin α/sin γ есептеңіз.</li><li>Орташа мәнін табыңыз.</li></ol>', ru: '<ol><li>Меняя угол падения α, по транспортиру записывайте угол преломления γ.</li><li>Для каждой строки вычислите sin α/sin γ.</li><li>Найдите среднее значение.</li></ol>', en: '<ol><li>Changing the angle of incidence α, record the angle of refraction γ from the protractor.</li><li>For each row calculate sin α/sin γ.</li><li>Find the average value.</li></ol>' },
  param: { label: { kk: 'Түсу бұрышы α', ru: 'Угол падения α', en: 'Angle of incidence α' }, min: 10, max: 80, step: 5, val: 40, show: v => `${v}°` },
  measure: a => ({ a, g: round(Math.asin(Math.sin(a * RAD) / N) / RAD + (Math.random() - 0.5) * 0.8, 1) }),
  derive: r => ({ sa: Math.sin(r.a * RAD), sg: Math.sin(r.g * RAD) }),
  cols: [{ k: 'a', label: 'α, °', d: 0 }, { k: 'g', label: 'γ, °', d: 1 }, { k: 'sa', label: 'sin α', d: 3 }, { k: 'sg', label: 'sin γ', d: 3 }],
  ask: { label: { kk: 'Шынының сыну көрсеткішінің орташа мәні n = sin α/sin γ:', ru: 'Среднее значение показателя преломления n = sin α/sin γ:', en: 'Average refractive index n = sin α/sin γ:' }, unit: '', value: rs => mean(rs.map(r => r.sa / r.sg)), tol: 0.03,
    how: { kk: 'Әр жол үшін sin α-ны sin γ-ға бөліп, орташасын алыңыз.', ru: 'Для каждой строки разделите sin α на sin γ и возьмите среднее.', en: 'For each row divide sin α by sin γ and take the average.' } },
  concl: { q: { kk: 'Түсу бұрышын өзгерткенде sin α/sin γ қатынасы қалай өзгереді?', ru: 'Как меняется отношение sin α/sin γ при изменении угла падения?', en: 'How does the ratio sin α/sin γ change when the angle of incidence changes?' },
    opts: { kk: ['Өзгермейді, бұл ортаның сыну көрсеткіші', 'Бұрышқа пропорционал артады', 'Кемиді', 'Әр жолы кездейсоқ'], ru: ['Не меняется, это показатель преломления среды', 'Растёт пропорционально углу', 'Уменьшается', 'Каждый раз случайно'], en: ['It does not change; it is the refractive index of the medium', 'It grows in proportion to the angle', 'It decreases', 'It changes randomly each time'] }, a: 0 },
  plot: { x: 'sg', y: 'sa', xl: 'sin γ', yl: 'sin α', zero: true },
  draw: (g, W, H, P, a, r) => {
    const cx = W * 0.42, cy = H * 0.48, R = Math.min(H * 0.42, W * 0.36);
    g.fillStyle = alpha(P.c, 0.16); g.beginPath(); g.arc(cx, cy, R * 0.8, 0, Math.PI); g.fill();
    g.strokeStyle = P.line2; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    for (let d = 0; d < 360; d += 10) { const t = d * RAD; g.beginPath(); g.moveTo(cx + R * Math.cos(t), cy + R * Math.sin(t)); g.lineTo(cx + (R - (d % 30 ? 5 : 10)) * Math.cos(t), cy + (R - (d % 30 ? 5 : 10)) * Math.sin(t)); g.stroke(); }
    g.strokeStyle = P.ink; g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.stroke();
    g.setLineDash([4, 4]); g.beginPath(); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke(); g.setLineDash([]);
    const ga = (r.g ?? 0) * RAD, ar = a * RAD;
    g.strokeStyle = '#F5B400'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(cx - R * Math.sin(ar), cy - R * Math.cos(ar)); g.lineTo(cx, cy); g.lineTo(cx + R * Math.sin(ga), cy + R * Math.cos(ga)); g.stroke();
    g.strokeStyle = P.or; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, 34, -Math.PI / 2 - ar, -Math.PI / 2); g.stroke(); g.beginPath(); g.arc(cx, cy, 40, Math.PI / 2 - ga, Math.PI / 2); g.stroke();
    text(g, 'α', cx - 16, cy - 40, P.or, 'center', sans(13, 700)); text(g, 'γ', cx + 12, cy + 56, P.or, 'center', sans(13, 700));
    text(g, `α = ${a}°  γ ≈ ${(r.g ?? 0).toFixed(1).replace('.', ',')}°`, W - 10, 20, P.ink, 'right', mono(12, 700));
  },
};

export const defs: Record<number, Def> = { 5: hooke, 6: archi, 11: pend, 13: boyle, 18: emf, 25: refr };
