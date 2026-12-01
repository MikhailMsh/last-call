import { Settings } from '../state/Settings';
import Phaser from 'phaser';
import { Audio } from '../audio/AudioSystem';
import { C } from '../art/palette';
import { txt, shadowTxt } from '../ui/Ui';
import { wrap } from '../art/fonts';
import { go } from '../systems/Flow';
import { Rain } from '../systems/Rain';

interface Shot { bg: 'black' | 'city' | 'station' | 'card'; lines: string[]; }

const SHOTS: Shot[] = [
  { bg: 'black', lines: ['Сан-Меридиан, Калифорния.', '1 декабря 1996 года.'] },
  { bg: 'city', lines: [
    'В этом городе шестой день идёт дождь. Синоптики говорят «циклон». Я говорю: город пытается отмыться.',
    'У каждого города есть голос. У нашего это ночное радио KMRD. Оно говорит с теми, кто не спит.',
  ] },
  { bg: 'station', lines: [
    'Я не сплю с девяносто третьего. Меня зовут Джеймс Рид. Отдел особо тяжких, ночная смена.',
    'В ту ночь я ещё не знал, что мёртвые умеют набирать номер.',
  ] },
  { bg: 'card', lines: [] },
];

/** Cinematic opening: captions over slow-panning shots, then the chapter card. */
export class IntroScene extends Phaser.Scene {
  shot = 0; line = 0;
  layer!: Phaser.GameObjects.Container;
  sub!: any;
  typing = false; full = ''; shown = 0;
  waitTimer?: Phaser.Time.TimerEvent;
  panTargets: Phaser.GameObjects.Image[] = [];

  constructor() { super('intro'); }

  create() {
    (this as any)._leaving = false;
    this.shot = 0; this.line = 0; this.ready = false; this.done = false;
    this.cameras.main.setBackgroundColor('#000000');
    this.layer = this.add.container(0, 0);
    this.sub = shadowTxt(this, 0, 190, '', C.beige3);
    this.sub.setDepth(50);
    const skip = txt(this, 300, 4, 'ESC — пропустить', C.grey1).setDepth(50);
    this.tweens.add({ targets: skip, alpha: 0.3, delay: 3000, duration: 800 });
    Audio.music('none');
    Audio.ambience(['rain_loud']);
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (e.code === 'Escape') this.finish();
      else if (e.code === 'Enter' || e.code === 'Space') this.next();
    });
    this.input.on('pointerdown', () => this.next());
    this.startShot();
  }

  startShot() {
    const s = SHOTS[this.shot];
    this.layer.removeAll(true);
    this.panTargets = [];
    this.cameras.main.fadeIn(1200, 0, 0, 0);
    if (s.bg === 'city') {
      Audio.music('title');
      const far = this.add.image(0, 0, 'title_far').setOrigin(0, 0);
      const mid = this.add.image(0, 0, 'title_mid').setOrigin(0, 0);
      const near = this.add.image(0, 0, 'title_near').setOrigin(0, 0);
      this.layer.add([far, mid, near]);
      this.tweens.add({ targets: far, x: -10, duration: 14000 });
      this.tweens.add({ targets: mid, x: -26, duration: 14000 });
      this.tweens.add({ targets: near, x: -64, duration: 14000 });
      new Rain(this, 120, { floor: [168, 214], depth: 10 });
    } else if (s.bg === 'station') {
      const st = this.add.image(0, 0, 'bg_station').setOrigin(0, 0);
      this.layer.add(st);
      Audio.sfx('radio');
    } else if (s.bg === 'card') {
      Audio.music('none');
      Audio.sfx('drone_hit');
      const a = txt(this, 0, 86, 'ГЛАВА 1', C.burg2, 'head');
      a.setX(Math.round(192 - a.width / 2));
      const b = txt(this, 0, 104, 'ТОТ, КТО ПОЗВОНИЛ', C.amber3, 'head');
      b.setX(Math.round(192 - b.width / 2));
      const line = this.add.rectangle(192 - 60, 98, 120, 1, 0x651f36).setOrigin(0, 0);
      [a, b, line].forEach((o) => { o.setAlpha(0); this.layer.add(o); });
      this.tweens.add({ targets: [a, line], alpha: 1, duration: 1200 });
      this.tweens.add({ targets: b, alpha: 1, duration: 1400, delay: 700 });
      this.time.delayedCall(4200, () => this.finish());
      return;
    }
    this.line = 0;
    this.time.delayedCall(s.bg === 'black' ? 500 : 1200, () => this.typeLine());
  }

  ready = false;
  font() { return ['body', 'md', 'lg'][Settings.data.textSize] ?? 'md'; }
  done = false;

  typeLine() {
    const s = SHOTS[this.shot];
    if (!s || this.done) return;
    this.ready = true;
    if (this.line >= s.lines.length) { this.nextShot(); return; }
    this.full = s.lines[this.line];
    const lines = wrap(this.full, 340, this.font());
    this.shown = 0; this.typing = true;
    const y = SHOTS[this.shot].bg === 'black' ? 96 + this.line * 14 : 200 - lines.length * (this.font() === 'lg' ? 14 : this.font() === 'md' ? 12 : 11);
    if (SHOTS[this.shot].bg !== 'black') this.layer.list.filter((o: any) => o._sub).forEach((o) => o.destroy());
    const t = shadowTxt(this, 0, y, '', C.beige3, this.font()) as any;
    t._sub = true; t.setDepth(50);
    this.layer.add(t);
    const step = () => {
      if (!this.typing) return;
      this.shown++;
      const partial = this.full.slice(0, this.shown);
      const wl = wrap(partial, 340, this.font());
      t.setText(wl.join('\n'));
      t.setX(SHOTS[this.shot].bg === 'black' ? Math.round(192 - t.main.width / 2) : 22);
      if (this.shown % 2) Audio.sfx('type');
      if (this.shown >= this.full.length) { this.typing = false; this.waitTimer = this.time.delayedCall(2600, () => this.next()); return; }
      this.time.delayedCall(38, step);
    };
    (this as any)._cur = t;
    step();
  }

  next() {
    if (!this.ready || this.done) return;
    if (this.typing) {
      this.typing = false;
      const t = (this as any)._cur;
      t.setText(wrap(this.full, 340, this.font()).join('\n'));
      t.setX(SHOTS[this.shot].bg === 'black' ? Math.round(192 - t.main.width / 2) : 22);
      this.waitTimer = this.time.delayedCall(2200, () => this.next());
      return;
    }
    this.waitTimer?.remove();
    this.line++;
    this.typeLine();
  }

  nextShot() {
    this.ready = false;
    this.waitTimer?.remove();
    this.shot++;
    if (this.shot >= SHOTS.length) { this.finish(); return; }
    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.startShot());
  }

  finish() {
    if (this.done) return;
    this.done = true; this.ready = false; this.typing = false;
    go(this, 'location', { id: 'office' }, 1000);
  }
}
