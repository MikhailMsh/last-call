import Phaser from 'phaser';
import { txt } from '../ui/Ui';
import { C } from '../art/palette';
import { Audio } from '../audio/AudioSystem';

/** Publisher splash; the first key/click also unlocks browser audio. */
export class SplashScene extends Phaser.Scene {
  constructor() { super('splash'); }
  create() {
    this.cameras.main.setBackgroundColor('#000000');
    const a = txt(this, 0, 86, 'ПРОДУКТИСТА СОФТ', C.amber2, 'head');
    a.setX(Math.round(192 - a.width / 2));
    const b = txt(this, 0, 100, 'представляет', C.beige1);
    const tag = txt(this, 0, 113, 'Расследуем продукты с 1994 года', C.grey2, 'sm');
    tag.setX(Math.round(192 - tag.width / 2));
    b.setX(Math.round(192 - b.width / 2));
    const line = this.add.rectangle(Math.round(192 - a.width / 2), 97, Math.round(a.width), 1, 0x5a3414).setOrigin(0, 0);
    const p = txt(this, 0, 150, 'Нажмите любую клавишу', C.grey2);
    p.setX(Math.round(192 - p.width / 2));
    const w = txt(this, 0, 196, 'Лучше играть в наушниках и в темноте.', C.grey1);
    w.setX(Math.round(192 - w.width / 2));
    [a, b, tag, line, w].forEach((o) => o.setAlpha(0));
    this.tweens.add({ targets: [a, line], alpha: 1, duration: 900, delay: 200 });
    this.tweens.add({ targets: [b, tag, w], alpha: 1, duration: 900, delay: 700 });
    this.tweens.add({ targets: p, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
    const goOn = () => {
      Audio.unlock();
      this.input.keyboard!.off('keydown', goOn);
      this.input.off('pointerdown', goOn);
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('storyselect'));
    };
    this.input.keyboard!.on('keydown', goOn);
    this.input.on('pointerdown', goOn);
  }
}
