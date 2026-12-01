import Phaser from 'phaser';
import { bakeFonts, registerFonts } from '../art/fonts';
import { ART_STEPS } from '../art/registry';
import { txt } from '../ui/Ui';
import { C } from '../art/palette';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  async create() {
    try {
      await bakeFonts();
    } catch (e) {
      console.error('font bake failed', e);
    }
    registerFonts(this);
    const label = txt(this, 160, 100, 'ЗАГРУЗКА', C.beige1);
    const bar = this.add.rectangle(160, 112, 0, 2, 0xd8902e).setOrigin(0, 0);
    this.add.rectangle(160, 112, 64, 2, 0x121a34).setOrigin(0, 0).setDepth(-1);
    for (let i = 0; i < ART_STEPS.length; i++) {
      ART_STEPS[i](this);
      bar.width = Math.round(((i + 1) / ART_STEPS.length) * 64);
      await new Promise((r) => setTimeout(r, 0));
    }
    label.destroy();
    this.scene.launch('crt');
    const params = new URLSearchParams(location.search);
    const jump = params.get('scene');
    if (jump) {
      this.scene.start(jump, Object.fromEntries(params.entries()));
    } else this.scene.start('splash');
  }
}
