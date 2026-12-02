import Phaser from 'phaser';
import { PixelCanvas, rng } from './PixelCanvas';
import { C } from './palette';
import { addSheet, addTex, nightSky, skyline, reflect } from './kit';
import {
  wall, floor, windowCity, blinds, windowFrame, desk, bankerLamp, rotaryPhone, crt, coffeeMug, ashtray, photoFrame,
  answeringMachine, fileStack, corkBoard, door, tube, cassetteDeck, radioSet,
} from './props';
import { drawTextMask } from './fonts';

// ---------------------------------------------------------------------------
// Shared animated bits
// ---------------------------------------------------------------------------
function genShared(scene: Phaser.Scene) {
  // red LED blink
  addSheet(scene, 'led_red', [0, 1].map((f) => { const p = new PixelCanvas(2, 2); p.rect(0, 0, 2, 2, f ? C.red2 : C.burg); if (f) p.px(0, 0, C.salmon); return p; }));
  addSheet(scene, 'led_green', [0, 1].map((f) => { const p = new PixelCanvas(2, 2); p.rect(0, 0, 2, 2, f ? C.teal4 : C.teal); return p; }));
  // smoke puff (3 sizes)
  addSheet(scene, 'smoke', [2, 3, 4].map((r) => { const p = new PixelCanvas(9, 9); p.ellipse(4.5, 4.5, r, r * 0.8, C.grey1); p.px(4, 3, C.grey); return p; }));
  // dust mote / glint
  addSheet(scene, 'glint', [0, 1, 2, 3].map((f) => {
    const p = new PixelCanvas(7, 7);
    if (f === 1 || f === 3) p.px(3, 3, C.amber3);
    if (f === 2) { p.px(3, 3, C.amber4); p.px(2, 3, C.amber2); p.px(4, 3, C.amber2); p.px(3, 2, C.amber2); p.px(3, 4, C.amber2); p.px(1, 3, C.amber1); p.px(5, 3, C.amber1); }
    return p;
  }));
  // light flicker overlay (full screen dark veil used to dim)
  const veil = new PixelCanvas(4, 4); veil.rect(0, 0, 4, 4, C.ink); addTex(scene, 'veil', veil);
}

// CRT screen noise frames sized for a given rect
function crtNoise(scene: Phaser.Scene, key: string, w: number, h: number, text?: string[]) {
  addSheet(scene, key, [0, 1, 2, 3].map((f) => {
    const p = new PixelCanvas(w, h);
    p.rect(0, 0, w, h, C.teal0);
    const r = rng(100 + f);
    for (let y = 0; y < h; y += 2) p.hline(0, y, w, C.teal0);
    for (let y = 1; y < h; y += 2) p.hline(0, y, w, C.teal);
    p.hline(0, (f * 5) % h, w, C.teal2);
    for (let k = 0; k < 3; k++) p.px(r.int(0, w - 1), r.int(0, h - 1), C.teal3);
    // text goes on top of the scanlines so it stays readable
    if (text) text.forEach((t, i) => { p.rect(1, 1 + i * 8, Math.min(w - 2, t.length * 5 + 2), 8, C.teal0); drawTextMask(p, t, 2, 2 + i * 8, C.teal4, 'body'); });
    if (f % 2 === 0 && text) p.rect(2 + (text[text.length - 1]?.length ?? 0) * 5, 2 + (text.length - 1) * 8, 3, 6, C.teal4);
    return p;
  }));
}

