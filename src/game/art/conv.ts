import Phaser from 'phaser';
import { PixelCanvas, rng } from './PixelCanvas';
import { C } from './palette';
import { addSheet, addTex, nightSky, skyline, reflect, building } from './kit';
import { wall, floor, windowCity, blinds, windowFrame, desk, crt, coffeeMug, fileStack, door, tube, corkBoard } from './props';
import { drawTextMask } from './fonts';

// ===========================================================================
// «Дело о потерянной конверсии» — Kapitalos bank, Capital City, 2011.
// Same palette and lighting language as the 1996 story, but the corporate
// world: open-plan desks, glass walls, dashboards, plants and fluorescent hum.
// ===========================================================================

// ------------------------------------------------------------------ props
function plant(p: PixelCanvas, x: number, y: number, s = 1, seed = 1) {
  const r = rng(seed);
  const pw = Math.round(10 * s), ph = Math.round(9 * s);
  for (let k = 0; k < 7 * s + 3; k++) {
    const lx = x + pw / 2 + r.int(-8, 8) * s, ly = y - r.int(2, 16) * s;
    p.ellipse(lx, ly, 3 * s, 1.5 * s, k % 3 ? C.teal2 : C.teal3);
    p.px(Math.round(lx), Math.round(ly), C.teal4);
  }
  p.line(x + pw / 2, y, x + pw / 2 - 3 * s, y - 12 * s, C.teal);
  p.line(x + pw / 2, y, x + pw / 2 + 4 * s, y - 10 * s, C.teal);
  p.rect(x, y, pw, ph, C.burg2); p.hline(x, y, pw, C.red); p.rect(x + 1, y + ph - 2, pw - 2, 2, C.burg);
}

function whiteboard(p: PixelCanvas, x: number, y: number, w: number, h: number, kind: 'funnel' | 'prod' | 'map') {
  p.rect(x - 2, y - 2, w + 4, h + 4, C.grey1);
  p.rect(x, y, w, h, C.grey3); p.hline(x, y, w, C.white);
  p.rect(x + 2, y + h + 2, w - 4, 2, C.grey);
  if (kind === 'funnel') {
    // hand-drawn funnel with a red circle around the narrow step
    for (let k = 0; k < 5; k++) {
      const ww = w - 16 - k * (w - 30) / 5;
      p.hline(Math.round(x + (w - ww) / 2), y + 6 + k * 6, Math.round(ww), C.navy2);
    }
    p.ellipse(x + w / 2, y + 6 + 3 * 6, 12, 4, C.red);
    p.ellipse(x + w / 2, y + 6 + 3 * 6, 11, 3, C.grey3);
    p.line(x + w / 2 + 12, y + 24, x + w - 6, y + 32, C.red);
    drawTextMask(p, '?!', x + w - 12, y + 30, C.red, 'body');
  } else if (kind === 'prod') {
    drawTextMask(p, 'НЕ ТРОГАТЬ', x + 4, y + 4, C.red, 'body');
    drawTextMask(p, 'ПРОД!', x + 4, y + 12, C.red, 'body');
    p.line(x + 4, y + 22, x + w - 6, y + 22, C.navy2);
    for (let k = 0; k < 4; k++) p.rect(x + 6 + k * 10, y + 26, 7, 5, k === 2 ? C.amber2 : C.teal2);
  } else {
    // customer journey: post-its on a line
    p.hline(x + 4, y + h / 2, w - 8, C.navy2);
    const cols = [C.amber3, C.neon2, C.teal3, C.amber3, C.cyan2, C.neon2];
    for (let k = 0; k < 6; k++) {
      const px = x + 6 + k * Math.floor((w - 14) / 6);
      p.rect(px, y + 4 + (k % 2) * (h / 2), 7, 7, cols[k]);
      p.px(px + 1, y + 6 + (k % 2) * (h / 2), C.ink);
    }
  }
}

function printedChart(p: PixelCanvas, x: number, y: number, w: number, h: number, kind: 'down' | 'bars' | 'pie', seed = 3) {
  p.rect(x, y, w, h, C.paper); p.vline(x + w, y + 1, h, C.beige1); p.hline(x + 1, y + h, w, C.beige1);
  p.hline(x + 2, y + 2, w - 6, C.grey); // title line
  const r = rng(seed);
  if (kind === 'down') {
    let py = y + 6;
    for (let k = 0; k < w - 4; k += 2) {
      const ny = Math.min(y + h - 3, py + (k > w * 0.55 ? r.int(0, 2) : r.int(-1, 1)));
      p.line(x + 2 + k, py, x + 4 + k, ny, C.red);
      py = Math.max(y + 5, ny);
    }
  } else if (kind === 'bars') {
    for (let k = 0; k < (w - 4) / 4; k++) {
      const bh = Math.max(2, Math.round((h - 8) * (1 - k * 0.12)));
      p.rect(x + 2 + k * 4, y + h - 2 - bh, 3, bh, k === 3 ? C.red : C.navy2);
    }
  } else {
    p.ellipse(x + w / 2, y + h / 2 + 1, Math.min(w, h) / 2 - 2, Math.min(w, h) / 2 - 2, C.teal2);
    p.poly([[x + w / 2, y + h / 2 + 1], [x + w / 2, y + 4], [x + w - 3, y + h / 2]], C.amber2);
  }
}

