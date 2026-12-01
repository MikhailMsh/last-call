import Phaser from 'phaser';
import { PixelCanvas, Pt, bayer } from './PixelCanvas';
import { C, RAMPS, RampName } from './palette';
import { addSheet } from './kit';

// Procedural portrait painter. Each character is a spec; every expression is
// a set of overrides (brows/eyes/mouth). The same spec renders at two sizes:
// 56x64 for dialogue and 112x128 for interrogation close-ups, so identity and
// pixel density stay consistent.

export type Brow = 'flat' | 'angry' | 'raised' | 'sad' | 'skeptic';
export type Eyes = 'open' | 'closed' | 'narrow' | 'wide' | 'left' | 'right' | 'down';
export type Mouth = 'closed' | 'open' | 'smirk' | 'frown' | 'tight' | 'wide';

export interface Expr { brow: Brow; eyes: Eyes; mouth: Mouth; sweat?: boolean; }

export interface CharSpec {
  key: string;
  skin: number;               // base level on skin ramp (3..5)
  skinRamp?: RampName;
  headW: number; headH: number; jaw: number; // 0 round .. 1 square
  headY?: number;             // vertical offset
  neckW: number;
  hair: 'slick' | 'bob' | 'bald' | 'crew' | 'curlers' | 'messy' | 'none' | 'side' | 'long' | 'bun';
  hairRamp: RampName; hairLvl: number;
  brows: number;              // thickness 1..2
  browRamp?: RampName; browLvl?: number;
  eyeColor: string;
  nose: 'long' | 'broad' | 'small';
  lips?: string;              // lip colour (lipstick)
  stubble?: boolean; mustache?: boolean;
  glasses?: 'round' | 'big';
  wrinkles?: number;          // 0..2
  outfit: 'trench' | 'lab' | 'uniform' | 'cardigan' | 'redcoat' | 'housecoat' | 'shadow' | 'suit' | 'hoodie' | 'blouse' | 'sweater';
  shirt: string; tie?: string;
  headphones?: boolean; earrings?: boolean; scarf?: string;
  keyLight: RampName; keySide: -1 | 1; rim: RampName;
  shoulders: number;
  emotions: Record<string, Expr>;
}

const DEF: Expr = { brow: 'flat', eyes: 'open', mouth: 'closed' };

function skinCol(spec: CharSpec, d: number) {
  const r = RAMPS[spec.skinRamp ?? 'skin'];
  return r[Math.max(0, Math.min(6, spec.skin + d))];
}

