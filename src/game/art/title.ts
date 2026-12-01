import Phaser from 'phaser';
import { PixelCanvas, rng } from './PixelCanvas';
import { C } from './palette';
import { addSheet, addTex, nightSky, reflect, skyline } from './kit';
import { drawTextMask } from './fonts';

/** Title / intro city: three parallax layers + animated props. */
export function genTitle(scene: Phaser.Scene) {
  const W = 448, H = 216; // wider than the screen for parallax drift

  // FAR: sky, distant skyline, radio tower on the hill
  const far = new PixelCanvas(W, H);
  nightSky(far, 150, 7);
  // moon haze behind clouds
  far.ellipse(318, 34, 9, 9, C.beige1);
  far.ellipse(318, 34, 8, 8, C.beige2);
  far.ellipse(315, 32, 3, 2, C.beige3);
  far.light(318, 34, 40, 26, 1.2, null, 1.4);
  for (let i = 0; i < 6; i++) far.rect(290 + i * 9, 36 + (i % 2), 14, 2, C.navy);
  // hill
  far.poly([[300, 140], [330, 112], [360, 106], [395, 116], [448, 132], [448, 150], [300, 150]], C.night);
  // radio tower
  const tx = 360, ty = 30;
  far.line(tx, ty, tx - 9, 108, C.navy2); far.line(tx, ty, tx + 9, 108, C.navy2);
  for (let y = ty + 6; y < 108; y += 6) {
    const s = ((y - ty) / (108 - ty)) * 9;
    far.line(tx - s, y, tx + s, y + 6 > 108 ? y : y + 5, C.navy2);
    far.line(tx + s, y, tx - s, y + 6 > 108 ? y : y + 5, C.navy);
  }
  far.vline(tx, ty - 8, 8, C.navy2);
  skyline(far, 150, 'far', 11, 20, 60);
  far.light(200, 150, 200, 30, 1.4, 'burg', 1.0); // city glow on the haze
  addTex(scene, 'title_far', far);

  // MID: closer buildings, the station block with neon
  const mid = new PixelCanvas(W, H);
  skyline(mid, 168, 'mid', 23, 40, 96);
  // big neon "НОЧНОЙ ЭФИР" billboard on a roof
  mid.rect(16, 52, 70, 22, C.ink);
  mid.frame(16, 52, 70, 22, C.burg);
  mid.vline(24, 74, 30, C.night); mid.vline(76, 74, 30, C.night);
  addTex(scene, 'title_mid', mid);

  // NEAR: street, curb, lamp post, phone booth
  const near = new PixelCanvas(W, H);
  // street level
  near.gradV(0, 168, W, 48, [C.night, C.ink]);
  near.rect(0, 166, W, 3, C.navy2); // curb
  near.hline(0, 166, W, C.blue);
  // sidewalk
  near.gradV(0, 150, W, 16, [C.navy, C.night]);
  for (let x = 0; x < W; x += 18) near.vline(x, 150, 16, C.ink);
  // storefront on the left
  near.rect(0, 70, 120, 80, C.ink);
  near.rect(8, 92, 70, 50, C.night);
  near.gradV(9, 93, 68, 48, [C.burg0, C.burg, C.burg0]);
  near.light(44, 120, 50, 30, 1.6, 'burg');
  for (let x = 9; x < 77; x += 17) near.vline(x, 93, 48, C.ink);
  near.rect(88, 96, 20, 46, C.night); near.frame(88, 96, 20, 46, C.navy);
  near.rect(0, 84, 120, 6, C.burg); near.hline(0, 84, 120, C.red);
  // awning stripes
  for (let x = 0; x < 120; x += 8) near.rect(x, 84, 4, 6, C.burg2);
  // lamp post
  const lx = 336;
  near.rect(lx, 60, 3, 108, C.ink);
  near.vline(lx, 60, 108, C.night);
  near.rect(lx - 12, 58, 16, 3, C.ink);
  near.rect(lx - 15, 60, 8, 3, C.grey0);
  near.cone(lx - 11, 63, 6, 70, 104, 2.6, 'amber');
  near.light(lx - 11, 162, 40, 9, 1.8, 'amber', 1.8);
  // phone booth
  const bx = 286, by = 92;
  near.rect(bx, by, 34, 74, C.ink);
  near.rect(bx + 2, by + 10, 30, 62, C.teal0);
  near.gradV(bx + 3, by + 11, 28, 60, [C.teal, C.teal0, C.navy]);
  near.rect(bx, by, 34, 10, C.navy2); near.hline(bx, by, 34, C.blue);
  near.rect(bx + 6, by + 2, 22, 6, C.ink);
  // panes
  for (let y = by + 11; y < by + 72; y += 15) near.hline(bx + 2, y, 30, C.ink);
  near.vline(bx + 17, by + 10, 62, C.ink);
  // phone inside
  near.rect(bx + 20, by + 26, 8, 12, C.grey);
  near.rect(bx + 21, by + 27, 6, 3, C.grey2);
  near.rect(bx + 19, by + 30, 2, 8, C.ink);
  near.light(bx + 17, by + 40, 30, 46, 1.4, 'teal');
  // trash can + hydrant
  near.rect(232, 148, 12, 18, C.navy); near.rect(231, 146, 14, 3, C.navy2);
  near.rect(140, 154, 6, 12, C.burg2); near.rect(139, 152, 8, 3, C.red);
  // parked car silhouette on the right
  near.poly([[372, 168], [376, 150], [394, 140], [432, 138], [448, 146], [448, 168]], C.ink);
  near.rect(398, 142, 30, 7, C.navy); near.vline(412, 142, 7, C.ink);
  near.ellipse(392, 168, 7, 7, C.ink);
  // wet street reflection of everything above
  reflect(near, 169, 216, -1.2, 5);
  addTex(scene, 'title_near', near);

  // Animated tower light
  const blink = [0, 1].map((f) => {
    const p = new PixelCanvas(7, 7);
    if (f) { p.ellipse(3.5, 3.5, 3.4, 3.4, C.burg2); p.rect(2, 2, 3, 3, C.red2); p.px(3, 3, C.salmon); }
    return p;
  });
  addSheet(scene, 'tower_blink', blink);

  // Neon sign frames: on / dim / off
  const neon = [0, 1, 2].map((f) => {
    const p = new PixelCanvas(66, 18);
    const col = f === 0 ? C.neon2 : f === 1 ? C.neon : C.burg;
    const glow = f === 0 ? C.neon : f === 1 ? C.burg2 : C.burg0;
    drawTextMask(p, 'НОЧНОЙ ЭФИР', 4, 4, glow, 'body');
    drawTextMask(p, 'НОЧНОЙ ЭФИР', 3, 3, col, 'body');
    drawTextMask(p, '101.7', 23, 11, f === 2 ? C.burg : C.cyan, 'body');
    return p;
  });
  addSheet(scene, 'neon_title', neon);

  // Booth light flicker overlay
  const booth = [0, 1].map((f) => {
    const p = new PixelCanvas(28, 4);
    p.rect(0, 0, 28, 2, f ? C.mint : C.teal3);
    return p;
  });
  addSheet(scene, 'booth_light', booth);

  // Rain drops (3 lengths) and splash
  const drops = [3, 5, 7].map((len) => {
    const p = new PixelCanvas(3, len);
    for (let l = 0; l < len; l++) p.px(l > len / 2 ? 0 : 1, l, l === len - 1 ? C.steel : C.blue2);
    return p;
  });
  addSheet(scene, 'raindrop', drops);
  const splash = [0, 1, 2].map((f) => {
    const p = new PixelCanvas(7, 3);
    if (f === 0) { p.px(3, 2, C.steel); }
    if (f === 1) { p.px(1, 1, C.blue2); p.px(5, 1, C.blue2); p.px(3, 2, C.blue); }
    if (f === 2) { p.px(0, 2, C.blue); p.px(6, 2, C.blue); }
    return p;
  });
  addSheet(scene, 'splash', splash);

  // LOGO: "LAST CALL" in Press Start at 2x, chunky outline + amber ramp
  const logo = new PixelCanvas(200, 44);
  const tmp = new PixelCanvas(100, 12);
  drawTextMask(tmp, 'LAST CALL', 1, 1, C.white, 'head');
  // scale 2x into logo with vertical ramp
  const ramp = [C.amber4, C.amber3, C.amber3, C.amber2, C.amber2, C.amber, C.amber, C.amber1];
  for (let y = 0; y < 12; y++) for (let x = 0; x < 100; x++) {
    if (tmp.get(x, y) >>> 24) {
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const yy = y * 2 + dy;
        logo.px(x * 2 + dx + 4, yy + 6, ramp[Math.min(ramp.length - 1, Math.max(0, yy - 2) >> 1)]);
      }
    }
  }
  // drop shadow + outline
  const shadow = logo.clone();
  const out = new PixelCanvas(200, 44);
  for (let y = 0; y < 44; y++) for (let x = 0; x < 200; x++) if (shadow.get(x, y) >>> 24) { out.px(x + 2, y + 2, C.burg); }
  out.blit(logo, 0, 0);
  out.outline(C.ink);
  // scanline cut through the logo for a broadcast feel
  for (let x = 0; x < 200; x++) if (out.get(x, 16) >>> 24 && out.get(x, 16) !== 0) out.px(x, 16, C.burg2);
  addTex(scene, 'logo', out);
}
