import { PixelCanvas, rng } from './PixelCanvas';
import { C } from './palette';
import { skyline, nightSky } from './kit';
import { drawTextMask } from './fonts';

// Reusable set-dressing painters shared by the location backgrounds.

/** Wall with dithered vertical falloff and a wainscot band. */
export function wall(p: PixelCanvas, y0: number, y1: number, top: string, bot: string, wainY?: number, wain?: [string, string]) {
  p.gradV(0, y0, p.w, y1 - y0, [top, bot]);
  if (wainY !== undefined && wain) {
    p.rect(0, wainY, p.w, y1 - wainY, wain[0]);
    p.hline(0, wainY, p.w, wain[1]);
    p.hline(0, wainY + 2, p.w, wain[1]);
    for (let x = 6; x < p.w; x += 24) p.vline(x, wainY + 4, y1 - wainY - 4, wain[1]);
  }
}

/** Floor with perspective planks or tiles. */
export function floor(p: PixelCanvas, y0: number, kind: 'planks' | 'tiles' | 'carpet' | 'lino', a: string, b: string) {
  const h = p.h - y0;
  p.gradV(0, y0, p.w, h, [a, b]);
  const vx = p.w / 2;
  if (kind === 'planks') {
    for (let k = -14; k <= 14; k++) p.line(vx + k * 6, y0, vx + k * 40, p.h, b);
    for (let y = y0 + 4, s = 4; y < p.h; y += s, s += 2) p.hline(0, y, p.w, b);
  } else if (kind === 'tiles') {
    for (let k = -14; k <= 14; k++) p.line(vx + k * 10, y0, vx + k * 44, p.h, b);
    for (let y = y0 + 3, s = 3; y < p.h; y += s, s += 3) p.hline(0, y, p.w, b);
  } else if (kind === 'lino') {
    for (let y = y0; y < p.h; y += 2) for (let x = (y / 2) % 2 ? 0 : 6; x < p.w; x += 12) p.px(x, y, b);
  } else {
    p.speckle(0, y0, p.w, h, [b], 0.08, 77);
  }
}

/** Night city seen through a window, with rain streaks on the glass. */
export function windowCity(p: PixelCanvas, x: number, y: number, w: number, h: number, seed: number) {
  const v = new PixelCanvas(w, h);
  nightSky(v, h, seed);
  skyline(v, Math.round(h * 0.75), 'far', seed + 3, Math.round(h * 0.2), Math.round(h * 0.5));
  skyline(v, h + 4, 'mid', seed + 9, Math.round(h * 0.25), Math.round(h * 0.6));
  v.light(w * 0.6, h * 0.85, w * 0.7, h * 0.3, 1.2, 'burg');
  // rain streaks on glass
  const r = rng(seed);
  for (let k = 0; k < (w * h) / 40; k++) {
    const sx = r.int(0, w - 1), sy = r.int(0, h - 1), len = r.int(2, 6);
    for (let l = 0; l < len; l++) v.relightPx(sx, sy + l, 1);
  }
  p.blit(v, x, y);
}

/** Venetian blinds over a rectangle; open=0..1 controls slat gaps. */
export function blinds(p: PixelCanvas, x: number, y: number, w: number, h: number, slat: string, edge: string, open = 0.5) {
  const pitch = 4;
  for (let yy = y; yy < y + h; yy += pitch) {
    const t = Math.max(1, Math.round(pitch * (1 - open)));
    p.rect(x, yy, w, t, slat);
    p.hline(x, yy, w, edge);
  }
  p.vline(x + Math.round(w * 0.3), y, h, edge);
  p.vline(x + Math.round(w * 0.7), y, h, edge);
}

export function windowFrame(p: PixelCanvas, x: number, y: number, w: number, h: number, frame: string, hi: string, cross = true) {
  p.frame(x - 2, y - 2, w + 4, h + 4, frame);
  p.frame(x - 1, y - 1, w + 2, h + 2, frame);
  p.hline(x - 2, y - 2, w + 4, hi);
  p.rect(x - 4, y + h + 1, w + 8, 3, frame);
  p.hline(x - 4, y + h + 1, w + 8, hi);
  if (cross) { p.vline(x + Math.round(w / 2), y, h, frame); p.hline(x, y + Math.round(h / 2), w, frame); }
}

/** Desk top in perspective with front panel. */
export function desk(p: PixelCanvas, x: number, y: number, w: number, topH: number, frontH: number, top: string, topHi: string, front: string, frontD: string) {
  p.poly([[x + 6, y], [x + w - 6, y], [x + w, y + topH], [x, y + topH]], top);
  p.hline(x + 6, y, w - 12, topHi);
  p.rect(x, y + topH, w, frontH, front);
  p.hline(x, y + topH, w, topHi);
  p.rect(x, y + topH + frontH - 2, w, 2, frontD);
  // drawers
  for (let k = 0; k < 2; k++) {
    const dx = x + 8 + k * (w - 56);
    p.frame(dx, y + topH + 4, 40, 10, frontD);
    p.rect(dx + 17, y + topH + 8, 6, 2, C.amber1);
  }
}

