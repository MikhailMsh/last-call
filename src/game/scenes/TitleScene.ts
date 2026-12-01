import Phaser from 'phaser';
import { Menu, txt, shadowTxt } from '../ui/Ui';
import { C, tint } from '../art/palette';
import { Audio } from '../audio/AudioSystem';
import { Rain } from '../systems/Rain';
import { State } from '../state/GameState';
import { go } from '../systems/Flow';

export class TitleScene extends Phaser.Scene {
  far!: Phaser.GameObjects.Image; mid!: Phaser.GameObjects.Image; near!: Phaser.GameObjects.Image;
  phase: 'intro' | 'press' | 'menu' = 'intro';
  menu?: Menu;
  press!: Phaser.GameObjects.BitmapText;
  t0 = 0;

  constructor() { super('title'); }

  create(data: { intro?: boolean }) {
    (this as any)._leaving = false;
    this.phase = 'intro';
    this.menu = undefined;
    const intro = !!data?.intro;
    this.cameras.main.setBackgroundColor('#05060c');
    this.far = this.add.image(0, 0, 'title_far').setOrigin(0, 0);
    this.add.sprite(357, 19, 'tower_blink', 0).setOrigin(0, 0).play(this.anim('tower', 'tower_blink', [0, 0, 0, 1], 3, -1));
    this.mid = this.add.image(0, 0, 'title_mid').setOrigin(0, 0);
    const neon = this.add.sprite(18, 54, 'neon_title', 0).setOrigin(0, 0);
    this.near = this.add.image(0, 0, 'title_near').setOrigin(0, 0);
    const booth = this.add.sprite(289, 103, 'booth_light', 0).setOrigin(0, 0);
    this.time.addEvent({ delay: 90, loop: true, callback: () => booth.setFrame(Math.random() < 0.08 ? 1 : 0) });
    this.time.addEvent({ delay: 120, loop: true, callback: () => { const r = Math.random(); neon.setFrame(r < 0.04 ? 2 : r < 0.1 ? 1 : 0); } });
    (this as any).parallax = [[this.far, 0.15], [this.mid, 0.4], [this.near, 1]] as const;
    (this as any).neonSprite = neon;
    (this as any).boothSprite = booth;
    (this as any).tower = this.children.list[1];

    new Rain(this, 140, { floor: [168, 214], depth: 20 });

    // lightning flash layer
    const flash = this.add.rectangle(0, 0, 384, 216, tint(C.steel), 0).setOrigin(0, 0).setDepth(30).setBlendMode(Phaser.BlendModes.ADD);
    this.time.addEvent({
      delay: 9000, loop: true, callback: () => {
        if (Math.random() < 0.6) {
          this.tweens.add({ targets: flash, alpha: { from: 0.35, to: 0 }, duration: 380, ease: 'Expo.Out' });
          this.time.delayedCall(700 + Math.random() * 800, () => Audio.sfx('thunder'));
        }
      },
    });

    // letterbox + logo
    const logo = this.add.image(192, 58, 'logo').setDepth(40).setAlpha(0);
    const sub = shadowTxt(this, 0, 84, 'П О С Л Е Д Н И Й   З В О Н О К', C.beige3, 'body').setDepth(40).setAlpha(0);
    (sub as any).main && sub.setX(Math.round(192 - (sub as any).main.width / 2));
    const year = txt(this, 0, 94, 'САН-МЕРИДИАН, 1996', C.burg2).setDepth(40).setAlpha(0);
    year.setX(Math.round(192 - year.width / 2));
    this.press = txt(this, 0, 168, 'НАЖМИТЕ START', C.amber3, 'head').setDepth(40).setAlpha(0);
    this.press.setX(Math.round(192 - this.press.width / 2));
    const copy = txt(this, 0, 205, '© 1996 ПОЛНОЧЬ СОФТ   ВСЕ ПРАВА ЗАЩИЩЕНЫ', C.grey1).setDepth(40).setAlpha(0);
    copy.setX(Math.round(192 - copy.width / 2));

    const black = this.add.rectangle(0, 0, 384, 216, 0x000000, 1).setOrigin(0, 0).setDepth(100);
    const clock = txt(this, 0, 104, '03:17', C.red2, 'head').setDepth(101).setAlpha(0);
    clock.setX(Math.round(192 - clock.width / 2));

    Audio.ambience(['rain_loud', 'traffic']);

    const showPress = () => {
      this.phase = 'press';
      this.tweens.add({ targets: [logo], alpha: 1, duration: 2200 });
      this.tweens.add({ targets: [sub, year], alpha: 1, duration: 1600, delay: 1400 });
      this.tweens.add({ targets: copy, alpha: 1, duration: 1000, delay: 2200 });
      this.time.delayedCall(2600, () => {
        this.press.setAlpha(1);
        this.tweens.add({ targets: this.press, alpha: 0, duration: 520, yoyo: true, repeat: -1, hold: 380, ease: 'Stepped' });
      });
      Audio.music('title');
    };

    if (intro) {
      // Black screen, phone ringing, rain fades in, logo appears.
      this.time.delayedCall(600, () => { Audio.sfx('ring'); this.tweens.add({ targets: clock, alpha: 1, duration: 200 }); });
      this.time.delayedCall(3600, () => Audio.sfx('ring'));
      this.time.delayedCall(6000, () => {
        Audio.sfx('pickup');
        this.tweens.add({ targets: clock, alpha: 0, duration: 300 });
        this.tweens.add({ targets: black, alpha: 0, duration: 3000, delay: 400 });
        showPress();
      });
    } else {
      black.setAlpha(0);
      clock.setAlpha(0);
      logo.setAlpha(1); sub.setAlpha(1); year.setAlpha(1); copy.setAlpha(1);
      this.phase = 'press';
      Audio.music('title');
      this.openMenu();
    }

    const onStart = () => {
      if (this.phase === 'intro') {
        // skip the intro
        this.tweens.killAll();
        black.setAlpha(0); clock.setAlpha(0);
        logo.setAlpha(1); sub.setAlpha(1); year.setAlpha(1); copy.setAlpha(1);
        this.phase = 'press';
        Audio.music('title');
        this.openMenu();
        return;
      }
      if (this.phase === 'press') this.openMenu();
    };
    this.input.keyboard!.on('keydown-ENTER', onStart);
    this.input.keyboard!.on('keydown-SPACE', onStart);
    this.input.on('pointerdown', () => { if (this.phase !== 'menu') onStart(); });
    this.t0 = this.time.now;
  }

