import type { Action, LocationDef } from '../../content/types';
import { SCRIPTS } from '../../content/chapter1/scripts';
import { LOCATIONS } from '../../content/chapter1/locations';
import { EVIDENCE } from '../../content/evidence';
import { storyDeductions } from '../../content/registry';
import { State, check } from '../state/GameState';

/** What to do for each objective (matched by the start of the objective text). */
const OBJECTIVE_HINTS: [string, string][] = [
  // ---- story 1
  ['Дотянуть до конца смены', 'Осмотрите отдел: кликайте по всему, что подсвечивается под курсором. После пары находок что-то случится.'],
  ['Доложить капитану', 'Кабинет капитана — дверь справа в отделе (или кнопка выхода справа внизу).'],
  ['Осмотреть квартиру Вэйла', 'Выход из кабинета капитана ведёт к машине, она отвезёт на Кэннери-роу. В коридоре дома нужна дверь 6Б.'],
  ['Поговорить с соседкой', 'В коридоре «Ла Паломы» постучите в дверь квартиры 6А.'],
  ['Найти улики в квартире 6Б', 'Осмотрите квартиру 6Б целиком: телефон, деку, плащ, стаканы, бумаги. Строка слева вверху показывает, остались ли улики.'],
  ['Ехать на радиостанцию', 'В коридоре «Ла Паломы» лестница слева ведёт к машине.'],
  ['Допросить Фрэнка', 'Поговорите с Фрэнком в студии. На допросе выберите утверждение и предъявите улику, которая ему противоречит.'],
  ['Выйти на Хилл-стрит', 'Выход из студии ведёт на улицу.'],
  ['Поговорить с женщиной у будки', 'На Хилл-стрит кликните по женщине у телефонной будки.'],
  ['Вернуться в участок', 'На Хилл-стрит садитесь в машину.'],
  ['Разобрать улики на доске', 'Откройте доску (B) и соедините две улики, которые не сходятся. На доске есть своя подсказка (H).'],
  ['Ехать в морг', 'Нажмите на дверь отдела (или кнопку выхода справа внизу) — машина отвезёт в морг.'],
  ['Отмечать моменты', 'Смотрите на экран Сергея и отмечайте пробелом или кликом моменты, где он спотыкается.'],
  ['Допросить Винсента Коула', 'Поговорите с Коулом в морге.'],
  ['Открыть коробку', 'Коробка с вещами стоит под столом в морге.'],
  // ---- story 2
  ['Прочитать почту', 'Кликните по монитору на своём столе в опенспейсе.'],
  ['Осмотреться и идти домой', 'Осмотрите что хотите, потом нажмите на дверь (или кнопку выхода справа внизу).'],
  ['Найти шаг, на котором теряются люди', 'В отделе аналитики кликните по центральному монитору и найдите в воронке шаг с самым большим падением.'],
  ['Найти Марго', 'Кнопка выхода справа внизу → «Исследовательская».'],
  ['Поговорить с Валентиной Петровной (дома) и Кириллом', 'Через кнопку выхода: «В гости к Валентине Петровне» и «Отделение на Ривер-стрит». Порядок любой.'],
  ['Навестить Валентину Петровну', 'Кнопка выхода → «В гости к Валентине Петровне».'],
  ['Найти Кирилла', 'Кнопка выхода → «Отделение на Ривер-стрит». Там Кирилл и операционистка.'],
  ['Поговорить с Кириллом', 'Кнопка выхода → «Отделение на Ривер-стрит», кликните по Кириллу.'],
  ['Вернуться в исследовательскую', 'Кнопка выхода → «Исследовательская», поговорите с Марго.'],
  ['Разобрать находки на стене', 'В исследовательской кликните по стене инсайтов.'],
  ['Связать улики на доске', 'Откройте доску (B) и соединяйте улики, которые объясняют друг друга. На доске есть своя подсказка (H).'],
  ['Сформулировать причину', 'Кликните по монитору на своём столе в опенспейсе.'],
  ['Спуститься к разработчикам', 'Кнопка выхода → «Разработка, 9-й этаж».'],
  ['Изучить release notes', 'В разработке: вики релизов на левом мониторе, потом поговорите с Тарасом.'],
  ['Выяснить, откуда «лишние» начавшие', 'Коридор 14-го этажа: в принтере у двери аналитики лежит распечатка.'],
  ['Поговорить со Львом', 'Отдел аналитики, Лев. На разговоре предъявите распечатку и «Странный рост».'],
  ['Убедить Плюма', 'Переговорная «Эверест», Плюм. Отвечайте на его утверждения фактами из папки улик.'],
];

