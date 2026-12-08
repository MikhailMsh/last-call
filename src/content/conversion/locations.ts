import type { DeductionDef, LocationDef } from '../types';

export const CONV_LOCATIONS: Record<string, LocationDef> = {
  b_open: {
    id: 'b_open', name: 'Опенспейс, 14-й этаж', place: 'Банк «Кэпиталос», Кэпитал Сити', bg: 'b_open',
    music: 'office', amb: ['rain_in', 'office'], onEnter: 'open_enter', fx: ['b_open'],
    hotspots: [
      { id: 'crt', name: 'Мой монитор', x: 120, y: 102, w: 56, h: 48, cursor: 'look', script: 'open_crt' },
      { id: 'stickers', name: 'Стикеры', x: 88, y: 110, w: 24, h: 24, cursor: 'look', script: 'open_stickers' },
      { id: 'papers', name: 'Распечатки макетов', x: 56, y: 134, w: 28, h: 16, cursor: 'look', script: 'open_papers' },
      { id: 'mugs', name: 'Кружки', x: 184, y: 140, w: 22, h: 12, cursor: 'look', script: 'open_mugs' },
      { id: 'chart', name: 'Слайд Бельского', x: 220, y: 130, w: 30, h: 22, cursor: 'look', script: 'open_chart' },
      { id: 'board', name: 'Маркерная доска', x: 300, y: 32, w: 68, h: 48, cursor: 'look', script: 'open_board' },
      { id: 'window', name: 'Окно', x: 12, y: 24, w: 280, h: 64, cursor: 'look', script: 'open_window' },
      { id: 'plant', name: 'Фикус', x: 282, y: 82, w: 30, h: 34, cursor: 'look', script: 'open_plant' },
      { id: 'door', name: 'Выход', x: 342, y: 80, w: 36, h: 72, cursor: 'exit', script: 'open_door' },
    ],
  },
  b_meet: {
    id: 'b_meet', name: 'Переговорная «Эверест»', place: 'Банк «Кэпиталос», 14-й этаж', bg: 'b_meet',
    music: 'tension', amb: ['rain_in', 'office', 'talk'], onEnter: 'meet_enter', fx: ['b_meet'],
    npcs: [
      { id: 'dina', tex: 'bust_dina', x: 26, y: 40 },
      { id: 'belsky', tex: 'bust_belsky', x: 246, y: 38, if: '!flag:c8' },
      { id: 'plum', tex: 'bust_plum', x: 246, y: 36, if: 'flag:c8' },
    ],
    fg: [0, 166, 384, 50],
    hotspots: [
      { id: 'slide', name: 'Слайд', x: 140, y: 18, w: 130, h: 92, cursor: 'look', script: 'meet_slide' },
      { id: 'dina', name: 'Дина Ракитина', x: 44, y: 54, w: 76, h: 104, cursor: 'talk', script: 'meet_dina' },
      { id: 'belsky', name: 'Аркадий Бельский', x: 264, y: 52, w: 76, h: 104, cursor: 'talk', if: '!flag:c8', script: 'meet_belsky' },
      { id: 'plum', name: 'Гордон Плюм', x: 264, y: 50, w: 76, h: 104, cursor: 'talk', if: 'flag:c8', script: 'meet_plum' },
      { id: 'window', name: 'Окно', x: 344, y: 22, w: 34, h: 82, cursor: 'look', script: 'meet_window' },
      { id: 'door', name: 'Выход', x: 0, y: 16, w: 22, h: 108, cursor: 'exit', script: 'meet_door' },
    ],
  },
  b_analytics: {
    id: 'b_analytics', name: 'Отдел аналитики', place: 'Банк «Кэпиталос», 14-й этаж', bg: 'b_analytics',
    music: 'board', amb: ['office', 'talk'], onEnter: 'an_enter', fx: ['b_analytics'],
    npcs: [
      { id: 'lev', tex: 'bust_lev', x: 250, y: 36, if: '!flag:ch7' },
      { id: 'mitya', tex: 'bust_mitya', x: 12, y: 40, if: ['flag:ch3', '!flag:ch6'] },
    ],
    fg: [0, 150, 384, 66],
    hotspots: [
      { id: 'monitor', name: 'Воронка оформления', x: 150, y: 104, w: 56, h: 44, cursor: 'look', script: 'an_monitor' },
      { id: 'lev', name: 'Лев Штерн', x: 266, y: 50, w: 76, h: 98, cursor: 'talk', if: '!flag:ch7', script: 'an_lev' },
      { id: 'mitya', name: 'Митя', x: 28, y: 54, w: 76, h: 94, cursor: 'talk', if: ['flag:ch3', '!flag:ch6'], script: 'an_mitya' },
      { id: 'cork', name: 'Доска Льва', x: 170, y: 14, w: 74, h: 50, cursor: 'look', script: 'an_cork' },
      { id: 'charts', name: 'Стена графиков', x: 108, y: 16, w: 52, h: 48, cursor: 'look', script: 'an_charts' },
      { id: 'papers', name: 'Стопка отчётов', x: 36, y: 128, w: 52, h: 22, cursor: 'look', if: '!flag:ch3', script: 'an_papers' },
      { id: 'door', name: 'В коридор', x: 352, y: 140, w: 32, h: 60, cursor: 'exit', script: 'an_door' },
    ],
  },
  b_lab: {
    id: 'b_lab', name: 'Исследовательская', place: 'Банк «Кэпиталос», 12-й этаж', bg: 'b_lab',
    music: 'office', amb: ['office'], onEnter: 'lab_enter', fx: ['b_lab'],
    npcs: [
      { id: 'margo', tex: 'bust_margo', x: 236, y: 36 },
      { id: 'mitya', tex: 'bust_mitya', x: 176, y: 40, if: ['!flag:branch_open'] },
    ],
    hotspots: [
      { id: 'mirror', name: 'Одностороннее стекло', x: 18, y: 20, w: 154, h: 88, cursor: 'look', script: 'lab_mirror' },
      { id: 'wall', name: 'Стена инсайтов', x: 190, y: 18, w: 120, h: 70, cursor: 'look', script: 'lab_wall' },
      { id: 'board', name: 'Расписание тестов', x: 320, y: 28, w: 56, h: 54, cursor: 'look', script: 'lab_board' },
      { id: 'laptop', name: 'Ноутбук', x: 68, y: 144, w: 18, h: 18, cursor: 'look', script: 'lab_laptop' },
      { id: 'margo', name: 'Марго Вэнс', x: 254, y: 52, w: 76, h: 100, cursor: 'talk', script: 'lab_margo' },
      { id: 'mitya', name: 'Митя', x: 192, y: 56, w: 60, h: 94, cursor: 'talk', if: ['!flag:branch_open'], script: 'an_mitya' },
      { id: 'door', name: 'Выход', x: 0, y: 110, w: 18, h: 90, cursor: 'exit', script: 'lab_door' },
    ],
  },
  b_dev: {
    id: 'b_dev', name: 'Разработка', place: 'Банк «Кэпиталос», 9-й этаж', bg: 'b_dev',
    music: 'tension', amb: ['office', 'talk'], onEnter: 'dev_enter', fx: ['b_dev'],
    npcs: [
      { id: 'taras', tex: 'bust_taras', x: 262, y: 36 },
    ],
    fg: [0, 150, 384, 66],
    hotspots: [
      { id: 'wiki', name: 'Вики релизов', x: 92, y: 104, w: 50, h: 40, cursor: 'look', script: 'dev_wiki' },
      { id: 'crash', name: 'Мониторинг сбоев', x: 150, y: 100, w: 56, h: 46, cursor: 'look', script: 'dev_crash' },
      { id: 'build', name: 'Сборка', x: 214, y: 108, w: 40, h: 36, cursor: 'look', script: 'dev_build' },
      { id: 'poster', name: 'Плакат «Не трогать прод»', x: 68, y: 22, w: 64, h: 44, cursor: 'look', script: 'dev_poster' },
      { id: 'v2', name: 'Плакат релиза', x: 146, y: 22, w: 30, h: 40, cursor: 'look', script: 'dev_v2' },
      { id: 'servers', name: 'Тестовые серверы', x: 12, y: 26, w: 46, h: 100, cursor: 'look', script: 'dev_servers' },
      { id: 'taras', name: 'Тарас Огнев', x: 280, y: 52, w: 76, h: 96, cursor: 'talk', script: 'dev_taras' },
      { id: 'pizza', name: 'Коробка от пиццы', x: 298, y: 138, w: 38, h: 12, cursor: 'look', script: 'dev_pizza' },
      { id: 'door', name: 'Выход', x: 362, y: 40, w: 22, h: 100, cursor: 'exit', script: 'dev_door' },
    ],
  },
  b_branch: {
    id: 'b_branch', name: 'Отделение на Ривер-стрит', place: 'Кэпитал Сити, Ривер-стрит, 40', bg: 'b_branch',
    music: 'office', amb: ['traffic', 'talk'], onEnter: 'branch_enter', fx: ['b_branch'],
    npcs: [
      { id: 'kirill', tex: 'bust_kirill', x: 196, y: 76, if: '!flag:kirill_done' },
    ],
    hotspots: [
      { id: 'queue', name: 'Табло очереди', x: 26, y: 22, w: 56, h: 26, cursor: 'look', script: 'branch_queue' },
      { id: 'banner', name: 'Баннер', x: 110, y: 14, w: 164, h: 34, cursor: 'look', script: 'branch_banner' },
      { id: 'teller', name: 'Окно 3', x: 20, y: 100, w: 160, h: 40, cursor: 'talk', script: 'branch_teller' },
      { id: 'kirill', name: 'Кирилл Ли', x: 214, y: 90, w: 76, h: 100, cursor: 'talk', if: '!flag:kirill_done', script: 'branch_kirill' },
      { id: 'atm', name: 'Банкоматы', x: 290, y: 74, w: 74, h: 60, cursor: 'look', script: 'branch_atm' },
      { id: 'door', name: 'На улицу', x: 0, y: 176, w: 120, h: 40, cursor: 'exit', script: 'branch_door' },
    ],
  },
  b_flat: {
    id: 'b_flat', name: 'Квартира Валентины Петровны', place: 'Улица Каштановая, 7, кв. 31', bg: 'b_flat',
    music: 'office', amb: ['rain_in'], onEnter: 'flat_enter', fx: ['b_flat'],
    npcs: [
      { id: 'valya', tex: 'bust_valya', x: 140, y: 30 },
    ],
    fg: [0, 148, 384, 68],
    hotspots: [
      { id: 'valya', name: 'Валентина Петровна', x: 158, y: 46, w: 76, h: 100, cursor: 'talk', script: 'flat_valya' },
      { id: 'phone', name: 'Её телефон', x: 196, y: 150, w: 16, h: 18, cursor: 'look', script: 'flat_phone' },
      { id: 'note', name: 'Записка «SMS»', x: 266, y: 144, w: 24, h: 10, cursor: 'look', script: 'flat_note' },
      { id: 'calendar', name: 'Календарь', x: 160, y: 24, w: 32, h: 20, cursor: 'look', script: 'flat_calendar' },
      { id: 'tv', name: 'Телевизор', x: 250, y: 70, w: 62, h: 66, cursor: 'look', script: 'flat_tv' },
      { id: 'window', name: 'Окно', x: 38, y: 22, w: 88, h: 74, cursor: 'look', script: 'flat_window' },
      { id: 'door', name: 'Уйти', x: 0, y: 120, w: 16, h: 80, cursor: 'exit', script: 'flat_door' },
    ],
  },
  b_corridor: {
    id: 'b_corridor', name: 'Коридор, 14-й этаж', place: 'Банк «Кэпиталос»', bg: 'b_corridor',
    music: 'tension', amb: ['talk'], onEnter: 'corr_enter', fx: ['b_corridor'],
    hotspots: [
      { id: 'door', name: 'Дверь аналитики', x: 36, y: 56, w: 42, h: 120, cursor: 'exit', script: 'corr_door' },
      { id: 'print', name: 'Распечатка в принтере', x: 82, y: 104, w: 32, h: 26, sprite: 'prop_printout', cursor: 'take', if: ['int:taras:done', '!ev:b_tracking_diff'], script: 'corr_print' },
      { id: 'printer', name: 'Принтер', x: 82, y: 130, w: 32, h: 20, cursor: 'look', script: 'corr_printer' },
      { id: 'server', name: 'Серверная', x: 118, y: 66, w: 24, h: 84, cursor: 'look', script: 'corr_server' },
      { id: 'vending', name: 'Автомат со снеками', x: 262, y: 96, w: 38, h: 94, cursor: 'look', script: 'corr_vending' },
      { id: 'exit', name: 'Лифты', x: 320, y: 46, w: 50, h: 130, cursor: 'exit', script: 'corr_exit' },
    ],
  },
};

