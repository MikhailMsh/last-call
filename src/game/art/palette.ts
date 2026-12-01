// LAST CALL master palette. Every pixel in the game comes from these ramps.
// Ramps go dark -> light. Lighting operations move colours along a ramp
// or across ramps at the same level (e.g. a navy wall lit by an amber lamp).

export const RAMPS = {
  navy:  ['#05060c', '#0a0f20', '#121a34', '#1c2650', '#2a3a6c', '#3e528a', '#6a80b2'],
  teal:  ['#05090c', '#0f2228', '#1a3a40', '#2c5a5c', '#4a8582', '#84b4a6', '#c4e0d0'],
  burg:  ['#0a0508', '#220c16', '#3e1426', '#651f36', '#94303a', '#c4504a', '#ec8a6e'],
  amber: ['#0c0805', '#2e1c0e', '#5a3414', '#9a5a1e', '#d8902e', '#f2c25a', '#fff0b4'],
  beige: ['#0a0908', '#2a241f', '#4a4036', '#7a6a56', '#a8957a', '#d2c3a2', '#eee6d0'],
  grey:  ['#07070a', '#1c1c24', '#33333e', '#55555f', '#7c7c88', '#b0b0ba', '#e6e6ea'],
  skin:  ['#0c0706', '#2c1814', '#56322a', '#86503e', '#b4765a', '#d8a080', '#f2c8a8'],
  neon:  ['#0a0610', '#2a0c2a', '#5a1446', '#a02a64', '#e04a7a', '#ff86a8', '#ffd0dc'],
  cyan:  ['#05090c', '#0c2a34', '#14505c', '#208890', '#46c0c8', '#8ae8e8', '#dcffff'],
} as const;

export type RampName = keyof typeof RAMPS;

export const C = {
  ink: RAMPS.navy[0], night: RAMPS.navy[1], navy: RAMPS.navy[2], navy2: RAMPS.navy[3],
  blue: RAMPS.navy[4], blue2: RAMPS.navy[5], steel: RAMPS.navy[6],
  teal0: RAMPS.teal[1], teal: RAMPS.teal[2], teal2: RAMPS.teal[3], teal3: RAMPS.teal[4], teal4: RAMPS.teal[5], mint: RAMPS.teal[6],
  burg0: RAMPS.burg[1], burg: RAMPS.burg[2], burg2: RAMPS.burg[3], red: RAMPS.burg[4], red2: RAMPS.burg[5], salmon: RAMPS.burg[6],
  amber0: RAMPS.amber[1], amber1: RAMPS.amber[2], amber: RAMPS.amber[3], amber2: RAMPS.amber[4], amber3: RAMPS.amber[5], amber4: RAMPS.amber[6],
  beige0: RAMPS.beige[1], beige1: RAMPS.beige[2], beige: RAMPS.beige[3], beige2: RAMPS.beige[4], beige3: RAMPS.beige[5], paper: RAMPS.beige[6],
  grey0: RAMPS.grey[1], grey1: RAMPS.grey[2], grey: RAMPS.grey[3], grey2: RAMPS.grey[4], grey3: RAMPS.grey[5], white: RAMPS.grey[6],
  skin: RAMPS.skin[4], skin2: RAMPS.skin[3],
  neon: RAMPS.neon[4], neon2: RAMPS.neon[5], cyan: RAMPS.cyan[4], cyan2: RAMPS.cyan[5],
};

export function hex(c: string): number {
  return parseInt(c.slice(1), 16);
}

/** Phaser-friendly 0xRRGGBB */
export function tint(c: string): number {
  return hex(c);
}

// Lookup: packed ABGR (canvas little-endian Uint32) -> [ramp, level]
export const LOOKUP = new Map<number, [RampName, number]>();
export function packABGR(c: string): number {
  const n = hex(c);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
for (const name of Object.keys(RAMPS) as RampName[]) {
  RAMPS[name].forEach((c, i) => {
    const k = packABGR(c);
    if (!LOOKUP.has(k)) LOOKUP.set(k, [name, i]);
  });
}

/**
 * Text legibility: dark ramp steps look fine as pixels but disappear as 5px
 * letters on a navy panel. Any text colour goes through this map so even
 * hints and disabled items keep a readable contrast.
 */
const READABLE: Record<string, string> = {
  [RAMPS.grey[1]]: RAMPS.grey[4], [RAMPS.grey[2]]: RAMPS.grey[4], [RAMPS.grey[3]]: RAMPS.grey[4], [RAMPS.grey[4]]: RAMPS.grey[5],
  [RAMPS.beige[1]]: RAMPS.beige[5], [RAMPS.beige[2]]: RAMPS.beige[4], [RAMPS.beige[3]]: RAMPS.beige[4],
  [RAMPS.beige[4]]: RAMPS.beige[5], [RAMPS.beige[5]]: RAMPS.beige[6],
  [RAMPS.burg[2]]: RAMPS.burg[5], [RAMPS.burg[3]]: RAMPS.burg[5], [RAMPS.burg[4]]: RAMPS.burg[5],
  [RAMPS.amber[2]]: RAMPS.amber[4], [RAMPS.amber[3]]: RAMPS.amber[4],
  [RAMPS.teal[2]]: RAMPS.teal[5], [RAMPS.teal[3]]: RAMPS.teal[5], [RAMPS.teal[4]]: RAMPS.teal[5], [RAMPS.teal[5]]: RAMPS.teal[6],
  [RAMPS.navy[3]]: RAMPS.navy[6], [RAMPS.navy[4]]: RAMPS.navy[6], [RAMPS.navy[5]]: RAMPS.navy[6],
};
export const readable = (c: string) => READABLE[c] ?? c;
