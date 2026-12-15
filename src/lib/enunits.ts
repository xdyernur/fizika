// Английская версия: русские обозначения единиц и индексов в подписях анимаций → латиница (м/с → m/s, кДж → kJ).
// Заменяются только целые «слова» из кириллицы, поэтому формулы и числа не трогаются.
const MAP: Record<string, string> = {
  м: 'm', с: 's', км: 'km', ч: 'h', кг: 'kg', г: 'g', см: 'cm', мм: 'mm', мкм: 'µm', нм: 'nm', л: 'L', мин: 'min', мс: 'ms', мкс: 'µs',
  Н: 'N', Па: 'Pa', кПа: 'kPa', Дж: 'J', кДж: 'kJ', мДж: 'mJ', мкДж: 'µJ', нДж: 'nJ', пДж: 'pJ', МэВ: 'MeV', эВ: 'eV', Вт: 'W', кВт: 'kW',
  В: 'V', кВ: 'kV', А: 'A', мА: 'mA', Ом: 'Ω', Кл: 'C', мКл: 'mC', мкКл: 'µC', нКл: 'nC', пКл: 'pC', Ф: 'F', мФ: 'mF', мкФ: 'µF', нФ: 'nF', пФ: 'pF',
  Тл: 'T', су: 'w', мг: 'mg', т: 't', мл: 'mL', дм: 'dm', га: 'ha', МПа: 'MPa', бар: 'bar', атм: 'atm', МДж: 'MJ', кал: 'cal', МВт: 'MW', мТл: 'mT', Гц: 'Hz', рад: 'rad', Гн: 'H', мГн: 'mH', К: 'K', моль: 'mol', ед: 'u', усл: 'arb', теория: 'theory', за: 'in',
  // индексы: E кинетическая/потенциальная, F трения, ρ жидкости, V погружённой части, c льда/воды/пара, δ красного/фиолетового, W электрическая
  к: 'k', п: 'p', тр: 'fr', ж: 'liq', погр: 'sub', в: 'w', кр: 'red', фиол: 'viol', э: 'e', max: 'max',
};
const RE = /[А-Яа-яЁё]+/g;
export const enUnits = (s: string) => s.replace(RE, w => MAP[w] ?? w).replace(/(\d),(\d)/g, '$1.$2');
// Подписи на английской странице: меняем текст внутри блока анимации, когда код его обновляет.
export function watchUnits(root: HTMLElement) {
  const fix = (n: Node) => {
    if (n.nodeType === 3) { const v = n.nodeValue || ''; if (/[А-Яа-яЁё]/.test(v)) { const w = enUnits(v); if (w !== v) n.nodeValue = w; } }
    else n.childNodes.forEach(fix);
  };
  fix(root);
  new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); }))
    .observe(root, { subtree: true, childList: true, characterData: true });
}
// Флаг для холстов и чисел: на английской странице подписи на холсте тоже латиницей, дробная часть через точку.
export let EN = false;
export const markEn = () => { EN = true; };
