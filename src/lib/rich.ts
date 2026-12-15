import katex from 'katex';
// Строка → HTML (на этапе сборки): $$...$$ — формула отдельной строкой, $...$ — в тексте, **жирный**, пустая строка — новый абзац.
const tex = (s: string, d: boolean) => katex.renderToString(s, { throwOnError: false, displayMode: d });
export const inline = (s: string) => s.replace(/\$([^$]+)\$/g, (_, x) => tex(x, false)).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
export const rich = (s: string) => s.split(/\$\$([\s\S]+?)\$\$/).map((p, i) => (i % 2 ? tex(p, true) : p.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => `<p>${inline(x)}</p>`).join(''))).join('');
