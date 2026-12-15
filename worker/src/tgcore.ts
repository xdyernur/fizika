// Чистые функции и тексты бота (без Cloudflare API, проверяются тестами в Node).
export type L = 'kk' | 'ru' | 'en';
export const toL = (x: unknown): L => (x === 'ru' || x === 'en' ? x : 'kk');

// ---------- Время Алматы (UTC+5, без перехода на летнее время) ----------
const ALMATY = 5 * 3600_000;
export const almatyDay = (t = Date.now()) => new Date(t + ALMATY).toISOString().slice(0, 10);
export const almatyHour = (t = Date.now()) => new Date(t + ALMATY).getUTCHours();
export const almatyMin = (t = Date.now()) => { const d = new Date(t + ALMATY); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
export const almatyWeekday = (t = Date.now()) => (new Date(t + ALMATY).getUTCDay() + 6) % 7; // 0 = понедельник … 6 = воскресенье
export const DEF_MIN = 19 * 60, ALL_DAYS = 127;
// Время: минуты от полуночи, кратно 15. Дни: биты 0–127 (0 = напоминания выключены).
export const okTime = (min: unknown, days: unknown) =>
  Number.isInteger(min) && (min as number) >= 0 && (min as number) < 1440 && (min as number) % 15 === 0
  && Number.isInteger(days) && (days as number) >= 0 && (days as number) <= 127;

// ---------- Тексты бота ----------
export const T = {
  kk: {
    linked: '✅ Дайын! Енді «Жалпы физика» сайтынан хабарламалар осында келеді.\nЕскерту уақытын сайттағы «Баптаулар» бетінде өзгертуге болады. Өшіру: /stop',
    badCode: 'Сілтеме ескірген. Сайтта «Баптаулар» → «Telegram» бөлімінде «Қосу» батырмасын қайта басыңыз.',
    stopped: 'Хабарламалар өшірілді. Бот енді ештеңе жібермейді. Қайта қосу: сайттағы «Баптаулар» беті.',
    help: 'Бұл бот тек «Жалпы физика» сайтының еске салғыштарын жібереді. Қосу: сайттағы «Баптаулар» → «Telegram». Өшіру: /stop\nСұрақ болса, админге жазыңыз: @syernurr',
    remind: '📚 Бүгін физикамен әлі айналыспадыңыз. 15 минут жеткілікті: бір тақырыпты қайталап, жаттығу жасап көріңіз!',
    news: '📢 Админнен хабарландыру:',
    answer: '💬 Мұғалім сұрағыңызға жауап берді ({n}-тақырып).',
    open: 'Сайтты ашу',
  },
  ru: {
    linked: '✅ Готово! Теперь сообщения от сайта «Общая физика» будут приходить сюда.\nВремя напоминания можно поменять на сайте на странице «Настройки». Отключить: /stop',
    badCode: 'Ссылка устарела. На сайте в «Настройки» → «Telegram» нажмите «Подключить» ещё раз.',
    stopped: 'Сообщения отключены. Бот больше ничего не пришлёт. Включить снова: страница «Настройки» на сайте.',
    help: 'Этот бот только присылает напоминания сайта «Общая физика». Подключить: на сайте «Настройки» → «Telegram». Отключить: /stop\nЕсли есть вопрос, напишите админу: @syernurr',
    remind: '📚 Сегодня вы ещё не занимались физикой. Хватит 15 минут: повторите тему или решите пару задач в тренировке!',
    news: '📢 Объявление от админа:',
    answer: '💬 Учитель ответил на ваш вопрос (тема {n}).',
    open: 'Открыть сайт',
  },
  en: {
    linked: '✅ Done! Messages from the “General Physics” site will now come here.\nYou can change the reminder time on the site’s “Settings” page. To turn off: /stop',
    badCode: 'The link has expired. On the site, open “Settings” → “Telegram” and press “Connect” again.',
    stopped: 'Messages are turned off. The bot will not send anything else. To turn them on again: the “Settings” page on the site.',
    help: 'This bot only sends reminders from the “General Physics” site. To connect: “Settings” → “Telegram” on the site. To turn off: /stop\nIf you have a question, write to the admin: @syernurr',
    remind: '📚 You have not studied physics today yet. 15 minutes is enough: review a topic or solve a couple of practice problems!',
    news: '📢 Announcement from the admin:',
    answer: '💬 The teacher answered your question (topic {n}).',
    open: 'Open the site',
  },
} as const;

// Ответ бота на входящее сообщение. Возвращает, что сделать (чистая функция, проверяется тестами).
export type Cmd = { k: 'start'; code: string } | { k: 'stop' } | { k: 'help' };
export function parseCmd(text: unknown): Cmd {
  const s = typeof text === 'string' ? text.trim() : '';
  const m = /^\/start(?:@\w+)?\s+([A-Za-z0-9]{8,32})$/.exec(s);
  if (m) return { k: 'start', code: m[1] };
  if (/^\/stop(?:@\w+)?$/i.test(s)) return { k: 'stop' };
  return { k: 'help' };
}

export const rnd = (n: number) => {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), b => A[b % A.length]).join('');
};
export async function sha(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
}
// Секрет вебхука выводим из ключа бота: отдельный секрет настраивать не нужно.
export const hookSecret = async (token: string) => (await sha('hook:' + token)).slice(0, 48);

