import Phaser from 'phaser';
import { State } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint } from '../art/palette';
import { txt, panelImg, UText } from '../ui/Ui';
import { go, fadeIn } from '../systems/Flow';
import { runScript } from './DialogueScene';
import type { Action } from '../../content/types';

// Interactive funnel: compare step conversion before (1.9) and after (2.0)
// the release, find the leak, then segment by platform/age.

const STEPS = ['Открыли приложение', 'Раздел «Карты»', 'Начали оформление', 'Заполнили анкету', 'Ввели SMS-код', 'Карта выпущена'];
interface Seg { id: string; label: string; base: number; before: number[]; after: number[] }
const SEGS: Seg[] = [
  { id: 'all', label: 'Все клиенты', base: 100000, before: [0.40, 0.55, 0.60, 0.75, 0.40], after: [0.41, 0.60, 0.569, 0.48, 0.403] },
  { id: 'ios', label: 'iOS', base: 45000, before: [0.41, 0.55, 0.61, 0.76, 0.40], after: [0.42, 0.61, 0.58, 0.66, 0.40] },
  { id: 'android', label: 'Android', base: 55000, before: [0.39, 0.55, 0.59, 0.74, 0.40], after: [0.40, 0.59, 0.56, 0.34, 0.40] },
  { id: 'a45', label: 'Android 45+', base: 18000, before: [0.36, 0.54, 0.57, 0.72, 0.39], after: [0.37, 0.58, 0.53, 0.21, 0.39] },
];
const LEAK = 3;
const ROW_Y = 48, ROW_H = 26;

const say = (who: string, text: string, emo?: string): Action => ({ t: 'say', who, text, emo });
const think = (text: string, emo = 'think'): Action => ({ t: 'say', who: 'think', text, emo });

export class FunnelScene extends Phaser.Scene {
  seg = 0; row = 0; busy = false; review = false;
  phase: 'mark' | 'segment' | 'done' = 'mark';
  layer!: Phaser.GameObjects.Container;
  hint!: UText;
  sum!: UText;
  hl!: Phaser.GameObjects.Rectangle;
  tabs: UText[] = [];
  afterScript?: () => void;

  constructor() { super('funnel'); }

  create(data: { review?: boolean }) {
    (this as any)._leaving = false;
    this.review = !!data?.review;
    this.seg = 0; this.row = 0; this.busy = false; this.tabs = [];
    this.phase = this.review ? 'done' : 'mark';
    fadeIn(this, 400);
    this.cameras.main.setBackgroundColor('#07080f');
    Audio.music('board');
    Audio.sfx('modem');
    panelImg(this, 4, 4, 376, 208, C.teal3);
    txt(this, 12, 9, 'ВОРОНКА ОФОРМЛЕНИЯ КАРТЫ', C.amber3, 'mdB');
    this.add.rectangle(206, 13, 8, 4, tint(C.grey1)).setOrigin(0, 0);
    txt(this, 217, 10, '1.9, до релиза', C.grey2, 'sm');
    this.add.rectangle(276, 13, 8, 4, tint(C.amber2)).setOrigin(0, 0);
    txt(this, 287, 10, '2.0, сейчас', C.amber3, 'sm');
    const close = txt(this, 326, 10, 'ESC — выход', C.grey2, 'sm');
    close.setInteractive(new Phaser.Geom.Rectangle(-3, -2, close.width + 6, 12), Phaser.Geom.Rectangle.Contains);
    close.on('pointerdown', () => this.tryLeave());
    let x = 12;
    SEGS.forEach((s, i) => {
      const t = txt(this, x, 24, s.label, C.beige1, 'bodyB');
      t.setInteractive(new Phaser.Geom.Rectangle(-3, -2, t.width + 6, 13), Phaser.Geom.Rectangle.Contains);
      t.on('pointerdown', () => { if (!this.busy) this.setSeg(i); });
      t.on('pointerover', () => Audio.sfx('tick'));
      this.tabs.push(t);
      x += t.width + 14;
    });
    txt(this, 14, 37, 'ПЕРЕХОД', C.grey2, 'sm');
    txt(this, 104, 37, 'УШЛИ', C.grey2, 'sm');
    txt(this, 150, 37, 'ДОЛЯ ДОШЕДШИХ', C.grey2, 'sm');
    txt(this, 262, 37, 'БЫЛО → СТАЛО', C.grey2, 'sm');
    this.hl = this.add.rectangle(8, ROW_Y - 3, 368, ROW_H - 2, tint(C.amber0), 0.35).setOrigin(0, 0).setStrokeStyle(1, tint(C.amber2));
    this.layer = this.add.container(0, 0);
    for (let i = 0; i < 5; i++) {
      const z = this.add.zone(8, ROW_Y - 3 + i * ROW_H, 368, ROW_H - 2).setOrigin(0, 0).setInteractive({ cursor: 'pointer' });
      z.on('pointerover', () => { if (!this.busy && this.row !== i) { this.row = i; Audio.sfx('tick'); this.draw(); } });
      z.on('pointerdown', () => { if (!this.busy) { this.row = i; this.draw(); this.mark(); } });
    }
    panelImg(this, 8, 180, 368, 28, C.burg2);
    this.sum = txt(this, 14, 183, '', C.teal4, 'sm');
    this.hint = txt(this, 14, 194, '', C.beige3, 'sm');
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.events.on('script:done', () => {
      this.busy = false;
      const f = this.afterScript; this.afterScript = undefined; f?.();
      this.draw();
    });
    this.draw();
    if (!this.review) this.play([
      think('Пять переходов между шестью шагами. Где-то здесь протечка, которая открылась в день релиза.', 'think'),
      say('lev', 'Отметьте переход, где, по-вашему, проблема. Enter или клик. Только не тыкайте во всё подряд, это не лотерея.', 'smug'),
    ]);
  }

