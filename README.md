# Физика 11

Сайт по физике для 11 класса: 30 тем, теория и тесты на казахском и русском.
Адрес: https://xdyernur.github.io/fizika/

## Как устроено

- `src/content/theory/NN-kk.md`, `NN-ru.md` — теория темы (Markdown + формулы KaTeX `$...$`).
- `src/data/tests/NN-kk.json`, `NN-ru.json` — тест темы: вопросы, варианты, правильный ответ, рисунок.
- `src/data/figs/*.svg` — рисунки к вопросам.
- `src/lib/topics.ts` — список тем и тексты интерфейса; `ready: true` открывает тему на сайте.

## Запуск

```
npm install
npm run dev     # локально
npm run build   # сборка в dist/
```

Публикация: при пуше в `main` GitHub Actions собирает сайт и выкладывает на GitHub Pages.
