import Phaser from 'phaser';

/** Pooled pixel rain with splashes. Drops fall at a slight angle at integer positions. */
export class Rain {
  scene: Phaser.Scene;
  drops: { img: Phaser.GameObjects.Image; vy: number; vx: number; floor: number }[] = [];
  area: Phaser.Geom.Rectangle;
  floors: [number, number];
  depth: number;
  splashes = true;

  constructor(scene: Phaser.Scene, count: number, opts: { area?: Phaser.Geom.Rectangle; floor?: [number, number]; depth?: number; alpha?: number; speed?: number; splashes?: boolean } = {}) {
    this.scene = scene;
    this.area = opts.area ?? new Phaser.Geom.Rectangle(0, 0, 384, 216);
    this.floors = opts.floor ?? [this.area.bottom - 30, this.area.bottom];
    this.depth = opts.depth ?? 50;
    this.splashes = opts.splashes ?? true;
    const sp = opts.speed ?? 1;
    for (let i = 0; i < count; i++) {
      const f = Phaser.Math.Between(0, 2);
      const img = scene.add.image(0, 0, 'raindrop', f).setOrigin(0, 0).setDepth(this.depth).setAlpha((opts.alpha ?? 0.8) * (0.5 + f * 0.25));
      const d = { img, vy: (180 + f * 70) * sp, vx: -30 * sp, floor: 0 };
      this.reset(d, true);
      this.drops.push(d);
    }
    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => scene.events.off('update', this.update, this));
  }

  reset(d: { img: Phaser.GameObjects.Image; floor: number }, anywhere = false) {
    const a = this.area;
    d.img.x = a.x + Math.random() * (a.width + 40);
    d.img.y = anywhere ? a.y + Math.random() * a.height : a.y - 8 - Math.random() * 30;
    d.floor = Phaser.Math.Between(this.floors[0], this.floors[1]);
  }

  update(_t: number, dt: number) {
    const s = dt / 1000;
    for (const d of this.drops) {
      (d.img as any)._fx = ((d.img as any)._fx ?? d.img.x) + d.vx * s;
      (d.img as any)._fy = ((d.img as any)._fy ?? d.img.y) + d.vy * s;
      d.img.x = Math.round((d.img as any)._fx);
      d.img.y = Math.round((d.img as any)._fy);
      if (d.img.y > d.floor) {
        if (this.splashes && Math.random() < 0.5) this.splash(d.img.x, d.floor);
        this.reset(d);
        (d.img as any)._fx = d.img.x; (d.img as any)._fy = d.img.y;
      }
    }
  }

  splash(x: number, y: number) {
    const s = this.scene.add.sprite(Math.round(x) - 3, Math.round(y), 'splash', 0).setOrigin(0, 0).setDepth(this.depth - 1).setAlpha(0.8);
    let f = 0;
    this.scene.time.addEvent({ delay: 60, repeat: 2, callback: () => { f++; if (f > 2) s.destroy(); else s.setFrame(f); } });
  }
}
