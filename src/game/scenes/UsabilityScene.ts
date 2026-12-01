import Phaser from 'phaser';
import { State } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint } from '../art/palette';
import { txt, panelImg, UText } from '../ui/Ui';
import { wrap } from '../art/fonts';
import { go, fadeIn } from '../systems/Flow';
import { runScript } from './DialogueScene';
import type { Action } from '../../content/types';

// Usability test playback behind the one-way mirror. The player steps through
// the recording and marks moments of friction. Three key moments must be found.

type Kind = 'none' | 'trap' | 'minor' | 'key';
interface Frame { tc: string; screen: string; act: string; quote: string; kind: Kind; key?: string }
const FRAMES: Frame[] = [
  { tc: '00:05', screen: 'home', kind: 'none', act: 'Открывает приложение, сразу находит раздел «Карты».', quote: 'Так, карты. Ну это просто.' },
  { tc: '00:21', screen: 'cards', kind: 'trap', act: 'Нажимает «Оформить карту» с первой секунды, не задерживаясь.', quote: 'Кнопка серенькая какая-то. Зелёную бы. Ну ладно, жму.' },
  { tc: '01:10', screen: 'form', kind: 'minor', act: 'Заполняет паспорт. Один раз ищет, где серия, находит сам.', quote: 'Серия... ага, сверху. «Кем выдан» — длинно, но ладно.' },
  { tc: '03:02', screen: 'code', kind: 'key', key: 'wait', act: 'Экран «Мы отправили код». Восемь секунд смотрит на пустое поле. Ничего не происходит.', quote: 'А код где? Он же раньше сам вставлялся...' },
  { tc: '03:31', screen: 'sms', kind: 'key', key: 'switch', act: 'Сворачивает банк, открывает «Сообщения», шепчет цифры, чтобы не забыть.', quote: 'Пять, восемь, один, один. Пять-восемь-один-один.' },
  { tc: '04:12', screen: 'reload', kind: 'key', key: 'reset', act: 'Возвращается в банк. Логотип, загрузка. Анкета пустая.', quote: 'Э... А где всё? Я же только что заполнял.' },
  { tc: '04:40', screen: 'empty', kind: 'minor', act: 'Листает пустую анкету вверх-вниз. Закрывает приложение.', quote: 'Не, второй раз я это не буду. Связь, наверное, плохая.' },
];
const KEYS = ['wait', 'switch', 'reset'];

const say = (who: string, text: string, emo?: string): Action => ({ t: 'say', who, text, emo });
const think = (text: string, emo = 'think'): Action => ({ t: 'say', who: 'think', text, emo });

export class UsabilityScene extends Phaser.Scene {
  i = 0; busy = false;
  marked = new Set<number>();
  screen!: Phaser.GameObjects.Container;
  tcText!: UText; actText!: UText[]; quoteText!: UText[];
  marksText!: UText;
  markBtn!: UText;
  track!: Phaser.GameObjects.Graphics;
  afterScript?: () => void;
  attempt = 0;

  constructor() { super('usability'); }

