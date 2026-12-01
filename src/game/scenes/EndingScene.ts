import Phaser from 'phaser';
import { State } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint } from '../art/palette';
import { txt, panelImg, Menu } from '../ui/Ui';
import { wrap } from '../art/fonts';
import { EVIDENCE } from '../../content/evidence';
import { storyDeductions as SD } from '../../content/registry';
const DEDUCTIONS = { get length() { return SD().length; } };

/** Chapter end: cliffhanger card, then a case summary shaped by the player's decisions. */
export class EndingScene extends Phaser.Scene {
  constructor() { super('ending'); }

  create() {
    this.cameras.main.setBackgroundColor('#000000');
    State.setFlag('chapter1_complete');
    State.save('auto');
    Audio.music('none');
    Audio.ambience(['rain']);
    const black = this.add.rectangle(0, 0, 384, 216, 0, 1).setOrigin(0, 0);
    const t1 = txt(this, 0, 92, '03:17', C.red2, 'head').setAlpha(0);
    t1.setX(Math.round(192 - t1.width / 2));
    Audio.sfx('ring');
    this.tweens.add({ targets: t1, alpha: 1, duration: 200, yoyo: true, hold: 1800, onComplete: () => t1.destroy() });
    this.time.delayedCall(3000, () => {
      Audio.sfx('hangup');
      const a = txt(this, 0, 80, 'LAST CALL', C.amber3, 'head');
      a.setX(Math.round(192 - a.width / 2));
      const b = txt(this, 0, 98, 'Конец первой главы: «Тот, кто позвонил»', C.beige2);
      b.setX(Math.round(192 - b.width / 2));
      const c = txt(this, 0, 120, 'Продолжение следует: Глава 2 — «Голубая луна»', C.burg2);
      c.setX(Math.round(192 - c.width / 2));
      [a, b, c].forEach((o, i) => { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 1200, delay: i * 700 }); });
      Audio.music('ending');
      this.time.delayedCall(5200, () => {
        this.tweens.add({ targets: [a, b, c], alpha: 0, duration: 600, onComplete: () => this.summary() });
      });
    });
    void black;
  }

  summary() {
    panelImg(this, 8, 8, 368, 200, C.amber);
    txt(this, 18, 16, 'ДЕЛО Т. ВЭЙЛА — ИТОГИ НОЧИ', C.amber3, 'head');
    const S = State.s, f = S.flags;
    const ev = S.evidence.length, evAll = Object.keys(EVIDENCE).length;
    const ded = S.deductions.length;
    const rows: [string, string, string][] = [
      ['Улики', `${ev} из ${evAll}`, ev >= 16 ? C.teal4 : C.beige3],
      ['Выводы', `${ded} из ${DEDUCTIONS.length}`, ded >= 6 ? C.teal4 : C.beige3],
      ['Звонок в 03:17', f.choice_record ? 'Записан на плёнку' : f.choice_trace ? 'Отслежен через АТС' : 'Выслушан до конца', C.beige3],
      ['Капитан Брайс', f.told_brice ? 'Знает правду о звонке' : 'Считает звонок розыгрышем', C.beige3],
      ['Фрэнк Миллер', f.frank_accused_wrong ? 'Обвинён в убийстве. Враг' : S.interrogations.frank?.outcome === 'broke' ? 'Сломлен, рассказал об архиве' : 'Закрылся и выставил Рида', f.frank_accused_wrong ? C.red2 : C.beige3],
      ['Эвелин Кросс', f.evelyn_spooked ? 'Напугана и исчезла' : (S.rel.evelyn ?? 0) >= 2 ? 'Доверяет Риду' : 'Насторожена, но оставила спички', C.beige3],
      ['Ида Ковальски', S.interrogations.ida?.outcome === 'broke' ? 'Дала полные показания' : 'Захлопнула дверь', C.beige3],
      ['Винсент Коул', f.cole_called ? 'Признался в подлоге' : 'Молчит', C.beige3],
    ];
    rows.forEach(([k, v, col], i) => {
      txt(this, 22, 34 + i * 11, k, C.grey2);
      txt(this, 120, 34 + i * 11, v, col);
    });
    // epilogue: a few lines shaped by decisions
    const epi: string[] = [];
    if (f.final_pickup) epi.push('Рид снял трубку. Голос Тома назвал его «Джим», а потом засмеялся голосом самого Рида.');
    else epi.push('Рид не снял трубку. Телефон в морге замолчал сам, на половине звонка.');
    if (f.lied_brice) epi.push('Утром Брайс прочтёт отчёт о «розыгрыше» и сделает вид, что поверил. Снова.');
    else epi.push('Утром Брайс прочтёт отчёт и долго будет смотреть на фото с озера Сильвер.');
    if (f.frank_accused_wrong) epi.push('Адвокат Миллера уже звонит в участок. KMRD сегодня не выйдет в эфир. Или выйдет без Миллера.');
    else if (S.interrogations.frank?.outcome === 'broke') epi.push('В 03:00 «Последний звонок» выйдет в эфир. Миллер впервые за семнадцать лет боится снимать трубку.');
    if (f.evelyn_spooked) epi.push('Номер 9 в мотеле «Голубая луна» пуст. Эвелин не оставила следов. Почти.');
    else epi.push('В мотеле «Голубая луна» в номере 9 до утра горит свет.');
    let y = 128;
    for (const p of epi) for (const l of wrap(p, 340)) { if (y > 180) break; txt(this, 22, y, l, C.teal4); y += 10; }
    const m = new Menu(this, 30, 192, [
      { label: 'В главное меню', action: () => this.scene.start('title', {}) },
    ]);
    void m; void tint;
  }
}
