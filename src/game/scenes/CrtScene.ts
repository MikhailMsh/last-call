import Phaser from 'phaser';
import { Settings } from '../state/Settings';
import { CURSOR_FRAME } from '../art/ui';

/** Always-on-top layer: vignette and the pixel mouse cursor. */
export class CrtScene extends Phaser.Scene {
  img!: Phaser.GameObjects.Image;
  cur!: Phaser.GameObjects.Image;
  outside = false;
  constructor() { super({ key: 'crt' }); }
  create() {
    // smooth vignette (the old ordered-dither one read as ripple over UI in corners)
    if (!this.textures.exists('vignette_smooth')) {
      const ct = this.textures.createCanvas('vignette_smooth', 384, 216)!;
      const g = ct.getContext();
      const grd = g.createRadialGradient(192, 108, 150, 192, 108, 250);
      grd.addColorStop(0, 'rgba(5,6,12,0)');
      grd.addColorStop(1, 'rgba(5,6,12,0.55)');
      g.fillStyle = grd; g.fillRect(0, 0, 384, 216);
      ct.refresh();
    }
    this.img = this.add.image(0, 0, 'vignette_smooth').setOrigin(0, 0);
    this.img.setVisible(Settings.data.crt);
    Settings.onChange((d) => this.img?.setVisible(d.crt));
    this.cur = this.add.image(0, 0, 'cursor', 0).setOrigin(0, 0);
    this.game.canvas.style.cursor = 'none';
    this.input.setDefaultCursor('none');
    // the in-game cursor replaces the system one; hide it when the mouse leaves the game
    const cv = this.game.canvas;
    cv.addEventListener('mouseleave', () => { this.outside = true; });
    cv.addEventListener('mouseenter', () => { this.outside = false; });
    cv.addEventListener('mousemove', () => { this.outside = false; });
    this.game.registry.set('cursor', 'arrow');
    this.game.events.on('cursor', (k: string) => this.cur.setFrame(CURSOR_FRAME[k] ?? 0));
  }
  update() {
    const p = this.input.activePointer;
    const k = this.game.registry.get('cursor') ?? 'arrow';
    const off = k === 'look' || k === 'talk' || k === 'exit' ? 4 : k === 'take' ? 4 : 0;
    // own camera, not pointer.worldX: that one is left in whatever camera last hit-tested
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    this.cur.setPosition(Math.round(w.x) - off, Math.round(w.y) - (k === 'arrow' ? 0 : 5));
    this.cur.setFrame(CURSOR_FRAME[k] ?? 0);
    this.cur.setVisible(!this.outside);
    this.scene.bringToTop();
  }
}
export function setCursor(scene: Phaser.Scene, k: string) { scene.game.registry.set('cursor', k); }
