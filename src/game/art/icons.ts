import Phaser from 'phaser';
import { PixelCanvas, rng } from './PixelCanvas';
import { C } from './palette';
import { addTex } from './kit';

// 24x24 evidence icons.

function paper(p: PixelCanvas, x: number, y: number, w: number, h: number, col: string = C.paper) {
  p.rect(x + 1, y + 1, w, h, C.ink);
  p.rect(x, y, w, h, col);
  p.vline(x + w - 1, y, h, C.beige2);
  p.hline(x, y + h - 1, w, C.beige2);
}

const ICONS: Record<string, (p: PixelCanvas) => void> = {
  cassette: (p) => {
    p.rect(2, 6, 20, 13, C.ink); p.rect(3, 7, 18, 11, C.grey1); p.hline(3, 7, 18, C.grey2);
    p.rect(5, 8, 14, 5, C.paper); p.hline(6, 9, 10, C.red);
    p.ellipse(8, 14.5, 2, 2, C.ink); p.ellipse(16, 14.5, 2, 2, C.ink);
    p.px(8, 14, C.grey3); p.px(16, 14, C.grey3); p.rect(10, 14, 4, 2, C.amber1);
    p.rect(7, 17, 10, 1, C.grey0);
  },
  tape: (p) => {
    p.rect(3, 6, 18, 13, C.ink); p.rect(4, 7, 16, 11, C.grey0); p.hline(4, 7, 16, C.grey1);
    p.rect(6, 9, 12, 5, C.ink); p.ellipse(9, 11.5, 1.6, 1.6, C.grey2); p.ellipse(15, 11.5, 1.6, 1.6, C.grey2);
    p.rect(6, 15, 3, 2, C.red); p.rect(10, 15, 3, 2, C.grey2); p.rect(14, 15, 3, 2, C.grey2);
  },
  document: (p) => {
    paper(p, 5, 2, 14, 19);
    for (let y = 5; y < 18; y += 2) p.hline(7, y, y % 4 === 1 ? 8 : 10, C.grey);
    p.rect(13, 15, 4, 3, C.teal3);
  },
  report: (p) => {
    p.rect(4, 3, 16, 19, C.amber1); p.hline(4, 3, 16, C.amber2); p.rect(5, 4, 14, 17, C.amber);
    paper(p, 6, 5, 13, 15, C.paper);
    p.hline(8, 7, 8, C.ink); for (let y = 10; y < 18; y += 2) p.hline(8, y, 9, C.grey);
    p.rect(13, 15, 4, 3, C.red);
  },
  bill: (p) => {
    paper(p, 4, 3, 16, 18);
    p.rect(4, 3, 16, 3, C.teal2); p.hline(6, 8, 12, C.grey);
    for (let y = 10; y < 19; y += 2) { p.hline(6, y, 7, C.grey); p.px(16, y, C.red); p.px(17, y, C.red); }
  },
  paystub: (p) => {
    paper(p, 3, 6, 18, 12, C.beige3);
    for (let x = 3; x < 21; x += 2) p.px(x, 6, C.ink);
    p.hline(5, 9, 9, C.grey); p.hline(5, 12, 6, C.grey); p.rect(14, 11, 5, 4, C.teal3); p.px(16, 12, C.teal);
  },
  photo: (p) => {
    p.rect(4, 3, 17, 19, C.ink); p.rect(3, 2, 17, 19, C.paper);
    p.rect(5, 4, 13, 12, C.teal2); p.rect(5, 12, 13, 4, C.teal);
    p.ellipse(9, 9, 2, 2.4, C.skin); p.rect(8, 11, 3, 5, C.navy2);
    p.ellipse(14, 9, 2, 2.4, C.skin); p.rect(13, 11, 3, 5, C.red); p.rect(13, 7, 3, 2, C.ink);
  },
  flyer: (p) => {
    paper(p, 4, 2, 16, 20);
    p.rect(4, 2, 16, 4, C.red); p.hline(6, 3, 12, C.paper);
    p.rect(8, 8, 8, 7, C.grey2); p.ellipse(12, 11, 2.5, 3, C.beige1);
    p.hline(6, 17, 12, C.grey); p.hline(6, 19, 9, C.grey);
  },
  newspaper: (p) => {
    paper(p, 2, 4, 20, 16, C.beige3);
    p.hline(4, 6, 16, C.ink); p.hline(4, 7, 16, C.ink);
    p.rect(4, 9, 7, 6, C.grey1);
    for (let y = 9; y < 19; y += 2) p.hline(13, y, 7, C.grey);
    p.frame(12, 12, 9, 4, C.red);
  },
  radio: (p) => {
    p.rect(3, 7, 18, 13, C.amber0); p.hline(3, 7, 18, C.amber1);
    p.rect(5, 9, 8, 9, C.beige1); for (let y = 10; y < 18; y += 2) p.hline(6, y, 6, C.beige0);
    p.rect(14, 9, 5, 3, C.amber3); p.px(16, 9, C.red);
    p.ellipse(16.5, 15.5, 2, 2, C.beige1);
    p.line(8, 7, 4, 2, C.grey2);
  },
  glasses: (p) => {
    for (const gx of [4, 13]) {
      p.rect(gx, 6, 7, 14, C.ink); p.rect(gx + 1, 6, 5, 13, C.grey2);
      p.rect(gx + 1, 12, 5, 6, C.amber2); p.hline(gx + 1, 12, 5, C.amber3); p.vline(gx + 1, 6, 13, C.white);
    }
    p.rect(15, 6, 3, 1, C.burg2); p.px(16, 7, C.burg2);
  },
  machine: (p) => {
    p.rect(2, 8, 20, 11, C.ink); p.rect(3, 8, 18, 10, C.grey0); p.hline(3, 8, 18, C.grey1);
    p.rect(5, 10, 8, 5, C.ink); p.ellipse(7, 12.5, 1.2, 1.2, C.grey2); p.ellipse(11, 12.5, 1.2, 1.2, C.grey2);
    p.rect(15, 10, 4, 3, C.red2); p.px(15, 10, C.salmon);
    p.rect(15, 14, 2, 2, C.grey2); p.rect(18, 14, 2, 2, C.grey2);
  },
  magnifier: (p) => {
    p.ellipse(10, 10, 6, 6, C.amber1); p.ellipse(10, 10, 4.6, 4.6, C.teal2); p.px(8, 8, C.mint); p.px(9, 7, C.mint);
    p.line(14, 14, 20, 20, C.amber0); p.line(15, 14, 21, 20, C.amber); p.line(14, 15, 20, 21, C.amber0);
  },
  idcard: (p) => {
    p.rect(3, 6, 18, 13, C.ink); p.rect(2, 5, 18, 13, C.beige2); p.rect(2, 5, 18, 3, C.navy2);
    p.rect(4, 9, 5, 6, C.grey); p.ellipse(6.5, 11, 1.5, 1.8, C.skin);
    p.hline(11, 10, 7, C.grey1); p.hline(11, 12, 5, C.grey1); p.rect(14, 14, 4, 3, C.amber2);
  },
  quote: (p) => {
    p.rect(3, 4, 18, 13, C.ink); p.rect(2, 3, 18, 13, C.beige2);
    p.poly([[6, 16], [11, 16], [6, 21]], C.beige2);
    p.rect(5, 6, 3, 3, C.ink); p.rect(6, 9, 1, 2, C.ink); p.rect(10, 6, 3, 3, C.ink); p.rect(11, 9, 1, 2, C.ink);
    p.hline(5, 13, 12, C.grey1);
  },
  matchbook: (p) => {
    p.rect(5, 4, 14, 17, C.ink); p.rect(4, 3, 14, 17, C.navy2); p.rect(4, 3, 14, 5, C.blue2);
    p.ellipse(11, 13, 4, 4, C.cyan); p.ellipse(12, 12, 3, 3, C.navy2);
    p.rect(4, 17, 14, 3, C.beige2); p.hline(6, 18, 10, C.burg2);
  },
};

