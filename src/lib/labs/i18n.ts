// Подписи анимаций на двух языках.
export const LT = {
  kk: {
    lab: 'Зертхана', go: 'Бастау', pause: 'Тоқтату', reset: 'Басынан',
    t1: 'Машина және x(t) графигі', speed: 'Жылдамдық υ', start: 'Бастапқы x₀', road: 'жол, м', m: 'м', ms: 'м/с', s: 'с',
    hint1: 'Жылдамдық пен бастапқы координатаны өзгертіп, «Бастау» басыңыз. Графиктің еңісі жылдамдыққа тең.',
    t2: 'Электромагниттік толқын (3D)', E: 'электр өрісі E', B: 'магнит өрісі B', side: 'Бүйірден', angle: 'Қиғаш',
    hint2: 'Толқынды бұру үшін саусақпен немесе тінтуірмен тартыңыз. E мен B бір-біріне және таралу бағытына перпендикуляр.',
    noGL: 'Бұл құрылғыда 3D көрсету мүмкін емес.',
  },
  ru: {
    lab: 'Лаборатория', go: 'Пуск', pause: 'Пауза', reset: 'Сначала',
    t1: 'Машина и график x(t)', speed: 'Скорость υ', start: 'Начало x₀', road: 'дорога, м', m: 'м', ms: 'м/с', s: 'с',
    hint1: 'Поменяйте скорость и начальную координату и нажмите «Пуск». Наклон графика равен скорости.',
    t2: 'Электромагнитная волна (3D)', E: 'электрическое поле E', B: 'магнитное поле B', side: 'Вид сбоку', angle: 'Наискосок',
    hint2: 'Потяните пальцем или мышью, чтобы повернуть волну. E и B перпендикулярны друг другу и направлению распространения.',
    noGL: 'На этом устройстве 3D показать нельзя.',
  },
} as const;
export type LabLang = keyof typeof LT;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Общая заготовка блока: заголовок, холст, место для кнопок.
export function shell(el: HTMLElement, lang: LabLang, title: string, hint: string) {
  el.innerHTML = `<div class="lab-k">${LT[lang].lab}</div><div class="lab-t">${title}</div><div class="lab-stage"></div><div class="lab-ctl"></div><div class="lab-btns"></div><p class="lab-hint">${hint}</p>`;
  const q = (s: string) => el.querySelector<HTMLElement>(s)!;
  return { stage: q('.lab-stage'), ctl: q('.lab-ctl'), btns: q('.lab-btns') };
}
export function button(parent: HTMLElement, text: string, ghost = false) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = ghost ? 'btn ghost' : 'btn'; b.textContent = text;
  parent.appendChild(b); return b;
}
