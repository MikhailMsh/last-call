import Phaser from 'phaser';
import { Settings } from '../state/Settings';
import { CURSOR_FRAME } from '../art/ui';

/** Always-on-top layer: vignette and the pixel mouse cursor. */
export class CrtScene extends Phaser.Scene {
  img!: Phaser.GameObjects.Image;
  cur!: Phaser.GameObjects.Image;
  constructor() { super({ key: 'crt' }); }
  create() {
    this.img = this.add.image(0, 0, 'crt_overlay').setOrigin(0, 0).setAlpha(0.7);
    this.img.setVisible(Settings.data.crt);
    Settings.onChange((d) => this.img?.setVisible(d.crt));
    this.cur = this.add.image(0, 0, 'cursor', 0).setOrigin(0, 0);
    this.game.canvas.style.cursor = 'none';
    this.game.registry.set('cursor', 'arrow');
    this.game.events.on('cursor', (k: string) => this.cur.setFrame(CURSOR_FRAME[k] ?? 0));
  }
  update() {
    const p = this.input.activePointer;
    const k = this.game.registry.get('cursor') ?? 'arrow';
    const off = k === 'look' || k === 'talk' || k === 'exit' ? 4 : k === 'take' ? 4 : 0;
    this.cur.setPosition(Math.round(p.worldX) - off, Math.round(p.worldY) - (k === 'arrow' ? 0 : 5));
    this.cur.setFrame(CURSOR_FRAME[k] ?? 0);
    this.cur.setVisible(p.worldX > 0 || p.worldY > 0);
    this.scene.bringToTop();
  }
}
export function setCursor(scene: Phaser.Scene, k: string) { scene.game.registry.set('cursor', k); }