// ---------------------------------------------------------------------------
// OFFICE — Major Crimes bullpen, night
// ---------------------------------------------------------------------------
function genOffice(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  p.gradV(0, 0, 384, 22, [C.ink, C.night]);
  wall(p, 22, 132, C.navy, C.night, 102, [C.navy2, C.navy]);
  // window with city
  windowCity(p, 24, 30, 112, 66, 21);
  blinds(p, 24, 30, 112, 22, C.grey0, C.grey1, 0.35);
  windowFrame(p, 24, 30, 112, 66, C.ink, C.navy2);
  // background bullpen partitions + far desks
  for (const [x, w] of [[150, 46], [198, 40]] as const) {
    p.rect(x, 98, w, 34, C.navy2); p.hline(x, 98, w, C.blue); p.speckle(x, 99, w, 33, [C.navy], 0.15, x);
  }
  p.rect(158, 90, 16, 10, C.beige0); p.rect(160, 92, 12, 6, C.teal0); // far monitor
  p.rect(206, 92, 10, 6, C.grey0); // far phone
  p.rect(224, 84, 8, 14, C.navy); p.ellipse(228, 82, 4, 4, C.navy); // coat rack hat
  // filing cabinet
  p.rect(146, 64, 22, 34, C.grey1); p.hline(146, 64, 22, C.grey2);
  for (let k = 0; k < 3; k++) { p.frame(148, 67 + k * 10, 18, 9, C.grey0); p.rect(155, 70 + k * 10, 4, 1, C.grey2); }
  // cork board
  corkBoard(p, 244, 34, 90, 50, 5);
  drawTextMask(p, 'ВИСЯКИ', 278, 87, C.beige1, 'body');
  // clock
  p.ellipse(196, 46, 8, 8, C.beige1); p.ellipse(196, 46, 7, 7, C.paper);
  p.line(196, 46, 196, 41, C.ink); p.line(196, 46, 199, 47, C.ink);
  // captain door
  door(p, 346, 40, 32, 112, C.amber0, C.ink, C.amber1, C.teal2, 'КАП.');
  p.light(362, 62, 20, 18, 1.2, 'amber');
  // ceiling tubes
  tube(p, 56, 12, 54, true);
  tube(p, 232, 12, 54, true);
  // floor
  floor(p, 132, 'lino', C.navy, C.night);
  p.shade(0, 132, 384, 84, -0.8, 'up');
  // Reed's desk
  desk(p, 22, 150, 316, 14, 52, C.amber0, C.amber1, C.beige0, C.ink);
  fileStack(p, 130, 148, 5, 3);
  fileStack(p, 312, 148, 7, 9);
  const scr = crt(p, 78, 104, 44, 38);
  coffeeMug(p, 240, 143);
  ashtray(p, 256, 150);
  photoFrame(p, 286, 136);
  answeringMachine(p, 204, 145);
  // phone drawn as sprite (rings), keep base shadow
  p.ellipse(183, 158, 16, 3, C.ink);
  bankerLamp(p, 36, 124, 40);
  // desk nameplate
  p.rect(100, 154, 24, 6, C.amber1); p.hline(100, 154, 24, C.amber2);
  drawTextMask(p, 'РИД', 104, 153, C.ink, 'body');
  // vignette shadows
  p.shade(0, 0, 40, 216, -1.2, 'right');
  p.shade(344, 0, 40, 216, -0.6, 'left');
  addTex(scene, 'bg_office', p);

  // phone sprite: idle + ringing jiggle frames
  addSheet(scene, 'office_phone', [0, 1, 2].map((f) => {
    const q = new PixelCanvas(36, 20);
    rotaryPhone(q, 4, 2 + (f === 1 ? -1 : 0));
    if (f === 2) { q.clear(); rotaryPhone(q, 5, 2); }
    return q;
  }));
  crtNoise(scene, 'office_crt', scr[2], scr[3], ['ОТЧЁТ', 'КРАЖА', '>']);
}

// ---------------------------------------------------------------------------
// CHIEF — Captain Brice's office
// ---------------------------------------------------------------------------
function genChief(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  p.gradV(0, 0, 384, 20, [C.ink, C.amber0]);
  wall(p, 20, 140, C.burg, C.burg0, 110, [C.amber0, C.ink]);
  // wallpaper stripes
  for (let x = 0; x < 384; x += 8) p.vline(x, 22, 88, C.burg0);
  // window with blinds (right)
  windowCity(p, 262, 34, 96, 70, 44);
  blinds(p, 262, 34, 96, 70, C.beige0, C.beige1, 0.55);
  windowFrame(p, 262, 34, 96, 70, C.ink, C.amber0, false);
  // framed diplomas & fishing photo
  for (const [x, y] of [[30, 40], [60, 44]] as const) { p.rect(x, y, 22, 16, C.amber1); p.rect(x + 2, y + 2, 18, 12, C.paper); p.hline(x + 4, y + 6, 14, C.grey); p.hline(x + 4, y + 9, 10, C.grey); }
  // fishing photo (behind coffee maker)
  p.rect(206, 54, 26, 20, C.ink); p.rect(208, 56, 22, 16, C.teal2);
  p.rect(208, 66, 22, 6, C.teal); p.ellipse(214, 62, 2, 2, C.skin); p.ellipse(222, 61, 2, 2, C.skin);
  p.rect(212, 64, 4, 5, C.navy2); p.rect(220, 63, 4, 6, C.burg2); p.rect(216, 65, 5, 2, C.grey3);
  // filing cabinet + coffee maker
  p.rect(196, 80, 46, 50, C.grey0); p.hline(196, 80, 46, C.grey1);
  for (let k = 0; k < 3; k++) p.frame(198, 84 + k * 15, 42, 13, C.ink);
  p.rect(206, 70, 14, 10, C.ink); p.rect(208, 72, 10, 6, C.burg0); p.px(217, 73, C.red2);
  // flag stand
  p.vline(160, 40, 92, C.amber2); p.rect(161, 42, 18, 26, C.navy2); p.rect(161, 42, 8, 12, C.blue);
  for (let y = 56; y < 68; y += 3) p.hline(161, y, 18, C.burg2);
  // floor carpet
  floor(p, 140, 'carpet', C.burg0, C.ink);
  p.shade(0, 140, 384, 76, -0.6, 'up');
  // big desk
  desk(p, 50, 150, 220, 16, 50, C.burg0, C.burg, C.amber0, C.ink);
  fileStack(p, 70, 148, 4, 11);
  bankerLamp(p, 226, 124, 40);
  // whisky bottle & glass
  p.rect(180, 136, 6, 14, C.amber); p.rect(181, 132, 4, 4, C.amber1); p.rect(182, 130, 2, 2, C.ink); p.rect(181, 140, 4, 4, C.beige3);
  p.rect(190, 144, 5, 6, C.grey2); p.rect(191, 147, 3, 2, C.amber2);
  // nameplate
  p.rect(110, 152, 40, 7, C.amber1); drawTextMask(p, 'КАП. БРАЙС', 112, 152, C.ink, 'body');
  // door (left, exit)
  door(p, 6, 44, 28, 104, C.amber0, C.ink, C.amber1, C.teal2);
  p.light(236, 120, 150, 80, 1.0, null, 1.3);
  addTex(scene, 'bg_chief', p);
}