function chair(p: PixelCanvas, x: number, y: number, col: string = C.ink) {
  p.rect(x, y, 14, 12, col); p.hline(x, y, 14, C.navy);
  p.rect(x + 2, y + 12, 10, 3, col);
  p.vline(x + 7, y + 15, 5, C.grey0);
  p.hline(x + 2, y + 20, 11, C.grey0);
}

function glassWall(p: PixelCanvas, x: number, y: number, w: number, h: number) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) p.relightPx(xx, yy, 0.6, 'teal');
  p.frame(x, y, w, h, C.grey);
  for (let k = 0; k < w; k += 32) p.vline(x + k, y, h, C.grey1);
  for (let k = 0; k < 3; k++) p.line(x + 6 + k * 40, y + h - 4, x + 26 + k * 40, y + 4, C.teal3);
  p.hline(x, y + Math.round(h * 0.55), w, C.grey1);
}

function serverRack(p: PixelCanvas, x: number, y: number, h: number, seed = 5) {
  const r = rng(seed);
  p.rect(x, y, 22, h, C.ink); p.frame(x, y, 22, h, C.grey0);
  for (let yy = y + 3; yy < y + h - 3; yy += 5) {
    p.rect(x + 2, yy, 18, 4, C.night); p.hline(x + 2, yy, 18, C.grey0);
    p.px(x + 4, yy + 2, r.chance(0.6) ? C.teal4 : C.amber3);
    if (r.chance(0.4)) p.px(x + 6, yy + 2, C.red2);
  }
}

function atm(p: PixelCanvas, x: number, y: number) {
  p.rect(x, y, 30, 58, C.grey1); p.vline(x, y, 58, C.grey2); p.rect(x + 30, y + 2, 4, 56, C.grey0);
  p.rect(x + 3, y + 3, 24, 9, C.burg2); drawTextMask(p, 'БАНК', x + 6, y + 4, C.paper, 'body');
  p.rect(x + 4, y + 15, 22, 15, C.ink); p.rect(x + 5, y + 16, 20, 13, C.teal);
  p.hline(x + 7, y + 19, 14, C.mint); p.hline(x + 7, y + 23, 10, C.teal4);
  for (let k = 0; k < 9; k++) p.rect(x + 7 + (k % 3) * 5, y + 33 + Math.floor(k / 3) * 4, 3, 2, C.grey3);
  p.rect(x + 4, y + 47, 22, 2, C.ink);
  p.light(x + 15, y + 22, 18, 14, 1.2, 'cyan');
}

function smartphone(p: PixelCanvas, x: number, y: number, w = 9, h = 15, lit = true) {
  p.rect(x, y, w, h, C.ink); p.frame(x, y, w, h, C.grey0);
  p.rect(x + 1, y + 2, w - 2, h - 4, lit ? C.cyan : C.night);
  if (lit) { p.hline(x + 2, y + 4, w - 4, C.cyan2); p.rect(x + 2, y + h - 5, w - 4, 2, C.amber2); }
}

function vending(p: PixelCanvas, x: number, y: number) {
  p.rect(x, y, 34, 70, C.burg); p.vline(x, y, 70, C.red); p.rect(x + 34, y + 2, 4, 68, C.burg0);
  p.rect(x + 3, y + 4, 20, 52, C.night);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) p.rect(x + 5 + c * 4, y + 6 + r * 8, 3, 5, [C.amber2, C.teal3, C.red2, C.beige3][(r + c) % 4]);
  p.rect(x + 25, y + 8, 6, 10, C.grey1); p.rect(x + 26, y + 22, 4, 2, C.amber3);
  p.rect(x + 4, y + 60, 26, 6, C.ink);
  p.light(x + 13, y + 30, 26, 34, 1.4, 'amber');
}

function postIts(p: PixelCanvas, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  const cols = [C.amber3, C.amber3, C.neon2, C.cyan2, C.teal4];
  for (let k = 0; k < (w * h) / 70; k++) {
    const px = x + r.int(0, w - 6), py = y + r.int(0, h - 6);
    p.rect(px, py, 6, 6, r.pick(cols)); p.hline(px + 1, py + 2, 4, C.grey); p.hline(px + 1, py + 4, 3, C.grey);
  }
}

