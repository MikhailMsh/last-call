import Phaser from 'phaser';
import { EVIDENCE, BOARD_TAGS } from '../../content/evidence';
import { storyDeductions, boardPeople, check } from '../../content/registry';
import { State } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint } from '../art/palette';
import { txt, panelImg, closeButton } from '../ui/Ui';
import { wrap, measure } from '../art/fonts';
import { runScript } from './DialogueScene';
import { Settings } from '../state/Settings';
import { openDeduction } from '../systems/Hints';
import type { TrackId } from '../audio/AudioSystem';

const CW = 42, CH = 32, COLS = 6;

/**
 * Investigation board: pin cards on cork, connect two with red string.
 * Valid pairs produce deductions (some unlock story progress).
 */
export class BoardScene extends Phaser.Scene {
  from = 'location';
  cards: { id: string; c: Phaser.GameObjects.Container; x: number; y: number }[] = [];
  sel = 0;
  first: string | null = null;
  strings!: Phaser.GameObjects.Graphics;
  info!: Phaser.GameObjects.Container;
  dedList!: Phaser.GameObjects.Container;
  busy = false;
  prevTrack: TrackId = 'none';

  constructor() { super('board'); }

  create(data: { from: string }) {
    this.from = data.from ?? 'location';
    this.first = null; this.busy = false; this.sel = 0; this.cards = [];
    this.prevTrack = Audio.currentTrack;
    Audio.music('board');
    this.add.image(0, 0, 'cork').setOrigin(0, 0);
    this.add.rectangle(0, 0, 384, 14, tint(C.ink)).setOrigin(0, 0);
    txt(this, 4, 3, State.s.story === 'conv' ? 'ДОСКА РАССЛЕДОВАНИЯ — ДЕЛО О ПОТЕРЯННОЙ КОНВЕРСИИ' : 'ДОСКА РАССЛЕДОВАНИЯ — ДЕЛО Т. ВЭЙЛА', C.amber3);
    txt(this, 310, 3, 'ESC назад', C.grey2);
    closeButton(this, 368, 1);
    this.strings = this.add.graphics().setDepth(5);
    this.buildCards();
    // right column: deductions + suspects
    panelImg(this, 286, 18, 94, 104, C.burg2).setDepth(6);
    this.buildSuspects();
    this.dedList = this.add.container(0, 0).setDepth(7);
    this.info = this.add.container(0, 0).setDepth(8);
    this.drawStrings();
    this.drawDeductions();
    this.showInfo();
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.events.on('script:done', () => { this.busy = false; this.drawDeductions(); });
    this.cameras.main.fadeIn(250, 5, 6, 12);
  }

  buildCards() {
    const ids = State.s.evidence;
    ids.forEach((id, i) => {
      const col = i % COLS, row = Math.floor(i / COLS);
      const jitter = ((id.charCodeAt(0) * 7 + id.length * 13) % 5) - 2;
      const x = 8 + col * (CW + 4), y = 22 + row * (CH + 5) + jitter;
      const ev = EVIDENCE[id];
      const c = this.add.container(x, y).setDepth(3);
      const paper = this.add.rectangle(0, 0, CW, CH, tint(ev.kind === 'testimony' ? C.beige3 : C.paper)).setOrigin(0, 0).setStrokeStyle(1, tint(C.beige1));
      const shadow = this.add.rectangle(2, 2, CW, CH, tint(C.ink), 0.5).setOrigin(0, 0);
      const icon = this.add.image(CW / 2 - 12, -1, 'icon_' + ev.icon).setOrigin(0, 0);
      const short = this.shortName(BOARD_TAGS[id] ?? ev.name);
      const label = txt(this, Math.round(CW / 2 - measure(short) / 2), 22, short, C.ink);
      const pin = this.add.image(CW / 2 - 2, -2, 'pin').setOrigin(0, 0);
      c.add([shadow, paper, icon, label, pin]);
      c.setAngle(0);
      paper.setInteractive();
      paper.on('pointerover', () => { if (!this.busy && this.sel !== i) { this.sel = i; Audio.sfx('tick'); this.highlight(); this.showInfo(); } });
      paper.on('pointerdown', () => { if (!this.busy) { this.sel = i; this.choose(); } });
      this.cards.push({ id, c, x, y });
    });
    if (!ids.length) txt(this, 20, 60, 'Доска пуста. Сначала соберите улики.', C.beige3);
    this.highlight();
  }