  anim(key: string, tex: string, frames: number[], fps: number, repeat: number) {
    if (!this.anims.exists(key)) this.anims.create({ key, frames: frames.map((f) => ({ key: tex, frame: f })), frameRate: fps, repeat });
    return key;
  }

  openMenu() {
    if (this.phase === 'menu') return;
    this.phase = 'menu';
    Audio.sfx('select');
    this.tweens.killTweensOf(this.press);
    this.press.setVisible(false);
    const hasSave = !!State.latestSlot();
    const box = this.add.rectangle(192 - 62, 118, 124, 66, 0x05060c, 0.92).setOrigin(0, 0).setDepth(39);
    this.add.rectangle(192 - 62, 118, 124, 1, tint(C.amber1)).setOrigin(0, 0).setDepth(39);
    this.add.rectangle(192 - 62, 183, 124, 1, tint(C.amber1)).setOrigin(0, 0).setDepth(39);
    box.setAlpha(0);
    this.tweens.add({ targets: box, alpha: 0.92, duration: 250 });
    this.menu = new Menu(this, 158, 124, [
      { label: 'НОВАЯ ИГРА', action: () => this.newGame() },
      { label: 'ПРОДОЛЖИТЬ', enabled: hasSave, action: () => this.continueGame() },
      { label: 'ЗАГРУЗИТЬ', enabled: hasSave, action: () => this.openOverlay('saveload', { mode: 'load' }) },
      { label: 'НАСТРОЙКИ', action: () => this.openOverlay('settings', {}) },
      { label: 'ОБ ИГРЕ', action: () => this.openOverlay('about', {}) },
    ], { gap: 11, width: 90 });
    this.menu.container.setDepth(41);
  }

  openOverlay(key: string, data: object) {
    this.menu?.setActive(false);
    this.scene.launch(key, { ...data, from: 'title' });
    this.scene.get(key).events.once('shutdown', () => this.menu?.setActive(true));
  }

  newGame() {
    if (State.peek('auto')) {
      // Prevent accidental loss of progress: new game never overwrites manual slots,
      // and only replaces the autosave once the player starts playing.
    }
    State.newGame();
    Audio.music('none');
    go(this, 'intro', {}, 1200);
  }

  continueGame() {
    const slot = State.latestSlot();
    if (slot && State.load(slot)) go(this, 'location', { id: State.s.location, resumed: true }, 800);
  }

  update(time: number) {
    const t = (time - this.t0) / 1000;
    const drift = Math.sin(t * 0.08) * 0.5 + 0.5; // 0..1 slow camera pan
    const px = (this as any).parallax as [Phaser.GameObjects.Image, number][];
    const maxShift = 64;
    for (const [img, f] of px) img.x = -Math.round(drift * maxShift * f);
    const neon = (this as any).neonSprite as Phaser.GameObjects.Sprite;
    neon.x = 18 - Math.round(drift * maxShift * 0.4);
    const booth = (this as any).boothSprite as Phaser.GameObjects.Sprite;
    booth.x = 289 - Math.round(drift * maxShift);
    const tower = (this as any).tower as Phaser.GameObjects.Sprite;
    tower.x = 357 - Math.round(drift * maxShift * 0.15);
  }
}