  play(actions: Action[], then?: () => void) {
    this.busy = true; this.afterScript = then;
    runScript(this, actions);
  }

  counts(s: Seg, rates: number[]) {
    const out = [s.base];
    for (const r of rates) out.push(Math.round(out[out.length - 1] * r));
    return out;
  }

  setSeg(i: number) {
    if (this.phase === 'mark' && i !== 0) {
      Audio.sfx('deny');
      this.hint.setText('Сначала найдите протечку на всех клиентах, потом смотрите сегменты.');
      return;
    }
    this.seg = i; Audio.sfx('select');
    this.draw();
    if (this.phase === 'segment' && (SEGS[i].id === 'android' || SEGS[i].id === 'a45')) {
      this.play([
        { t: 'give', ev: 'b_funnel_android' },
        think(SEGS[i].id === 'a45' ? 'Android, сорок пять плюс: семьдесят два процента было, двадцать один стало. Вот где пожар.' : 'Android: семьдесят четыре процента было, тридцать четыре стало. На iOS — почти без изменений.', 'surprised'),
        { t: 'lesson', id: 'segmentation', title: 'Сегментация', text: 'Общая цифра усредняет разных людей. Разбейте воронку по платформе, возрасту, новизне клиента — и окажется, что проблема живёт в конкретном сегменте. Это уже почти адрес.' },
      ], () => { this.phase = 'done'; });
    }
  }

  draw() {
    this.layer.removeAll(true);
    const L = this.layer;
    const s = SEGS[this.seg];
    this.tabs.forEach((t, i) => {
      (t as any).setTint?.(tint(i === this.seg ? C.amber3 : (this.phase === 'mark' && i ? C.grey1 : C.beige1)));
      if (i === this.seg) L.add(this.add.rectangle(t.x - 2, 35, t.width + 4, 1, tint(C.amber3)).setOrigin(0, 0));
    });
    const b = this.counts(s, s.before), a = this.counts(s, s.after);
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    for (let i = 0; i < 5; i++) {
      const y = ROW_Y + i * ROW_H;
      const sel = i === this.row;
      L.add(txt(this, 14, y, `${STEPS[i]} →`, sel ? C.amber3 : C.grey2, 'sm'));
      L.add(txt(this, 14, y + 9, STEPS[i + 1], sel ? C.amber3 : C.beige3, 'bodyB'));
      L.add(txt(this, 104, y + 9, (a[i] - a[i + 1]).toLocaleString('ru-RU'), C.grey2, 'sm'));
      const rb = s.before[i], ra = s.after[i];
      L.add(this.add.rectangle(150, y + 3, Math.round(rb * 100), 5, tint(C.grey1)).setOrigin(0, 0));
      L.add(this.add.rectangle(150, y + 11, Math.round(ra * 100), 5, tint(C.amber2)).setOrigin(0, 0));
      L.add(txt(this, 262, y + 5, `${pct(rb)} → ${pct(ra)}`, sel ? C.amber3 : C.beige3, 'bodyB'));
      const d = Math.round((ra - rb) * 100);
      L.add(txt(this, 326, y + 6, `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)} п.п.`, d <= -10 ? C.red2 : d > 2 ? C.teal4 : C.grey2, 'sm'));
    }
    this.hl.setY(ROW_Y - 3 + this.row * ROW_H);
    const conv = (c: number[]) => ((c[5] / c[2]) * 100).toFixed(1).replace('.', ',');
    this.sum.setText(`${s.label}: из начавших оформление карту получили ${conv(b)}% → ${conv(a)}%`);
    this.hint.setText(this.phase === 'mark' ? '↑↓ — выбор, Enter или клик — «здесь сломалось»'
      : this.phase === 'segment' ? 'У всех ли сломалось одинаково? Сегменты: ← → или клик по вкладке'
        : 'Готово. ESC — вернуться. ← → — сегменты');
  }

