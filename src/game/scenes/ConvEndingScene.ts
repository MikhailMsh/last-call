import Phaser from 'phaser';
import { State } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C } from '../art/palette';
import { txt, panelImg, Menu } from '../ui/Ui';
import { wrap } from '../art/fonts';
import { fadeIn } from '../systems/Flow';
import { Progress } from '../state/Story';
import { SCRIPTS } from '../../content/chapter1/scripts';
import { storyDeductions, storyEvidenceTotal } from '../../content/registry';

interface EndingDef { title: string; tag: string; good: boolean; text: string }
const ENDINGS: Record<string, EndingDef> = {
  honest: {
    title: 'Честный отчёт', tag: 'Лучший финал', good: true,
    text: 'Плюм прочитал заголовок «14% → 17,6%» дважды. Потом позвонил Майклу и сказал: «Впервые за год мне не продают слайд». Автоподстановку раскатили на всех. Лев вернул старое определение card_start и теперь пишет в отчётах, что именно считает. Валентина Петровна оформила карту за четыре минуты и прислала в банк фото пирожков. Тетрадку в окне 3 операционистка выбросила.',
  },
  vanity: {
    title: 'Красивая цифра', tag: 'Финал', good: false,
    text: '«Конверсия выросла на 60%!» Плюм зачитал это на совете директоров, Бельский получил премию за «разворот». Через квартал Лев вернул старое определение card_start, и на дашборде появилось «−20%». Никто уже не помнил почему. Дину вызвали объясняться. Майкла — следующим. Исправление работает, но доверия к цифрам больше нет.',
  },
  green: {
    title: 'Зелёная кнопка', tag: 'Финал', good: false,
    text: 'Кнопка стала зелёной, как деньги. Плюм показывал её всем на этаже. Конверсия осталась на 14%. На Ривер-стрит открыли второе окно «не получилось в приложении», и очередь под баннером «Карта за 5 минут» стала ещё длиннее. Причина, известная Майклу, так и осталась в его папке с уликами.',
  },
  redesign: {
    title: 'Редизайн редизайна', tag: 'Финал', good: false,
    text: 'Новый флоу оформления занял 46 экранов и три согласования. Он вышел весной — красивый, с анимацией. За эти месяцы двести человек в неделю уходили на том же шаге SMS. Автоподстановку, которую Тарас вернул бы за пять дней, в итоге вернули в новом флоу. Как пункт номер 31.',
  },
};

const EXTRA_LESSONS: Record<string, string> = {
  drop_off: 'Точка отказа', abs_drop: 'Самый большой — не значит сломанный', noise: 'Шум против сигнала',
  segmentation: 'Сегментация', say_vs_do: 'Слова против действий',
};

function lessonTitles(): Record<string, { title: string; mistake: boolean }> {
  const out: Record<string, { title: string; mistake: boolean }> = {};
  const walk = (a: any) => {
    if (Array.isArray(a)) return a.forEach(walk);
    if (!a || typeof a !== 'object') return;
    if (a.t === 'lesson') out[a.id] = { title: a.title, mistake: !!a.mistake };
    for (const k of Object.keys(a)) if (typeof a[k] === 'object') walk(a[k]);
  };
  walk(Object.values(SCRIPTS));
  for (const [id, title] of Object.entries(EXTRA_LESSONS)) if (!out[id]) out[id] = { title, mistake: ['abs_drop', 'noise', 'say_vs_do'].includes(id) };
  return out;
}

/** Story 2 finale: ending card, then a research report on the player's investigation. */
export class ConvEndingScene extends Phaser.Scene {
  constructor() { super('convending'); }

