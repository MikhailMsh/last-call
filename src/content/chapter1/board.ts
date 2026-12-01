import type { DeductionDef } from '../types';

export const DEDUCTIONS: DeductionDef[] = [
  {
    id: 'time_forged', key: true, title: 'Время смерти подделано',
    text: 'По заключению Коула Вэйл умер до половины первого. Но после трёх он ещё был жив: спорил с женщиной и звонил со своего номера. Заключение — ложь.',
    pairs: [['death_report', 'ida_time'], ['death_report', 'phone_bill']],
    onDeduce: [
      { t: 'say', who: 'think', emo: 'angry', text: 'Коул соврал. Или ему велели соврать. В обоих случаях он мне всё расскажет.' },
      { t: 'objective', text: 'Ехать в морг к Винсенту Коулу (дверь)' },
      { t: 'save' },
    ],
  },
  {
    id: 'not_heart', title: 'Это не сердце',
    text: 'Кресло сдвигали, на подлокотнике изолента. Вэйла удерживали. «Острая сердечная недостаточность» — удобное слово для неудобной смерти.',
    pairs: [['scratches', 'death_report']],
  },
  {
    id: 'evelyn_there', title: 'Гостья в ночь смерти',
    text: 'Женщина в красном с фотографии — «Э.» — была у Вэйла в ночь смерти. Пила бурбон, спорила, ушла в слезах около 03:30.',
    pairs: [['glasses', 'photo_evelyn'], ['glasses', 'ida_woman'], ['photo_evelyn', 'ida_woman']],
  },
  {
    id: 'loop_0317', title: 'Петля 03:17',
    text: 'Вэйл каждую ночь звонил в эфир KMRD в 03:17. После его смерти звонки не прекратились: в 03:17 звонят ему и звонят с его номера.',
    pairs: [['phone_bill', 'machine_log'], ['machine_log', 'call_trace'], ['phone_bill', 'call_trace'], ['machine_log', 'call_tape'], ['machine_log', 'call_radio']],
  },
  {
    id: 'spliced', title: 'Голос из склеек',
    text: 'Голос в трубке и голос на автоответчике совпадают до вздоха. Звонивший не подражал Вэйлу. Он собрал его речь из старых записей.',
    pairs: [['call_tape', 'msg_vail'], ['call_radio', 'msg_vail'], ['call_trace', 'msg_vail']],
  },
  {
    id: 'prophecy', title: 'Плёнка, которая знает',
    text: 'На кассете 1979 года звучит имя Клэр Кросс, пропавшей в 1996-м. Запись старше исчезновения на семнадцать лет.',
    pairs: [['archive_tape', 'flyer_claire']],
  },
  {
    id: 'frank_paid', title: 'Миллер платил за архив',
    text: 'Вэйла не уволили. Миллер платил ему наличными за «ночной архив» — за работу с плёнками 1979 года, которых якобы не существует.',
    pairs: [['paystub', 'archive_tape'], ['paystub', 'frank_archive']],
  },
  {
    id: 'first_season', title: '«Первый сезон»',
    text: 'Брайс и Миллер знакомы с 1979 года, с «первого сезона» «Последнего звонка». Капитан не упомянул об этом, когда велел «не шуметь».',
    pairs: [['fishing_photo', 'frank_archive'], ['fishing_photo', 'kmrd_air'], ['fishing_photo', 'radio_guide']],
  },
];
