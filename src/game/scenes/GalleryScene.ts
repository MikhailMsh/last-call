import Phaser from 'phaser';
import { CAST, PORTRAIT_FRAMES } from '../art/portraits';

/** Debug: ?scene=gallery shows all portraits; ?scene=gallery&bg=office shows a background. */
export class GalleryScene extends Phaser.Scene {
  constructor() { super('gallery'); }
  create(data: any) {
    this.cameras.main.setBackgroundColor('#2a3a6c');
    if (data.bg) { this.add.image(0, 0, data.bg).setOrigin(0, 0); return; }
    if (data.who) {
      const fr = PORTRAIT_FRAMES[data.who];
      Object.values(fr).forEach((f, i) => this.add.image((i % 6) * 60 + 4, Math.floor(i / 6) * 66 + 2, 'portrait_' + data.who, f).setOrigin(0, 0));
      return;
    }
    CAST.forEach((c, i) => {
      this.add.image(4 + i * 54, 2, 'portrait_' + c.key, 0).setOrigin(0, 0);
    });
    CAST.slice(0, 3).forEach((c, i) => this.add.image(4 + i * 126, 80, 'bust_' + c.key, 0).setOrigin(0, 0));
  }
}
