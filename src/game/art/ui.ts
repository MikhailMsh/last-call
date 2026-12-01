import Phaser from 'phaser';
import { PixelCanvas } from './PixelCanvas';
import { C } from './palette';
import { addSheet, addTex } from './kit';

const CURSORS: Record<string, string[]> = {
  // . transparent, k ink outline, w light, a amber, g grey
  arrow: [
    'k.........',
    'kk........',
    'kwk.......',
    'kwwk......',
    'kwwwk.....',
    'kwwwwk....',
    'kwwwwwk...',
    'kwwwwwwk..',
    'kwwwwkkkk.',
    'kwwkwk....',
    'kwk.kwk...',
    'kk..kwk...',
    '.....kk...',
  ],
  look: [
    '..kkkk....',
    '.kaaaak...',
    'kaw...ak..',
    'ka.....ak.',
    'ka.....ak.',
    'ka.....ak.',
    '.ka...ak..',
    '..kaaakk..',
    '......kgk.',
    '.......kgk',
    '........kk',
    '..........',
    '..........',
  ],
  take: [
    '...kk.....',
    '..kwwk....',
    '..kwwk....',
    '..kwwkkk..',
    '..kwwkwwkk',
    'kkkwwkwwkw',
    'kwkwwwwwkw',
    'kwwwwwwwww',
    '.kwwwwwwwk',
    '.kwwwwwwk.',
    '..kwwwwwk.',
    '..kwwwwk..',
    '..kkkkkk..',
  ],
  talk: [
    '.kkkkkkk..',
    'kaaaaaaak.',
    'ka.....ak.',
    'ka.a.a.ak.',
    'ka.....ak.',
    'kaaaaaaak.',
    '.kkkakkk..',
    '...kak....',
    '...kk.....',
    '..........',
    '..........',
    '..........',
    '..........',
  ],
  exit: [
    '..........',
    '....kk....',
    '...kwwk...',
    '..kwwwwk..',
    '.kwwwwwwk.',
    'kkkwwwwkkk',
    '..kwwwwk..',
    '..kwwwwk..',
    '..kwwwwk..',
    '..kkkkkk..',
    '..........',
    '..........',
    '..........',
  ],
};

export function genUi(scene: Phaser.Scene) {
  // vignette
  const v = new PixelCanvas(384, 216);
  v.rect(0, 0, 384, 216, C.ink);
  // carve transparent center with dithered edge
  for (let y = 0; y < 216; y++) for (let x = 0; x < 384; x++) {
    const dx = (x - 192) / 200, dy = (y - 108) / 118;
    const d = dx * dx + dy * dy;
    const t = (d - 1.0) / 0.5;
    const th = ((x & 1) + (y & 1) * 2 + 0.5) / 4;
    if (t < th || y < 14 || y > 202) v.setRaw(x, y, 0);
  }
  addTex(scene, 'crt_overlay', v);

  const map: Record<string, string> = { k: C.ink, w: C.beige3, a: C.amber3, g: C.grey2 };
  const frames = Object.values(CURSORS).map((rows) => {
    const p = new PixelCanvas(10, 13);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (map[ch]) p.px(x, y, map[ch]); }));
    return p;
  });
  addSheet(scene, 'cursor', frames);

  const caret = new PixelCanvas(4, 7);
  [[0, 0], [0, 1], [1, 1], [0, 2], [1, 2], [2, 2], [0, 3], [1, 3], [2, 3], [3, 3], [0, 4], [1, 4], [2, 4], [0, 5], [1, 5], [0, 6]].forEach(([x, y]) => caret.px(x, y, x === 0 ? C.amber2 : C.amber3));
  addTex(scene, 'ui_caret', caret);
  const px = new PixelCanvas(1, 1); px.px(0, 0, C.white); addTex(scene, 'px', px);
}

export const CURSOR_FRAME: Record<string, number> = { arrow: 0, look: 1, take: 2, talk: 3, exit: 4 };
