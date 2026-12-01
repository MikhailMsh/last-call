// «Дело о потерянной конверсии» registers itself into the shared content
// tables. All ids are unique to this story (b_ prefix or distinct names).
import { EVIDENCE, BOARD_TAGS } from '../evidence';
import { CHARACTERS, SPEAKER_NAMES } from '../characters';
import { DEDUCTIONS } from '../chapter1/board';
import { SCRIPTS } from '../chapter1/scripts';
import { LOCATIONS } from '../chapter1/locations';
import { INTERROGATIONS } from '../chapter1/interrogations';
import { CONV_CHARACTERS, CONV_EVIDENCE, CONV_SPEAKERS } from './data';
import { CONV_SCRIPTS } from './scripts';
import { CONV_LOCATIONS, CONV_DEDUCTIONS } from './locations';
import { CONV_INTERROGATIONS } from './interrogations';

Object.assign(EVIDENCE, CONV_EVIDENCE);
Object.assign(BOARD_TAGS, {
  b_dash: 'Дашборд', b_mail_dina: 'Письмо', b_funnel: 'Воронка', b_funnel_android: 'Android', b_start_up: 'Рост?',
  b_valya_quote: 'Валя', b_autofill_memory: 'Раньше', b_valya_reload: 'Телефон', b_kirill_quote: 'Кирилл',
  b_branch_queue: 'Журнал', b_ut_sergey: 'Тест', b_ut_restart: 'Кадр', b_release_notes: 'Релиз', b_low_ram: 'Память',
  b_competitor_ad: 'Кэшбэк', b_competitor_app: 'Гранит', b_tracking_diff: 'Коммит', b_recount: 'Пересчёт',
});
Object.assign(SPEAKER_NAMES, CONV_SPEAKERS);
Object.assign(SCRIPTS, CONV_SCRIPTS);
Object.assign(LOCATIONS, CONV_LOCATIONS);
Object.assign(INTERROGATIONS, CONV_INTERROGATIONS);
for (const c of CONV_CHARACTERS) if (!CHARACTERS.some((x) => x.id === c.id)) CHARACTERS.push(c);
for (const d of CONV_DEDUCTIONS) if (!DEDUCTIONS.some((x) => x.id === d.id)) DEDUCTIONS.push(d);

export const CONV_BOARD_PEOPLE: { id: string; name: string; note: string; known: string }[] = [
  { id: 'dina', name: 'ДИНА', note: 'PM. «+40% к пятнице»', known: 'flag:c1_meet' },
  { id: 'lev', name: 'ЛЕВ', note: 'Аналитик. Версия: кэшбэк конкурентов', known: 'flag:c2_lev' },
  { id: 'margo', name: 'МАРГО', note: 'Исследователь. «Люди показывают почему»', known: 'flag:c3_margo' },
  { id: 'taras', name: 'ТАРАС', note: 'Android. Убрал чтение SMS по требованию ИБ', known: 'flag:taras_met' },
  { id: 'belsky', name: 'ШЕФ', note: 'Аркадий Бельский, руководитель продукта. Просил «рост верха»', known: 'flag:c1_meet' },
  { id: 'plum', name: 'ПЛЮМ', note: 'Вице-президент. «Сделайте зелёной»', known: 'flag:c8' },
];

// Where each chapter starts when picked from «Выбрать главу».
export const CONV_CHAPTER_START: Record<number, { loc: string; script: string }> = {
  1: { loc: 'b_open', script: 'c1_start' },
  2: { loc: 'b_analytics', script: 'c2_start' },
  3: { loc: 'b_lab', script: 'c3_start' },
  4: { loc: 'b_lab', script: 'c4_start' },
  5: { loc: 'b_analytics', script: 'c5_start' },
  6: { loc: 'b_dev', script: 'dev_enter' },
  7: { loc: 'b_open', script: 'c7_start' },
  8: { loc: 'b_meet', script: 'c8_start' },
  9: { loc: 'b_open', script: 'c9_start' },
};