  buildSuspects() {
    const people: [string, string, string][] = [
      ['frank', 'МИЛЛЕР', 'Фрэнк Миллер. Владелец KMRD. Платил Вэйлу за архив. Алиби: был в эфире.'],
      ['evelyn', 'КРОСС', 'Эвелин Кросс. Была у Вэйла в ночь смерти. Ищет пропавшую сестру Клэр.'],
      ['cole', 'КОУЛ', 'Винсент Коул. Подписал «сердце» без вскрытия. Время смерти указано подозрительно точно.'],
      ['brice', 'БРАЙС', 'Капитан Брайс. Просил «не шуметь». Знаком с Миллером с 1979 года?'],
      ['voice', 'ГОЛОС', 'Голос в трубке. Говорит как Вэйл. Звонит в 03:17.'],
    ];
    txt(this, 290, 126, 'ФИГУРАНТЫ', C.amber2).setDepth(7);
    const custom = boardPeople();
    if (custom) { people.length = 0; custom.forEach((p) => people.push([p.id, p.name, p.note])); }
    people.forEach(([id, name, note], i) => {
      const x = 288 + (i % 3) * 31, y = 137 + Math.floor(i / 3) * 16;
      const known = custom ? check(custom[i].known) : id === 'voice' ? !!State.flag('call_done') : id === 'brice' ? !!State.flag('chief_intro') : id === 'frank' ? !!State.flag('brice_done') : id === 'evelyn' ? State.has('photo_evelyn') || !!State.flag('street_intro') : State.has('death_report');
      const card = this.add.rectangle(x, y, 29, 13, tint(known ? C.beige3 : C.beige1)).setOrigin(0, 0).setDepth(7).setStrokeStyle(1, tint(C.beige0));
      this.add.image(x + 12, y - 2, 'pin_gold').setOrigin(0, 0).setDepth(8);
      txt(this, x + 2, y + 3, known ? name : '???', known ? C.burg0 : C.grey1).setDepth(8).setScale(1);
      card.setInteractive();
      card.on('pointerdown', () => { Audio.sfx('paper'); this.showInfo(known ? note : 'Пока неизвестно.', C.beige3); });
      card.on('pointerover', () => this.showInfo(known ? note : 'Пока неизвестно.', C.beige3));
    });
  }

  shortName(name: string) {
    const words = name.replace(/[«»:]/g, '').split(' ');
    let s = '';
    for (const w of words) { const t = s ? s + ' ' + w : w; if (measure(t) > CW - 4) break; s = t; }
    return s || name.slice(0, 7);
  }

  center(id: string): [number, number] {
    const c = this.cards.find((k) => k.id === id)!;
    return [c.x + CW / 2, c.y];
  }

  drawStrings(extra?: [string, string]) {
    const g = this.strings; g.clear();
    for (const d of storyDeductions()) {
      if (!State.s.deductions.includes(d.id)) continue;
      const pair = (State.flag('link_' + d.id) as string)?.split('|') as [string, string] | undefined;
      const p = pair ?? d.pairs.find(([a, b]) => State.has(a) && State.has(b));
      if (!p || !State.has(p[0]) || !State.has(p[1])) continue;
      const [ax, ay] = this.center(p[0]), [bx, by] = this.center(p[1]);
      g.lineStyle(1, tint(d.key ? C.red2 : C.red), 1);
      g.lineBetween(ax, ay, bx, by);
    }
    if (extra) {
      const [ax, ay] = this.center(extra[0]), [bx, by] = this.center(extra[1]);
      g.lineStyle(1, tint(C.amber3), 1); g.lineBetween(ax, ay, bx, by);
    }
  }

  highlight() {
    this.cards.forEach((k, i) => {
      const paper = k.c.list[1] as Phaser.GameObjects.Rectangle;
      const isSel = i === this.sel, isFirst = k.id === this.first;
      paper.setStrokeStyle(isSel || isFirst ? 2 : 1, tint(isFirst ? C.red2 : isSel ? C.amber3 : C.beige1));
      k.c.setY(k.y - (isSel ? 2 : 0));
    });
  }

  drawDeductions() {
    const L = this.dedList; L.removeAll(true);
    const done = storyDeductions().filter((d) => State.s.deductions.includes(d.id));
    L.add(txt(this, 292, 22, `ВЫВОДЫ ${done.length}/${storyDeductions().length}`, C.amber3));
    let y = 36;
    for (const d of done) {
      for (const l of wrap(d.title, 82).slice(0, 2)) { L.add(txt(this, 292, y, l, d.key ? C.red2 : C.beige3)); y += 10; }
      y += 3;
      if (y > 108) break;
    }
    const keyDone = storyDeductions().filter((d) => d.key).every((d) => State.s.deductions.includes(d.id));
    if (!keyDone) L.add(txt(this, 292, 110, 'Ключевой: не найден', C.grey2));
  }

  showInfo(text?: string, color: string = C.beige3) {
    const I = this.info; I.removeAll(true);
    I.add(panelImg(this, 4, 172, 376, 40, C.amber));
    const card = this.cards[this.sel];
    let body = text;
    if (!body && card) {
      const ev = EVIDENCE[card.id];
      body = (this.first ? `Связать «${EVIDENCE[this.first].name}» с «${ev.name}»?` : `${ev.name}. ${ev.relevance}`);
      color = this.first ? C.amber3 : C.beige3;
    }
    const lines = wrap(body ?? 'Выберите улику, затем вторую, чтобы связать их.', 360).slice(0, 3);
    lines.forEach((l, i) => I.add(txt(this, 12, 177 + i * 10, l, color)));
    I.add(txt(this, 12, 203, 'ENTER выбрать / связать   ПРОБЕЛ снять выбор   ESC назад', C.grey1));
    const hb = txt(this, 318, 203, 'H  ПОДСКАЗКА', C.amber3);
    hb.setInteractive(new Phaser.Geom.Rectangle(-3, -2, hb.width + 6, 12), Phaser.Geom.Rectangle.Contains);
    hb.on('pointerdown', () => this.hint());
    I.add(hb);
  }