function cans(p: PixelCanvas, x: number, y: number, n: number) {
  for (let k = 0; k < n; k++) { p.rect(x + k * 4, y - (k % 2), 3, 6, k % 2 ? C.cyan : C.neon); p.hline(x + k * 4, y - (k % 2), 3, C.grey3); }
}

function counterDesk(p: PixelCanvas, x: number, y: number, w: number) {
  p.rect(x, y, w, 6, C.beige2); p.hline(x, y, w, C.beige3);
  p.rect(x + 2, y + 6, w - 4, 34, C.burg); p.hline(x + 2, y + 6, w - 4, C.burg2);
  for (let k = x + 10; k < x + w - 6; k += 22) p.vline(k, y + 8, 30, C.burg0);
  // glass partition above
  for (let yy = y - 30; yy < y; yy++) for (let xx = x + 2; xx < x + w - 2; xx++) if ((xx + yy) % 7 === 0) p.relightPx(xx, yy, 0.5, 'teal');
  p.hline(x + 2, y - 30, w - 4, C.grey2);
}

function crtChart(p: PixelCanvas, x: number, y: number, w: number, h: number, kind: 'down' | 'funnel' | 'code' | 'bars', seed = 1) {
  const s = crt(p, x, y, w, h);
  const [sx, sy, sw, sh] = s;
  p.rect(sx, sy, sw, sh, C.night);
  const r = rng(seed);
  if (kind === 'down') {
    let py = sy + 3;
    for (let k = 0; k < sw - 2; k++) { const ny = Math.min(sy + sh - 2, py + (k > sw * 0.5 ? r.int(0, 1) : r.int(-1, 1))); p.px(sx + 1 + k, ny, C.red2); py = Math.max(sy + 2, ny); }
  } else if (kind === 'funnel') {
    for (let k = 0; k < 5; k++) { const ww = Math.round((sw - 4) * (1 - k * 0.16) * (k === 3 ? 0.55 : 1)); p.rect(sx + 2, sy + 2 + k * 3, ww, 2, k === 3 ? C.red2 : C.teal3); }
  } else if (kind === 'code') {
    for (let k = 0; k < sh - 2; k += 2) p.hline(sx + 2 + r.int(0, 3), sy + 1 + k, r.int(4, sw - 6), r.pick([C.teal3, C.amber2, C.cyan2, C.grey2]));
  } else {
    for (let k = 0; k < (sw - 2) / 3; k++) { const bh = r.int(2, sh - 3); p.rect(sx + 1 + k * 3, sy + sh - 1 - bh, 2, bh, C.teal3); }
  }
  return s;
}

// ------------------------------------------------------------ backgrounds
function genOpen(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  p.gradV(0, 0, 384, 18, [C.ink, C.night]);
  wall(p, 18, 120, C.navy, C.night);
  // panoramic windows over the bay
  for (let k = 0; k < 3; k++) { windowCity(p, 14 + k * 96, 26, 86, 62, 40 + k); windowFrame(p, 14 + k * 96, 26, 86, 62, C.ink, C.navy2, false); }
  // whiteboard with funnel sketch
  whiteboard(p, 302, 34, 64, 44, 'funnel');
  // partitions and far desks with CRTs
  for (let k = 0; k < 5; k++) {
    const x = 10 + k * 62;
    p.rect(x, 96, 54, 24, C.navy2); p.hline(x, 96, 54, C.blue);
    p.rect(x + 10, 86, 16, 11, C.beige0); p.rect(x + 12, 88, 12, 7, k === 2 ? C.teal2 : C.night);
  }
  plant(p, 288, 104, 1.2, 4);
  tube(p, 40, 8, 60, true); tube(p, 160, 8, 60, false); tube(p, 280, 8, 60, true);
  floor(p, 120, 'carpet', C.navy, C.night);
  p.shade(0, 120, 384, 96, -0.6, 'up');
  // Michael's desk (front)
  desk(p, 30, 150, 300, 14, 52, C.grey0, C.grey1, C.ink, C.night);
  const scr = crtChart(p, 120, 104, 50, 42, 'down', 9);
  coffeeMug(p, 186, 141); coffeeMug(p, 196, 143);
  fileStack(p, 60, 147, 6, 2);
  printedChart(p, 222, 132, 26, 18, 'bars', 2);
  smartphone(p, 258, 140, 9, 12, true);
  postIts(p, 90, 112, 22, 20, 7);
  plant(p, 300, 140, 0.9, 9);
  // desk lamp pool
  p.rect(36, 128, 3, 22, C.grey1); p.rect(32, 124, 12, 5, C.teal2); p.cone(38, 129, 10, 70, 30, 1.6, 'amber');
  p.rect(102, 154, 30, 6, C.grey1); drawTextMask(p, 'КОРОНАДО', 103, 153, C.ink, 'body');
  // exit door on the left wall
  door(p, 344, 82, 30, 70, C.grey0, C.ink, C.grey1, C.teal, 'ВЫХ');
  p.shade(0, 0, 30, 216, -1.0, 'right');
  addTex(scene, 'b_open', p);
  addSheet(scene, 'b_open_crt', [0, 1, 2].map((f) => {
    const q = new PixelCanvas(scr[2], scr[3]);
    q.rect(0, 0, scr[2], scr[3], C.night);
    let py = 3;
    const r = rng(9);
    for (let k = 0; k < scr[2] - 2; k++) { const ny = Math.min(scr[3] - 3, py + (k > scr[2] * 0.5 ? r.int(0, 1) : r.int(-1, 1))); q.px(1 + k, ny, C.red2); py = Math.max(2, ny); }
    drawTextMask(q, '-39%', 2, 2, f === 1 ? C.red : C.red2, 'body');
    if (f === 2) q.hline(0, 10, scr[2], C.teal);
    return q;
  }));
  (scene.registry as any).set('b_open_crt_pos', [scr[0], scr[1]]);
}