  mark() {
    if (this.busy) return;
    if (this.phase !== 'mark') { Audio.sfx('tick'); return; }
    Audio.sfx('select');
    const r = this.row;
    if (r === LEAK) {
      this.play([
        { t: 'sfx', id: 'contradiction' },
        think('Анкета → SMS-код. Было семьдесят пять процентов, стало сорок восемь. Остальные переходы почти не изменились.', 'surprised'),
        { t: 'give', ev: 'b_funnel' },
        { t: 'lesson', id: 'drop_off', title: 'Точка отказа', text: 'Ищите не самый большой отток, а тот, что изменился. Сравните конверсию каждого шага до и после события — релиза, кампании, сбоя. Там, где разница, и живёт причина.' },
      ], () => { this.phase = 'segment'; });
      return;
    }
    if (r === 0) {
      this.play([
        say('lev', 'Пятьдесят девять тысяч человек! Вот это потеря, да?', 'smug'),
        think('Только до релиза тут было ровно так же. Люди открывают приложение посмотреть баланс, а не за картой. Это не протечка, это устройство трубы.', 'tired'),
        { t: 'lesson', id: 'abs_drop', mistake: true, title: 'Самый большой — не значит сломанный', text: 'На верхних шагах воронки всегда уходит больше всего людей. Абсолютные потери без сравнения с «до» ничего не говорят о причине. Сравнивайте конверсию шага между периодами.' },
      ]);
      return;
    }
    if (r === 1) {
      this.play([
        think('Тут не падение, а рост: из раздела в оформление переходили пятьдесят пять процентов, теперь шестьдесят. Трафик тот же, а «начавших» больше. Странно.', 'think'),
        { t: 'give', ev: 'b_start_up' },
        think('Отложу. Это не протечка, но что-то тут не так. Ищу дальше.', 'think'),
      ]);
      return;
    }
    this.play([
      think(r === 2 ? 'Шестьдесят процентов было, пятьдесят семь стало. Это колебание, а не обрыв.' : 'Сорок процентов было, сорок стало. Здесь банк одобряет заявки — и одобряет так же, как раньше.', 'think'),
      { t: 'lesson', id: 'noise', mistake: true, title: 'Шум против сигнала', text: 'Небольшие колебания между периодами нормальны. Ищите изменения, которые заметно больше обычного разброса и совпадают по времени с событием.' },
    ]);
  }

  tryLeave() {
    if (this.busy) return;
    if (this.phase !== 'done') {
      Audio.sfx('deny');
      this.hint.setText(this.phase === 'mark' ? 'Сначала найдите переход, где сломалось.' : 'Посмотрите сегменты: Android и Android 45+.');
      return;
    }
    Audio.sfx('back');
    const first = !State.flag('funnel_done');
    go(this, 'location', { id: State.s.location, resumed: true, run: first && !this.review ? 'funnel_done' : undefined });
  }

  onKey(e: KeyboardEvent) {
    if (this.busy || e.repeat) return;
    switch (e.code) {
      case 'ArrowUp': case 'KeyW': this.row = (this.row + 4) % 5; Audio.sfx('tick'); this.draw(); break;
      case 'ArrowDown': case 'KeyS': this.row = (this.row + 1) % 5; Audio.sfx('tick'); this.draw(); break;
      case 'ArrowLeft': case 'KeyA': this.setSeg((this.seg + SEGS.length - 1) % SEGS.length); break;
      case 'ArrowRight': case 'KeyD': this.setSeg((this.seg + 1) % SEGS.length); break;
      case 'Enter': case 'Space': this.mark(); break;
      case 'Escape': this.tryLeave(); break;
    }
  }
}