/** Green banker's lamp with amber pool. Returns head centre. */
export function bankerLamp(p: PixelCanvas, x: number, y: number, lightDown = 60) {
  p.rect(x + 7, y + 10, 2, 8, C.amber);
  p.rect(x + 3, y + 17, 10, 3, C.amber1);
  p.hline(x + 3, y + 17, 10, C.amber2);
  p.poly([[x, y + 10], [x + 2, y + 3], [x + 14, y + 3], [x + 16, y + 10]], C.teal);
  p.hline(x + 2, y + 3, 12, C.teal3);
  p.hline(x, y + 10, 16, C.amber3);
  p.light(x + 8, y + 18, 46, 14, 2.2, 'amber', 1.3);
  p.cone(x + 8, y + 11, 14, 70, lightDown, 0.9, 'amber');
  return [x + 8, y + 10];
}

/** Rotary desk phone (beige). */
export function rotaryPhone(p: PixelCanvas, x: number, y: number) {
  p.poly([[x + 2, y + 6], [x + 24, y + 6], [x + 27, y + 15], [x - 1, y + 15]], C.beige1);
  p.hline(x + 2, y + 6, 22, C.beige2);
  p.rect(x, y + 14, 27, 2, C.beige0);
  p.ellipse(x + 13, y + 10, 5, 3.5, C.beige2);
  p.ellipse(x + 13, y + 10, 2, 1.5, C.beige0);
  for (let a = 0; a < 8; a++) { const ang = (a / 8) * Math.PI * 2; p.px(Math.round(x + 13 + Math.cos(ang) * 4), Math.round(y + 10 + Math.sin(ang) * 2.6), C.beige0); }
  // handset
  p.rect(x + 1, y + 1, 25, 4, C.beige2);
  p.hline(x + 1, y + 1, 25, C.beige3);
  p.rect(x - 1, y + 2, 6, 5, C.beige1); p.rect(x + 22, y + 2, 6, 5, C.beige1);
  p.hline(x - 1, y + 2, 6, C.beige2); p.hline(x + 22, y + 2, 6, C.beige2);
  // cord
  for (let i = 0; i < 6; i++) p.px(x + 27 + i, y + 12 + (i % 2), C.beige0);
}

/** CRT monitor (3/4 view). Screen rect returned for overlay. */
export function crt(p: PixelCanvas, x: number, y: number, w: number, h: number): [number, number, number, number] {
  p.rect(x, y, w, h, C.beige1);
  p.hline(x, y, w, C.beige2); p.vline(x, y, h, C.beige2);
  p.rect(x + w, y + 2, 5, h - 2, C.beige0);
  p.rect(x + 4, y + 4, w - 8, h - 12, C.ink);
  p.rect(x + 5, y + 5, w - 10, h - 14, C.teal0);
  p.rect(x + w / 2 - 8, y + h, 16, 3, C.beige0);
  p.rect(x + w / 2 - 12, y + h + 3, 24, 2, C.beige1);
  p.px(x + w - 6, y + h - 5, C.amber3);
  return [x + 5, y + 5, w - 10, h - 14];
}

export function coffeeMug(p: PixelCanvas, x: number, y: number) {
  p.rect(x, y, 7, 8, C.grey3); p.vline(x, y, 8, C.white);
  p.rect(x + 7, y + 2, 2, 4, C.grey3); p.px(x + 7, y + 3, C.grey1);
  p.hline(x + 1, y, 5, C.amber0);
  p.rect(x + 1, y + 3, 5, 2, C.burg2);
}

export function ashtray(p: PixelCanvas, x: number, y: number) {
  p.ellipse(x + 6, y + 3, 7, 3, C.grey1);
  p.ellipse(x + 6, y + 2.5, 5, 2, C.grey0);
  p.px(x + 3, y + 2, C.beige3); p.px(x + 4, y + 2, C.beige3); p.px(x + 5, y + 2, C.red);
  p.px(x + 8, y + 3, C.beige2); p.px(x + 9, y + 3, C.beige2);
  p.px(x + 7, y + 1, C.grey2);
}

export function photoFrame(p: PixelCanvas, x: number, y: number) {
  p.rect(x, y, 12, 14, C.amber1); p.frame(x, y, 12, 14, C.amber0);
  p.rect(x + 2, y + 2, 8, 10, C.teal2);
  p.rect(x + 2, y + 8, 8, 4, C.teal);
  p.ellipse(x + 6, y + 6, 2, 2, C.skin);
  p.px(x + 5, y + 5, C.ink);
  p.rect(x + 4, y + 8, 4, 4, C.red);
}

export function answeringMachine(p: PixelCanvas, x: number, y: number) {
  p.rect(x, y, 24, 9, C.grey0);
  p.hline(x, y, 24, C.grey1);
  p.rect(x + 3, y + 2, 12, 5, C.ink);
  p.ellipse(x + 6, y + 4.5, 2, 2, C.grey1); p.ellipse(x + 12, y + 4.5, 2, 2, C.grey1);
  p.rect(x + 17, y + 2, 2, 2, C.grey2); p.rect(x + 20, y + 2, 2, 2, C.grey2);
  p.rect(x + 17, y + 5, 5, 2, C.burg0);
}