function genMeet(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  wall(p, 0, 124, C.navy2, C.navy);
  // projector screen with the slide everyone is afraid of
  p.rect(110, 18, 164, 92, C.grey2); p.rect(112, 20, 160, 86, C.grey3);
  p.rect(112, 20, 160, 10, C.burg2); drawTextMask(p, 'КОНВЕРСИЯ В КАРТУ', 118, 21, C.paper, 'body');
  p.hline(122, 98, 140, C.grey1); p.vline(122, 36, 62, C.grey1);
  let py = 46;
  for (let x = 124; x < 262; x += 2) { const ny = x < 196 ? 46 + ((x / 2) % 3) : Math.min(94, py + 1); p.line(x, py, x + 2, ny, C.red); py = ny; }
  p.rect(214, 40, 44, 14, C.red); drawTextMask(p, '-39%', 222, 42, C.paper, 'head');
  p.light(192, 60, 120, 60, 0.8, 'cyan');
  // glass wall to the left, window right
  glassWall(p, 0, 16, 96, 108);
  windowCity(p, 292, 22, 84, 82, 61); blinds(p, 292, 22, 84, 30, C.grey0, C.grey1, 0.4); windowFrame(p, 292, 22, 84, 82, C.ink, C.navy2);
  plant(p, 76, 110, 1.4, 12);
  floor(p, 124, 'carpet', C.burg0, C.ink);
  // long table and chairs
  for (let k = 0; k < 6; k++) chair(p, 70 + k * 44, 138, C.ink);
  p.poly([[40, 168], [344, 168], [372, 198], [12, 198]], C.amber0);
  p.hline(40, 168, 304, C.amber1);
  p.rect(12, 198, 360, 6, C.ink);
  for (let k = 0; k < 5; k++) printedChart(p, 64 + k * 56, 174, 18, 12, k % 2 ? 'down' : 'pie', k + 4);
  coffeeMug(p, 112, 182); coffeeMug(p, 268, 178);
  // projector beam
  p.cone(192, 216, 4, 160, 100, 0.5, 'cyan');
  p.shade(0, 0, 384, 18, -0.8, 'down');
  addTex(scene, 'b_meet', p);
}

function genAnalytics(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  wall(p, 0, 128, C.night, C.ink, 96, [C.navy, C.navy2]);
  // wall of printed charts
  for (let k = 0; k < 9; k++) printedChart(p, 12 + (k % 5) * 30, 18 + Math.floor(k / 5) * 26, 24, 20, (['down', 'bars', 'pie'] as const)[k % 3], 20 + k);
  corkBoard(p, 172, 16, 70, 46, 13);
  // CRT wall
  const kinds = ['funnel', 'down', 'bars', 'down', 'funnel'] as const;
  for (let k = 0; k < 5; k++) crtChart(p, 18 + k * 58, 66, 44, 34, kinds[k], 30 + k);
  serverRack(p, 340, 40, 88, 7);
  serverRack(p, 314, 50, 78, 8);
  tube(p, 120, 4, 60, true);
  floor(p, 128, 'lino', C.navy, C.night);
  desk(p, 10, 150, 330, 14, 52, C.navy2, C.blue, C.ink, C.night);
  fileStack(p, 40, 147, 9, 5); fileStack(p, 64, 147, 6, 6);
  crtChart(p, 150, 106, 54, 42, 'funnel', 3);
  printedChart(p, 230, 128, 30, 22, 'bars', 7);
  coffeeMug(p, 120, 142);
  // binder shelf
  for (let k = 0; k < 8; k++) p.rect(268 + k * 6, 132, 5, 16, [C.burg2, C.navy2, C.teal2, C.amber1][k % 4]);
  p.light(176, 126, 70, 40, 1.2, 'teal');
  p.shade(0, 0, 384, 30, -0.8, 'down');
  addTex(scene, 'b_analytics', p);
}

