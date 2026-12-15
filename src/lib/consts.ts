// Физические постоянные и единицы для панели калькулятора. Значения округлены так, как их берут в школьных задачах.
import { enUnits } from './enunits';
export type Lang = 'kk' | 'ru' | 'en';
type T2 = { kk: string; ru: string; en: string };
const tt = (kk: string, ru = kk, en = enUnits(ru)): T2 => ({ kk, ru, en });

// [символ (HTML: <sub>), название, значение, единица, примечание]
export type Const = { s: string; n: T2; v: number; u: string; note?: T2 };
const c = (s: string, n: T2, v: number, u: string, note?: T2): Const => ({ s, n, v, u, note });
export const CONSTS: { g: T2; items: Const[] }[] = [
  { g: tt('Механика', 'Механика', 'Mechanics'), items: [
    c('g', tt('Еркін түсу үдеуі', 'Ускорение свободного падения', 'Free-fall acceleration'), 9.81, 'м/с²', tt('есептерде көбіне 10', 'в задачах часто 10', 'often 10 in problems')),
    c('G', tt('Гравитациялық тұрақты', 'Гравитационная постоянная', 'Gravitational constant'), 6.67e-11, 'Н·м²/кг²'),
    c('M<sub>⊕</sub>', tt('Жердің массасы', 'Масса Земли', 'Mass of the Earth'), 5.97e24, 'кг'),
    c('R<sub>⊕</sub>', tt('Жердің радиусы', 'Радиус Земли', 'Radius of the Earth'), 6.37e6, 'м'),
    c('M<sub>☉</sub>', tt('Күннің массасы', 'Масса Солнца', 'Mass of the Sun'), 1.99e30, 'кг'),
    c('v', tt('Ауадағы дыбыс жылдамдығы', 'Скорость звука в воздухе', 'Speed of sound in air'), 340, 'м/с'),
  ] },
  { g: tt('Молекулалық физика', 'Молекулярная физика', 'Molecular physics'), items: [
    c('N<sub>A</sub>', tt('Авогадро тұрақтысы', 'Постоянная Авогадро', 'Avogadro constant'), 6.02e23, 'моль⁻¹'),
    c('k', tt('Больцман тұрақтысы', 'Постоянная Больцмана', 'Boltzmann constant'), 1.38e-23, 'Дж/К'),
    c('R', tt('Әмбебап газ тұрақтысы', 'Универсальная газовая постоянная', 'Universal gas constant'), 8.31, 'Дж/(моль·К)'),
    c('p<sub>0</sub>', tt('Қалыпты атмосфералық қысым', 'Нормальное атмосферное давление', 'Standard atmospheric pressure'), 1.013e5, 'Па'),
    c('T<sub>0</sub>', tt('0 °C температурасы', 'Температура 0 °C', 'Temperature of 0 °C'), 273, 'К', tt('дәлірек 273,15', 'точнее 273,15', 'more precisely 273.15')),
    c('V<sub>m</sub>', tt('Газдың молярлық көлемі (қ.ж.)', 'Молярный объём газа (н.у.)', 'Molar volume of a gas (STP)'), 22.4e-3, 'м³/моль'),
    c('σ', tt('Стефан–Больцман тұрақтысы', 'Постоянная Стефана–Больцмана', 'Stefan–Boltzmann constant'), 5.67e-8, 'Вт/(м²·К⁴)'),
  ] },
  { g: tt('Электр және магнетизм', 'Электричество и магнетизм', 'Electricity and magnetism'), items: [
    c('e', tt('Элементар заряд', 'Элементарный заряд', 'Elementary charge'), 1.6e-19, 'Кл'),
    c('k', tt('Кулон заңындағы коэффициент', 'Коэффициент в законе Кулона', 'Coefficient in Coulomb’s law'), 9e9, 'Н·м²/Кл²', tt('k = 1/(4πε₀)')),
    c('ε<sub>0</sub>', tt('Электр тұрақтысы', 'Электрическая постоянная', 'Electric constant'), 8.85e-12, 'Ф/м'),
    c('μ<sub>0</sub>', tt('Магнит тұрақтысы', 'Магнитная постоянная', 'Magnetic constant'), 1.26e-6, 'Гн/м', tt('μ₀ = 4π·10⁻⁷')),
    c('F', tt('Фарадей тұрақтысы', 'Постоянная Фарадея', 'Faraday constant'), 9.65e4, 'Кл/моль'),
  ] },
  { g: tt('Атом және кванттық физика', 'Атомная и квантовая физика', 'Atomic and quantum physics'), items: [
    c('c', tt('Вакуумдағы жарық жылдамдығы', 'Скорость света в вакууме', 'Speed of light in vacuum'), 3e8, 'м/с'),
    c('h', tt('Планк тұрақтысы', 'Постоянная Планка', 'Planck constant'), 6.63e-34, 'Дж·с'),
    c('m<sub>e</sub>', tt('Электрон массасы', 'Масса электрона', 'Electron mass'), 9.11e-31, 'кг'),
    c('m<sub>p</sub>', tt('Протон массасы', 'Масса протона', 'Proton mass'), 1.673e-27, 'кг'),
    c('m<sub>n</sub>', tt('Нейтрон массасы', 'Масса нейтрона', 'Neutron mass'), 1.675e-27, 'кг'),
    c('u', tt('Массаның атомдық бірлігі', 'Атомная единица массы', 'Atomic mass unit'), 1.66e-27, 'кг', tt('1 м.а.б. ↔ 931,5 МэВ', '1 а.е.м. ↔ 931,5 МэВ', '1 u ↔ 931.5 MeV')),
    c('1 эВ', tt('Электронвольт', 'Электронвольт', 'Electronvolt'), 1.6e-19, 'Дж'),
    c('R<sub>∞</sub>', tt('Ридберг тұрақтысы', 'Постоянная Ридберга', 'Rydberg constant'), 1.097e7, 'м⁻¹'),
    c('b', tt('Вин тұрақтысы', 'Постоянная Вина', 'Wien constant'), 2.9e-3, 'м·К'),
  ] },
  { g: tt('Су мен мұз', 'Вода и лёд', 'Water and ice'), items: [
    c('ρ', tt('Судың тығыздығы', 'Плотность воды', 'Density of water'), 1000, 'кг/м³'),
    c('c<sub>су</sub>', tt('Судың меншікті жылусыйымдылығы', 'Удельная теплоёмкость воды', 'Specific heat capacity of water'), 4200, 'Дж/(кг·К)'),
    c('λ', tt('Мұздың меншікті балқу жылуы', 'Удельная теплота плавления льда', 'Specific latent heat of fusion of ice'), 3.3e5, 'Дж/кг'),
    c('L', tt('Судың меншікті булану жылуы', 'Удельная теплота парообразования воды', 'Specific latent heat of vaporization of water'), 2.3e6, 'Дж/кг'),
  ] },
];

