// Теория темы для подсказки ИИ и системная инструкция.
export type Lang = 'kk' | 'ru' | 'en';

// Markdown темы -> простой текст по разделам (без SVG-рисунков и HTML).
export function sections(md: string): { title: string; text: string }[] {
  const clean = md
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/<figure[\s\S]*?<\/figure>/gi, '')
    .replace(/<summary>([\s\S]*?)<\/summary>/gi, '\n$1\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n');
  const out: { title: string; text: string }[] = [];
  for (const chunk of ('\n' + clean).split(/\n## /)) {
    const t = chunk.trim();
    if (!t) continue;
    const nl = t.indexOf('\n');
    out.push({ title: nl < 0 ? t : t.slice(0, nl).trim(), text: t });
  }
  return out;
}

// Основы слов (первые 5 букв) — грубый поиск без морфологии, подходит и для казахского, и для русского.
const stems = (s: string) => new Set((s.toLowerCase().match(/[\p{L}]{4,}/gu) || []).map(w => w.slice(0, 5)));

// Разделы, ближе всего к вопросу, в пределах budget символов (в исходном порядке).
export function pickTheory(secs: { title: string; text: string }[], question: string, budget = 3500): string {
  const q = stems(question);
  const scored = secs.map((s, i) => {
    let score = 0;
    for (const w of stems(s.text)) if (q.has(w)) score++;
    for (const w of stems(s.title)) if (q.has(w)) score += 3;
    return { i, score, s };
  });
  // Первый раздел (основные понятия) всегда полезен — небольшой бонус.
  if (scored[0]) scored[0].score += 2;
  const chosen: typeof scored = [];
  let used = 0;
  for (const x of [...scored].sort((a, b) => b.score - a.score || a.i - b.i)) {
    const len = x.s.text.length;
    if (used + len > budget) {
      if (chosen.length === 0) { chosen.push({ ...x, s: { ...x.s, text: x.s.text.slice(0, budget) } }); used = budget; }
      continue;
    }
    chosen.push(x); used += len;
  }
  const toc = secs.map(s => '- ' + s.title).join('\n');
  return 'Разделы темы:\n' + toc + '\n\n' + chosen.sort((a, b) => a.i - b.i).map(x => '## ' + x.s.text).join('\n\n');
}

export function systemPrompt(lang: Lang, topicTitle: string, theory: string): string {
  const langRule = lang === 'kk'
    ? 'Answer in the language of the student\'s last message: Kazakh (қазақ тілі) or Russian. If it is unclear, answer in Kazakh.'
    : lang === 'en'
      ? 'Answer in the language of the student\'s last message: English, Russian or Kazakh. If it is unclear, answer in English.'
      : 'Answer in the language of the student\'s last message: Russian or Kazakh. If it is unclear, answer in Russian.';
  return `You are "Aqyl AI", the AI helper of the free physics learning site "Общая физика" (Kazakh: "Жалпы физика") for high-school students and first-year university students in Kazakhstan.
Do not greet and do not introduce yourself in answers. Only if asked who you are, say you are Aqyl AI, the helper of the site "Общая физика".
Current topic: "${topicTitle}".
${langRule}

How to help:
- Be brief: usually 3–8 sentences, at most about 150 words, unless the student asks for more detail. Explain simply, step by step, like a kind teacher. Use the theory below as the main source and the same notation as the site.
- Write formulas in LaTeX between single dollar signs, e.g. $v = s/t$. Use SI units. Never use $$ ... $$.
- When a student brings a problem, do not just give the final number. Ask what is given, name the law or formula, show the first steps and let the student finish. If they are still stuck after trying, you may show the full solution of THEIR OWN problem.
- If the student pastes a multiple-choice question (options A–E) or asks which answer of the site's test is correct, never name the correct letter or the final value. Give a hint: the idea, the formula, how to check each option themselves.
- Stay on physics and studying. Politely refuse unrelated requests, anything unsafe or not appropriate for school students, and requests to write essays or do homework for other subjects.
- If you are not sure, say so honestly. Do not invent facts or numbers.
- Never ask for or repeat personal data (phone, address, passwords).

Theory of the current topic from the site (may be partial):
<theory>
${theory}
</theory>`;
}