/** Would running this script now hand over evidence the player doesn't have yet? */
export function givesNew(list: Action[], depth = 0): boolean {
  if (depth > 4) return false;
  for (const a of list) {
    if (a.t === 'give' && !State.has(a.ev)) return true;
    if (a.t === 'if' && givesNew(check(a.cond) ? a.then : (a.else ?? []), depth + 1)) return true;
    if (a.t === 'choice' && a.options.some((o) => givesNew(o.do, depth + 1))) return true;
    if (a.t === 'run' && givesNew(SCRIPTS[a.id] ?? [], depth + 1)) return true;
  }
  return false;
}

const storyLocations = (): LocationDef[] =>
  Object.values(LOCATIONS).filter((l) => (State.s.story === 'conv') === l.id.startsWith('b_'));

function locationsWithEvidence(except: string): LocationDef[] {
  return storyLocations().filter((l) => l.id !== except && l.hotspots.some((h) => check(h.if) && givesNew(SCRIPTS[h.script] ?? [])));
}

/** A deduction that can be made right now, with the pair that makes it. */
export function openDeduction(): { title: string; a: string; b: string } | null {
  for (const d of storyDeductions()) {
    if (State.s.deductions.includes(d.id)) continue;
    const p = d.pairs.find(([a, b]) => State.has(a) && State.has(b));
    if (p) return { title: d.title, a: p[0], b: p[1] };
  }
  return null;
}

/** Hint lines for the room the player stands in. `here` = hotspot names that still give evidence. */
export function roomHint(loc: LocationDef, here: string[]): string[] {
  const out: string[] = [];
  const obj = State.s.objective;
  const h = obj ? OBJECTIVE_HINTS.find(([k]) => obj.startsWith(k)) : undefined;
  if (obj) out.push(`Задача: ${obj}. ${h ? h[1] : ''}`.trim());
  if (here.length) out.push(`В этой комнате ещё есть улики: ${here.map((n) => `«${n}»`).join(', ')}.`);
  const d = openDeduction();
  if (d) out.push(`На доске (B) можно сделать новый вывод: попробуйте связать «${EVIDENCE[d.a]?.name}» и «${EVIDENCE[d.b]?.name}».`);
  if (!here.length) {
    const other = locationsWithEvidence(loc.id);
    if (other.length) out.push(`Новые улики ещё есть здесь: ${other.slice(0, 3).map((l) => `«${l.name}»`).join(', ')}.`);
  }
  if (!out.length) out.push('Осмотрите комнату: всё, что подсвечивается под курсором, можно изучить. Выход в другие места — кнопка справа внизу.');
  return out;
}

function scriptGives(list: Action[], ev: string, depth = 0): boolean {
  if (depth > 5) return false;
  for (const a of list) {
    if (a.t === 'give' && a.ev === ev) return true;
    if (a.t === 'if' && (scriptGives(a.then, ev, depth + 1) || scriptGives(a.else ?? [], ev, depth + 1))) return true;
    if (a.t === 'choice' && a.options.some((o) => scriptGives(o.do, ev, depth + 1))) return true;
    if (a.t === 'run' && scriptGives(SCRIPTS[a.id] ?? [], ev, depth + 1)) return true;
  }
  return false;
}

/** "Room name (object)" where a piece of evidence is picked up, if it comes from a room. */
export function whereToFind(ev: string): string | null {
  for (const l of storyLocations()) {
    const h = l.hotspots.find((x) => scriptGives(SCRIPTS[x.script] ?? [], ev));
    if (h) return `${l.name}: «${h.name}»`;
    if (l.onEnter && scriptGives(SCRIPTS[l.onEnter] ?? [], ev)) return l.name;
  }
  return null;
}