export function paintPortrait(spec: CharSpec, ex: Expr, s: number): PixelCanvas {
  const W = 56 * s, H = 64 * s;
  const p = new PixelCanvas(W, H);
  const S = (v: number) => Math.round(v * s);
  const cx = 28 * s + (spec.keySide > 0 ? -S(1) : S(1));
  const headY = S(25 + (spec.headY ?? 0));
  const hw = S(spec.headW) / 2, hh = S(spec.headH) / 2;

  // ---------- body / outfit ----------
  const shoulderY = headY + hh + S(6);
  const sw = S(spec.shoulders) / 2;
  const coatRamp: Record<string, [RampName, number]> = {
    trench: ['beige', 2], lab: ['grey', 5], suit: ['navy', 2], hoodie: ['grey', 2], blouse: ['teal', 3], sweater: ['burg', 2], uniform: ['navy', 3], cardigan: ['teal', 2], redcoat: ['burg', 3], housecoat: ['burg', 2], shadow: ['navy', 1],
  };
  const [cr, cl] = coatRamp[spec.outfit];
  const coat = RAMPS[cr][cl], coatD = RAMPS[cr][Math.max(0, cl - 1)], coatL = RAMPS[cr][Math.min(6, cl + 1)];
  const body: Pt[] = [[cx - sw - S(4), H], [cx - sw, shoulderY + S(6)], [cx - sw + S(6), shoulderY], [cx + sw - S(6), shoulderY], [cx + sw, shoulderY + S(6)], [cx + sw + S(4), H]];
  p.poly(body, coat);
  // neck
  const nw = S(spec.neckW) / 2;
  p.rect(cx - nw, headY + hh - S(6), nw * 2, S(12), skinCol(spec, -1));
  p.rect(cx - nw, headY + hh - S(1), nw * 2, S(3), skinCol(spec, -2)); // under-chin shadow
  // shirt V / collar
  if (spec.outfit === 'trench' || spec.outfit === 'uniform' || spec.outfit === 'lab' || spec.outfit === 'suit') {
    p.poly([[cx - nw - S(1), shoulderY - S(1)], [cx + nw + S(1), shoulderY - S(1)], [cx + S(2), H], [cx - S(2), H]], spec.shirt);
    if (spec.tie) {
      p.poly([[cx - S(2), shoulderY + S(1)], [cx + S(2), shoulderY + S(1)], [cx + S(3), H], [cx - S(3), H]], spec.tie);
      p.rect(cx - S(2), shoulderY - S(1), S(4), S(3), spec.tie);
      // loosened knot
      p.px(cx + S(1), shoulderY + S(4), C.ink);
    }
    // lapels
    p.poly([[cx - nw - S(2), shoulderY - S(2)], [cx - S(3), H - S(8)], [cx - S(5), H], [cx - sw, H], [cx - sw + S(5), shoulderY]], coatL);
    p.poly([[cx + nw + S(2), shoulderY - S(2)], [cx + S(3), H - S(8)], [cx + S(5), H], [cx + sw, H], [cx + sw - S(5), shoulderY]], coat);
    if (spec.outfit === 'trench') {
      // big trench collar
      p.poly([[cx - nw - S(3), shoulderY - S(5)], [cx - nw - S(8), shoulderY + S(2)], [cx - S(6), shoulderY + S(12)], [cx - nw, shoulderY]], coatL);
      p.poly([[cx + nw + S(3), shoulderY - S(5)], [cx + nw + S(8), shoulderY + S(2)], [cx + S(6), shoulderY + S(12)], [cx + nw, shoulderY]], coat);
    }
    if (spec.outfit === 'uniform') {
      p.rect(cx - sw + S(6), shoulderY + S(1), S(7), S(2), C.amber2); // epaulette
      p.rect(cx + sw - S(13), shoulderY + S(1), S(7), S(2), C.amber2);
      p.rect(cx + S(8), shoulderY + S(12), S(4), S(5), C.amber3); // badge
      p.px(cx + S(9), shoulderY + S(13), C.amber4);
    }
    if (spec.outfit === 'lab') {
      p.rect(cx + S(9), shoulderY + S(12), S(5), S(1), C.teal2); // pen in pocket
      p.vline(cx + S(10), shoulderY + S(9), S(4), C.navy2);
    }
  }
  if (spec.outfit === 'hoodie') {
    // hood bunched around the neck, drawstrings
    p.poly([[cx - nw - S(6), shoulderY - S(3)], [cx + nw + S(6), shoulderY - S(3)], [cx + nw + S(3), shoulderY + S(5)], [cx - nw - S(3), shoulderY + S(5)]], coatL);
    p.poly([[cx - nw, shoulderY - S(1)], [cx + nw, shoulderY - S(1)], [cx, shoulderY + S(4)]], skinCol(spec, -2));
    p.vline(cx - S(3), shoulderY + S(4), S(9), C.grey3); p.vline(cx + S(3), shoulderY + S(4), S(8), C.grey3);
    p.rect(cx - sw + S(10), H - S(9), sw * 2 - S(20), S(1), coatD);
  }
  if (spec.outfit === 'blouse') {
    p.poly([[cx - nw - S(1), shoulderY - S(1)], [cx + nw + S(1), shoulderY - S(1)], [cx, shoulderY + S(8)]], skinCol(spec, -1));
    p.poly([[cx - nw - S(2), shoulderY - S(2)], [cx - S(1), shoulderY + S(8)], [cx - nw - S(6), shoulderY + S(4)]], coatL);
    p.poly([[cx + nw + S(2), shoulderY - S(2)], [cx + S(1), shoulderY + S(8)], [cx + nw + S(6), shoulderY + S(4)]], coatL);
    if (spec.shirt) p.rect(cx - S(1), shoulderY + S(10), S(2), S(2), spec.shirt); // brooch
  }
  if (spec.outfit === 'sweater') {
    p.rect(cx - nw - S(2), shoulderY - S(2), nw * 2 + S(4), S(3), coatD);
    for (let y = shoulderY + S(6); y < H; y += S(5)) for (let x = cx - sw + S(4); x < cx + sw - S(4); x += S(6)) p.px(x + ((y / S(5)) % 2) * S(3), y, coatL);
    if (spec.tie) p.rect(cx - S(2), shoulderY - S(1), S(4), S(2), spec.tie); // shirt collar peeking
  }
  if (spec.outfit === 'cardigan') {
    p.poly([[cx - nw - S(1), shoulderY - S(1)], [cx + nw + S(1), shoulderY - S(1)], [cx + S(1), H], [cx - S(1), H]], spec.shirt);
    for (let y = shoulderY + S(6); y < H; y += S(6)) p.rect(cx - S(3), y, Math.max(1, S(1)), Math.max(1, S(1)), C.beige2);
  }
  if (spec.outfit === 'redcoat') {
    // high fur-trimmed collar
    p.poly([[cx - nw - S(5), shoulderY - S(4)], [cx + nw + S(5), shoulderY - S(4)], [cx + nw + S(8), shoulderY + S(8)], [cx, shoulderY + S(16)], [cx - nw - S(8), shoulderY + S(8)]], C.burg2);
    p.poly([[cx - nw, shoulderY - S(1)], [cx + nw, shoulderY - S(1)], [cx, shoulderY + S(9)]], skinCol(spec, -1));
    for (let i = 0; i < 9; i++) p.px(cx - nw - S(5) + S(i * 2), shoulderY - S(4) + ((i % 2) * s), C.red);
  }
  if (spec.outfit === 'housecoat') {
    p.poly([[cx - nw - S(1), shoulderY - S(2)], [cx + nw + S(1), shoulderY - S(2)], [cx, shoulderY + S(10)]], skinCol(spec, -1));
    for (let y = shoulderY + S(2); y < H; y += S(4)) for (let x = cx - sw; x < cx + sw; x += S(6)) p.px(x + ((y / S(4)) % 2) * S(3), y, C.burg2);
  }
  if (spec.scarf) {
    p.rect(cx - nw - S(3), shoulderY - S(4), nw * 2 + S(6), S(4), spec.scarf);
  }
  // shade the coat: key-lit side brighter
  p.shade(0, shoulderY - S(6), W, H - shoulderY + S(6), -0.7, 'none');
  p.light(cx + spec.keySide * S(18), shoulderY + S(4), S(26), S(24), 1.2, null);

  // ---------- head ----------
  const top = headY - hh, bot = headY + hh;
  const jawW = hw * (0.62 + spec.jaw * 0.28);
  const head: Pt[] = [
    [cx - hw * 0.55, top], [cx + hw * 0.55, top],
    [cx + hw * 0.92, top + hh * 0.3], [cx + hw, headY], [cx + hw * 0.95, headY + hh * 0.35],
    [cx + jawW, headY + hh * 0.68], [cx + hw * 0.32, bot], [cx - hw * 0.32, bot],
    [cx - jawW, headY + hh * 0.68], [cx - hw * 0.95, headY + hh * 0.35], [cx - hw, headY],
    [cx - hw * 0.92, top + hh * 0.3],
  ];
  // ears
  const earY = headY + S(1);
  p.ellipse(cx - hw, earY, S(2.2), S(3.6), skinCol(spec, -1));
  p.ellipse(cx + hw, earY, S(2.2), S(3.6), skinCol(spec, -1));
  p.poly(head, skinCol(spec, 0));
  // jaw / cheek planes
  const sh = -spec.keySide;
  p.poly([[cx + sh * hw * 0.2, headY + hh * 0.1], [cx + sh * hw * 0.98, headY], [cx + sh * jawW, headY + hh * 0.68], [cx + sh * hw * 0.32, bot], [cx + sh * hw * 0.05, bot]], skinCol(spec, -1));
  // key light highlight on lit cheek and forehead
  p.light(cx + spec.keySide * hw * 0.45, headY - hh * 0.2, hw * 0.7, hh * 0.75, 1.3, null, 1.4);
  // eye sockets
  const eyeY = headY - S(1);
  const eyeDX = Math.max(S(5), Math.round(hw * 0.42));
  const socket = skinCol(spec, -1);
  for (const sx of [-1, 1]) p.rect(cx + sx * eyeDX - S(3), eyeY - S(1), S(6), S(3), socket);
  // stubble
  if (spec.stubble) {
    for (let y = Math.round(headY + hh * 0.35); y < bot; y++) for (let x = Math.round(cx - hw); x < cx + hw; x++) {
      const v = p.get(x, y);
      if (v && bayer(x, y) < 0.32 && (y > headY + hh * 0.55 || Math.abs(x - cx) > hw * 0.55)) p.px(x, y, skinCol(spec, -2));
    }
  }
  // wrinkles
  if (spec.wrinkles) {
    p.hline(cx - S(4), top + S(4), S(8), skinCol(spec, -1));
    if (spec.wrinkles > 1) {
      p.hline(cx - S(3), top + S(6), S(6), skinCol(spec, -1));
      p.line(cx - eyeDX - S(3), eyeY + S(4), cx - eyeDX - S(1), eyeY + S(6), skinCol(spec, -1));
      p.line(cx + eyeDX + S(3), eyeY + S(4), cx + eyeDX + S(1), eyeY + S(6), skinCol(spec, -1));
    }
    // nasolabial
    p.line(cx - S(4), headY + S(4), cx - S(5), headY + S(8), skinCol(spec, -1));
    p.line(cx + S(4), headY + S(4), cx + S(5), headY + S(8), skinCol(spec, -1));
  }

  // ---------- eyes ----------
  const white = spec.outfit === 'shadow' ? C.ink : C.beige3;
  for (const sx of [-1, 1]) {
    const ex0 = cx + sx * eyeDX;
    const ew = S(2) + (s > 1 ? 1 : 0), eh = ex.eyes === 'wide' ? S(2) + 1 : ex.eyes === 'narrow' ? 1 : S(2);
    if (ex.eyes === 'closed') {
      p.hline(ex0 - S(2), eyeY + S(1), S(4), skinCol(spec, -3));
    } else {
      const dx = ex.eyes === 'left' ? -1 : ex.eyes === 'right' ? 1 : 0;
      p.rect(ex0 - S(2), eyeY, S(4), eh, white);
      const py = ex.eyes === 'down' ? eyeY + eh - S(1) : eyeY;
      p.rect(ex0 - S(1) + dx * S(1) + (dx === 0 ? 0 : 0), py, Math.max(1, S(1.5)), Math.max(1, eh), spec.eyeColor);
      if (s > 1) p.px(ex0 - S(1) + dx * S(1), py, C.ink);
      // upper lid
      p.hline(ex0 - S(2), eyeY - 1, S(4), skinCol(spec, -3));
      void ew;
    }
  }
  // ---------- brows ----------
  const bc = RAMPS[spec.browRamp ?? spec.hairRamp][spec.browLvl ?? Math.max(0, spec.hairLvl - 1)];
  for (const sx of [-1, 1]) {
    const bx = cx + sx * eyeDX;
    const by = eyeY - S(3);
    let inner = 0, outer = 0;
    if (ex.brow === 'angry') { inner = S(1.5); outer = -S(0.5); }
    if (ex.brow === 'raised') { inner = -S(1.5); outer = -S(1); }
    if (ex.brow === 'sad') { inner = -S(1.5); outer = S(1); }
    if (ex.brow === 'skeptic') { if (sx === spec.keySide) { inner = -S(1.5); outer = -S(1.5); } else { inner = S(0.5); } }
    const xi = bx - sx * S(3), xo = bx + sx * S(3);
    for (let t = 0; t < spec.brows * s; t++) p.line(xi, by + inner + t, xo, by + outer + t, bc);
  }
  // ---------- nose ----------
  const noseY = headY + S(4);
  const ns = cx + sh * S(1);
  if (spec.nose === 'long') { p.vline(ns, eyeY + S(1), S(6), skinCol(spec, -1)); p.hline(cx - S(1), noseY + S(1), S(3), skinCol(spec, -2)); }
  if (spec.nose === 'broad') { p.vline(ns, eyeY + S(2), S(5), skinCol(spec, -1)); p.hline(cx - S(2), noseY + S(1), S(5), skinCol(spec, -2)); p.px(cx - S(2), noseY, skinCol(spec, -1)); }
  if (spec.nose === 'small') { p.vline(ns, eyeY + S(3), S(3), skinCol(spec, -1)); p.hline(cx - S(1), noseY, S(2), skinCol(spec, -2)); }
  p.px(cx + spec.keySide * S(1), noseY - S(1), skinCol(spec, 1));

  // ---------- mouth ----------
  const my = headY + S(8);
  const mw = S(5);
  const lip = spec.lips ?? skinCol(spec, -2);
  const dark = C.ink;
  switch (ex.mouth) {
    case 'closed': p.hline(cx - mw / 2, my, mw, lip === skinCol(spec, -2) ? skinCol(spec, -2) : lip); if (spec.lips) p.hline(cx - mw / 2 + 1, my + 1, mw - 2, spec.lips); break;
    case 'open': p.rect(cx - mw / 2, my - 1, mw, S(2) + 1, dark); p.hline(cx - mw / 2 + 1, my - 1, mw - 2, C.beige2); if (spec.lips) { p.hline(cx - mw / 2, my - 2, mw, spec.lips); p.hline(cx - mw / 2, my + S(2), mw, spec.lips); } break;
    case 'wide': p.rect(cx - mw / 2 - 1, my - 1, mw + 2, S(3), dark); p.hline(cx - mw / 2, my - 1, mw, C.beige2); if (spec.lips) p.hline(cx - mw / 2 - 1, my + S(3) - 1, mw + 2, spec.lips); break;
    case 'smirk': p.hline(cx - mw / 2, my, mw, spec.lips ?? skinCol(spec, -2)); p.px(cx + spec.keySide * (mw / 2), my - 1, spec.lips ?? skinCol(spec, -2)); p.px(cx + spec.keySide * (mw / 2 + 1), my - 1, skinCol(spec, -1)); break;
    case 'frown': p.hline(cx - mw / 2 + 1, my, mw - 2, spec.lips ?? skinCol(spec, -2)); p.px(cx - mw / 2, my + 1, spec.lips ?? skinCol(spec, -2)); p.px(cx + mw / 2 - 1, my + 1, spec.lips ?? skinCol(spec, -2)); break;
    case 'tight': p.hline(cx - mw / 2 + 1, my, mw - 2, skinCol(spec, -3)); break;
  }
  if (spec.mustache) {
    p.rect(cx - S(4), my - S(2), S(8), S(2), RAMPS[spec.hairRamp][spec.hairLvl]);
    p.px(cx - S(4), my, RAMPS[spec.hairRamp][spec.hairLvl]); p.px(cx + S(4) - 1, my, RAMPS[spec.hairRamp][spec.hairLvl]);
  }

  // ---------- hair ----------
  const hc = RAMPS[spec.hairRamp][spec.hairLvl];
  const hl = RAMPS[spec.hairRamp][Math.min(6, spec.hairLvl + 1)];
  const hd = RAMPS[spec.hairRamp][Math.max(0, spec.hairLvl - 1)];
  switch (spec.hair) {
    case 'slick':
      p.poly([[cx - hw - S(1), headY - S(2)], [cx - hw * 0.9, top - S(1)], [cx - hw * 0.3, top - S(4)], [cx + hw * 0.5, top - S(3)], [cx + hw + S(1), top + S(3)], [cx + hw + S(1), headY - S(3)], [cx + hw * 0.6, top + S(3)], [cx - hw * 0.4, top + S(2)], [cx - hw * 0.85, top + S(5)]], hc);
      for (let i = 0; i < 4; i++) p.line(cx - hw * 0.6 + S(i * 4), top - S(2) + (i % 2), cx + hw * 0.1 + S(i * 4), top, hl);
      break;
    case 'messy':
      p.poly([[cx - hw - S(1), headY - S(1)], [cx - hw - S(1), top + S(2)], [cx - hw * 0.6, top - S(4)], [cx - hw * 0.1, top - S(5)], [cx + hw * 0.4, top - S(4)], [cx + hw + S(2), top + S(1)], [cx + hw + S(1), headY - S(2)], [cx + hw * 0.7, top + S(4)], [cx + hw * 0.1, top + S(3)], [cx - hw * 0.3, top + S(5)], [cx - hw * 0.8, top + S(4)]], hc);
      for (let i = 0; i < 6; i++) p.px(cx - hw * 0.5 + S(i * 3), top - S(3) + (i % 2) * S(2), hl);
      p.px(cx - hw * 0.2, top + S(5), hc); p.px(cx - hw * 0.2 + 1, top + S(6), hc);
      // grey temples
      p.rect(cx - hw - S(1), headY - S(4), S(2), S(3), C.grey2); p.rect(cx + hw - S(1), headY - S(4), S(2), S(3), C.grey2);
      break;
    case 'bob':
      p.poly([[cx - hw - S(3), headY + hh * 0.55], [cx - hw - S(3), top + S(2)], [cx - hw * 0.4, top - S(4)], [cx + hw * 0.5, top - S(4)], [cx + hw + S(3), top + S(2)], [cx + hw + S(3), headY + hh * 0.55], [cx + hw - S(1), headY + hh * 0.55], [cx + hw - S(1), top + S(6)], [cx - hw * 0.1, top + S(4)], [cx - hw + S(1), top + S(8)], [cx - hw + S(1), headY + hh * 0.55]], hc);
      // sharp fringe
      p.poly([[cx - hw, top + S(1)], [cx + hw, top + S(1)], [cx + hw, top + S(6)], [cx - hw, top + S(6)]], hc);
      p.line(cx - hw * 0.4, top - S(2), cx + hw * 0.6, top - S(2), hl);
      p.line(cx + hw * 0.6, top - S(2), cx + hw + S(1), top + S(3), hl);
      break;
    case 'bald':
      p.rect(cx - hw - S(1), headY - S(6), S(3), S(6), hc);
      p.rect(cx + hw - S(2), headY - S(6), S(3), S(6), hc);
      p.light(cx + spec.keySide * hw * 0.2, top + S(3), hw * 0.5, S(3), 1.4, null);
      break;
    case 'crew':
      p.poly([[cx - hw, headY - S(3)], [cx - hw * 0.9, top - S(1)], [cx + hw * 0.9, top - S(1)], [cx + hw, headY - S(3)], [cx + hw * 0.8, top + S(3)], [cx - hw * 0.8, top + S(3)]], hc);
      for (let x = Math.round(cx - hw * 0.8); x < cx + hw * 0.8; x += 2) p.px(x, top, hl);
      break;
    case 'curlers':
      p.poly([[cx - hw - S(2), headY], [cx - hw - S(2), top], [cx, top - S(5)], [cx + hw + S(2), top], [cx + hw + S(2), headY], [cx + hw, top + S(5)], [cx - hw, top + S(5)]], hc);
      for (let i = 0; i < 4; i++) { p.rect(cx - hw + S(i * 5) - S(1), top - S(4) + (i % 2) * S(2), S(4), S(3), C.teal3); p.hline(cx - hw + S(i * 5) - S(1), top - S(3) + (i % 2) * S(2), S(4), C.teal2); }
      break;
    case 'long':
      p.poly([[cx - hw - S(3), shoulderY + S(6)], [cx - hw - S(3), top + S(2)], [cx - hw * 0.4, top - S(4)], [cx + hw * 0.5, top - S(4)], [cx + hw + S(3), top + S(2)], [cx + hw + S(4), shoulderY + S(6)], [cx + hw - S(1), shoulderY + S(2)], [cx + hw - S(1), top + S(6)], [cx + hw * 0.3, top + S(3)], [cx - hw * 0.6, top + S(5)], [cx - hw + S(1), top + S(8)], [cx - hw + S(1), shoulderY + S(2)]], hc);
      p.line(cx - hw * 0.4, top - S(2), cx + hw * 0.4, top - S(3), hl);
      p.line(cx + hw + S(1), top + S(4), cx + hw + S(2), shoulderY, hl);
      break;
    case 'bun':
      p.poly([[cx - hw - S(1), headY - S(2)], [cx - hw, top], [cx, top - S(3)], [cx + hw, top], [cx + hw + S(1), headY - S(2)], [cx + hw * 0.7, top + S(3)], [cx - hw * 0.7, top + S(3)]], hc);
      p.ellipse(cx + S(1), top - S(5), S(5), S(4), hc);
      p.line(cx - S(2), top - S(7), cx + S(3), top - S(6), hl);
      p.line(cx - hw * 0.5, top - S(1), cx + hw * 0.4, top - S(1), hl);
      break;
    case 'side':
      p.poly([[cx - hw - S(1), headY - S(1)], [cx - hw, top], [cx + hw * 0.2, top - S(3)], [cx + hw + S(1), top + S(1)], [cx + hw + S(1), headY - S(1)], [cx + hw * 0.6, top + S(3)], [cx - hw * 0.5, top + S(4)]], hc);
      p.line(cx - hw * 0.3, top - S(1), cx - hw * 0.4, top + S(3), hd);
      break;
  }

  // ---------- accessories ----------
  if (spec.glasses) {
    const gr = spec.glasses === 'big' ? S(4) : S(3);
    const gc = spec.glasses === 'big' ? C.burg2 : C.amber1;
    for (const sx of [-1, 1]) {
      const gx = cx + sx * eyeDX;
      if (spec.glasses === 'round') { p.frame(gx - gr, eyeY - S(2), gr * 2, gr + S(2), gc); }
      else { p.frame(gx - gr, eyeY - S(3), gr * 2, gr + S(3), gc); }
      p.px(gx - S(1), eyeY - S(1), C.white);
    }
    p.hline(cx - eyeDX + gr, eyeY - S(1), (eyeDX - gr) * 2, gc);
  }
  if (spec.headphones) {
    for (const sx of [-1, 1]) {
      const hx = cx + sx * (nw + S(4));
      p.ellipse(hx, shoulderY - S(1), S(3.2), S(3.6), C.ink);
      p.ellipse(hx, shoulderY - S(1), S(2), S(2.4), C.grey1);
      p.px(hx - S(1), shoulderY - S(2), C.grey2);
    }
    p.line(cx - nw - S(4), shoulderY + S(2), cx - S(2), shoulderY + S(6), C.grey1);
    p.line(cx + nw + S(4), shoulderY + S(2), cx + S(2), shoulderY + S(6), C.grey1);
  }
  if (spec.earrings) {
    p.rect(cx - hw - S(1), earY + S(4), S(2), S(2), C.amber3);
    p.rect(cx + hw - S(1), earY + S(4), S(2), S(2), C.amber3);
  }
  if (ex.sweat) { p.px(cx + sh * (hw - S(2)), headY - S(5), C.cyan2); p.px(cx + sh * (hw - S(2)), headY - S(4), C.teal4); }

  // ---------- final lighting ----------
  // shadow side falls off into darkness, rim light on the far edge
  p.shade(sh > 0 ? Math.round(cx + hw * 0.3) : 0, 0, sh > 0 ? W - Math.round(cx + hw * 0.3) : Math.round(cx - hw * 0.3), H, -1.1, sh > 0 ? 'left' : 'right');
  rimLight(p, spec.rim, sh);
  p.shade(0, H - S(14), W, S(14), -1.4, 'up');
  if (spec.outfit === 'shadow') p.shade(0, 0, W, H, -2.5);
  return p;
}