// ---------------------------------------------------------------------------
// HALL — La Paloma, 6th floor corridor (one-point perspective)
// ---------------------------------------------------------------------------
function genHall(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  const vx = 200, vy = 96; // vanishing point
  // ceiling, walls, floor as perspective quads
  p.poly([[0, 0], [384, 0], [vx + 30, vy - 30], [vx - 30, vy - 30]], C.night);
  p.poly([[0, 0], [vx - 30, vy - 30], [vx - 30, vy + 30], [0, 216]], C.teal0);
  p.poly([[384, 0], [384, 216], [vx + 30, vy + 30], [vx + 30, vy - 30]], C.teal0);
  p.poly([[0, 216], [vx - 30, vy + 30], [vx + 30, vy + 30], [384, 216]], C.burg0);
  // end window with neon
  p.rect(vx - 30, vy - 30, 60, 60, C.teal);
  p.rect(vx - 14, vy - 22, 28, 34, C.night);
  nightSkyRect(p, vx - 13, vy - 21, 26, 32);
  p.frame(vx - 14, vy - 22, 28, 34, C.ink); p.vline(vx, vy - 22, 34, C.ink);
  drawTextMask(p, 'ТЕЛЬ', vx - 10, vy - 2, C.neon2, 'body');
  p.light(vx, vy, 40, 30, 1.6, 'neon');
  // wallpaper damask on walls (perspective-ish vertical stripes)
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const xL = Math.round(t * (vx - 30)), xR = Math.round(384 - t * (384 - vx - 30));
    const topL = Math.round(t * (vy - 30)), botL = Math.round(216 - t * (216 - vy - 30));
    p.line(xL, topL + 4, xL, botL - 4, C.teal);
    p.line(xR, topL + 4, xR, botL - 4, C.teal);
  }
  // wainscot lines
  p.line(0, 150, vx - 30, vy + 14, C.teal2); p.line(384, 150, vx + 30, vy + 14, C.teal2);
  p.poly([[0, 150], [vx - 30, vy + 14], [vx - 30, vy + 30], [0, 216]], C.teal);
  p.poly([[384, 150], [vx + 30, vy + 14], [vx + 30, vy + 30], [384, 216]], C.teal);
  // runner carpet
  p.poly([[110, 216], [vx - 12, vy + 30], [vx + 12, vy + 30], [290, 216]], C.burg);
  p.poly([[124, 216], [vx - 9, vy + 30], [vx + 9, vy + 30], [276, 216]], C.burg2);
  for (let y = vy + 34; y < 216; y += Math.max(3, Math.round((y - vy) / 5))) {
    const t = (y - vy - 30) / (216 - vy - 30);
    p.hline(Math.round(vx - 9 - t * (vx - 9 - 124)), y, Math.round((18 + t * (276 - 124 - 18))), C.burg);
  }
  // door 6B (left, near) with police tape
  doorPersp(p, 40, 62, 50, 128, 'left', C.amber0, C.ink, '6Б');
  for (let k = 0; k < 2; k++) {
    p.line(34, 92 + k * 26, 96, 74 + k * 30, C.amber3);
    p.line(34, 93 + k * 26, 96, 75 + k * 30, C.amber2);
  }
  // door 6A (right, mid) with light under it
  doorPersp(p, 290, 74, 40, 104, 'right', C.amber0, C.ink, '6А');
  p.hline(292, 178, 36, C.amber3); p.light(310, 182, 30, 6, 1.6, 'amber');
  // newspaper on floor at 6A
  p.poly([[262, 190], [292, 186], [298, 196], [266, 200]], C.beige3);
  p.line(266, 192, 290, 189, C.grey); p.line(268, 195, 292, 192, C.grey);
  p.rect(276, 190, 8, 4, C.grey1);
  // elevator (left far)
  p.rect(126, 82, 26, 52, C.grey0); p.vline(139, 84, 50, C.ink); p.frame(124, 80, 30, 56, C.grey1);
  p.rect(130, 74, 18, 5, C.ink); drawTextMask(p, '6', 136, 73, C.red, 'body');
  p.rect(116, 104, 6, 10, C.paper); p.hline(117, 107, 4, C.red);
  // stairwell sign (right far)
  p.rect(236, 70, 16, 8, C.teal); drawTextMask(p, 'ВЫХ', 237, 69, C.mint, 'body');
  // ceiling tube (flickers via overlay)
  p.rect(150, 18, 100, 4, C.grey1); p.rect(154, 22, 92, 2, C.mint);
  p.light(200, 40, 140, 120, 1.0, 'teal', 1.2);
  addTex(scene, 'bg_hall', p);
  // darkness overlay for flicker
  const dark = new PixelCanvas(384, 216);
  for (let y = 0; y < 216; y++) for (let x = 0; x < 384; x++) if ((x + y) % 2 === 0) dark.px(x, y, C.ink);
  addTex(scene, 'hall_dark', dark);
}

function nightSkyRect(p: PixelCanvas, x: number, y: number, w: number, h: number) {
  const q = new PixelCanvas(w, h);
  nightSky(q, h, 3);
  skyline(q, h, 'far', 8, 6, 18);
  p.blit(q, x, y);
}

