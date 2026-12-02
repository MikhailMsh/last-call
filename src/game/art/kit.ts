import Phaser from 'phaser';
import { PixelCanvas, rng } from './PixelCanvas';
import { C, RAMPS } from './palette';

/** Register a single PixelCanvas as a texture. */
export function addTex(scene: Phaser.Scene, key: string, pc: PixelCanvas) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, pc.toCanvas());
}

/** Register several equal-size frames as one horizontal sprite sheet (frames 0..n-1). */
export function addSheet(scene: Phaser.Scene, key: string, frames: PixelCanvas[]) {
  const w = frames[0].w, h = frames[0].h;
  const sheet = new PixelCanvas(w * frames.length, h);
  frames.forEach((f, i) => sheet.blit(f, i * w, 0));
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, sheet.toCanvas())!;
  frames.forEach((_, i) => tex.add(i, 0, i * w, 0, w, h));
}

// ---------- reusable world pieces ----------

/** Night sky with dithered bands and a few haze clouds. */
export function nightSky(p: PixelCanvas, h: number, seed = 1) {
  p.gradV(0, 0, p.w, h, [C.ink, C.night, C.navy, C.navy2, C.burg0]);
  const r = rng(seed);
  for (let k = 0; k < 9; k++) {
    const cx = r.int(0, p.w), cy = r.int(4, h * 0.6), rx = r.int(30, 80), ry = r.int(3, 8);
    p.light(cx, cy, rx, ry, 0.9, null, 1.2);
  }
}

/** A building silhouette with lit windows. */
export function building(p: PixelCanvas, x: number, y: number, w: number, h: number, seed: number, tone: 'far' | 'mid' | 'near') {
  const r = rng(seed);
  const body = tone === 'far' ? C.night : tone === 'mid' ? C.navy : C.ink;
  const edge = tone === 'far' ? C.navy : tone === 'mid' ? C.navy2 : C.night;
  p.rect(x, y, w, h, body);
  p.vline(x, y, h, edge);
  // roof furniture
  if (r.chance(0.5)) p.rect(x + r.int(2, Math.max(3, w - 8)), y - 3, 5, 3, body);
  if (r.chance(0.35)) { const ax = x + r.int(2, w - 3); p.vline(ax, y - 9, 9, edge); }
  const ww = tone === 'far' ? 1 : 2, wh = tone === 'far' ? 1 : 2;
  const gx = tone === 'far' ? 3 : 4, gy = tone === 'far' ? 3 : 4;
  for (let yy = y + 3; yy < y + h - 2; yy += gy) {
    for (let xx = x + 2; xx < x + w - 2; xx += gx) {
      if (r.chance(tone === 'far' ? 0.22 : 0.3)) {
        const col = r.chance(0.75) ? (r.chance(0.5) ? C.amber : C.amber1) : (r.chance(0.5) ? C.teal3 : C.beige1);
        p.rect(xx, yy, ww, wh, tone === 'far' ? (r.chance(0.6) ? C.amber1 : C.navy2) : col);
      }
    }
  }
}

/** A skyline band. */
export function skyline(p: PixelCanvas, baseY: number, tone: 'far' | 'mid' | 'near', seed: number, minH: number, maxH: number) {
  const r = rng(seed);
  let x = -r.int(0, 10);
  while (x < p.w) {
    const w = r.int(tone === 'far' ? 10 : 16, tone === 'far' ? 26 : 40);
    const h = r.int(minH, maxH);
    building(p, x, baseY - h, w, h + 2, seed * 31 + x, tone);
    x += w + (tone === 'far' ? r.int(-2, 1) : r.int(0, 3));
  }
}

/** Wet reflective street: mirrors a band of pixels above with ripple + darkening. */
export function reflect(p: PixelCanvas, fromY: number, toY: number, strength = -1.4, seed = 3) {
  const r = rng(seed);
  const rows = toY - fromY;
  for (let j = 0; j < rows; j++) {
    const srcY = fromY - 1 - Math.floor(j * 1.4);
    if (srcY < 0) break;
    const off = r.int(-1, 1) * (j % 3 === 0 ? 1 : 0);
    for (let i = 0; i < p.w; i++) {
      const v = p.get(i + off, srcY);
      if (v && (j % 2 === 0 || r.chance(0.6))) p.setRaw(i, fromY + j, v);
    }
  }
  p.shade(0, fromY, p.w, rows, strength);
}

export function rainStreaks(p: PixelCanvas, seed: number, density: number, color: string, len = 4) {
  const r = rng(seed);
  for (let k = 0; k < density; k++) {
    const x = r.int(0, p.w), y = r.int(0, p.h);
    for (let l = 0; l < len; l++) p.px(x - Math.floor(l / 3), y + l, color);
  }
}

// ---------- UI frames (drawn as pixel art, nine-sliced in code) ----------

/** Riveted dark-steel panel with a 1px bevel. Used for every in-game window. */
export function panel(p: PixelCanvas, x: number, y: number, w: number, h: number, accent: string = C.amber) {
  p.rect(x, y, w, h, C.ink);
  p.rect(x + 1, y + 1, w - 2, h - 2, C.night);
  p.rect(x + 2, y + 2, w - 4, h - 4, C.night); // flat fill: the dithered gradient read as dirty pixels
  p.hline(x + 1, y + 1, w - 2, C.navy2);
  p.vline(x + 1, y + 1, h - 2, C.navy2);
  p.hline(x + 2, y + h - 2, w - 3, C.ink);
  p.vline(x + w - 2, y + 2, h - 3, C.ink);
  // accent corner ticks
  for (const [cx, cy, dx, dy] of [[x + 3, y + 3, 1, 1], [x + w - 4, y + 3, -1, 1], [x + 3, y + h - 4, 1, -1], [x + w - 4, y + h - 4, -1, -1]] as const) {
    p.px(cx, cy, accent); p.px(cx + dx, cy, accent); p.px(cx, cy + dy, accent);
  }
}

export const UI = {
  text: C.beige3,
  dim: C.beige1,
  hi: C.amber3,
  warn: C.red2,
  cool: C.teal4,
  ramps: RAMPS,
};
