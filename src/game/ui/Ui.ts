import Phaser from 'phaser';
import { PixelCanvas } from '../art/PixelCanvas';
import { panel } from '../art/kit';
import { C, tint, readable } from '../art/palette';
import { Audio } from '../audio/AudioSystem';
import { Settings } from '../state/Settings';
import { VSTYLE, VFAMILY, isVector } from '../art/fonts';
import { Z } from '../view';

/** Any text object the UI creates: vector (readable copy) or bitmap (pixel headings). */
export type UText = Phaser.GameObjects.Text | Phaser.GameObjects.BitmapText;

function make(scene: Phaser.Scene, x: number, y: number, s: string, font: string): UText {
  if (isVector(font)) {
    const st = VSTYLE[font];
    const t = scene.add.text(Math.round(x * Z) / Z, Math.round((y - 2.4) * Z) / Z, s, {
      fontFamily: VFAMILY, fontSize: st.size + 'px', fontStyle: st.bold ? 'bold' : 'normal',
      color: '#ffffff', resolution: Z, lineSpacing: st.line - st.size * 1.25, padding: { top: 1, bottom: 1 },
    });
    t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    return t;
  }
  return scene.add.bitmapText(Math.round(x), Math.round(y), font, s);
}

export function txt(scene: Phaser.Scene, x: number, y: number, s: string, color: string = C.beige3, font = 'body'): UText {
  const t = make(scene, x, y, s, font);
  t.setTint(tint(readable(color)));
  return t;
}

/** Text with a dark drop shadow, for text over artwork. */
export function shadowTxt(scene: Phaser.Scene, x: number, y: number, s: string, color: string = C.beige3, font = 'body') {
  const sh = make(scene, x + 2 / Z, y + 2 / Z, s, font).setTint(tint(C.ink));
  const t = make(scene, x, y, s, font).setTint(tint(readable(color)));
  const c = scene.add.container(0, 0, [sh, t]);
  (c as any).setText = (v: string) => { sh.setText(v); t.setText(v); };
  (c as any).main = t;
  return c;
}

/** Cached procedural panel texture for a given size. */
export function panelImg(scene: Phaser.Scene, x: number, y: number, w: number, h: number, accent: string = C.amber) {
  const key = `panel_${w}x${h}_${accent}`;
  if (!scene.textures.exists(key)) {
    const p = new PixelCanvas(w, h);
    panel(p, 0, 0, w, h, accent);
    scene.textures.addCanvas(key, p.toCanvas());
  }
  return scene.add.image(Math.round(x), Math.round(y), key).setOrigin(0, 0);
}

export function rectImg(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color: string, alpha = 1) {
  const r = scene.add.rectangle(Math.round(x), Math.round(y), w, h, tint(color), alpha).setOrigin(0, 0);
  return r;
}

export interface MenuItem { label: string; enabled?: boolean; action: () => void; hint?: string; }

/**
 * Vertical retro menu with keyboard (arrows/W/S, Enter/Space) and mouse.
 * The selected row gets a blinking amber cursor and highlight.
 */
