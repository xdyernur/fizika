// Тексты: таймер Помодоро, задача дня, режим проектора.
export const wt = {
  kk: {
    pm: 'Помодоро таймері', pmW: 'Жұмыс', pmB: 'Үзіліс', pmL: 'Ұзақ үзіліс', pmLs: 'Ұзақ', pmStart: 'Бастау', pmPause: 'Кідірту', pmGo: 'Жалғастыру', pmReset: 'Қайта бастау', pmSkip: 'Келесі кезең',
    pmToday: 'Бүгін: {n} помодоро', pmHow: '25 минут оқу, 5 минут демалыс; әр 4 помодородан кейін 15 минут. Жұмыс уақыты оқу уақытына толық есептеледі (дәптерге есеп шығарсаңыз да).',
    pmMin: 'мин', pmDoneW: 'Помодоро аяқталды! Демалыңыз.', pmDoneB: 'Үзіліс бітті. Жалғастырамыз!', pmSound: 'Дыбыс',
    dy: 'Күн есебі', dyLead: 'Жаттығудан күн сайын жаңа есеп. Шығарсаңыз — күн серияға есептеледі.', dySt: 'Күн есептерінің сериясы: {n} күн', dyDone: '✓ Бүгінгі есеп шығарылды! Келесісі ертең.',
    dyLoad: 'Жүктелуде…', dyErr: 'Есепті жүктеу мүмкін болмады. Интернетті тексеріңіз.', dyOk: '✓ Дұрыс! Серия сақталды.', dyNo: '✗ Қате. Қайта көріңіз.', dyNoNum: '✗ Қате. Қайта көріңіз немесе кеңесті ашыңыз.',
    pj: 'Проектор режимі', pjOn: 'Сыныпта көрсету: ірі мәтін, кең бет', pjOff: 'Шығу', pjFull: 'Толық экран', pjBig: 'Үлкейту', pjSmall: 'Кішірейту',
  },
  ru: {
    pm: 'Таймер Помодоро', pmW: 'Работа', pmB: 'Перерыв', pmL: 'Длинный перерыв', pmLs: 'Длинный', pmStart: 'Старт', pmPause: 'Пауза', pmGo: 'Продолжить', pmReset: 'Сначала', pmSkip: 'Следующий этап',
    pmToday: 'Сегодня: {n} помодоро', pmHow: '25 минут учёбы, 5 минут отдыха; после каждых 4 помодоро — 15 минут. Время работы целиком идёт в учёт учёбы (даже если решаете в тетради).',
    pmMin: 'мин', pmDoneW: 'Помодоро готово! Отдохните.', pmDoneB: 'Перерыв закончился. Продолжаем!', pmSound: 'Звук',
    dy: 'Задача дня', dyLead: 'Каждый день новая задача из тренировки. Решили — день идёт в серию.', dySt: 'Серия задач дня: {n} дн.', dyDone: '✓ Задача дня решена! Следующая завтра.',
    dyLoad: 'Загрузка…', dyErr: 'Не удалось загрузить задачу. Проверьте интернет.', dyOk: '✓ Верно! Серия сохранена.', dyNo: '✗ Неверно. Попробуйте ещё раз.', dyNoNum: '✗ Неверно. Попробуйте ещё раз или откройте подсказку.',
    pj: 'Режим проектора', pjOn: 'Показ в классе: крупный текст, широкая страница', pjOff: 'Выйти', pjFull: 'Во весь экран', pjBig: 'Крупнее', pjSmall: 'Мельче',
  },
  en: {
    pm: 'Pomodoro timer', pmW: 'Work', pmB: 'Break', pmL: 'Long break', pmLs: 'Long', pmStart: 'Start', pmPause: 'Pause', pmGo: 'Continue', pmReset: 'Reset', pmSkip: 'Next stage',
    pmToday: 'Today: {n} pomodoros', pmHow: '25 minutes of study, 5 minutes of rest; after every 4 pomodoros, 15 minutes. Work time is fully counted as study time (even if you solve in a notebook).',
    pmMin: 'min', pmDoneW: 'Pomodoro done! Take a rest.', pmDoneB: 'The break is over. Let’s go on!', pmSound: 'Sound',
    dy: 'Problem of the day', dyLead: 'A new practice problem every day. Solve it and the day counts toward your streak.', dySt: 'Problem-of-the-day streak: {n} d.', dyDone: '✓ Problem of the day solved! The next one is tomorrow.',
    dyLoad: 'Loading…', dyErr: 'Could not load the problem. Check your internet.', dyOk: '✓ Correct! Streak saved.', dyNo: '✗ Wrong. Try again.', dyNoNum: '✗ Wrong. Try again or open the hint.',
    pj: 'Projector mode', pjOn: 'Classroom display: large text, wide page', pjOff: 'Exit', pjFull: 'Full screen', pjBig: 'Larger', pjSmall: 'Smaller',
  },
} as const;