function genLab(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  wall(p, 0, 132, C.teal0, C.night);
  // one-way mirror
  p.rect(20, 22, 150, 84, C.ink); p.frame(18, 20, 154, 88, C.grey1);
  for (let k = 0; k < 4; k++) p.line(30 + k * 34, 100, 54 + k * 34, 28, C.night);
  p.light(95, 60, 60, 30, 0.4, 'teal');
  drawTextMask(p, 'НАБЛЮДЕНИЕ', 66, 96, C.grey1, 'body');
  // affinity wall of post-its
  p.rect(190, 18, 120, 70, C.beige1); postIts(p, 194, 22, 112, 62, 31);
  drawTextMask(p, 'ИНСАЙТЫ', 230, 80, C.ink, 'body');
  whiteboard(p, 322, 30, 52, 50, 'map');
  tube(p, 140, 4, 80, true);
  floor(p, 132, 'carpet', C.teal0, C.ink);
  // sofa for respondents
  p.rect(220, 128, 120, 28, C.burg); p.rect(214, 140, 132, 22, C.burg2); p.hline(214, 140, 132, C.red);
  p.rect(214, 162, 6, 6, C.ink); p.rect(340, 162, 6, 6, C.ink);
  // test table with phone on stand + camera
  desk(p, 20, 160, 170, 10, 46, C.beige1, C.beige2, C.beige0, C.ink);
  p.rect(92, 136, 2, 24, C.grey1); p.rect(84, 130, 18, 8, C.grey0); p.rect(88, 132, 6, 4, C.ink); p.px(90, 133, C.red2);
  smartphone(p, 70, 144, 12, 18, true);
  p.cone(91, 138, 4, 30, 22, 0.8, 'cyan');
  plant(p, 352, 140, 1.3, 21);
  coffeeMug(p, 140, 152);
  p.light(270, 120, 90, 50, 0.9, 'amber');
  addTex(scene, 'b_lab', p);
}

function genDev(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  wall(p, 0, 126, C.night, C.ink);
  serverRack(p, 12, 26, 100, 41); serverRack(p, 36, 30, 96, 42);
  whiteboard(p, 70, 24, 60, 40, 'prod');
  // posters
  p.rect(146, 22, 30, 40, C.navy2); p.rect(148, 24, 26, 26, C.teal); p.ellipse(161, 37, 8, 8, C.amber2); drawTextMask(p, 'v2.0', 151, 52, C.amber3, 'body');
  windowCity(p, 196, 20, 70, 60, 77); windowFrame(p, 196, 20, 70, 60, C.ink, C.navy2);
  tube(p, 280, 6, 60, true);
  floor(p, 126, 'lino', C.night, C.ink);
  desk(p, 60, 150, 320, 14, 52, C.grey0, C.grey1, C.ink, C.night);
  crtChart(p, 92, 104, 46, 40, 'code', 11);
  crtChart(p, 150, 100, 52, 44, 'code', 12);
  crtChart(p, 214, 108, 40, 36, 'bars', 13);
  cans(p, 266, 142, 6);
  // pizza box + rubber duck
  p.rect(300, 140, 34, 8, C.beige2); p.hline(300, 140, 34, C.beige3); drawTextMask(p, 'ПИЦЦА', 304, 140, C.burg, 'body');
  p.ellipse(278, 150, 4, 3, C.amber3); p.ellipse(281, 146, 2.5, 2.5, C.amber3); p.px(283, 146, C.red);
  smartphone(p, 70, 140, 8, 12, true); smartphone(p, 80, 141, 8, 12, false);
  p.light(160, 120, 110, 50, 1.2, 'cyan');
  p.shade(330, 0, 54, 216, -1, 'left');
  addTex(scene, 'b_dev', p);
}

function genBranch(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  wall(p, 0, 140, C.beige0, C.amber0, 100, [C.burg, C.burg2]);
  // big banner
  p.rect(110, 14, 164, 34, C.burg2); p.frame(110, 14, 164, 34, C.amber1);
  drawTextMask(p, 'КАРТА ЗА 5 МИНУТ', 124, 18, C.paper, 'body');
  drawTextMask(p, 'В ПРИЛОЖЕНИИ!', 132, 28, C.amber3, 'body');
  smartphone(p, 250, 20, 12, 22, true);
  // queue display
  p.rect(26, 22, 56, 26, C.ink); p.frame(26, 22, 56, 26, C.grey1);
  drawTextMask(p, 'Б-047', 34, 26, C.red2, 'head'); drawTextMask(p, 'ОКНО 3', 36, 37, C.amber3, 'body');
  counterDesk(p, 20, 100, 230);
  atm(p, 290, 74); atm(p, 330, 74);
  tube(p, 60, 4, 60, true); tube(p, 240, 4, 60, true);
  floor(p, 140, 'tiles', C.beige1, C.beige0);
  for (let k = 0; k < 4; k++) chair(p, 40 + k * 24, 170, C.navy2);
  plant(p, 268, 160, 1.4, 33);
  reflect(p, 140, 170, -1.0, 5);
  p.light(192, 60, 160, 60, 0.7, 'amber');
  addTex(scene, 'b_branch', p);
}