export const CONV_DEDUCTIONS: DeductionDef[] = [
  {
    id: 'b_drop_sms', story: 'conv', key: true, title: 'Обрыв на шаге SMS',
    text: 'Воронка и наблюдение говорят одно: люди нажимают «Оформить», заполняют паспорт и пропадают на шаге ввода кода.',
    pairs: [['b_funnel', 'b_ut_sergey'], ['b_funnel', 'b_valya_quote'], ['b_funnel', 'b_ut_restart']],
    onDeduce: [{ t: 'run', id: 'conv_board_check' }],
  },
  {
    id: 'b_android', story: 'conv', key: true, title: 'Сломалось на Android',
    text: 'На iOS клавиатура сама подсказывает код из SMS. На Android подсказки больше нет — человеку приходится уходить из приложения.',
    pairs: [['b_funnel_android', 'b_kirill_quote'], ['b_funnel_android', 'b_branch_queue']],
    onDeduce: [{ t: 'run', id: 'conv_board_check' }],
  },
  {
    id: 'b_autofill', story: 'conv', key: true, title: 'Автоподстановку убрали',
    text: 'В 1.9 приложение просило разрешение и подставляло код само. В 2.0 разрешение и подстановку удалили — по пункту 14 release notes.',
    pairs: [['b_release_notes', 'b_autofill_memory'], ['b_release_notes', 'b_kirill_quote'], ['b_release_notes', 'b_competitor_app']],
    onDeduce: [{ t: 'run', id: 'conv_board_check' }],
  },
  {
    id: 'b_state', story: 'conv', key: true, title: 'Анкета теряется',
    text: 'Пока человек читает SMS, слабый телефон выгружает приложение. Черновик не сохраняется — по возвращении анкета пустая.',
    pairs: [['b_ut_restart', 'b_low_ram'], ['b_valya_reload', 'b_low_ram'], ['b_valya_quote', 'b_low_ram']],
    onDeduce: [{ t: 'run', id: 'conv_board_check' }],
  },
  {
    id: 'b_inflated', story: 'conv', title: 'Падение преувеличено',
    text: 'Событие card_start стали считать по показу экрана. Знаменатель раздулся, и −22% превратились в −39%.',
    pairs: [['b_tracking_diff', 'b_dash'], ['b_tracking_diff', 'b_start_up'], ['b_recount', 'b_dash']],
  },
  {
    id: 'b_not_rival', story: 'conv', title: 'Кэшбэк ни при чём',
    text: 'Реклама «Гранита» совпала по дате, но не объясняет обрыв посреди анкеты и только на Android.',
    pairs: [['b_competitor_ad', 'b_funnel_android'], ['b_competitor_ad', 'b_funnel']],
  },
  {
    id: 'b_branch_lost', story: 'conv', title: 'Потерянные — в очереди',
    text: 'Клиенты, пропавшие из воронки, не ушли к конкурентам. Они пришли в отделение под баннером «Карта за 5 минут».',
    pairs: [['b_branch_queue', 'b_valya_quote'], ['b_branch_queue', 'b_competitor_ad']],
  },
];