function doorPersp(p: PixelCanvas, x: number, y: number, w: number, h: number, side: 'left' | 'right', wood: string, dark: string, num: string) {
  const skew = side === 'left' ? 14 : -10;
  const pts: [number, number][] = side === 'left'
    ? [[x, y], [x + w, y + skew], [x + w, y + h - skew * 0.6], [x, y + h]]
    : [[x, y + 8], [x + w, y], [x + w, y + h], [x, y + h - 6]];
  p.poly(pts.map(([a, b]) => [a - 3, b - 3]) as any, dark);
  p.poly(pts, wood);
  p.line(pts[0][0], pts[0][1], pts[3][0], pts[3][1], C.amber1);
  const cx = Math.round((pts[0][0] + pts[1][0]) / 2), cy = Math.round((pts[0][1] + pts[1][1]) / 2) + 14;
  p.rect(cx - 6, cy, 12, 8, C.amber2); drawTextMask(p, num, cx - 5, cy - 1, C.ink, 'body');
  const kx = side === 'left' ? x + w - 8 : x + 5;
  p.rect(kx, y + Math.round(h * 0.55), 3, 3, C.amber3);
  // panels
  p.line(pts[0][0] + 6, pts[0][1] + 30, pts[1][0] - 6, pts[1][1] + 30, dark);
  p.line(pts[0][0] + 6, pts[0][1] + 70, pts[1][0] - 6, pts[1][1] + 62, dark);
}

// ---------------------------------------------------------------------------
// APARTMENT 6B — Vail's flat
// ---------------------------------------------------------------------------
function genApartment(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  p.gradV(0, 0, 384, 18, [C.ink, C.night]);
  wall(p, 18, 140, C.navy2, C.navy, 118, [C.navy, C.night]);
  // stained wallpaper
  for (let x = 4; x < 384; x += 12) for (let y = 26; y < 116; y += 10) p.px(x + ((y / 10) % 2) * 6, y, C.navy2);
  // big window with blinds + neon outside (center-right)
  windowCity(p, 196, 30, 100, 80, 61);
  p.rect(260, 56, 30, 12, C.ink); drawTextMask(p, 'ТЕЛЬ', 262, 57, C.neon, 'body');
  blinds(p, 196, 30, 100, 80, C.night, C.navy2, 0.6);
  windowFrame(p, 196, 30, 100, 80, C.ink, C.navy2, false);
  // neon spill through blinds on floor & wall (stripes)
  for (let k = 0; k < 6; k++) p.light(244 - k * 8, 150 + k * 8, 46, 2.5, 1.4, 'neon', 1);
  // bookshelf (left) with tapes & books
  p.rect(14, 34, 64, 100, C.amber0); p.frame(14, 34, 64, 100, C.ink);
  for (let s = 0; s < 4; s++) {
    const sy = 40 + s * 24;
    p.rect(16, sy + 20, 60, 3, C.amber1);
    const r = rng(s + 7);
    let x = 18;
    while (x < 72) {
      const bw = r.int(2, 5), bh = r.int(12, 19);
      p.rect(x, sy + 20 - bh, bw, bh, r.pick([C.burg2, C.teal, C.beige1, C.navy2, C.grey, C.amber1]));
      p.vline(x, sy + 20 - bh, bh, C.ink);
      x += bw + (r.chance(0.2) ? 2 : 0);
    }
  }
  // coat rack (left of window)
  p.vline(176, 40, 96, C.amber0); p.rect(172, 134, 9, 3, C.amber0);
  p.poly([[166, 46], [186, 46], [190, 100], [162, 100]], C.beige0); // trench coat
  p.vline(176, 50, 48, C.ink); p.hline(166, 46, 20, C.beige1);
  p.rect(168, 38, 16, 5, C.navy); // hat
  // armchair (center-left, facing window)
  p.poly([[96, 120], [100, 96], [150, 94], [154, 120], [160, 150], [90, 150]], C.burg);
  p.poly([[100, 96], [150, 94], [148, 104], [102, 106]], C.burg2);
  p.rect(88, 116, 12, 30, C.burg2); p.rect(150, 116, 12, 30, C.burg2);
  p.rect(104, 112, 42, 10, C.teal); // blanket
  for (let x = 104; x < 146; x += 4) p.vline(x, 112, 10, C.teal2);
  p.rect(92, 150, 4, 6, C.ink); p.rect(154, 150, 4, 6, C.ink);
  // desk under window with phone, deck, radio
  desk(p, 188, 136, 120, 10, 44, C.amber0, C.amber1, C.amber0, C.ink);
  cassetteDeck(p, 200, 124);
  radioSet(p, 270, 120);
  // phone + answering machine
  p.rect(238, 128, 18, 8, C.ink); p.rect(239, 126, 16, 3, C.grey0);
  answeringMachine(p, 238, 136 - 9);
  // kitchen counter (right)
  p.rect(316, 96, 68, 56, C.grey0); p.rect(316, 96, 68, 4, C.grey1); p.hline(316, 96, 68, C.grey2);
  for (let k = 0; k < 2; k++) p.frame(320 + k * 32, 104, 28, 44, C.ink);
  p.rect(330, 40, 46, 30, C.grey0); p.frame(330, 40, 46, 30, C.ink); // cupboard
  p.vline(353, 40, 30, C.ink);
  // calendar on wall
  p.rect(150, 40, 18, 24, C.paper); p.rect(150, 40, 18, 7, C.red);
  for (let y = 50; y < 62; y += 3) for (let x = 152; x < 166; x += 3) p.px(x, y, C.grey);
  p.frame(157, 55, 4, 4, C.red2);
  // floor
  floor(p, 140, 'planks', C.amber1, C.amber0);
  p.rect(60, 160, 140, 40, C.burg0); // rug
  p.frame(62, 162, 136, 36, C.burg);
  // scratches near armchair
  p.line(110, 166, 126, 172, C.burg); p.line(140, 164, 156, 170, C.burg);
  // ceiling lamp off; light only from window & desk lamp glow
  p.light(246, 70, 110, 70, 1.4, 'teal', 1.6);
  p.light(130, 130, 80, 40, 0.9, null, 1.2);
  p.light(286, 116, 30, 16, 1.6, 'amber');
  p.shade(0, 0, 60, 216, -0.8, 'right');
  addTex(scene, 'bg_apartment', p);

  // collectible item sprites (removed when taken)
  const bill = new PixelCanvas(12, 6); bill.poly([[0, 1], [11, 0], [11, 5], [1, 5]], C.paper); bill.hline(2, 2, 7, C.grey); bill.hline(2, 4, 5, C.grey); addTex(scene, 'it_bill', bill);
  const tape = new PixelCanvas(8, 5); tape.rect(0, 0, 8, 5, C.beige2); tape.rect(1, 1, 6, 2, C.amber3); tape.px(2, 3, C.ink); tape.px(5, 3, C.ink); addTex(scene, 'it_tape', tape);
  const photo = new PixelCanvas(7, 9); photo.rect(0, 0, 7, 9, C.paper); photo.rect(1, 1, 5, 5, C.burg2); photo.px(3, 2, C.skin); addTex(scene, 'it_photo', photo);
  const glasses = new PixelCanvas(14, 8);
  for (const gx of [1, 8]) { glasses.rect(gx, 1, 5, 7, C.grey2); glasses.rect(gx + 1, 4, 3, 3, C.amber2); glasses.vline(gx, 1, 7, C.white); }
  glasses.px(9, 1, C.burg2); glasses.px(10, 1, C.burg2);
  addTex(scene, 'it_glasses', glasses);
}