function genFlat(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  wall(p, 0, 138, C.burg, C.burg0);
  // wallpaper pattern
  for (let y = 4; y < 138; y += 10) for (let x = (y / 10) % 2 ? 4 : 10; x < 384; x += 12) { p.px(x, y, C.burg2); p.px(x + 1, y + 1, C.burg2); }
  windowCity(p, 40, 24, 84, 72, 91); windowFrame(p, 40, 24, 84, 72, C.beige1, C.beige2);
  for (let k = 0; k < 3; k++) plant(p, 46 + k * 26, 92, 0.9, 50 + k);
  // old TV
  p.rect(250, 70, 60, 46, C.amber0); p.rect(254, 74, 44, 36, C.ink); p.rect(256, 76, 40, 32, C.teal0);
  p.light(276, 92, 30, 24, 1.2, 'teal');
  p.rect(260, 116, 40, 22, C.amber1);
  // calendar with a cat
  p.rect(160, 26, 30, 40, C.paper); p.ellipse(175, 38, 8, 6, C.grey2); p.px(171, 36, C.ink); p.px(178, 36, C.ink);
  p.poly([[168, 33], [170, 28], [172, 33]], C.grey2); p.poly([[178, 33], [180, 28], [182, 33]], C.grey2);
  for (let k = 0; k < 12; k++) p.rect(163 + (k % 4) * 6, 50 + Math.floor(k / 4) * 5, 4, 3, k === 6 ? C.red : C.grey2);
  floor(p, 138, 'planks', C.amber0, C.ink);
  // kitchen table with tablecloth, kettle, phone and reading glasses
  p.poly([[110, 150], [300, 150], [320, 172], [90, 172]], C.beige3);
  for (let x = 96; x < 316; x += 8) p.vline(x, 172, 10, C.red);
  p.rect(90, 172, 230, 10, C.beige2);
  p.rect(130, 132, 18, 18, C.grey2); p.rect(132, 128, 14, 4, C.grey3); p.line(148, 136, 154, 132, C.grey2);
  smartphone(p, 200, 152, 9, 13, true);
  p.ellipse(232, 158, 6, 2, C.amber2); p.ellipse(244, 158, 6, 2, C.amber2); p.hline(238, 158, 2, C.amber2);
  p.rect(268, 146, 20, 6, C.paper); drawTextMask(p, 'SMS', 270, 145, C.ink, 'body');
  p.light(200, 110, 140, 60, 1.0, 'amber');
  addTex(scene, 'b_flat', p);
}