  create(data: { id?: string }) {
    const id = data?.id && ENDINGS[data.id] ? data.id : 'honest';
    const E = ENDINGS[id];
    this.cameras.main.setBackgroundColor('#000000');
    fadeIn(this, 800);
    State.setFlag('conv_ending', id);
    State.save('auto');
    Progress.finish('conv', id);
    Audio.music('ending');
    Audio.ambience(['rain']);
    const a = txt(this, 0, 54, 'ФИНАЛ', E.good ? C.teal4 : C.red2, 'sm');
    a.setX(Math.round(192 - a.width / 2));
    const b = txt(this, 0, 66, `«${E.title.toUpperCase()}»`, C.amber3, 'head');
    b.setX(Math.round(192 - b.width / 2));
    const lines = wrap(E.text, 330, 'body');
    const objs = [a, b, ...lines.map((l, i) => txt(this, 27, 90 + i * 11, l, C.beige3, 'body'))];
    objs.forEach((o, i) => { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 900, delay: i < 2 ? i * 500 : 1200 + (i - 2) * 120 }); });
    const hint = txt(this, 0, 200, 'ENTER — итоги расследования', C.grey2, 'sm');
    hint.setX(Math.round(192 - hint.width / 2)).setAlpha(0);
    this.tweens.add({ targets: hint, alpha: 1, duration: 600, delay: 2600 });
    let done = false;
    const next = () => {
      if (done) return; done = true;
      this.tweens.add({ targets: [...objs, hint], alpha: 0, duration: 400, onComplete: () => { objs.forEach((o) => o.destroy()); hint.destroy(); this.summary(E); } });
    };
    this.time.delayedCall(2600, () => {
      this.input.keyboard!.once('keydown', next);
      this.input.once('pointerdown', next);
    });
  }

  summary(E: EndingDef) {
    panelImg(this, 8, 8, 368, 200, E.good ? C.teal3 : C.amber);
    txt(this, 18, 15, 'ОТЧЁТ О РАССЛЕДОВАНИИ', C.amber3, 'mdB');
    txt(this, 200, 17, `Финал: «${E.title}»`, E.good ? C.teal4 : C.red2, 'sm');
    const S = State.s;
    const mistakes = Number(S.flags.mistakes) || 0;
    const seen = String(S.flags.lessons || '').split(',').filter(Boolean);
    const titles = lessonTitles();
    const learned = seen.filter((id) => titles[id] && !titles[id].mistake);
    const errs = seen.filter((id) => titles[id]?.mistake);
    const total = Object.values(titles).filter((t) => !t.mistake).length;
    const conv = (S.evidence ?? []).length;
    const rows: [string, string][] = [
      ['Улики', `${conv} из ${storyEvidenceTotal()}`],
      ['Выводы на доске', `${S.deductions.length} из ${storyDeductions().length}`],
      ['Заметки исследователя', `${learned.length} из ${total}`],
      ['Ошибки исследования', mistakes ? `${mistakes} (и каждая чему-то научила)` : 'ни одной'],
    ];
    rows.forEach(([k, v], i) => { txt(this, 18, 32 + i * 11, k, C.grey2); txt(this, 130, 32 + i * 11, v, C.beige3); });
    txt(this, 18, 80, 'ЧЕМУ НАУЧИЛСЯ МАЙКЛ', C.teal4, 'sm');
    const list = learned.map((id) => titles[id].title);
    list.slice(0, 16).forEach((t, i) => txt(this, 18 + (i >= 8 ? 176 : 0), 91 + (i % 8) * 10, '· ' + (t.length > 32 ? t.slice(0, 31) + '…' : t), C.beige2, 'sm'));
    if (errs.length) {
      const e = 'Ошибки: ' + errs.map((id) => titles[id].title).join(', ');
      wrap(e, 215, 'sm').slice(0, 2).forEach((l, i) => txt(this, 18, 184 + i * 10, l, C.red2, 'sm'));
    }
    new Menu(this, 262, 184, [
      { label: 'В меню истории', action: () => this.scene.start('convtitle', {}) },
      { label: 'Выбрать историю', action: () => this.scene.start('storyselect', {}) },
    ]);
  }
}