export class Menu {
  scene: Phaser.Scene;
  items: MenuItem[];
  rows: UText[] = [];
  cursor: Phaser.GameObjects.Image;
  index = 0;
  active = true;
  x: number; y: number; gap: number;
  container: Phaser.GameObjects.Container;
  onMove?: (i: number) => void;
  private keyHandler: (e: KeyboardEvent) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, items: MenuItem[], opts: { gap?: number; font?: string; center?: boolean; width?: number } = {}) {
    this.scene = scene; this.items = items; this.x = x; this.y = y; this.gap = opts.gap ?? 11;
    this.container = scene.add.container(0, 0);
    items.forEach((it, i) => {
      const t = txt(scene, x, y + i * this.gap, it.label, it.enabled === false ? C.grey1 : C.beige2, opts.font ?? 'body');
      if (opts.center) t.setX(Math.round(x - t.width / 2));
      t.setInteractive(new Phaser.Geom.Rectangle(-10, -2, Math.max(t.width + 20, opts.width ?? 0), Math.max(this.gap, 12)), Phaser.Geom.Rectangle.Contains);
      t.on('pointerover', () => { if (this.active && it.enabled !== false) this.select(i); });
      t.on('pointerdown', () => { if (this.active) { this.select(i, true); this.confirm(); } });
      this.rows.push(t);
      this.container.add(t);
    });
    this.cursor = scene.add.image(x - 7, y, 'ui_caret').setOrigin(0, 0);
    this.container.add(this.cursor);
    scene.tweens.add({ targets: this.cursor, alpha: 0.35, duration: 380, yoyo: true, repeat: -1 });
    const born = performance.now();
    // Ignore the key press that opened this menu (same event dispatch) and auto-repeat.
    this.keyHandler = (e: KeyboardEvent) => { if (e.repeat || performance.now() - born < 180) return; this.onKey(e); };
    scene.input.keyboard!.on('keydown', this.keyHandler);
    scene.events.once('shutdown', () => this.destroy());
    const first = items.findIndex((it) => it.enabled !== false);
    this.select(Math.max(0, first), true);
  }

  onKey(e: KeyboardEvent) {
    if (!this.active) return;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') this.move(1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.move(-1);
    else if (e.code === 'Enter' || e.code === 'Space') this.confirm();
  }

  move(d: number) {
    let i = this.index;
    for (let k = 0; k < this.items.length; k++) {
      i = (i + d + this.items.length) % this.items.length;
      if (this.items[i].enabled !== false) break;
    }
    this.select(i);
  }

  select(i: number, silent = false) {
    if (i === this.index && !silent && this.rows[i]) return;
    if (!silent) Audio.sfx('tick');
    this.index = i;
    this.rows.forEach((r, k) => r.setTint(tint(readable(this.items[k].enabled === false ? C.grey1 : k === i ? C.amber3 : C.beige1))));
    const r = this.rows[i];
    if (r) this.cursor.setPosition(r.x - 7, r.y);
    this.onMove?.(i);
  }

  confirm() {
    const it = this.items[this.index];
    if (!it || it.enabled === false) { Audio.sfx('deny'); return; }
    Audio.sfx('select');
    const r = this.rows[this.index];
    this.scene.tweens.add({ targets: r, x: r.x + 2, duration: 60, yoyo: true });
    it.action();
  }

  setActive(v: boolean) {
    this.active = v;
    this.container.setAlpha(v ? 1 : 0.6);
  }

  destroy() {
    this.scene.input.keyboard?.off('keydown', this.keyHandler);
    this.container.destroy();
  }
}

/** Typewriter speed in ms per char from settings. */
export function charDelay() {
  return [32, 20, 9, 0][Settings.data.textSpeed] ?? 20;
}

/**
 * Small «×» button for overlays. Clicking it behaves exactly like pressing
 * Escape in that scene, so every overlay closes the same way by mouse or key.
 */
export function closeButton(scene: Phaser.Scene, x: number, y: number) {
  const c = scene.add.container(Math.round(x), Math.round(y)).setDepth(60);
  const bg = scene.add.rectangle(0, 0, 13, 13, tint(C.ink), 1).setOrigin(0, 0).setStrokeStyle(1, tint(C.grey1));
  const g = scene.add.graphics();
  const draw = (col: string) => { g.clear(); g.lineStyle(1.5, tint(col), 1); g.lineBetween(3.5, 3.5, 9.5, 9.5); g.lineBetween(9.5, 3.5, 3.5, 9.5); };
  draw(C.beige2);
  c.add([bg, g]);
  bg.setInteractive({ cursor: 'pointer' });
  bg.on('pointerover', () => { draw(C.amber3); bg.setStrokeStyle(1, tint(C.amber2)); Audio.sfx('tick'); });
  bg.on('pointerout', () => { draw(C.beige2); bg.setStrokeStyle(1, tint(C.grey1)); });
  bg.on('pointerdown', () => {
    const ev = new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', keyCode: 27 } as KeyboardEventInit);
    const kb = scene.input.keyboard as any;
    kb.emit('keydown-ESC', ev);
    kb.emit('keydown', ev);
  });
  return c;
}