// ---------------------------------------------------------------------------
// STUDIO — KMRD on-air room
// ---------------------------------------------------------------------------
function genStudio(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  p.gradV(0, 0, 384, 20, [C.ink, C.burg0]);
  wall(p, 20, 134, C.burg0, C.ink);
  // acoustic foam tiles
  for (let y = 24; y < 128; y += 10) for (let x = (y / 10) % 2 ? 0 : 5; x < 384; x += 10) {
    p.rect(x, y, 8, 8, C.burg); p.hline(x, y, 8, C.burg2); p.vline(x, y, 8, C.burg2);
  }
  // booth window (to control room) center-left with blue light
  p.rect(40, 34, 130, 58, C.ink);
  p.gradV(42, 36, 126, 54, [C.navy2, C.night]);
  p.rect(60, 64, 40, 20, C.navy); p.rect(110, 60, 30, 24, C.navy); // equipment silhouettes
  for (let i = 0; i < 8; i++) p.px(64 + i * 4, 70, i % 3 ? C.teal3 : C.red2);
  p.frame(40, 34, 130, 58, C.grey0);
  p.line(48, 40, 66, 86, C.navy2); // glass reflection
  // ON AIR sign
  p.rect(196, 30, 52, 14, C.ink); p.frame(196, 30, 52, 14, C.grey0);
  // tape shelves (right)
  p.rect(276, 28, 100, 104, C.amber0); p.frame(276, 28, 100, 104, C.ink);
  for (let s = 0; s < 5; s++) {
    const sy = 32 + s * 20;
    p.rect(278, sy + 16, 96, 2, C.amber1);
    for (let x = 280; x < 372; x += 6) { p.rect(x, sy + 4, 5, 12, s % 2 ? C.beige2 : C.beige1); p.hline(x, sy + 6, 5, C.red); }
    drawTextMask(p, String(1980 + s * 4), 282, sy - 1, C.amber3, 'body');
  }
  // poster
  p.rect(196, 52, 52, 62, C.ink); p.rect(198, 54, 48, 58, C.burg2);
  p.ellipse(222, 74, 10, 11, C.skin); p.rect(214, 85, 16, 18, C.teal);
  drawTextMask(p, 'KMRD', 210, 100, C.amber3, 'body');
  // mixing desk (foreground)
  p.poly([[20, 160], [364, 160], [384, 216], [0, 216]], C.grey0);
  p.rect(20, 150, 344, 12, C.grey1); p.hline(20, 150, 344, C.grey2);
  for (let i = 0; i < 28; i++) {
    const x = 34 + i * 11;
    p.vline(x, 166, 30, C.ink);
    p.rect(x - 1, 172 + ((i * 7) % 18), 3, 4, i % 5 === 0 ? C.red : C.grey3);
    p.ellipse(x, 154, 2, 2, C.grey3); p.px(x, 153, C.white);
  }
  // VU meters (drawn as sprite overlay)
  p.rect(150, 132, 60, 18, C.ink);
  // microphone on arm
  p.line(250, 150, 236, 112, C.grey); p.line(236, 112, 206, 106, C.grey);
  p.rect(196, 100, 14, 16, C.grey1); p.rect(198, 102, 10, 12, C.grey0);
  for (let y = 103; y < 113; y += 2) p.hline(199, y, 8, C.grey2);
  // ashtray + coffee on desk
  ashtray(p, 300, 146); coffeeMug(p, 320, 140);
  p.light(222, 40, 60, 40, 1.4, 'burg');
  p.light(200, 160, 160, 60, 0.8, 'neon');
  addTex(scene, 'bg_studio', p);
  // on-air sign frames off / on
  addSheet(scene, 'onair', [0, 1].map((f) => {
    const q = new PixelCanvas(48, 10);
    q.rect(0, 0, 48, 10, f ? C.red : C.burg0);
    drawTextMask(q, 'В ЭФИРЕ', 6, 1, f ? C.salmon : C.burg, 'body');
    return q;
  }));
  // VU meter frames
  addSheet(scene, 'vu', [0, 1, 2, 3, 4, 5].map((f) => {
    const q = new PixelCanvas(56, 14);
    q.rect(0, 0, 56, 14, C.amber3); q.rect(1, 1, 54, 12, C.beige3);
    const ang = -2.2 + (f / 5) * 1.4;
    q.line(28, 13, 28 + Math.cos(ang) * 11, 13 + Math.sin(ang) * 11, C.ink);
    for (let k = 0; k < 7; k++) { const a = -2.3 + k * 0.25; q.px(Math.round(28 + Math.cos(a) * 12), Math.round(13 + Math.sin(a) * 12), k > 4 ? C.red : C.ink); }
    return q;
  }));
}

