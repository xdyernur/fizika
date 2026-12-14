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

## ИИ-помощник

Окно чата на страницах теории (`src/components/AiChat.astro`) обращается к Cloudflare Worker из папки `worker/`.
Worker проверяет вход через Firebase, держит лимиты (вопросов в день на ученика и на весь сайт) и спрашивает бесплатный Workers AI,
подставляя теорию текущей темы. Адрес Worker задаётся в `src/lib/ai-config.ts`; пока он пустой, кнопка помощника скрыта.
Worker развёртывается через Cloudflare Workers Builds (папка `worker`, команда `npx wrangler deploy`). Тесты: `cd worker && npm test`.