function genCorridor(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  p.rect(0, 0, 384, 216, C.ink);
  // perspective corridor
  const vx = 200, vy = 92;
  p.poly([[0, 0], [384, 0], [vx + 30, vy - 30], [vx - 30, vy - 30]], C.night);
  p.poly([[0, 216], [384, 216], [vx + 30, vy + 24], [vx - 30, vy + 24]], C.navy);
  p.poly([[0, 0], [vx - 30, vy - 30], [vx - 30, vy + 24], [0, 216]], C.navy2);
  p.poly([[384, 0], [vx + 30, vy - 30], [vx + 30, vy + 24], [384, 216]], C.navy);
  p.rect(vx - 30, vy - 30, 60, 54, C.night);
  // far window with city
  windowCity(p, vx - 16, vy - 20, 32, 30, 55);
  for (let k = 1; k < 6; k++) { const t = k / 6; p.hline(Math.round(vx - 30 * (1 - t) - 0), Math.round(vy + 24 + (216 - vy - 24) * t), 1, C.night); }
  // ceiling lights receding
  for (let k = 0; k < 4; k++) {
    const t = k / 4, y = Math.round(6 + (vy - 36) * t), w = Math.round(60 * (1 - t * 0.8));
    p.rect(vx - w / 2, y, w, 2, k === 1 ? C.grey : C.mint);
    if (k !== 1) p.light(vx, y + 8, w * 1.2, 20 * (1 - t * 0.6), 1.1, 'teal');
  }
  // doors on the left, elevator right
  door(p, 40, 60, 34, 116, C.grey0, C.ink, C.grey1, C.teal, 'АНАЛИТ.');
  // server room door: narrow steel door with a sign and a keypad
  p.rect(118, 66, 24, 84, C.grey1); p.frame(118, 66, 24, 84, C.ink);
  p.rect(121, 70, 18, 8, C.burg2); drawTextMask(p, 'IT', 126, 70, C.paper, 'body');
  p.rect(136, 104, 3, 5, C.ink); p.rect(137, 105, 1, 1, C.red2);
  p.rect(121, 110, 4, 2, C.grey3);
  // printer on a cabinet by the analytics door (its tray holds a clue)
  p.rect(82, 128, 30, 22, C.grey1); p.frame(82, 128, 30, 22, C.ink); p.rect(85, 136, 24, 1, C.ink);
  p.rect(84, 117, 26, 11, C.grey2); p.frame(84, 117, 26, 11, C.ink); p.rect(87, 119, 20, 2, C.ink);
  p.rect(104, 123, 3, 2, C.mint);
  vending(p, 262, 96);
  p.rect(320, 46, 50, 128, C.grey1); p.vline(345, 48, 124, C.ink); p.frame(320, 46, 50, 128, C.ink);
  p.rect(372, 96, 4, 8, C.amber2);
  p.rect(186, 46, 28, 9, C.teal); drawTextMask(p, 'ВЫХОД', 188, 47, C.mint, 'body');
  reflect(p, 150, 216, -0.8, 9);
  addTex(scene, 'b_corridor', p);
  const sheet = new PixelCanvas(14, 9);
  sheet.rect(0, 0, 14, 9, C.white); sheet.frame(0, 0, 14, 9, C.grey3);
  for (let y = 2; y < 8; y += 2) sheet.rect(2, y, y === 6 ? 6 : 10, 1, C.grey1);
  addTex(scene, 'prop_printout', sheet);
}

// ---------------------------------------------------- menus & miniatures
function genMenus(scene: Phaser.Scene) {
  // story select backdrop: rainy dark street with two lit windows
  const bg = new PixelCanvas(384, 216);
  nightSky(bg, 216, 88);
  skyline(bg, 170, 'far', 5, 30, 90);
  skyline(bg, 200, 'mid', 6, 30, 110);
  bg.rect(0, 200, 384, 16, C.ink);
  bg.shade(0, 0, 384, 216, -1.2);
  addTex(scene, 'select_bg', bg);

  // miniature 1: phone booth at 03:17
  const m1 = new PixelCanvas(138, 80);
  nightSky(m1, 80, 17);
  skyline(m1, 60, 'far', 18, 10, 30);
  m1.rect(0, 60, 138, 20, C.ink);
  reflect(m1, 60, 80, -1.2, 4);
  m1.rect(52, 18, 30, 46, C.teal0); m1.frame(52, 18, 30, 46, C.teal2); m1.rect(54, 22, 26, 38, C.teal);
  m1.rect(54, 20, 26, 4, C.ink); m1.rect(57, 21, 20, 2, C.neon2);
  m1.rect(64, 32, 8, 12, C.ink); m1.rect(66, 34, 4, 2, C.grey2);
  m1.light(67, 40, 30, 26, 1.6, 'teal');
  m1.rect(100, 8, 30, 12, C.ink); drawTextMask(m1, '03:17', 103, 9, C.red2, 'body');
  rainy(m1, 3);
  addTex(scene, 'mini_call', m1);

  // miniature 2: bank tower, one lit floor, falling chart on its facade
  const m2 = new PixelCanvas(138, 80);
  nightSky(m2, 80, 23);
  skyline(m2, 70, 'far', 24, 10, 30);
  m2.rect(44, 6, 50, 74, C.navy); m2.vline(44, 6, 74, C.navy2);
  for (let y = 10; y < 76; y += 5) for (let x = 47; x < 92; x += 5) m2.rect(x, y, 3, 2, y === 35 ? C.amber3 : C.night);
  m2.rect(46, 34, 46, 4, C.amber2);
  m2.light(69, 36, 40, 10, 1.4, 'amber');
  m2.rect(52, 0, 34, 7, C.burg2); drawTextMask(m2, 'БАНК', 58, 0, C.paper, 'body');
  // red line chart going down over the sky
  let py = 14;
  for (let x = 98; x < 134; x += 2) { const ny = x < 112 ? 14 : py + 3; m2.line(x, py, x + 2, ny, C.red2); py = ny; }
  m2.rect(0, 70, 138, 10, C.ink);
  rainy(m2, 5);
  addTex(scene, 'mini_conv', m2);

  // story 2 title: the Meridian Trust tower in the rain
  const t = new PixelCanvas(384, 216);
  nightSky(t, 216, 101);
  skyline(t, 160, 'far', 102, 30, 80);
  skyline(t, 190, 'mid', 103, 40, 90);
  t.rect(150, 40, 84, 160, C.navy); t.vline(150, 40, 160, C.navy2); t.vline(233, 40, 160, C.night);
  for (let y = 46; y < 196; y += 7) for (let x = 154; x < 230; x += 6) t.rect(x, y, 4, 3, C.night);
  t.rect(160, 52, 64, 12, C.burg2); drawTextMask(t, 'КЭПИТАЛОС', 166, 54, C.paper, 'body');
  t.light(192, 36, 60, 14, 1.0, 'burg');
  t.rect(0, 196, 384, 20, C.ink);
  reflect(t, 196, 216, -1.0, 7);
  addTex(scene, 'conv_title', t);
  addSheet(scene, 'conv_title_win', [0, 1].map((f) => {
    const q = new PixelCanvas(384, 216);
    q.rect(154, 109, 76, 4, f ? C.amber1 : C.amber3);
    q.rect(190, 109, 4, 3, C.ink); // a silhouette at the window
    return q;
  }));
  const box = new PixelCanvas(148, 72);
  box.rect(0, 0, 148, 72, C.ink); box.frame(0, 0, 148, 72, C.burg2); box.hline(0, 0, 148, C.amber1);
  addTex(scene, 'conv_menu_box', box);
}