// ---------------------------------------------------------------------------
// STREET — Hill Street outside KMRD, rain, phone booth
// ---------------------------------------------------------------------------
function genStreet(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  nightSky(p, 120, 12);
  skyline(p, 120, 'far', 17, 20, 70);
  // KMRD building (left)
  p.rect(0, 30, 150, 140, C.night);
  for (let y = 40; y < 140; y += 14) for (let x = 10; x < 140; x += 18) p.rect(x, y, 10, 8, (x + y) % 3 ? C.navy : C.amber1);
  p.rect(20, 120, 50, 50, C.ink); p.rect(24, 124, 42, 46, C.burg0); // entrance
  p.light(45, 150, 40, 30, 1.4, 'burg');
  // KMRD vertical neon sign
  p.rect(150, 34, 16, 70, C.ink); p.frame(150, 34, 16, 70, C.burg);
  // street & sidewalk
  p.gradV(0, 168, 384, 48, [C.night, C.ink]);
  p.rect(0, 164, 384, 4, C.navy2); p.hline(0, 164, 384, C.blue);
  p.gradV(0, 150, 384, 14, [C.navy, C.night]);
  for (let x = 0; x < 384; x += 20) p.vline(x, 150, 14, C.ink);
  // other side buildings (right) diner
  p.rect(232, 60, 152, 92, C.ink);
  p.rect(244, 90, 130, 50, C.night); p.gradV(246, 92, 126, 46, [C.teal0, C.teal, C.teal0]);
  for (let x = 246; x < 372; x += 21) p.vline(x, 92, 46, C.ink);
  p.light(310, 118, 70, 30, 1.2, 'teal');
  p.rect(240, 74, 140, 12, C.ink);
  // phone booth (center)
  const bx = 176, by = 88;
  p.rect(bx, by, 36, 78, C.ink);
  p.rect(bx + 2, by + 12, 32, 64, C.teal0);
  p.gradV(bx + 3, by + 13, 30, 62, [C.teal2, C.teal, C.teal0]);
  p.rect(bx, by, 36, 12, C.burg); p.hline(bx, by, 36, C.red);
  drawTextMask(p, 'ТЕЛЕФОН', bx + 4, by + 2, C.beige3, 'body');
  for (let y = by + 13; y < by + 76; y += 16) p.hline(bx + 2, y, 32, C.ink);
  p.vline(bx + 18, by + 12, 64, C.ink);
  p.rect(bx + 22, by + 28, 8, 12, C.grey); p.rect(bx + 23, by + 29, 6, 3, C.grey2);
  p.light(bx + 18, by + 40, 30, 46, 1.4, 'teal');
  // street lamp
  p.rect(120, 60, 3, 108, C.ink); p.rect(108, 58, 16, 3, C.ink); p.rect(105, 60, 8, 3, C.grey0);
  p.light(109, 162, 40, 9, 1.8, 'amber', 1.8);
  // car (Reed's sedan) right foreground
  p.poly([[280, 196], [286, 176], [306, 164], [350, 162], [372, 172], [384, 176], [384, 200], [280, 200]], C.navy);
  p.poly([[306, 166], [348, 164], [364, 174], [300, 176]], C.ink);
  p.hline(286, 178, 98, C.navy2);
  p.ellipse(304, 200, 9, 9, C.ink); p.ellipse(304, 200, 4, 4, C.grey0);
  p.rect(280, 186, 6, 3, C.amber3);
  reflect(p, 201, 216, -1.4, 9);
  addTex(scene, 'bg_street', p);
  addSheet(scene, 'kmrd_sign', [0, 1, 2].map((f) => {
    const q = new PixelCanvas(12, 66);
    const col = f === 2 ? C.burg : f === 1 ? C.neon : C.neon2;
    ['K', 'M', 'R', 'D'].forEach((ch, i) => drawTextMask(q, ch, 3, 2 + i * 10, col, 'head'));
    drawTextMask(q, '101', 0, 44, f === 2 ? C.burg : C.cyan, 'body');
    drawTextMask(q, '.7', 3, 53, f === 2 ? C.burg : C.cyan, 'body');
    return q;
  }));
  // Evelyn standing figure (back-lit silhouette with red coat)
  addSheet(scene, 'evelyn_fig', [0, 1].map((f) => {
    const q = new PixelCanvas(16, 44);
    q.poly([[4, 14], [12, 14], [14, 40], [2, 40]], C.burg2);
    q.poly([[5, 14], [8, 14], [7, 40], [3, 40]], C.red);
    q.rect(5, 40, 2, 4, C.ink); q.rect(9, 40, 2, 4, C.ink);
    q.ellipse(8, 8 + (f ? 0 : 0), 3.6, 4.4, C.skin);
    q.poly([[4, 4], [12, 4], [12, 12], [10, 12], [10, 6], [6, 6], [6, 12], [4, 12]], C.ink);
    q.rect(6, 13, 4, 2, C.burg);
    if (f) q.px(9, 9, C.burg2);
    q.vline(13, 16, 22, C.neon);
    return q;
  }));
}

