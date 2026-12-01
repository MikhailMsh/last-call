import type { Action } from '../types';

// All narrative beats of Chapter 1, keyed by script id. Locations, hotspots
// and interrogations reference these ids. Speakers: reed, think (inner
// monologue), narr (caption), brice, frank, evelyn, cole, ida, voice, radio, tape.

const say = (who: string, text: string, emo?: string): Action => ({ t: 'say', who, text, emo });
const think = (text: string, emo = 'think'): Action => ({ t: 'say', who: 'think', text, emo });

export const SCRIPTS: Record<string, Action[]> = {
  // =====================================================================
  // OFFICE — night shift, before and after the call
  // =====================================================================
  office_enter: [
    { t: 'if', cond: '!flag:office_intro', then: [
      { t: 'flag', k: 'office_intro' },
      { t: 'clock', v: '03:12' },
      { t: 'objective', text: 'Дотянуть до конца смены' },
      think('Три часа ночи. В это время город перестаёт врать. Ему просто некому.', 'tired'),
      think('Отдел пуст. Хендерсон уехал на поножовщину в доках, Пэрриш спит в машине. Остались я, дождь и отчёт о краже автомагнитол.', 'neutral'),
      { t: 'save' },
    ] },
    { t: 'if', cond: ['flag:board_ready', '!flag:board_intro'], then: [
      { t: 'flag', k: 'board_intro' },
      { t: 'clock', v: '05:02' },
      think('Пять утра. Дождь не устал. Я, кажется, тоже нет.', 'tired'),
      think('Всё, что у меня есть, нужно разложить на доске. Где-то тут нестыковка, которая врёт громче остальных.', 'think'),
      { t: 'objective', text: 'Разобрать улики на доске (клавиша B)' },
      { t: 'save' },
    ] },
  ],

  office_tick: [
    // After the player has looked around a bit, the phone rings.
    { t: 'if', cond: ['!flag:call_done', 'count:office_looks>=3'], then: [{ t: 'run', id: 'the_call' }] },
  ],

  office_photo: [
    say('think', 'Лиз, восемь лет, зоопарк Сан-Диего. Сейчас ей четырнадцать, и она зовёт меня «Джеймс».', 'tired'),
    think('Фото — единственное, что я забрал из дома, кроме бессонницы.', 'neutral'),
    { t: 'run', id: 'office_look_count' },
  ],
  office_coffee: [
    think('Кофе остыл в одиннадцать. Я пью его из принципа.', 'smirk'),
    { t: 'run', id: 'office_look_count' },
  ],
  office_ashtray: [
    { t: 'sfx', id: 'lighter' },
    think('Бросил курить в девяносто третьем. Пепельница не в курсе. Зажигалка тоже.', 'smirk'),
    { t: 'run', id: 'office_look_count' },
  ],
  office_crt: [
    { t: 'sfx', id: 'static' },
    think('«Отчёт о краже автомагнитол, Мейпл-авеню». Курсор мигает третий час. Мы с ним похожи.', 'tired'),
    { t: 'run', id: 'office_look_count' },
  ],
  office_window: [
    think('Шестой день дождя. По радио говорят «циклон». Я говорю: город пытается отмыться. Безуспешно.', 'neutral'),
    { t: 'run', id: 'office_look_count' },
  ],
  office_board: [
    think('Висяки. Двенадцать лиц, которых город решил забыть. Я — нет.', 'think'),
    { t: 'if', cond: '!ev:flyer_claire', then: [
      think('Свежая листовка. Клэр Кросс, двадцать четыре года, пропала в марте. «Последний раз видели у телефонной будки на Хилл-стрит».', 'think'),
      { t: 'give', ev: 'flyer_claire' },
    ], else: [
      think('Клэр Кросс смотрит с листовки так, будто знает, чем всё кончится.', 'tired'),
    ] },
    { t: 'run', id: 'office_look_count' },
  ],
  office_machine: [
    { t: 'if', cond: '!flag:call_done', then: [
      think('Автоответчик. Одно сообщение, от шестнадцатого ноября. Я знаю, от кого.', 'tired'),
      think('Прослушаю потом. Я говорю это себе две недели.', 'tired'),
      { t: 'run', id: 'office_look_count' },
    ], else: [
      { t: 'if', cond: '!ev:msg_vail', then: [
        { t: 'sfx', id: 'tape_play' },
        say('tape', '...Джим, это Том. Том Вэйл. Мне нужно поговорить... это насчёт станции. Я кое-что нашёл. Перезвони. Пожалуйста.'),
        { t: 'sfx', id: 'tape_stop' },
        think('Тот же голос. Та же манера тянуть «Джи-им», как будто зовёт собаку с улицы.', 'angry'),
        think('Я так и не перезвонил. А теперь он позвонил сам.', 'tired'),
        { t: 'give', ev: 'msg_vail' },
      ], else: [
        think('«Перезвони. Пожалуйста». Хватит. Я выучил наизусть.', 'tired'),
      ] },
    ] },
  ],
  office_phone: [
    { t: 'if', cond: '!flag:call_done', then: [
      think('Телефон молчит уже час. В нашем отделе тишина — плохая примета.', 'think'),
      { t: 'run', id: 'office_look_count' },
    ], else: [
      think('Трубка ещё тёплая. Или мне кажется.', 'tired'),
    ] },
  ],
  office_door: [
    { t: 'if', cond: '!flag:call_done', then: [
      think('Смена до семи. Уйду раньше — Брайс спросит, куда. Отвечать мне нечего.', 'neutral'),
    ], else: [
      { t: 'if', cond: '!flag:brice_done', then: [
        { t: 'sfx', id: 'steps' },
        { t: 'goto', loc: 'chief' },
      ], else: [
        { t: 'if', cond: '!flag:board_ready', then: [
          think('Брайс дал мне ночь. Машина внизу.', 'neutral'),
          { t: 'run', id: 'to_car_first' },
        ], else: [
          { t: 'if', cond: 'ded:time_forged', then: [
            think('Морг округа. Винсент Коул начинает в шесть. Застану его раньше, чем он застегнёт халат.', 'angry'),
            { t: 'scene', key: 'travel', data: { to: 'morgue', radio: false, line: 'Морг округа Сан-Меридиан, Бейкер-стрит. 05:40.' } },
          ], else: [
            think('Нет. Сначала доска. Я не поеду к Коулу с пустыми руками.', 'think'),
          ] },
        ] },
      ] },
    ] },
  ],
  office_look_count: [
    { t: 'inc', k: 'office_looks' },
  ],

  // ---------------------------------------------------------------------
  // THE CALL — 03:17
  // ---------------------------------------------------------------------
  the_call: [
    { t: 'flag', k: 'call_done' },
    { t: 'clock', v: '03:17' },
    { t: 'music', id: 'none' },
    { t: 'wait', ms: 700 },
    { t: 'sfx', id: 'ring' },
    { t: 'shake', i: 1 },
    { t: 'wait', ms: 2400 },
    { t: 'sfx', id: 'ring' },
    { t: 'shake', i: 1 },
    { t: 'wait', ms: 1600 },
    think('03:17. Звонок на прямую линию отдела. Её номер знают человек двадцать, и все они спят.', 'surprised'),
    { t: 'sfx', id: 'pickup' },
    { t: 'music', id: 'tension' },
    say('reed', 'Отдел особо тяжких. Рид.', 'neutral'),
    { t: 'sfx', id: 'static' },
    say('voice', '...Джим. Ты всё ещё работаешь в ночь.'),
    say('reed', 'Кто это?', 'think'),
    say('voice', 'Ты знаешь, кто. Ты две недели не брал трубку. Вот я и позвонил сам.'),
    think('Голос. Я его знаю. Не может быть, что знаю.', 'surprised'),
    { t: 'choice', prompt: 'Секунды идут. Что сделать?', options: [
      { text: 'Нажать запись на аппарате', do: [
        { t: 'sfx', id: 'switch' }, { t: 'flag', k: 'choice_record' },
        think('Палец сам находит кнопку. Красный огонёк. Плёнка пошла.', 'think'),
      ] },
      { text: 'Включить определитель номера', do: [
        { t: 'sfx', id: 'switch' }, { t: 'flag', k: 'choice_trace' },
        think('Определитель щёлкает. АТС думает. На табло ползут цифры.', 'think'),
      ] },
      { text: 'Ничего не трогать. Слушать', do: [
        { t: 'flag', k: 'choice_listen' },
        think('Не трогаю ничего. Слушаю. За голосом — дождь. И музыка. Тихий саксофон, позывной... KMRD.', 'think'),
      ] },
    ], timeout: { ms: 7000, do: [
      { t: 'flag', k: 'choice_listen' },
      think('Я замер. За голосом слышен дождь. И радио. Позывной KMRD, сто один и семь.', 'surprised'),
    ] } },
    say('voice', 'Меня убили, Джим. Три дня назад. Кэннери-роу, четырнадцать, квартира шесть-Б.'),
    say('voice', 'Они написали: сердце. Сердце у меня было в порядке. Ты же помнишь, я бегал по утрам.'),
    { t: 'choice', options: [
      { text: '«Том?.. Это невозможно».', do: [{ t: 'flag', k: 'reed_line', v: 'Том?.. Это невозможно.' }, say('reed', 'Том?.. Это невозможно.', 'surprised')] },
      { text: '«Хорошая шутка. Кто тебе платит?»', do: [{ t: 'flag', k: 'reed_line', v: 'Хорошая шутка. Кто тебе платит?' }, say('reed', 'Хорошая шутка. Кто тебе платит?', 'angry')] },
      { text: 'Промолчать', do: [{ t: 'flag', k: 'reed_line', v: '...' }, say('reed', '...', 'tired')] },
    ] },
    say('voice', 'В три сорок он снова будет звонить. Не опаздывай в этот раз.'),
    { t: 'sfx', id: 'hangup' },
    { t: 'shake', i: 2 },
    { t: 'wait', ms: 1600 },
    { t: 'clock', v: '03:19' },
    think('Гудки.', 'tired'),
    think('Том Вэйл. Звукотехник, которого отдел сократил в девяносто первом. Которого три дня назад нашли мёртвым в собственном кресле.', 'think'),
    { t: 'run', id: 'call_evidence' },
    { t: 'music', id: 'office' },
    { t: 'objective', text: 'Доложить капитану Брайсу (дверь справа)' },
    think('Мёртвые не звонят. Значит, звонит кто-то живой. Это хуже.', 'angry'),
    { t: 'save' },
  ],
  call_evidence: [
    { t: 'if', cond: 'flag:choice_record', then: [{ t: 'give', ev: 'call_tape' }] },
    { t: 'if', cond: 'flag:choice_trace', then: [{ t: 'give', ev: 'call_trace' }] },
    { t: 'if', cond: 'flag:choice_listen', then: [{ t: 'give', ev: 'call_radio' }] },
  ],

  // =====================================================================
  // CHIEF — Captain Walter Brice
  // =====================================================================
  chief_enter: [
    { t: 'if', cond: '!flag:chief_intro', then: [
      { t: 'flag', k: 'chief_intro' },
      think('Брайс третью неделю ночует в кабинете. Говорит — дома ремонт. Весь отдел знает, что ремонт зовут Маргарет.', 'smirk'),
      { t: 'run', id: 'brice_talk' },
    ] },
  ],
  brice_talk: [
    { t: 'if', cond: '!flag:brice_greeted', then: [
      { t: 'flag', k: 'brice_greeted' },
      say('brice', 'Рид. Если ты пришёл сказать, что кто-то умер, — подожди до семи. Пусть умрёт в дневную смену.', 'tired'),
      say('reed', 'Кто-то уже умер, капитан. Три дня назад. А сейчас он мне позвонил.', 'neutral'),
      say('brice', '...', 'skeptic'),
    ], else: [
      say('brice', 'Ещё что-то? Я старый, Рид. Мне нужно спать хотя бы в кресле.', 'tired'),
    ] },
    { t: 'label', id: 'hub' },
    { t: 'choice', options: [
      { text: 'Мне звонил Том Вэйл', once: 'bq_vail', tag: 'ask', do: [
        say('brice', 'Вэйл мёртв. Коул подписал заключение: сердце. Сорок один год, кофе и сигареты. Бывает.', 'neutral'),
        say('reed', 'Без вскрытия.', 'think'),
        say('brice', 'Без вскрытия, потому что не было повода. Соседка нашла, патруль приехал, Коул забрал. Скучная смерть. Лучший вид смерти.', 'skeptic'),
        { t: 'jump', to: 'hub' },
      ] },
      { text: 'Где заключение Коула?', once: 'bq_report', if: 'flag:bq_vail', tag: 'ask', do: [
        say('brice', 'У меня на столе. Вот. Читай и забудь.', 'neutral'),
        { t: 'sfx', id: 'paper' },
        { t: 'give', ev: 'death_report' },
        think('«Смерть наступила между 23:30 и 00:30». Коул всегда пишет время с запасом. Здесь — как по линейке.', 'think'),
        { t: 'jump', to: 'hub' },
      ] },
      { text: 'Где работал Вэйл в последнее время?', once: 'bq_kmrd', tag: 'ask', do: [
        say('brice', 'Ночное радио. KMRD, сто один и семь. Ставил пластинки этому... Фрэнку Миллеру.', 'neutral'),
        say('brice', 'Миллер — друг мэра. И спонсор полицейского бала. Так что если полезешь к нему — лезь в перчатках.', 'angry'),
        { t: 'jump', to: 'hub' },
      ] },
      { text: 'Рассказать о звонке всё как есть', once: 'bq_truth', if: '!flag:bq_lie', tag: 'press', do: [
        { t: 'flag', k: 'told_brice' },
        say('reed', 'Это был его голос, капитан. Он знал, что я ему не перезвонил. Он назвал адрес. Сказал, что в три сорок снова позвонит.', 'tired'),
        say('brice', 'Ты слышишь голоса мёртвых, Джеймс. Мне отправить тебя к психологу или дать тебе ночь?', 'skeptic'),
        say('reed', 'Ночь.', 'neutral'),
        say('brice', '...Одну. Утром — отчёт на моём столе. И если это розыгрыш, я хочу знать имя шутника раньше, чем его узнают газеты.', 'neutral'),
        { t: 'rel', who: 'brice', d: 1 },
        { t: 'jump', to: 'grant' },
      ] },
      { text: 'Сказать, что это розыгрыш', once: 'bq_lie', if: '!flag:bq_truth', tag: 'press', do: [
        { t: 'flag', k: 'lied_brice' },
        say('reed', 'Кто-то балуется с линией. Подражает голосу Вэйла. Хочу проверить квартиру, пока шутник не стёр следы.', 'neutral'),
        say('brice', 'Розыгрыш.', 'skeptic'),
        say('brice', 'Ты пришёл ко мне в три ночи из-за розыгрыша. Хорошо, Рид. Проверяй. Без шума.', 'neutral'),
        think('Он мне не поверил. И не стал спорить. Это хуже.', 'think'),
        { t: 'jump', to: 'grant' },
      ] },
      { text: 'Фото за кофеваркой', once: 'bq_photo', if: 'ev:fishing_photo', tag: 'evidence', do: [
        say('reed', 'Озеро Сильвер, семьдесят девятый. Это вы и Миллер?', 'smirk'),
        say('brice', 'Это я и окунь на шесть фунтов. Миллер просто стоял рядом.', 'angry'),
        say('brice', 'Мы знакомы. Полгорода знакомо с Фрэнком. Тебе это что-то даёт?', 'skeptic'),
        say('reed', 'Пока нет.', 'neutral'),
        { t: 'rel', who: 'brice', d: -1 },
        { t: 'jump', to: 'hub' },
      ] },
      { text: 'Уйти', tag: 'leave', do: [{ t: 'end' }] },
    ] },
    { t: 'label', id: 'grant' },
    { t: 'if', cond: '!ev:death_report', then: [
      say('brice', 'Возьми заключение. Посмотришь, как выглядит скучная смерть.', 'neutral'),
      { t: 'sfx', id: 'paper' },
      { t: 'give', ev: 'death_report' },
    ] },
    say('brice', 'Квартира опечатана. Ключ у управляющего, я ему позвоню. И, Рид... не делай из этого историю.', 'tired'),
    { t: 'flag', k: 'brice_done' },
    { t: 'objective', text: 'Осмотреть квартиру Вэйла: Кэннери-роу, 14, кв. 6Б' },
    { t: 'save' },
    { t: 'jump', to: 'hub' },
  ],
  chief_photo: [
    { t: 'if', cond: '!ev:fishing_photo', then: [
      think('Фото за кофеваркой. Брайс, ещё сержант, и молодой парень с окунем. «Озеро Сильвер, август 1979. Первый сезон!»', 'think'),
      think('Парня я знаю. Двадцать лет и сорок фунтов спустя он каждую ночь говорит из моего приёмника. Фрэнк Миллер.', 'surprised'),
      { t: 'give', ev: 'fishing_photo' },
    ], else: [
      think('«Первый сезон». Чего первый сезон, Уолтер?', 'think'),
    ] },
  ],
  chief_bottle: [
    think('Бутылка «Джим Бима» в ящике для улик. Улика, видимо, против трезвости.', 'smirk'),
  ],
  chief_blinds: [
    think('Жалюзи. Брайс всегда держит их полуоткрытыми. Говорит, так видно, кто паркуется у участка.', 'neutral'),
  ],
  chief_door: [
    { t: 'if', cond: '!flag:brice_done', then: [
      say('brice', 'Ты что-то хотел, Рид, или просто проверяешь, жив ли я?', 'skeptic'),
      { t: 'run', id: 'brice_talk' },
    ], else: [
      { t: 'sfx', id: 'door' },
      { t: 'run', id: 'to_car_first' },
    ] },
  ],
  to_car_first: [
    { t: 'scene', key: 'travel', data: { to: 'hall', radio: true, line: 'Кэннери-роу, 14. Жилой дом «Ла Палома». 03:38.' } },
  ],

  // =====================================================================
  // HALLWAY — La Paloma, 6th floor
  // =====================================================================
  hall_enter: [
    { t: 'clock', v: '03:38' },
    { t: 'if', cond: '!flag:hall_intro', then: [
      { t: 'flag', k: 'hall_intro' },
      think('«Ла Палома». Когда-то здесь жили моряки и их вдовы. Теперь — только вдовы.', 'neutral'),
      think('Шестой этаж. Лампа мигает, как будто пытается что-то сказать азбукой Морзе.', 'think'),
    ] },
    { t: 'if', cond: ['flag:apt_done', '!flag:hall_after'], then: [
      { t: 'flag', k: 'hall_after' },
      think('Соседка из шесть-А. Под её дверью свет. Она не спит. Такие никогда не спят.', 'think'),
      { t: 'objective', text: 'Поговорить с соседкой (кв. 6А)' },
    ] },
  ],
  hall_door_b: [
    { t: 'sfx', id: 'door' },
    { t: 'goto', loc: 'apartment' },
  ],
  hall_door_a: [
    { t: 'if', cond: 'int:ida:done', then: [
      think('Ида сказала всё, что хотела. И немного того, чего не хотела.', 'neutral'),
    ], else: [
      { t: 'if', cond: '!flag:apt_visited', then: [
        { t: 'sfx', id: 'step' },
        say('ida', 'Кто там? Уходите, я вызову полицию!', 'offended'),
        say('reed', 'Я и есть полиция, мэм.', 'smirk'),
        say('ida', 'Тем более уходите. Приходите днём, как люди.', 'offended'),
        think('Сначала квартира. Потом вдова. Так у нас принято.', 'smirk'),
      ], else: [
        { t: 'scene', key: 'interrogation', data: { id: 'ida' } },
      ] },
    ] },
  ],
  hall_paper: [
    { t: 'if', cond: '!ev:radio_guide', then: [
      { t: 'sfx', id: 'paper' },
      think('«Сан-Меридиан Геральд» за двадцать девятое. Раскрыта на странице радио. Кто-то обвёл строчку карандашом.', 'think'),
      think('«KMRD 101.7. 03:00–04:00 — «Последний звонок» с Фрэнком Миллером. Звоните: 555-0117».', 'neutral'),
      { t: 'give', ev: 'radio_guide' },
    ], else: [
      think('Некрологи на обороте. Вэйла там нет. Скучные смерти не печатают.', 'tired'),
    ] },
  ],
  hall_lift: [
    think('«Лифт не работает». Табличка пожелтела. Лифт, судя по всему, тоже.', 'smirk'),
  ],
  hall_window: [
    think('Внизу, через улицу, неон мотеля мигает «...ТЕЛЬ». Буквы «О» больше нет. Как и смысла.', 'neutral'),
  ],
  hall_exit: [
    { t: 'if', cond: ['int:ida:done', 'flag:apt_done'], then: [
      think('Хилл-стрит, KMRD. Фрэнк Миллер ещё в эфире. Самое время задать ему вопросы, пока его слушает весь город.', 'angry'),
      { t: 'scene', key: 'travel', data: { to: 'studio', radio: false, line: 'Радиостанция KMRD, Хилл-стрит. 04:06.' } },
    ], else: [
      { t: 'if', cond: '!flag:apt_done', then: [think('Я ещё не закончил с квартирой.', 'neutral')], else: [think('Соседка. Её показания мне нужны, пока она не передумала их помнить.', 'think')] },
    ] },
  ],

  // =====================================================================
  // APARTMENT 6B
  // =====================================================================
  apt_enter: [
    { t: 'flag', k: 'apt_visited' },
    { t: 'if', cond: '!flag:apt_intro', then: [
      { t: 'flag', k: 'apt_intro' },
      { t: 'clock', v: '03:39' },
      think('Пахнет пылью, бурбоном и остывшим паяльником. Так пахнут квартиры одиноких мужчин, которые что-то чинят по ночам.', 'neutral'),
      { t: 'wait', ms: 900 },
      { t: 'clock', v: '03:40' },
      { t: 'sfx', id: 'ring' },
      { t: 'shake', i: 1 },
      { t: 'wait', ms: 2200 },
      { t: 'sfx', id: 'ring' },
      think('03:40. Телефон мертвеца звонит ровно тогда, когда обещали.', 'surprised'),
      { t: 'sfx', id: 'pickup' },
      say('reed', '...Рид слушает.', 'neutral'),
      { t: 'sfx', id: 'static' },
      say('radio', '...KMRD, сто один и семь. Мы не спим вместе с вами...'),
      say('radio', '...следующий звонок... линия открыта...'),
      { t: 'sfx', id: 'hangup' },
      think('Эфир. Кто-то поднёс трубку к приёмнику. Или приёмник — к трубке.', 'think'),
      think('Пять вещей. Мне нужно найти пять вещей, которые объяснят, что здесь случилось. Остальное — мебель.', 'think'),
      { t: 'objective', text: 'Найти улики в квартире 6Б (0/5)' },
      { t: 'save' },
    ] },
  ],
  apt_progress: [
    { t: 'if', cond: ['ev:phone_bill', 'ev:archive_tape', 'ev:photo_evelyn', 'ev:paystub', 'ev:glasses', '!flag:apt_done'], then: [
      { t: 'flag', k: 'apt_done' },
      think('Хватит. Квартира рассказала, что могла. Остальное расскажет соседка, если захочет.', 'think'),
      { t: 'objective', text: 'Поговорить с соседкой (кв. 6А)' },
      { t: 'sfx', id: 'note' },
      { t: 'save' },
    ] },
  ],
  apt_bill: [
    { t: 'sfx', id: 'paper' },
    think('Счёт «Пасифик Белл». Двадцать два звонка на 555-0117. Все — в 03:17.', 'surprised'),
    think('Последний — двадцать восьмого. В 03:17. Через три часа после того, как он, по словам Коула, умер.', 'angry'),
    { t: 'give', ev: 'phone_bill' }, { t: 'hide', id: 'bill' }, { t: 'run', id: 'apt_progress' },
  ],
  apt_deck: [
    { t: 'sfx', id: 'tape_play' },
    think('В деке кассета. Студийная, KMRD. От руки: «АРХИВ 79 — №7».', 'think'),
    say('tape', '...шшш... Дэниел Ортега. Мэри-Сью Кейн. Теодор Блум. Клэр Кросс...'),
    { t: 'sfx', id: 'tape_stop' },
    { t: 'if', cond: 'ev:flyer_claire', then: [
      think('Клэр Кросс. Я видел это имя три часа назад. На моей доске. Она пропала в марте этого года.', 'surprised'),
      think('А плёнке семнадцать лет.', 'surprised'),
    ], else: [
      think('Женский голос читает имена ровно, как список покупок. Ни одного знакомого. Пока.', 'think'),
    ] },
    { t: 'give', ev: 'archive_tape' }, { t: 'hide', id: 'deck' }, { t: 'run', id: 'apt_progress' },
  ],
  apt_photo: [
    think('Справочник по звукозаписи. Между страницами — фотография.', 'think'),
    think('Том и женщина в красном пальто. «Полярная звезда», закусочная на Девятой. На обороте: «Э. — 03:17. Не верь тому, что слышишь».', 'think'),
    think('Тому никогда не везло с женщинами. Этой, судя по взгляду, не везло с мужчинами.', 'smirk'),
    { t: 'give', ev: 'photo_evelyn' }, { t: 'hide', id: 'photo' }, { t: 'run', id: 'apt_progress' },
  ],
  apt_coat: [
    { t: 'sfx', id: 'paper' },
    think('Плащ ещё пахнет дождём. В кармане — корешок чека. KMRD, неделя по двадцать второе ноября. «Ночной архив — сверхурочно». Подпись: Ф. Миллер.', 'think'),
    { t: 'give', ev: 'paystub' }, { t: 'hide', id: 'coat' }, { t: 'run', id: 'apt_progress' },
  ],
  apt_glasses: [
    think('Два стакана. Бурбон. На одном — помада. Бургунди, дорогая. Не из тех, что продают в аптеке на углу.', 'think'),
    think('Том жил один. В ту ночь — нет.', 'neutral'),
    { t: 'give', ev: 'glasses' }, { t: 'hide', id: 'glasses' }, { t: 'run', id: 'apt_progress' },
  ],
  apt_machine: [
    { t: 'if', cond: '!ev:machine_log', then: [
      { t: 'sfx', id: 'switch' },
      think('Автоответчик мигает. Входящих — три. Двадцать восьмого, двадцать девятого, тридцатого. Все в 03:17. Сообщений нет.', 'think'),
      think('Кто-то звонит мёртвому каждую ночь. Наверное, проверяет, не взял ли он трубку.', 'angry'),
      { t: 'give', ev: 'machine_log' },
    ], else: [think('Лампочка мигает. Я тоже иногда так делаю, когда мне нечего сказать.', 'tired')] },
  ],
  apt_chair: [
    { t: 'if', cond: '!ev:scratches', then: [
      think('Здесь его нашли. Плед, пульт, пепельница. «Сердце», — сказал Коул.', 'tired'),
      think('А на ковре свежие борозды. Кресло двигали к окну и обратно. На подлокотнике — клочок изоленты.', 'surprised'),
      think('Люди с больным сердцем не двигают кресла. И не связывают себе руки.', 'angry'),
      { t: 'give', ev: 'scratches' },
    ], else: [think('Плед ещё помнит форму его плеч.', 'tired')] },
  ],
  apt_radio: [
    { t: 'if', cond: '!ev:old_id', then: [
      think('Приёмник «Зенит», настроен на 101.7. Под ним что-то лежит.', 'think'),
      { t: 'sfx', id: 'paper' },
      think('Удостоверение внештатника. Отдел техэкспертизы, тысяча девятьсот девяносто первый. Подпись куратора — моя.', 'surprised'),
      think('Его сократили через полгода. А он хранил эту картонку пять лет. Как будто ещё работал на нас.', 'tired'),
      { t: 'give', ev: 'old_id' },
    ], else: [think('Сто один и семь. Он слушал станцию, на которую работал. Или слушал, кто её слушает.', 'think')] },
  ],
  apt_calendar: [
    think('Календарь «Мотор-Сервис». Двадцать седьмое ноября обведено. «Э. 3:17 — «Полярная звезда»».', 'think'),
    think('Э. снова. И снова 3:17. Этот город помешался на одном времени.', 'think'),
  ],
  apt_window: [
    think('Сквозь жалюзи — неон «...ТЕЛЬ». С кресла его видно прямо. Последнее, что Том видел, — сломанная вывеска.', 'tired'),
  ],
  apt_exit: [
    { t: 'sfx', id: 'door' },
    { t: 'goto', loc: 'hall' },
  ],

  // =====================================================================
  // STUDIO — KMRD
  // =====================================================================
  studio_enter: [
    { t: 'clock', v: '04:06' },
    { t: 'if', cond: '!flag:studio_intro', then: [
      { t: 'flag', k: 'studio_intro' },
      think('Студия KMRD. Красная лампа «В ЭФИРЕ» погашена: Миллер поставил пластинку и курит.', 'neutral'),
      think('Отсюда семнадцать лет каждую ночь говорят с теми, кто не спит. Сегодня поговорят со мной.', 'think'),
      { t: 'objective', text: 'Допросить Фрэнка Миллера' },
    ] },
  ],
  studio_frank: [
    { t: 'if', cond: 'int:frank:done', then: [
      { t: 'if', cond: 'flag:frank_hostile', then: [
        say('frank', 'Дверь там же, где была, детектив.', 'angry'),
      ], else: [
        say('frank', 'Я сказал всё. Теперь дайте мне доработать. Город ждёт.', 'broken'),
      ] },
    ], else: [{ t: 'scene', key: 'interrogation', data: { id: 'frank' } }] },
  ],
  studio_shelves: [
    think('Полки с архивом. Коробки подписаны по годам: 1980, 1981... до 1996-го.', 'think'),
    think('Семьдесят девятого нет. А «Последний звонок» выходит семнадцать лет. Считать я умею.', 'smirk'),
  ],
  studio_poster: [
    think('Плакат: «Последний звонок — 17 лет в эфире! Мы не спим вместе с вами». Миллер на нём моложе и худее. Как и все мы.', 'smirk'),
  ],
  studio_onair: [
    think('Лампа «В ЭФИРЕ». Когда она горит, в этой комнате говорят правду. Или то, что за неё сойдёт.', 'think'),
  ],
  studio_exit: [
    { t: 'if', cond: 'int:frank:done', then: [
      { t: 'sfx', id: 'door' },
      { t: 'goto', loc: 'street' },
    ], else: [think('Я пришёл сюда за Миллером. Без разговора не уйду.', 'angry')] },
  ],

  // =====================================================================
  // STREET — Evelyn under the rain
  // =====================================================================
  street_enter: [
    { t: 'clock', v: '04:31' },
    { t: 'if', cond: '!flag:street_intro', then: [
      { t: 'flag', k: 'street_intro' },
      think('Хилл-стрит. Дождь, неон, телефонная будка. Здесь в марте последний раз видели Клэр Кросс.', 'think'),
      think('В будке кто-то стоит. Красное пальто.', 'surprised'),
      { t: 'objective', text: 'Поговорить с женщиной у будки' },
    ] },
  ],
  street_evelyn: [
    { t: 'if', cond: 'flag:evelyn_done', then: [
      think('Она ушла. Оставила мне спички и больше вопросов, чем было.', 'tired'),
    ], else: [{ t: 'run', id: 'evelyn_talk' }] },
  ],
  evelyn_talk: [
    say('evelyn', 'Вы стоите под дождём уже минуту, детектив. Или звоните, или проходите.', 'cold'),
    say('reed', 'Эвелин Кросс?', 'neutral'),
    say('evelyn', 'А вы — тот, кому звонят мёртвые. Том говорил, что вы придёте. Не думала, что так поздно.', 'smirk'),
    { t: 'label', id: 'ehub' },
    { t: 'choice', options: [
      { text: 'Вы были у Тома в ночь смерти', once: 'eq_there', if: ['ev:glasses'], tag: 'evidence', do: [
        say('reed', 'Два стакана. Помада бургунди. Соседка видела красное пальто в половине четвёртого.', 'neutral'),
        say('evelyn', '...Была. Мы слушали плёнку. Он хотел, чтобы я узнала голос.', 'sad'),
        say('reed', 'Узнали?', 'think'),
        say('evelyn', 'Это читала моя сестра. Клэр. В семьдесят девятом ей было семь лет, детектив. А голос — её. Взрослый.', 'afraid'),
        say('evelyn', 'Потом Том попросил меня уйти. Сказал: «Если я позвоню в три семнадцать — не бери трубку».', 'sad'),
        { t: 'flag', k: 'evelyn_admitted' },
        { t: 'rel', who: 'evelyn', d: 1 },
        { t: 'jump', to: 'ehub' },
      ] },
      { text: 'Ваша сестра — Клэр Кросс?', once: 'eq_claire', if: 'ev:flyer_claire', tag: 'ask', do: [
        say('evelyn', 'Вы видели листовку. Её все видели. Никто не искал.', 'cold'),
        say('reed', 'Я ищу.', 'neutral'),
        say('evelyn', 'Вы ищете убийцу Тома. Это не одно и то же. Хотя, может быть, одно.', 'sad'),
        { t: 'if', cond: 'ev:archive_tape', then: [
          say('reed', 'Её имя есть на плёнке. Архив семьдесят девятого года.', 'think'),
          say('evelyn', 'Я знаю. Поэтому я каждую ночь звоню Миллеру в эфир. Спрашиваю, слышал ли кто-нибудь Клэр. Он отвечает: «Следующий звонок».', 'afraid'),
          { t: 'flag', k: 'evelyn_claire' },
        ] },
        { t: 'rel', who: 'evelyn', d: 1 },
        { t: 'jump', to: 'ehub' },
      ] },
      { text: 'Что значит «03:17»?', once: 'eq_time', tag: 'ask', do: [
        say('evelyn', 'Время, когда в марте зазвонил телефон в этой будке. Клэр сняла трубку. Свидетель видел. А потом будка была пустая.', 'sad'),
        say('evelyn', 'Каждую ночь в три семнадцать я стою здесь. Если позвонят — я сниму.', 'cold'),
        { t: 'jump', to: 'ehub' },
      ] },
      { text: 'Вы последняя видели его живым. Едем в участок', once: 'eq_arrest', tag: 'accuse', do: [
        say('reed', 'Вы последняя, кто видел Тома живым. Это делает вас моим главным вопросом. Едем.', 'angry'),
        say('evelyn', 'Нет, детектив. Это делает меня следующей.', 'cold'),
        { t: 'rel', who: 'evelyn', d: -2 },
        { t: 'flag', k: 'evelyn_spooked' },
        say('evelyn', 'Спросите вашего Коула, почему он так торопился. А меня не ищите. Пока.', 'cold'),
        { t: 'jump', to: 'eout' },
      ] },
      { text: 'Мне пора', tag: 'leave', do: [{ t: 'jump', to: 'eout' }] },
    ] },
    { t: 'label', id: 'eout' },
    { t: 'if', cond: '!flag:evelyn_spooked', then: [
      say('evelyn', 'Возьмите. Если станет по-настоящему страшно, — вы поймёте, когда, — номер девять.', 'neutral'),
      { t: 'give', ev: 'matchbook' },
      say('evelyn', 'И, детектив... если вам позвонят в три семнадцать — не берите трубку. Том взял.', 'sad'),
    ] },
    { t: 'sfx', id: 'steps' },
    { t: 'flag', k: 'evelyn_done' },
    { t: 'hide', id: 'evelyn' },
    think('Красное пальто растворилось в дожде, как будто его и не было. Остались мокрые следы и вопросы.', 'tired'),
    { t: 'objective', text: 'Вернуться в участок и разобрать улики' },
    { t: 'save' },
  ],
  street_booth: [
    { t: 'if', cond: 'flag:evelyn_done', then: [
      think('Будка пустая. Трубка висит ровно. Номер на табличке: 555-0117.', 'surprised'),
      think('Это не номер будки. Это номер студии. Кто-то перепечатал табличку.', 'angry'),
    ], else: [{ t: 'run', id: 'street_evelyn' }] },
  ],
  street_car: [
    { t: 'if', cond: 'flag:evelyn_done', then: [
      { t: 'sfx', id: 'car_door' },
      { t: 'flag', k: 'board_ready' },
      { t: 'scene', key: 'travel', data: { to: 'office', radio: false, line: 'Полицейский участок, 3-й этаж. 05:02.' } },
    ], else: [think('Сначала женщина в будке.', 'think')] },
  ],
  street_sign: [
    think('Вывеска KMRD гудит. «101.7 — Мы не спим вместе с вами». Похоже на угрозу, если прочитать дважды.', 'smirk'),
  ],

  // =====================================================================
  // MORGUE — Vincent Cole and the discovery
  // =====================================================================
  morgue_enter: [
    { t: 'clock', v: '05:41' },
    { t: 'if', cond: '!flag:morgue_intro', then: [
      { t: 'flag', k: 'morgue_intro' },
      think('Морг округа. Здесь всегда пять градусов и всегда Шопен. Коул говорит, мертвецам нравится.', 'neutral'),
      { t: 'objective', text: 'Допросить Винсента Коула' },
    ] },
  ],
  morgue_cole: [
    { t: 'if', cond: 'int:cole:done', then: [
      { t: 'if', cond: '!flag:box_open', then: [think('Коробка с вещами Тома. Коул отодвинул её ко мне, не глядя.', 'think')], else: [say('cole', 'Уходите, детектив. Пожалуйста.', 'sad')] },
    ], else: [{ t: 'scene', key: 'interrogation', data: { id: 'cole' } }] },
  ],
  morgue_drawers: [
    think('Холодильные камеры. Номер четырнадцать пустой. Тома кремировали вчера. Быстро, чисто, без семьи.', 'tired'),
  ],
  morgue_radio: [
    think('На столе у Коула приёмник. Тоже настроен на 101.7. В этом городе все слушают одну станцию. Или одна станция слушает всех.', 'think'),
  ],
  morgue_box: [
    { t: 'if', cond: '!int:cole:done', then: [think('Картонная коробка под столом. Коул загораживает её ногой.', 'think')], else: [
      { t: 'if', cond: '!flag:box_open', then: [{ t: 'run', id: 'discovery' }], else: [think('Бумажник, ключи, медальон святого Христофора. Всё, что осталось от человека, который слышал больше, чем следовало.', 'tired')] },
    ] },
  ],
  discovery: [
    { t: 'flag', k: 'box_open' },
    { t: 'music', id: 'none' },
    { t: 'sfx', id: 'drawer' },
    think('Бумажник. Ключи. Медальон святого Христофора, покровителя путешественников. Далеко же ты уехал, Том.', 'tired'),
    think('И кассета. Обычная микрокассета. На наклейке, почерком Тома:', 'think'),
    { t: 'caption', text: '«ДЖ. РИД — 03:17»' },
    { t: 'give', ev: 'reed_tape' },
    { t: 'hide', id: 'box' },
    say('cole', 'Я... не знал, что там. Клянусь вам, Рид.', 'nervous'),
    think('У Коула на столе диктофон. Кассета подходит.', 'think'),
    { t: 'sfx', id: 'tape_play' },
    { t: 'music', id: 'tension' },
    { t: 'wait', ms: 900 },
    say('tape', '...шшш... Отдел особо тяжких. Рид.'),
    think('Мой голос. Мои слова. Три часа назад. Тот звонок.', 'surprised'),
    { t: 'if', cond: 'flag:reed_line', then: [{ t: 'say', who: 'tape', text: '{reed_line}' }] },
    { t: 'wait', ms: 600 },
    { t: 'shake', i: 1 },
    say('tape', 'Меня зовут Джеймс Рид. Если вы слышите это — значит, я уже мёртв.'),
    say('tape', 'Это случилось в три семнадцать. Следующей ночью.'),
    { t: 'sfx', id: 'tape_stop' },
    { t: 'wait', ms: 700 },
    think('Я этого не говорил.', 'surprised'),
    think('Пока.', 'angry'),
    { t: 'wait', ms: 800 },
    { t: 'sfx', id: 'ring' },
    { t: 'shake', i: 2 },
    { t: 'wait', ms: 2200 },
    say('cole', 'Это... это ваш номер на определителе, детектив. Ваш рабочий.', 'surprised'),
    { t: 'sfx', id: 'ring' },
    { t: 'wait', ms: 1800 },
    think('Мой телефон. В пустом отделе. Звонит сюда.', 'surprised'),
    { t: 'choice', options: [
      { text: 'Снять трубку', do: [{ t: 'flag', k: 'final_pickup' }] },
      { text: 'Не снимать', do: [{ t: 'flag', k: 'final_ignore' }] },
    ] },
    { t: 'if', cond: 'flag:final_pickup', then: [
      { t: 'sfx', id: 'pickup' },
      say('voice', '...Джим. Теперь ты знаешь, как это звучит.'),
      { t: 'sfx', id: 'hangup' },
    ], else: [
      { t: 'wait', ms: 600 },
      { t: 'sfx', id: 'ring' },
      { t: 'wait', ms: 2300 },
      think('Он звонит, пока я не сниму. Я не снимаю. Телефон замолкает на половине звонка, как будто кто-то сам положил трубку. Здесь.', 'angry'),
    ] },
    { t: 'scene', key: 'ending', data: {} },
  ],
  morgue_exit: [
    think('Уйти сейчас — значит оставить Коула наедине с его совестью. Он с ней плохо ладит.', 'think'),
  ],
};