export function genIcons(scene: Phaser.Scene) {
  for (const [k, fn] of Object.entries(ICONS)) {
    const p = new PixelCanvas(24, 24); fn(p); addTex(scene, 'icon_' + k, p);
  }
  const n = new PixelCanvas(7, 4);
  n.hline(0, 0, 7, C.amber3); n.hline(1, 1, 5, C.amber3); n.hline(2, 2, 3, C.amber2); n.px(3, 3, C.amber2);
  addTex(scene, 'ui_next', n);
  const s = new PixelCanvas(64, 64); const r = rng(5);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (r.chance(0.35)) s.px(x, y, r.pick([C.grey1, C.grey2, C.grey, C.burg]));
  for (let y = 0; y < 64; y += 3) s.hline(0, y, 64, C.ink);
  addTex(scene, 'static_noise', s);
  const pin = new PixelCanvas(5, 5); pin.ellipse(2.5, 2.5, 2.4, 2.4, C.red); pin.px(1, 1, C.salmon); addTex(scene, 'pin', pin);
  const pinG = new PixelCanvas(5, 5); pinG.ellipse(2.5, 2.5, 2.4, 2.4, C.amber2); pinG.px(1, 1, C.amber4); addTex(scene, 'pin_gold', pinG);
  const cork = new PixelCanvas(384, 216);
  cork.rect(0, 0, 384, 216, C.amber0);
  cork.speckle(0, 0, 384, 216, [C.amber1, C.amber0, C.beige0], 0.22, 13);
  for (let x = 0; x < 384; x += 2) for (let y = 0; y < 216; y += 2) if ((x * 13 + y * 7) % 11 === 0) cork.px(x, y, C.amber1);
  cork.rect(0, 0, 384, 4, C.amber1); cork.rect(0, 212, 384, 4, C.amber1);
  addTex(scene, 'cork', cork);
}
