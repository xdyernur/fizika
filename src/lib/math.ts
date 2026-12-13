import katex from 'katex';
// Заменяет $...$ на формулы KaTeX (на этапе сборки).
export function md(s: string): string {
  return s.replace(/\$([^$]+)\$/g, (_, tex) => katex.renderToString(tex, { throwOnError: false }));
}