  create() {
    (this as any)._leaving = false;
    this.i = 0; this.busy = false; this.marked = new Set(); this.actText = []; this.quoteText = [];
    fadeIn(this, 500);
    this.cameras.main.setBackgroundColor('#05060b');
    Audio.music('tension');
    panelImg(this, 4, 4, 376, 208, C.teal3);
    txt(this, 12, 9, 'ЮЗАБИЛИТИ-ТЕСТ · СЕРГЕЙ, 46, ANDROID', C.amber3, 'mdB');
    txt(this, 12, 22, 'Задание: «Оформите карту». Отмечайте моменты, где ему трудно.', C.grey2, 'sm');
    // phone
    this.add.image(26, 40, 'ut_phone').setOrigin(0, 0);
    this.screen = this.add.container(30, 50);
    // REC lamp
    const rec = this.add.circle(124, 44, 3, tint(C.red2));
    this.tweens.add({ targets: rec, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
    txt(this, 131, 40, 'REC', C.red2, 'sm');
    this.tcText = txt(this, 156, 40, '', C.grey2, 'sm');
    txt(this, 124, 56, 'ДЕЙСТВИЕ', C.grey2, 'sm');
    txt(this, 124, 104, 'ГОВОРИТ ВСЛУХ', C.grey2, 'sm');
    this.track = this.add.graphics();
    this.marksText = txt(this, 124, 150, '', C.teal4, 'sm');
    panelImg(this, 120, 166, 254, 40, C.burg2);
    this.markBtn = this.button(128, 172, '[ПРОБЕЛ] Отметить проблему', () => this.mark());
    this.button(128, 186, '[→] Дальше', () => this.next());
    this.button(260, 186, '[←] Назад', () => this.prev());
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.events.on('script:done', () => { this.busy = false; const f = this.afterScript; this.afterScript = undefined; f?.(); });
    this.show();
    this.play([
      say('margo', 'Запись пошла. Он нас не видит. Не стучи по стеклу, это не аквариум.', 'smile'),
    ]);
  }

  button(x: number, y: number, label: string, fn: () => void) {
    const t = txt(this, x, y, label, C.beige2, 'bodyB');
    t.setInteractive(new Phaser.Geom.Rectangle(-3, -2, t.width + 6, 13), Phaser.Geom.Rectangle.Contains);
    t.on('pointerover', () => { (t as any).setTint?.(tint(C.amber3)); Audio.sfx('tick'); });
    t.on('pointerout', () => (t as any).setTint?.(tint(C.beige2)));
    t.on('pointerdown', () => { if (!this.busy) fn(); });
    return t;
  }

  play(actions: Action[], then?: () => void) {
    this.busy = true; this.afterScript = then;
    runScript(this, actions);
  }

  drawScreen(kind: string) {
    const S = this.screen; S.removeAll(true);
    const W = 76, H = 86;
    const r = (x: number, y: number, w: number, h: number, c: string) => S.add(this.add.rectangle(x, y, w, h, tint(c)).setOrigin(0, 0));
    const t = (x: number, y: number, s: string, c: string = C.ink) => S.add(txt(this, x, y, s, c, 'sm'));
    r(0, 0, W, H, kind === 'reload' ? C.navy2 : kind === 'sms' ? C.beige3 : C.paper);
    if (kind !== 'sms' && kind !== 'reload') { r(0, 0, W, 10, C.burg2); t(3, 1, 'Кэпиталос', C.beige3); }
    switch (kind) {
      case 'home':
        t(4, 14, 'Баланс'); t(4, 23, '12 480 р.', C.navy2);
        ['Платежи', 'Переводы', 'Карты'].forEach((s, k) => { r(4, 36 + k * 15, 68, 12, k === 2 ? C.amber3 : C.beige2); t(7, 37 + k * 15, s); });
        break;
      case 'cards':
        t(4, 14, 'Карта «Город»'); r(10, 26, 56, 32, C.ink); t(14, 44, '**** 0000', C.beige2);
        r(6, 66, 64, 14, C.grey1); t(13, 68, 'Оформить', C.paper);
        break;
      case 'form':
        ['Серия', 'Номер', 'Кем выдан'].forEach((s, k) => { t(4, 13 + k * 18, s, C.grey); r(4, 21 + k * 18, 68, 8, C.beige2); t(6, 20 + k * 18, ['45 07', '123456', 'ОВД Центр...'][k], C.navy2); });
        r(6, 70, 64, 12, C.grey1); t(18, 71, 'Далее', C.paper);
        break;
      case 'code':
        t(4, 13, 'Мы отправили код'); t(4, 22, 'на +7 *** 41', C.grey);
        r(10, 34, 56, 12, C.beige2); t(16, 35, '_ _ _ _', C.grey);
        for (let k = 0; k < 9; k++) r(8 + (k % 3) * 21, 52 + Math.floor(k / 3) * 11, 18, 9, C.beige1);
        break;
      case 'sms':
        r(0, 0, W, 10, C.teal2); t(3, 1, 'Сообщения', C.paper);
        r(4, 16, 60, 26, C.paper); t(7, 18, 'KAPITALOS:', C.navy2); t(7, 28, 'код 5811', C.ink);
        break;
      case 'reload': {
        t(18, 30, 'Кэпиталос', C.beige3);
        const bar = this.add.rectangle(14, 48, 0, 3, tint(C.amber2)).setOrigin(0, 0); S.add(bar);
        this.tweens.add({ targets: bar, width: 48, duration: 1400, repeat: -1 });
        break;
      }
      case 'empty':
        ['Серия', 'Номер', 'Кем выдан'].forEach((s, k) => { t(4, 13 + k * 18, s, C.grey); r(4, 21 + k * 18, 68, 8, C.beige2); });
        r(6, 70, 64, 12, C.grey1); t(18, 71, 'Далее', C.paper);
        break;
    }
  }

  show() {
    const f = FRAMES[this.i];
    this.drawScreen(f.screen);
    this.tcText.setText(`${f.tc}  ·  кадр ${this.i + 1} из ${FRAMES.length}`);
    this.actText.forEach((o) => o.destroy()); this.quoteText.forEach((o) => o.destroy());
    this.actText = wrap(f.act, 246, 'body').slice(0, 4).map((l, k) => txt(this, 124, 66 + k * 11, l, C.beige3, 'body'));
    this.quoteText = wrap(`«${f.quote}»`, 246, 'body').slice(0, 3).map((l, k) => txt(this, 124, 114 + k * 11, l, C.amber3, 'body'));
    const g = this.track; g.clear();
    for (let k = 0; k < FRAMES.length; k++) {
      g.fillStyle(tint(k === this.i ? C.amber3 : this.marked.has(k) ? C.red2 : C.grey0), 1);
      g.fillRect(124 + k * 34, 142, 30, 4);
    }
    this.marksText.setText(this.marked.size ? `Отмечено моментов: ${this.marked.size}` : 'Пока ничего не отмечено');
    this.markBtn.setText(this.marked.has(this.i) ? '[ПРОБЕЛ] Снять отметку' : '[ПРОБЕЛ] Отметить проблему');
    Audio.sfx('tape_play');
  }

  mark() {
    if (this.marked.has(this.i)) this.marked.delete(this.i); else { this.marked.add(this.i); Audio.sfx('select'); }
    this.show();
  }

  prev() { if (this.i > 0) { this.i--; this.show(); } }

  next() {
    if (this.i < FRAMES.length - 1) { this.i++; this.show(); return; }
    this.finish();
  }

  finish() {
    const found = KEYS.filter((k) => [...this.marked].some((i) => FRAMES[i].key === k));
    const trap = [...this.marked].some((i) => FRAMES[i].kind === 'trap');
    const acts: Action[] = [{ t: 'sfx', id: 'tape_stop' }];
    if (trap && !State.flag('ut_trap_seen')) {
      acts.push({ t: 'flag', k: 'ut_trap_seen' },
        say('margo', 'Ты отметил «зелёную бы». А что он сделал в эту секунду?', 'think'),
        think('Нажал. Сразу. Слова сказали одно, руки — другое.', 'tired'),
        { t: 'lesson', id: 'say_vs_do', mistake: true, title: 'Слова против действий', text: 'Мнение о цвете — не проблема, если человек при этом без запинки выполняет действие. На тесте важнее, что человек делает, чем что он говорит.' });
    }
    if (found.length < KEYS.length) {
      this.attempt++;
      const miss = KEYS.filter((k) => !found.includes(k));
      const hintFor: Record<string, string> = {
        wait: 'момент, когда он ждёт код, а код не приходит в поле',
        switch: 'момент, когда он уходит из приложения за кодом',
        reset: 'момент, когда он возвращается к пустой анкете',
      };
      acts.push(
        say('margo', `Ты пропустил ${hintFor[miss[0]]}. Перемотаем и посмотрим ещё раз.`, 'stern'),
      );
      this.play(acts, () => { this.i = 0; this.show(); });
      return;
    }
    acts.push(
      say('margo', 'Три момента. Он ждёт подсказку, которой нет. Уходит за кодом. Возвращается — и мы стёрли всё, что он ввёл.', 'smile'),
      { t: 'give', ev: 'b_ut_sergey' },
      { t: 'give', ev: 'b_ut_restart' },
    );
    this.play(acts, () => {
      go(this, 'location', { id: State.s.location || 'b_lab', resumed: true, run: 'ut_done' });
    });
  }

  onKey(e: KeyboardEvent) {
    if (this.busy || e.repeat) return;
    switch (e.code) {
      case 'Space': case 'KeyM': this.mark(); break;
      case 'ArrowRight': case 'Enter': case 'KeyD': this.next(); break;
      case 'ArrowLeft': case 'KeyA': this.prev(); break;
    }
  }
}