/** One-pixel rim along the edge of the silhouette on the shadow side. */
function rimLight(p: PixelCanvas, ramp: RampName, side: number) {
  const copy = p.buf.slice();
  for (let y = 0; y < p.h; y++) {
    if (side > 0) {
      for (let x = p.w - 1; x >= 0; x--) if (copy[y * p.w + x] >>> 24) { if (y % 7 !== 3) p.px(x, y, RAMPS[ramp][4]); break; }
    } else {
      for (let x = 0; x < p.w; x++) if (copy[y * p.w + x] >>> 24) { if (y % 7 !== 3) p.px(x, y, RAMPS[ramp][4]); break; }
    }
  }
}

// ---------------- the cast ----------------
const E = (o: Partial<Expr>): Expr => ({ ...DEF, ...o });

export const CAST: CharSpec[] = [
  {
    key: 'reed', skin: 4, headW: 21, headH: 27, jaw: 0.8, neckW: 9, hair: 'messy', hairRamp: 'beige', hairLvl: 1,
    brows: 1, eyeColor: C.teal, nose: 'long', stubble: true, wrinkles: 2,
    outfit: 'trench', shirt: C.beige2, tie: C.burg2, keyLight: 'amber', keySide: -1, rim: 'teal', shoulders: 48,
    emotions: {
      neutral: E({}), tired: E({ brow: 'sad', eyes: 'narrow' }), angry: E({ brow: 'angry', mouth: 'tight' }),
      surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }), smirk: E({ brow: 'skeptic', mouth: 'smirk' }),
      think: E({ brow: 'skeptic', eyes: 'down' }),
    },
  },
  {
    key: 'brice', skin: 3, headW: 25, headH: 27, jaw: 1, neckW: 13, hair: 'crew', hairRamp: 'grey', hairLvl: 4,
    brows: 2, browRamp: 'grey', browLvl: 3, eyeColor: C.navy2, nose: 'broad', wrinkles: 2, mustache: true,
    outfit: 'uniform', shirt: C.steel, tie: C.navy, keyLight: 'amber', keySide: 1, rim: 'amber', shoulders: 54,
    emotions: {
      neutral: E({ brow: 'flat' }), angry: E({ brow: 'angry', mouth: 'tight' }), tired: E({ brow: 'sad', eyes: 'down' }),
      skeptic: E({ brow: 'skeptic', mouth: 'frown' }), surprised: E({ brow: 'raised', eyes: 'wide' }),
    },
  },
  {
    key: 'frank', skin: 4, headW: 23, headH: 26, jaw: 0.5, neckW: 11, hair: 'bald', hairRamp: 'grey', hairLvl: 4,
    brows: 2, browRamp: 'grey', browLvl: 3, eyeColor: C.burg, nose: 'broad', wrinkles: 2, mustache: true,
    outfit: 'cardigan', shirt: C.beige, headphones: true, keyLight: 'neon', keySide: 1, rim: 'neon', shoulders: 50,
    emotions: {
      neutral: E({}), smirk: E({ brow: 'skeptic', mouth: 'smirk' }), nervous: E({ brow: 'sad', eyes: 'left', mouth: 'tight', sweat: true }),
      angry: E({ brow: 'angry', mouth: 'open' }), surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }), broken: E({ brow: 'sad', eyes: 'down', mouth: 'frown' }),
    },
  },
  {
    key: 'evelyn', skin: 5, headW: 19, headH: 25, jaw: 0.2, neckW: 7, hair: 'bob', hairRamp: 'navy', hairLvl: 1,
    brows: 1, eyeColor: C.teal3, nose: 'small', lips: C.burg2, earrings: true,
    outfit: 'redcoat', shirt: C.ink, keyLight: 'teal', keySide: -1, rim: 'neon', shoulders: 40,
    emotions: {
      neutral: E({}), smirk: E({ mouth: 'smirk', eyes: 'narrow' }), sad: E({ brow: 'sad', eyes: 'down' }),
      afraid: E({ brow: 'sad', eyes: 'wide', mouth: 'open' }), cold: E({ brow: 'skeptic', eyes: 'narrow', mouth: 'tight' }),
    },
  },
  {
    key: 'cole', skin: 5, headW: 19, headH: 29, jaw: 0.4, neckW: 8, hair: 'slick', hairRamp: 'navy', hairLvl: 3,
    brows: 1, eyeColor: C.grey, nose: 'long', glasses: 'round', wrinkles: 1,
    outfit: 'lab', shirt: C.grey3, tie: C.teal, keyLight: 'teal', keySide: 1, rim: 'cyan', shoulders: 44,
    emotions: {
      neutral: E({}), cold: E({ brow: 'skeptic', mouth: 'tight' }), nervous: E({ brow: 'sad', eyes: 'right', mouth: 'tight', sweat: true }),
      surprised: E({ brow: 'raised', eyes: 'wide' }), sad: E({ brow: 'sad', eyes: 'down', mouth: 'frown' }),
    },
  },
  {
    key: 'ida', skin: 5, headW: 20, headH: 24, jaw: 0.2, neckW: 8, hair: 'curlers', hairRamp: 'grey', hairLvl: 5, headY: 1,
    brows: 1, browRamp: 'grey', browLvl: 4, eyeColor: C.navy2, nose: 'small', glasses: 'big', wrinkles: 2, lips: C.burg2,
    outfit: 'housecoat', shirt: C.burg, scarf: undefined, keyLight: 'amber', keySide: 1, rim: 'teal', shoulders: 42,
    emotions: {
      neutral: E({}), worried: E({ brow: 'sad', mouth: 'frown' }), offended: E({ brow: 'angry', mouth: 'tight' }),
      surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }), sly: E({ brow: 'skeptic', mouth: 'smirk', eyes: 'left' }),
    },
  },
  // ------------------------------------------------ «Дело о потерянной конверсии»
  {
    key: 'mike', skin: 4, headW: 20, headH: 26, jaw: 0.7, neckW: 9, hair: 'side', hairRamp: 'navy', hairLvl: 1,
    brows: 2, eyeColor: C.amber1, nose: 'long', stubble: true, glasses: 'round', wrinkles: 1,
    outfit: 'sweater', shirt: C.beige2, tie: C.beige3, keyLight: 'cyan', keySide: -1, rim: 'amber', shoulders: 46,
    emotions: {
      neutral: E({}), smirk: E({ brow: 'skeptic', mouth: 'smirk' }), think: E({ brow: 'skeptic', eyes: 'down' }),
      tired: E({ brow: 'sad', eyes: 'narrow' }), surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }), angry: E({ brow: 'angry', mouth: 'tight' }),
    },
  },
  {
    key: 'dina', skin: 5, headW: 19, headH: 25, jaw: 0.3, neckW: 7, hair: 'bun', hairRamp: 'amber', hairLvl: 2,
    brows: 1, eyeColor: C.teal2, nose: 'small', lips: C.red, earrings: true,
    outfit: 'blouse', shirt: C.amber3, keyLight: 'amber', keySide: 1, rim: 'cyan', shoulders: 40,
    emotions: {
      neutral: E({}), excited: E({ brow: 'raised', eyes: 'wide', mouth: 'wide' }), angry: E({ brow: 'angry', mouth: 'tight' }),
      smirk: E({ mouth: 'smirk' }), worried: E({ brow: 'sad', mouth: 'frown' }), surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }),
    },
  },
  {
    key: 'lev', skin: 4, headW: 22, headH: 27, jaw: 0.5, neckW: 10, hair: 'bald', hairRamp: 'grey', hairLvl: 3,
    brows: 2, browRamp: 'grey', browLvl: 3, eyeColor: C.navy2, nose: 'broad', glasses: 'big', wrinkles: 1, mustache: true,
    outfit: 'cardigan', shirt: C.steel, keyLight: 'teal', keySide: 1, rim: 'teal', shoulders: 48,
    emotions: {
      neutral: E({}), smug: E({ brow: 'skeptic', mouth: 'smirk', eyes: 'narrow' }), nervous: E({ brow: 'sad', eyes: 'left', mouth: 'tight', sweat: true }),
      surprised: E({ brow: 'raised', eyes: 'wide' }), broken: E({ brow: 'sad', eyes: 'down', mouth: 'frown' }),
    },
  },
  {
    key: 'margo', skin: 3, headW: 19, headH: 25, jaw: 0.3, neckW: 7, hair: 'long', hairRamp: 'grey', hairLvl: 5,
    brows: 1, browRamp: 'grey', browLvl: 3, eyeColor: C.teal3, nose: 'small', wrinkles: 1, earrings: true,
    outfit: 'cardigan', shirt: C.burg2, keyLight: 'amber', keySide: -1, rim: 'teal', shoulders: 40,
    emotions: {
      neutral: E({}), smile: E({ mouth: 'smirk', eyes: 'narrow' }), think: E({ brow: 'skeptic', eyes: 'left' }),
      stern: E({ brow: 'angry', mouth: 'tight' }), surprised: E({ brow: 'raised', eyes: 'wide' }),
    },
  },
  {
    key: 'taras', skin: 4, headW: 20, headH: 26, jaw: 0.6, neckW: 9, hair: 'messy', hairRamp: 'amber', hairLvl: 1,
    brows: 1, eyeColor: C.grey2, nose: 'long', stubble: true, headphones: true,
    outfit: 'hoodie', shirt: C.grey1, keyLight: 'cyan', keySide: 1, rim: 'neon', shoulders: 46,
    emotions: {
      neutral: E({ eyes: 'narrow' }), smirk: E({ brow: 'skeptic', mouth: 'smirk' }), annoyed: E({ brow: 'angry', eyes: 'narrow', mouth: 'tight' }),
      surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }), think: E({ brow: 'skeptic', eyes: 'down' }),
    },
  },
  {
    key: 'belsky', skin: 4, headW: 22, headH: 27, jaw: 0.9, neckW: 11, hair: 'slick', hairRamp: 'grey', hairLvl: 4,
    brows: 2, browRamp: 'grey', browLvl: 3, eyeColor: C.navy, nose: 'broad', wrinkles: 1,
    outfit: 'suit', shirt: C.paper, tie: C.red, keyLight: 'amber', keySide: -1, rim: 'cyan', shoulders: 52,
    emotions: {
      neutral: E({}), smile: E({ mouth: 'wide', eyes: 'narrow' }), skeptic: E({ brow: 'skeptic', mouth: 'frown' }),
      angry: E({ brow: 'angry', mouth: 'open' }), nervous: E({ brow: 'sad', eyes: 'right', mouth: 'tight', sweat: true }),
    },
  },
  {
    key: 'plum', skin: 5, headW: 24, headH: 26, jaw: 0.6, neckW: 13, hair: 'crew', hairRamp: 'grey', hairLvl: 5,
    brows: 2, browRamp: 'grey', browLvl: 4, eyeColor: C.grey, nose: 'broad', wrinkles: 2,
    outfit: 'suit', shirt: C.beige3, tie: C.amber2, keyLight: 'amber', keySide: 1, rim: 'burg', shoulders: 56,
    emotions: {
      neutral: E({}), proud: E({ brow: 'raised', mouth: 'smirk', eyes: 'narrow' }), angry: E({ brow: 'angry', mouth: 'open' }),
      confused: E({ brow: 'sad', eyes: 'left', mouth: 'open' }),
    },
  },
  {
    key: 'valya', skin: 5, headW: 20, headH: 24, jaw: 0.2, neckW: 8, hair: 'bun', hairRamp: 'grey', hairLvl: 5, headY: 1,
    brows: 1, browRamp: 'grey', browLvl: 4, eyeColor: C.teal2, nose: 'small', glasses: 'big', wrinkles: 2, lips: C.burg2,
    outfit: 'sweater', shirt: C.teal3, keyLight: 'amber', keySide: -1, rim: 'teal', shoulders: 42,
    emotions: {
      neutral: E({}), smile: E({ mouth: 'smirk', eyes: 'narrow' }), worried: E({ brow: 'sad', mouth: 'frown' }),
      offended: E({ brow: 'angry', mouth: 'tight' }), surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }),
    },
  },
  {
    key: 'kirill', skin: 3, headW: 19, headH: 25, jaw: 0.4, neckW: 8, hair: 'crew', hairRamp: 'navy', hairLvl: 0,
    brows: 1, eyeColor: C.ink, nose: 'small', earrings: false,
    outfit: 'hoodie', shirt: C.amber2, keyLight: 'neon', keySide: -1, rim: 'cyan', shoulders: 44,
    emotions: {
      neutral: E({}), smirk: E({ mouth: 'smirk' }), bored: E({ eyes: 'narrow', mouth: 'tight' }), surprised: E({ brow: 'raised', eyes: 'wide', mouth: 'open' }),
    },
  },
  {
    key: 'sergey', skin: 3, headW: 22, headH: 26, jaw: 0.8, neckW: 11, hair: 'crew', hairRamp: 'navy', hairLvl: 1,
    brows: 2, eyeColor: C.amber0, nose: 'broad', stubble: true, mustache: true, wrinkles: 1,
    outfit: 'trench', shirt: C.grey2, keyLight: 'amber', keySide: 1, rim: 'teal', shoulders: 52,
    emotions: {
      neutral: E({}), angry: E({ brow: 'angry', mouth: 'open' }), tired: E({ brow: 'sad', eyes: 'narrow' }),
      smirk: E({ brow: 'skeptic', mouth: 'smirk' }), confused: E({ brow: 'sad', eyes: 'down', mouth: 'open' }),
    },
  },
  {
    key: 'mitya', skin: 5, headW: 19, headH: 25, jaw: 0.5, neckW: 8, hair: 'slick', hairRamp: 'amber', hairLvl: 3,
    brows: 1, eyeColor: C.teal3, nose: 'small',
    outfit: 'suit', shirt: C.cyan2, tie: C.neon, keyLight: 'cyan', keySide: 1, rim: 'neon', shoulders: 42,
    emotions: { neutral: E({ mouth: 'smirk' }), excited: E({ brow: 'raised', eyes: 'wide', mouth: 'wide' }), confused: E({ brow: 'sad', mouth: 'open' }) },
  },
  {
    key: 'voice', skin: 2, headW: 21, headH: 27, jaw: 0.6, neckW: 9, hair: 'side', hairRamp: 'navy', hairLvl: 0,
    brows: 1, eyeColor: C.ink, nose: 'long', outfit: 'shadow', shirt: C.ink, keyLight: 'neon', keySide: 1, rim: 'burg', shoulders: 46,
    emotions: { neutral: E({ eyes: 'closed' }) },
  },
];

export const PORTRAIT_FRAMES: Record<string, Record<string, number>> = {};

/** Generate sheets: portrait_<key> (56x64) and bust_<key> (112x128). Frames: emo, emo_talk, emo_blink. */
export function genPortraits(scene: Phaser.Scene) {
  for (const spec of CAST) {
    const names: string[] = [];
    const small: PixelCanvas[] = [], big: PixelCanvas[] = [];
    for (const [emo, ex] of Object.entries(spec.emotions)) {
      const variants: [string, Expr][] = [
        [emo, ex],
        [emo + '_talk', { ...ex, mouth: ex.mouth === 'open' || ex.mouth === 'wide' ? 'closed' : 'open' }],
        [emo + '_blink', { ...ex, eyes: 'closed' }],
      ];
      for (const [n, e] of variants) {
        names.push(n);
        small.push(paintPortrait(spec, e, 1));
        big.push(paintPortrait(spec, e, 2));
      }
    }
    addSheet(scene, 'portrait_' + spec.key, small);
    addSheet(scene, 'bust_' + spec.key, big);
    PORTRAIT_FRAMES[spec.key] = Object.fromEntries(names.map((n, i) => [n, i]));
  }
}