// Единицы: множитель к единице СИ (первая в списке). Температура пересчитывается отдельно.
export type Unit = { u: T2; f: number };
const u = (kk: string, f: number, ru = kk, en = enUnits(ru)): Unit => ({ u: tt(kk, ru, en), f });
export const UNITS: { id: string; n: T2; items: Unit[] }[] = [
  { id: 'len', n: tt('Ұзындық', 'Длина', 'Length'), items: [u('м', 1), u('км', 1e3), u('см', 1e-2), u('мм', 1e-3), u('мкм', 1e-6), u('нм', 1e-9), u('а.б. (астр. бірлік)', 1.496e11, 'а.е. (астр. единица)', 'AU (astronomical unit)'), u('жарық жылы', 9.461e15, 'световой год', 'light year')] },
  { id: 'mass', n: tt('Масса', 'Масса', 'Mass'), items: [u('кг', 1), u('г', 1e-3), u('мг', 1e-6), u('т', 1e3), u('м.а.б.', 1.6605e-27, 'а.е.м.', 'u')] },
  { id: 'time', n: tt('Уақыт', 'Время', 'Time'), items: [u('с', 1), u('мс', 1e-3), u('мкс', 1e-6), u('мин', 60), u('сағ', 3600, 'ч'), u('тәулік', 86400, 'сутки', 'day'), u('жыл', 3.156e7, 'год', 'year')] },
  { id: 'speed', n: tt('Жылдамдық', 'Скорость', 'Speed'), items: [u('м/с', 1), u('км/сағ', 1 / 3.6, 'км/ч'), u('км/с', 1e3), u('см/с', 1e-2)] },
  { id: 'area', n: tt('Аудан', 'Площадь', 'Area'), items: [u('м²', 1), u('см²', 1e-4), u('мм²', 1e-6), u('км²', 1e6), u('га', 1e4)] },
  { id: 'vol', n: tt('Көлем', 'Объём', 'Volume'), items: [u('м³', 1), u('л', 1e-3), u('мл', 1e-6), u('дм³', 1e-3), u('см³', 1e-6)] },
  { id: 'pres', n: tt('Қысым', 'Давление', 'Pressure'), items: [u('Па', 1), u('кПа', 1e3), u('МПа', 1e6), u('бар', 1e5), u('атм', 101325), u('мм сын. бағ.', 133.322, 'мм рт. ст.', 'mmHg')] },
  { id: 'en', n: tt('Энергия, жұмыс', 'Энергия, работа', 'Energy, work'), items: [u('Дж', 1), u('кДж', 1e3), u('МДж', 1e6), u('эВ', 1.602e-19), u('МэВ', 1.602e-13), u('кал', 4.1868), u('кВт·сағ', 3.6e6, 'кВт·ч')] },
  { id: 'pow', n: tt('Қуат', 'Мощность', 'Power'), items: [u('Вт', 1), u('кВт', 1e3), u('МВт', 1e6), u('а.к. (ат күші)', 735.5, 'л.с.', 'hp (metric)')] },
  { id: 'q', n: tt('Заряд', 'Заряд', 'Charge'), items: [u('Кл', 1), u('мКл', 1e-3), u('мкКл', 1e-6), u('нКл', 1e-9), u('А·сағ', 3600, 'А·ч'), u('e', 1.602e-19)] },
  { id: 'ang', n: tt('Бұрыш', 'Угол', 'Angle'), items: [u('рад', 1), u('градус', Math.PI / 180, 'градус', 'degree'), u('айналым', 2 * Math.PI, 'оборот', 'revolution')] },
  { id: 'temp', n: tt('Температура', 'Температура', 'Temperature'), items: [u('°C', 0), u('K', 0), u('°F', 0)] },
];

// Перевод: значение x из единицы a в единицу b внутри группы.
export function convert(id: string, x: number, a: number, b: number): number {
  const g = UNITS.find(g => g.id === id)!;
  if (id === 'temp') {
    const k = a === 0 ? x + 273.15 : a === 1 ? x : (x - 32) * 5 / 9 + 273.15;
    return b === 0 ? k - 273.15 : b === 1 ? k : (k - 273.15) * 9 / 5 + 32;
  }
  return x * g.items[a].f / g.items[b].f;
}

// Запись для таблицы: большие и маленькие числа — с множителем 10ⁿ.
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
export function sci(v: number, en = false): string {
  const c = (x: string) => (en ? x : x.replace('.', ','));
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) {
    const [m, e] = v.toExponential(3).split('e');
    return `${c(String(parseFloat(m)))}·10${String(parseInt(e, 10)).replace(/[-\d]/g, d => SUP[d])}`;
  }
  return c(String(v));
}