function rainy(p: PixelCanvas, seed: number) {
  const r = rng(seed);
  for (let k = 0; k < (p.w * p.h) / 50; k++) { const x = r.int(0, p.w - 1), y = r.int(0, p.h - 4); p.relightPx(x, y, 1.2); p.relightPx(x, y + 1, 0.8); }
}

// ----------------------------------------------------- mechanic assets
function genMechanics(scene: Phaser.Scene) {
  // big phone used by the usability test playback
  const ph = new PixelCanvas(84, 150);
  ph.rect(0, 0, 84, 150, C.ink); ph.frame(0, 0, 84, 150, C.grey1); ph.frame(1, 1, 82, 148, C.grey0);
  ph.rect(34, 5, 16, 2, C.grey0); ph.ellipse(42, 142, 4, 4, C.grey0);
  addTex(scene, 'ut_phone', ph);
  // icons (24x24)
  const icon = (key: string, f: (p: PixelCanvas) => void) => { const p = new PixelCanvas(24, 24); f(p); addTex(scene, 'icon_' + key, p); };
  icon('chart', (p) => { p.rect(3, 3, 18, 18, C.paper); p.frame(3, 3, 18, 18, C.beige1); for (let k = 0; k < 4; k++) p.rect(5 + k * 4, 18 - (12 - k * 3), 3, 12 - k * 3, k === 2 ? C.red : C.navy2); });
  icon('funnel', (p) => { for (let k = 0; k < 5; k++) p.rect(3 + k * 2, 4 + k * 3, 18 - k * 4, 2, k === 3 ? C.red2 : C.teal3); p.rect(10, 19, 4, 3, C.teal2); });
  icon('phone', (p) => smartphone(p, 7, 2, 10, 20, true));
  icon('note', (p) => { p.rect(4, 3, 16, 18, C.amber3); p.hline(4, 3, 16, C.amber4); for (let k = 0; k < 4; k++) p.hline(6, 7 + k * 3, 11 - (k % 2) * 3, C.amber); });
  icon('spec', (p) => { p.rect(4, 2, 16, 20, C.paper); p.rect(4, 2, 16, 4, C.navy2); for (let k = 0; k < 5; k++) p.hline(6, 8 + k * 3, 12 - (k % 3) * 2, C.grey); p.line(14, 14, 19, 19, C.red); p.line(19, 14, 14, 19, C.red); });
  icon('mail', (p) => { p.rect(2, 6, 20, 13, C.paper); p.line(2, 6, 12, 13, C.grey); p.line(22, 6, 12, 13, C.grey); p.rect(16, 3, 6, 6, C.red2); });
  icon('bug', (p) => { p.ellipse(12, 13, 6, 7, C.burg2); p.ellipse(12, 6, 3, 3, C.ink); for (const y of [10, 14, 18]) { p.hline(3, y, 4, C.ink); p.hline(17, y, 4, C.ink); } p.vline(12, 7, 13, C.ink); });
  icon('ad', (p) => { p.rect(2, 4, 20, 16, C.cyan); p.rect(4, 6, 16, 6, C.amber3); drawTextMask(p, '%', 9, 13, C.ink, 'body'); });
}

// ------------------------------------------------------------ busts
// Story 2 locations use busts for NPCs placed in scenes; portraits come from CAST.

export function genConvArt(scene: Phaser.Scene) {
  genOpen(scene); genMeet(scene); genAnalytics(scene); genLab(scene); genDev(scene);
  genBranch(scene); genFlat(scene); genCorridor(scene); genMenus(scene); genMechanics(scene);
  void building;
}