// ---------------------------------------------------------------------------
// MORGUE
// ---------------------------------------------------------------------------
function genMorgue(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  p.gradV(0, 0, 384, 20, [C.ink, C.teal0]);
  wall(p, 20, 140, C.teal, C.teal0);
  // tiles
  for (let y = 22; y < 140; y += 8) p.hline(0, y, 384, C.teal0);
  for (let y = 22; y < 140; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 384; x += 16) p.vline(x, y, 8, C.teal0);
  // cold storage drawers (left wall)
  p.rect(10, 30, 150, 108, C.grey1);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = 14 + c * 36, y = 34 + r * 34;
    p.rect(x, y, 32, 30, C.grey2); p.frame(x, y, 32, 30, C.grey0); p.hline(x, y, 32, C.grey3);
    p.rect(x + 12, y + 13, 8, 3, C.grey); p.rect(x + 4, y + 4, 8, 5, C.paper);
    drawTextMask(p, String(r * 4 + c + 11), x + 5, y + 3, C.ink, 'body');
  }
  // autopsy table center
  p.poly([[150, 170], [262, 170], [272, 186], [140, 186]], C.grey2);
  p.rect(140, 186, 132, 4, C.grey1); p.rect(196, 190, 20, 22, C.grey0);
  p.hline(150, 170, 112, C.grey3);
  // sheet-covered shape
  p.poly([[160, 168], [176, 160], [244, 158], [256, 168]], C.paper);
  p.ellipse(172, 162, 8, 5, C.paper);
  // Cole's desk (right) with radio and dictaphone
  desk(p, 280, 132, 96, 10, 50, C.grey0, C.grey1, C.grey0, C.ink);
  radioSet(p, 290, 116);
  p.rect(330, 124, 12, 8, C.ink); p.rect(331, 125, 10, 3, C.grey1); p.px(339, 129, C.red);
  // box under desk
  p.rect(300, 176, 30, 20, C.beige1); p.hline(300, 176, 30, C.beige2); p.rect(312, 176, 6, 3, C.amber3);
  drawTextMask(p, 'ВЭЙЛ', 304, 183, C.ink, 'body');
  // wall phone
  p.rect(352, 60, 14, 26, C.beige1); p.rect(354, 62, 10, 22, C.beige2); p.rect(349, 64, 4, 18, C.beige1);
  // surgical lamp
  p.ellipse(206, 24, 26, 8, C.grey1); p.ellipse(206, 25, 22, 5, C.mint);
  p.cone(206, 30, 40, 120, 140, 1.4, 'teal');
  p.light(206, 170, 80, 20, 1.2, 'cyan');
  floor(p, 140, 'tiles', C.teal0, C.ink);
  p.shade(0, 140, 384, 76, -0.6, 'up');
  addTex(scene, 'bg_morgue', p);
}