  onKey(e: KeyboardEvent) {
    if (this.busy) return;
    if (e.code === 'Escape' || e.code === 'KeyB') return this.close();
    const n = this.cards.length;
    if (!n) return;
    let s = this.sel;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') s = Math.min(n - 1, s + 1);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') s = Math.max(0, s - 1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') s = Math.min(n - 1, s + COLS);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') s = Math.max(0, s - COLS);
    else if (e.code === 'Enter') return this.choose();
    else if (e.code === 'KeyH') return this.hint();
    else if (e.code === 'Space') { this.first = null; Audio.sfx('back'); this.highlight(); this.showInfo(); return; }
    if (s !== this.sel) { this.sel = s; Audio.sfx('tick'); this.highlight(); this.showInfo(); }
  }

  hintStep = 0;
  hintFor = '';
  hint() {
    if (this.busy) return;
    Audio.sfx('select');
    const d = openDeduction();
    if (!d) {
      const all = storyDeductions().every((x) => State.s.deductions.includes(x.id));
      this.showInfo(all ? 'Подсказка: все выводы на доске уже сделаны.' : 'Подсказка: для следующего вывода не хватает улик. Ищите их в комнатах — там тоже есть подсказка (H).', C.amber3);
      return;
    }
    if (this.hintFor !== d.title) { this.hintFor = d.title; this.hintStep = 0; }
    const ia = this.cards.findIndex((c) => c.id === d.a), ib = this.cards.findIndex((c) => c.id === d.b);
    if (ia < 0 || ib < 0) return;
    if (this.hintStep === 0) {
      this.hintStep = 1; this.first = null; this.sel = ia; this.highlight();
      this.showInfo(`Подсказка: присмотритесь к «${EVIDENCE[d.a].name}». С какой уликой она связана? Нажмите H ещё раз, чтобы увидеть пару.`, C.amber3);
    } else {
      this.first = d.a; this.sel = ib; this.highlight();
      this.showInfo(`Подсказка: свяжите «${EVIDENCE[d.a].name}» и «${EVIDENCE[d.b].name}». Нажмите ENTER или кликните по второй улике.`, C.amber3);
    }
  }

  choose() {
    const id = this.cards[this.sel]?.id;
    if (!id) return;
    if (!this.first) { this.first = id; Audio.sfx('select'); this.highlight(); this.showInfo(); return; }
    if (this.first === id) { this.first = null; Audio.sfx('back'); this.highlight(); this.showInfo(); return; }
    const a = this.first, b = id;
    this.first = null;
    const d = storyDeductions().find((x) => x.pairs.some(([p, q]) => (p === a && q === b) || (p === b && q === a)));
    this.drawStrings([a, b]);
    if (d && State.s.deductions.includes(d.id)) {
      Audio.sfx('link');
      this.showInfo(`Уже связано: ${d.title}.`, C.teal4);
      this.time.delayedCall(600, () => this.drawStrings());
    } else if (d) {
      State.deduce(d.id);
      State.setFlag('link_' + d.id, a + '|' + b);
      Audio.sfx('deduce');
      if (Settings.data.shake) this.cameras.main.shake(200, 0.004);
      this.drawStrings();
      this.drawDeductions();
      this.showInfo(`ВЫВОД: ${d.title}. ${d.text}`, d.key ? C.red2 : C.amber3);
      this.flashNote(d.title, !!d.key);
      State.save('auto');
      if (d.onDeduce?.length) {
        this.busy = true;
        this.time.delayedCall(900, () => runScript(this, d.onDeduce!));
      }
    } else {
      Audio.sfx('wrong');
      this.showInfo('Связи нет. Или я её пока не вижу.', C.grey3);
      this.cards.filter((k) => k.id === a || k.id === b).forEach((k) => this.tweens.add({ targets: k.c, x: k.x + 2, duration: 40, yoyo: true, repeat: 2 }));
      this.time.delayedCall(500, () => this.drawStrings());
    }
    this.highlight();
  }

  flashNote(title: string, key: boolean) {
    const w = measure(title) + 24;
    const c = this.add.container(Math.round(192 - w / 2), 80).setDepth(20);
    c.add([panelImg(this, 0, 0, w, 22, key ? C.red2 : C.amber), txt(this, 12, 7, title, key ? C.red2 : C.amber3)]);
    c.setScale(1.3).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 1800, duration: 400, onComplete: () => c.destroy() });
  }

  close() {
    Audio.sfx('back');
    Audio.music(this.prevTrack);
    this.scene.stop();
    this.scene.resume(this.from);
  }
}
