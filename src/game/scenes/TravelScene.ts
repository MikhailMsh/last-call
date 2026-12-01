import Phaser from 'phaser';
import { wrap } from '../art/fonts';
import { State } from '../state/GameState';
import { Audio } from '../audio/AudioSystem';
import { C, tint } from '../art/palette';
import { txt, shadowTxt } from '../ui/Ui';
import { runScript } from './DialogueScene';
import { go, fadeIn } from '../systems/Flow';
import { Rain } from '../systems/Rain';
import type { Action } from '../../content/types';

interface Station { f: number; name: string; lines: string[]; ev?: string }
const STATIONS: Station[] = [
  { f: 89.3, name: 'KSMN Новости', lines: ['...циклон над побережьем, седьмой день дождей подряд...', '...мэр Холлоуэй обещает, что новая дамба выдержит...'] },
  { f: 94.5, name: 'Классика 94.5', lines: ['...Шопен, ноктюрн до-диез минор, посмертное издание...'] },
  { f: 101.7, name: 'KMRD — «Последний звонок»', ev: 'kmrd_air', lines: [
    '...это «Последний звонок», с трёх до четырёх, и я Фрэнк Миллер.',
    'Если вы не спите, значит, вам есть что сказать. Линия открыта: пять-пять-пять, ноль-один-один-семь.',
    '...слушаю вас. Алло? ...Алло? ...Тишина в эфире, друзья. Кто-то снова молчит в трубку.',
    'Ничего. Мы подождём. Мы всегда ждём. Следующий звонок...',
  ] },
  { f: 106.1, name: 'Полицейская волна', lines: ['...седьмой, ответьте... пьяный водитель на Мейпл, ...десять-четыре...'] },
];

/** Driving in the rain. First trip: tune the radio to find KMRD. */
export class TravelScene extends Phaser.Scene {
  freq = 96.0;
  dial!: Phaser.GameObjects.BitmapText;
  sub!: Phaser.GameObjects.Container & { setText?: (s: string) => void };
  far!: Phaser.GameObjects.TileSprite; mid!: Phaser.GameObjects.TileSprite;
  data2!: { to: string; radio: boolean; line: string };
  tuned: Station | null = null;
  lineIdx = 0;
  lineTimer?: Phaser.Time.TimerEvent;
  canLeave = false;
  prompt!: Phaser.GameObjects.BitmapText;
  radioOn = false;
  fx = 0; mx = 0;

  leaveWarned = false;
  constructor() { super('travel'); }

  create(data: { to: string; radio: boolean; line: string }) {
    (this as any)._leaving = false;
    this.data2 = data; this.freq = 96.0; this.tuned = null; this.canLeave = false; this.radioOn = false;
    fadeIn(this, 900);
    Audio.music(data.radio ? 'none' : 'drive');
    Audio.ambience(['car', 'rain']);
    this.far = this.add.tileSprite(0, 0, 384, 216, 'drive_far').setOrigin(0, 0);
    this.mid = this.add.tileSprite(0, 0, 384, 216, 'drive_mid').setOrigin(0, 0);
    this.add.image(0, 0, 'drive_road').setOrigin(0, 0);
    // passing headlights
    const lights = this.add.ellipse(-40, 150, 30, 6, tint(C.amber3), 0.5);
    this.time.addEvent({ delay: 3800, loop: true, callback: () => {
      lights.setPosition(420, 148);
      this.tweens.add({ targets: lights, x: -60, duration: 1800, ease: 'Quad.In' });
    } });
    this.add.image(0, 0, 'drive_drops').setOrigin(0, 0).setAlpha(0.8);
    new Rain(this, 70, { area: new Phaser.Geom.Rectangle(20, 20, 344, 140), floor: [20, 160], depth: 3, alpha: 0.5, speed: 0.25, splashes: true });
    const wiper = this.add.sprite(0, 0, 'wiper', 0).setOrigin(0, 0).setDepth(4);
    let wf = 0, dir = 1;
    this.time.addEvent({ delay: 65, loop: true, callback: () => { wf += dir; if (wf >= 4 || wf <= 0) dir = -dir; wiper.setFrame(wf); } });
    this.add.image(0, 0, 'drive_dash').setOrigin(0, 0).setDepth(5);
    this.dial = txt(this, 207, 180, '', C.cyan).setDepth(6);
    this.sub = shadowTxt(this, 0, 20, '', C.beige3) as any;
    (this.sub as any).setDepth(7);
    this.prompt = txt(this, 0, 205, '', C.grey2).setDepth(7);
    this.updateDial();

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.events.on('script:done', () => this.afterMonologue());

    const mono: Action[] = data.radio ? [
      { t: 'say', who: 'think', emo: 'tired', text: 'Том Вэйл. Звукотехник отдела, пока отдел мог себе позволить звукотехников. Он слышал в записи то, чего не слышал никто: шаг за дверью, щелчок предохранителя, ложь в паузе.' },
      { t: 'say', who: 'think', emo: 'think', text: 'Когда его сократили, он сказал: «Город всё равно говорит, Джим. Просто его никто не записывает». Я тогда смеялся.' },
      { t: 'say', who: 'think', emo: 'neutral', text: 'Радио. Том работал на ночной станции. Найду её, пока еду.' },
    ] : [];
    if (mono.length) this.time.delayedCall(900, () => runScript(this, mono));
    else this.time.delayedCall(700, () => this.afterMonologue());
  }