export function fileStack(p: PixelCanvas, x: number, y: number, n: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const ox = r.int(-2, 2);
    const col = r.pick([C.beige2, C.beige, C.amber2, C.beige3]);
    p.rect(x + ox, y - i * 2, 22, 2, col);
    p.hline(x + ox, y - i * 2, 22, C.paper);
    if (r.chance(0.4)) p.rect(x + ox + 18, y - i * 2, 3, 1, C.red);
  }
}

/** Cork board with pinned items. */
export function corkBoard(p: PixelCanvas, x: number, y: number, w: number, h: number, seed: number) {
  p.rect(x - 2, y - 2, w + 4, h + 4, C.amber0);
  p.rect(x, y, w, h, C.amber1);
  p.speckle(x, y, w, h, [C.amber, C.amber0], 0.2, seed);
  const r = rng(seed);
  const pins: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const cx = x + 3 + (i % 6) * Math.floor((w - 6) / 6) + r.int(0, 2), cy = y + 3 + Math.floor(i / 6) * Math.floor(h / 2) + r.int(0, 3);
    const pw = 9, ph = 11;
    p.rect(cx, cy, pw, ph, r.chance(0.5) ? C.paper : C.beige3);
    p.rect(cx + 2, cy + 2, 5, 5, r.pick([C.grey, C.beige1, C.teal2]));
    p.ellipse(cx + 4.5, cy + 4, 1.6, 1.8, C.beige1);
    p.hline(cx + 1, cy + 8, 7, C.grey1);
    p.px(cx + 4, cy, r.pick([C.red, C.amber3, C.teal3]));
    pins.push([cx + 4, cy]);
  }
  // red string between a few
  for (let i = 0; i < 4; i++) {
    const a = r.pick(pins), b = r.pick(pins);
    if (a !== b) p.line(a[0], a[1], b[0], b[1], C.red);
  }
}

/** Panelled door with frosted glass and optional lettering. */
export function door(p: PixelCanvas, x: number, y: number, w: number, h: number, wood: string, woodD: string, woodL: string, glass?: string, label?: string) {
  p.rect(x - 3, y - 3, w + 6, h + 3, woodD);
  p.rect(x, y, w, h, wood);
  p.vline(x, y, h, woodL);
  if (glass) {
    p.rect(x + 4, y + 5, w - 8, Math.round(h * 0.38), glass);
    p.frame(x + 4, y + 5, w - 8, Math.round(h * 0.38), woodD);
    if (label) drawTextMask(p, label, x + 6, y + 9, C.ink, 'body');
  }
  p.frame(x + 4, y + Math.round(h * 0.5), w - 8, Math.round(h * 0.42), woodD);
  p.rect(x + w - 7, y + Math.round(h * 0.5), 3, 2, C.amber3);
  p.px(x + w - 7, y + Math.round(h * 0.5), C.amber4);
}

/** Fluorescent tube fixture on the ceiling. */
export function tube(p: PixelCanvas, x: number, y: number, w: number, on = true) {
  p.rect(x, y, w, 3, C.grey1);
  p.rect(x + 2, y + 3, w - 4, 2, on ? C.mint : C.grey);
  if (on) p.light(x + w / 2, y + 6, w * 0.9, 26, 1.3, 'teal', 1.4);
}

/** Simple cassette deck / hi-fi unit. */
export function cassetteDeck(p: PixelCanvas, x: number, y: number) {
  p.rect(x, y, 34, 12, C.grey0);
  p.hline(x, y, 34, C.grey);
  p.rect(x + 3, y + 3, 14, 7, C.ink);
  p.rect(x + 4, y + 4, 12, 5, C.grey1);
  p.ellipse(x + 7, y + 6.5, 1.5, 1.5, C.ink); p.ellipse(x + 13, y + 6.5, 1.5, 1.5, C.ink);
  p.rect(x + 7, y + 5, 6, 1, C.beige3);
  for (let i = 0; i < 4; i++) p.rect(x + 20 + i * 3, y + 7, 2, 2, C.grey2);
  p.rect(x + 20, y + 3, 10, 2, C.teal3);
}

/** Old valve radio receiver. */
export function radioSet(p: PixelCanvas, x: number, y: number) {
  p.rect(x, y, 30, 16, C.amber0);
  p.hline(x, y, 30, C.amber1);
  p.rect(x + 2, y + 2, 16, 12, C.beige1);
  for (let yy = y + 3; yy < y + 14; yy += 2) p.hline(x + 3, yy, 14, C.beige0);
  p.rect(x + 20, y + 3, 8, 4, C.amber3);
  p.vline(x + 24, y + 3, 4, C.red);
  p.ellipse(x + 22, y + 11, 2, 2, C.beige1); p.ellipse(x + 27, y + 11, 2, 2, C.beige1);
}