// ---------------------------------------------------------------------------
// CAR — windshield view for travel scenes (layered)
// ---------------------------------------------------------------------------
function genCar(scene: Phaser.Scene) {
  const W = 768;
  // road scrolling layers
  const far = new PixelCanvas(W, 216);
  nightSky(far, 120, 31);
  skyline(far, 126, 'far', 41, 20, 70);
  addTex(scene, 'drive_far', far);
  const mid = new PixelCanvas(W, 216);
  skyline(mid, 134, 'mid', 51, 30, 90);
  // street lamps along road
  for (let x = 20; x < W; x += 96) { mid.rect(x, 70, 2, 64, C.ink); mid.rect(x - 8, 68, 10, 2, C.ink); mid.light(x - 6, 76, 10, 10, 2.5, 'amber'); }
  addTex(scene, 'drive_mid', mid);
  // road
  const road = new PixelCanvas(384, 216);
  road.gradV(0, 126, 384, 90, [C.navy, C.night, C.ink]);
  road.poly([[160, 126], [224, 126], [384, 216], [0, 216]], C.night);
  for (let y = 130; y < 216; y += 2) { const t = (y - 126) / 90; road.hline(Math.round(192 - t * 3), y, Math.max(1, Math.round(t * 6)), y % 8 < 4 ? C.amber2 : C.night); }
  addTex(scene, 'drive_road', road);
  // dashboard + windshield frame (foreground)
  const dash = new PixelCanvas(384, 216);
  dash.poly([[0, 0], [384, 0], [384, 20], [0, 30]], C.ink);
  dash.poly([[0, 0], [30, 0], [10, 160], [0, 170]], C.ink);
  dash.poly([[384, 0], [354, 0], [374, 160], [384, 170]], C.ink);
  dash.poly([[0, 160], [384, 156], [384, 216], [0, 216]], C.ink);
  dash.poly([[0, 166], [384, 160], [384, 168], [0, 174]], C.night);
  // steering wheel
  dash.ellipse(110, 214, 70, 34, C.ink);
  dash.ellipse(110, 214, 64, 29, C.night);
  dash.ellipse(110, 214, 58, 24, C.ink);
  dash.rect(104, 190, 12, 26, C.ink);
  // gauge cluster glow
  dash.rect(84, 170, 52, 12, C.night); dash.ellipse(98, 176, 5, 4, C.teal0); dash.ellipse(122, 176, 5, 4, C.teal0);
  dash.px(98, 174, C.amber3); dash.px(122, 175, C.amber3);
  // radio (center console)
  dash.rect(196, 172, 96, 30, C.grey0); dash.frame(196, 172, 96, 30, C.ink); dash.hline(196, 172, 96, C.grey1);
  dash.rect(204, 178, 60, 12, C.ink);
  dash.ellipse(276, 184, 6, 6, C.grey1); dash.ellipse(276, 184, 3, 3, C.grey);
  drawTextMask(dash, 'AM  FM', 204, 191, C.grey2, 'body');
  // rearview mirror
  dash.rect(170, 14, 44, 10, C.ink); dash.rect(172, 16, 40, 6, C.navy);
  addTex(scene, 'drive_dash', dash);
  // wiper frames
  addSheet(scene, 'wiper', [0, 1, 2, 3, 4].map((f) => {
    const q = new PixelCanvas(384, 170);
    const ang = Math.PI * (0.98 - f * 0.18);
    q.line(120, 168, 120 + Math.cos(ang) * 170, 168 - Math.sin(ang) * 150, C.ink);
    q.line(121, 168, 121 + Math.cos(ang) * 170, 168 - Math.sin(ang) * 150, C.ink);
    return q;
  }));
  // radio dial display frames are drawn as text in scene; glass raindrops texture
  const drops = new PixelCanvas(384, 170);
  const r = rng(91);
  for (let k = 0; k < 220; k++) { const x = r.int(30, 354), y = r.int(30, 160); drops.px(x, y, C.blue2); if (r.chance(0.5)) drops.px(x, y + 1, C.blue); }
  addTex(scene, 'drive_drops', drops);
}

// ---------------------------------------------------------------------------
// STATION exterior — used in the intro
// ---------------------------------------------------------------------------
function genStation(scene: Phaser.Scene) {
  const p = new PixelCanvas(384, 216);
  nightSky(p, 140, 55);
  skyline(p, 140, 'far', 66, 30, 80);
  // police station building
  p.rect(70, 40, 244, 140, C.navy);
  p.rect(70, 40, 244, 6, C.navy2);
  for (let y = 56; y < 150; y += 22) for (let x = 84; x < 300; x += 24) {
    const lit = (x * 7 + y * 3) % 5 === 0 || (x === 252 && y === 100);
    p.rect(x, y, 14, 14, lit ? C.amber2 : C.night);
    p.frame(x - 1, y - 1, 16, 16, C.ink);
    if (lit) p.light(x + 7, y + 7, 12, 12, 1, 'amber');
  }
  // the one lit window: Reed's floor
  p.rect(252, 100, 14, 14, C.amber3);
  p.rect(150, 150, 84, 30, C.ink); p.rect(156, 154, 72, 26, C.amber0);
  p.rect(140, 140, 104, 10, C.navy2);
  drawTextMask(p, 'ПОЛИЦИЯ', 166, 140, C.beige3, 'head');
  p.light(192, 170, 60, 20, 1.6, 'amber');
  // steps & street
  p.gradV(0, 180, 384, 36, [C.night, C.ink]);
  for (let k = 0; k < 3; k++) p.rect(140 - k * 6, 180 + k * 4, 104 + k * 12, 4, C.navy2);
  // blue lamps by the door
  for (const x of [136, 244]) { p.rect(x, 130, 4, 20, C.ink); p.rect(x - 2, 122, 8, 8, C.blue2); p.light(x + 2, 126, 14, 12, 1.8, 'cyan'); }
  // patrol car
  p.poly([[20, 206], [26, 192], [44, 184], [92, 184], [108, 194], [118, 196], [118, 210], [20, 210]], C.ink);
  p.rect(48, 186, 40, 6, C.navy); p.rect(60, 182, 16, 3, C.burg); p.rect(68, 182, 8, 3, C.blue);
  reflect(p, 210, 216, -1.2, 4);
  addTex(scene, 'bg_station', p);
}

export function genLocations(scene: Phaser.Scene) {
  genShared(scene);
  genOffice(scene);
  genChief(scene);
  genHall(scene);
  genApartment(scene);
  genStudio(scene);
  genStreet(scene);
  genMorgue(scene);
  genCar(scene);
  genStation(scene);
}