  afterMonologue() {
    if (this.data2.radio) {
      this.radioOn = true;
      Audio.sfx('static');
      this.leaveWarned = false;
      this.time.delayedCall(1200, () => { this.canLeave = true; });
      this.setPrompt('СТРЕЛКИ — НАСТРОИТЬ РАДИО    ENTER — ЕХАТЬ ДАЛЬШЕ');
    } else {
      this.time.delayedCall(2200, () => this.arrive());
    }
  }

  setPrompt(s: string) {
    this.prompt.setText(s);
    this.prompt.setX(Math.round(192 - this.prompt.width / 2));
    this.tweens.killTweensOf(this.prompt);
    this.prompt.setAlpha(1);
    this.tweens.add({ targets: this.prompt, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
  }

  updateDial() {
    this.dial.setText((this.radioOn ? this.freq.toFixed(1) : '--.-') + ' FM');
  }

  onKey(e: KeyboardEvent) {
    if (!this.radioOn) return;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.tune(0.2);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.tune(-0.2);
    else if (e.code === 'Enter' || e.code === 'Space') {
      if (!this.canLeave) return;
      if (this.data2.radio && !State.has('kmrd_air') && !this.leaveWarned) {
        this.leaveWarned = true;
        this.showSub('Ночные станции где-то между 100 и 103... Ещё раз ENTER — выключить радио.');
        return;
      }
      this.arrive();
    }
  }

  tune(d: number) {
    this.freq = Math.round(Phaser.Math.Clamp(this.freq + d, 88, 108) * 10) / 10;
    Audio.sfx('dial');
    const st = STATIONS.find((s) => Math.abs(s.f - this.freq) < 0.15) ?? null;
    if (st) this.freq = st.f;
    this.updateDial();
    if (st !== this.tuned) {
      this.tuned = st;
      this.lineTimer?.remove();
      if (!st) { Audio.sfx('static'); Audio.music('none'); this.showSub(''); return; }
      Audio.music(st.f === 101.7 ? 'radio' : 'none');
      this.lineIdx = 0;
      this.showSub(`[${st.name}]  ${st.lines[0]}`);
      this.lineTimer = this.time.addEvent({ delay: 3600, loop: true, callback: () => {
        if (this.tuned !== st) return;
        this.lineIdx++;
        if (this.lineIdx < st.lines.length) this.showSub(st.lines[this.lineIdx]);
        else if (st.ev && !State.has(st.ev)) {
          State.give(st.ev);
          Audio.sfx('evidence');
          this.showSub('НОВАЯ УЛИКА: Эфир KMRD — «Последний звонок» идёт с 03:00 до 04:00.');
        }
      } });
    }
  }

  showSub(s: string) {
    const c = this.sub as any;
    c.setText(wrap(s, 356).join('\n'));
    const w = c.main.width;
    c.setX(Math.round(192 - w / 2));
  }

  arrive() {
    if ((this as any)._leaving) return;
    this.radioOn = false;
    this.lineTimer?.remove();
    this.prompt.setText('');
    Audio.sfx('car_door');
    const card = shadowTxt(this, 12, 196, '', C.amber3) as any;
    card.setDepth(9);
    const full = this.data2.line;
    let i = 0;
    this.time.addEvent({ delay: 35, repeat: full.length - 1, callback: () => { i++; card.setText(full.slice(0, i)); if (i % 2) Audio.sfx('type'); } });
    this.time.delayedCall(full.length * 35 + 1300, () => go(this, 'location', { id: this.data2.to }, 900));
  }

  update(_t: number, dt: number) {
    this.fx += dt * 0.006; this.mx += dt * 0.03;
    this.far.tilePositionX = Math.round(this.fx);
    this.mid.tilePositionX = Math.round(this.mx);
  }
}
