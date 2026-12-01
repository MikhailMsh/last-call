import Phaser from 'phaser';
import tinyCyr from '@fontsource/tiny5/files/tiny5-cyrillic-400-normal.woff2?url';
import tinyLat from '@fontsource/tiny5/files/tiny5-latin-400-normal.woff2?url';
import psCyr from '@fontsource/press-start-2p/files/press-start-2p-cyrillic-400-normal.woff2?url';
import psLat from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url';
import ptCyr from '@fontsource/pt-sans/files/pt-sans-cyrillic-400-normal.woff2?url';
import ptLat from '@fontsource/pt-sans/files/pt-sans-latin-400-normal.woff2?url';
import ptCyrB from '@fontsource/pt-sans/files/pt-sans-cyrillic-700-normal.woff2?url';
import ptLatB from '@fontsource/pt-sans/files/pt-sans-latin-700-normal.woff2?url';

// Readable text: PT Sans (OFL, designed for Cyrillic) rendered as vector text
// at the full canvas resolution. Pixel fonts stay for headings and signage.
export const VFAMILY = '"LCSans", "PT Sans", Arial, sans-serif';
/** Vector text styles: size in art pixels and weight. */
export const VSTYLE: Record<string, { size: number; bold: boolean; line: number }> = {
  body: { size: 8, bold: false, line: 11 },
  bodyB: { size: 8, bold: true, line: 11 },
  sm: { size: 7, bold: false, line: 10 },
  md: { size: 9, bold: false, line: 12 },
  mdB: { size: 9, bold: true, line: 12 },
  lg: { size: 11, bold: false, line: 14 },
  lgB: { size: 11, bold: true, line: 14 },
};
export const isVector = (key: string) => key in VSTYLE;
let mctx: CanvasRenderingContext2D | null = null;
const mcache = new Map<string, number>();
function vmeasure(text: string, key: string) {
  const st = VSTYLE[key];
  const ck = key + '|' + text;
  const hit = mcache.get(ck);
  if (hit !== undefined) return hit;
  if (!mctx) mctx = document.createElement('canvas').getContext('2d')!;
  mctx.font = `${st.bold ? 700 : 400} ${st.size * 10}px ${VFAMILY}`;
  const w = mctx.measureText(text).width / 10;
  if (mcache.size > 20000) mcache.clear();
  mcache.set(ck, w);
  return w;
}

// Pixel fonts (SIL OFL): Tiny5 for body copy, Press Start 2P for headings.
// They are rasterised once at their native pixel size, thresholded to 1-bit
// and registered as Phaser bitmap fonts, so every glyph sits on the 384x216 grid.

const CHARSET =
  ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~' +
  'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя«»—–…№©·';

export interface Glyph { x: number; y: number; w: number; h: number; adv: number; mask: Uint8Array; }
export interface BakedFont { key: string; lineHeight: number; glyphs: Map<string, Glyph>; canvas: HTMLCanvasElement; }

export const FONTS: Record<string, BakedFont> = {};

async function load(family: string, urls: string[]) {
  for (const u of urls) {
    const f = new FontFace(family, `url(${u})`);
    await f.load();
    (document.fonts as any).add(f);
  }
}

function bake(key: string, family: string, size: number, spacing: number, lineGap: number): BakedFont {
  const cell = size * 2;
  const tmp = document.createElement('canvas');
  tmp.width = cell * 2; tmp.height = cell;
  const g = tmp.getContext('2d', { willReadFrequently: true })!;
  g.font = `${size}px "${family}"`;
  g.textBaseline = 'alphabetic';
  const baseline = Math.round(size * 1.2);
  // First pass: find vertical extent of all glyphs.
  const raw: { ch: string; data: Uint8Array; adv: number; minX: number; maxX: number }[] = [];
  let top = cell, bottom = 0;
  for (const ch of CHARSET) {
    g.clearRect(0, 0, tmp.width, tmp.height);
    g.fillStyle = '#fff';
    g.fillText(ch, 2, baseline);
    const d = g.getImageData(0, 0, tmp.width, tmp.height).data;
    const data = new Uint8Array(tmp.width * tmp.height);
    let minX = tmp.width, maxX = -1;
    for (let y = 0; y < tmp.height; y++) for (let x = 0; x < tmp.width; x++) {
      if (d[(y * tmp.width + x) * 4 + 3] > 110) {
        data[y * tmp.width + x] = 1;
        top = Math.min(top, y); bottom = Math.max(bottom, y);
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      }
    }
    const adv = Math.round(g.measureText(ch).width);
    raw.push({ ch, data, adv, minX, maxX });
  }
  // Hand-drawn guillemets: the pixel fonts lack « » and the fallback looks like "<<".
  const xr = raw.find((r) => r.ch === (key === 'head' ? 'X' : 'x'))!;
  let xt = cell, xb = 0;
  for (let y = 0; y < tmp.height; y++) for (let x = 0; x < tmp.width; x++) if (xr.data[y * tmp.width + x]) { xt = Math.min(xt, y); xb = Math.max(xb, y); }
  const cy = Math.round((xt + xb) / 2);
  const pat: Record<string, string[]> = { '«': ['.#.#', '#.#.', '.#.#'], '»': ['#.#.', '.#.#', '#.#.'] };
  for (const r of raw) {
    const pt = pat[r.ch];
    if (!pt) continue;
    r.data.fill(0);
    pt.forEach((row, dy) => [...row].forEach((c, dx) => { if (c === '#') r.data[(cy - 1 + dy) * tmp.width + 2 + dx] = 1; }));
    r.minX = 2; r.maxX = 5; r.adv = 5;
  }
  // Use the cap/accent-free extent based on 'Й' and 'у' so glyph rows are consistent.
  const h = bottom - top + 1;
  const cols = 24;
  const cw = cell + 2;
  const rows = Math.ceil(raw.length / cols);
  const atlas = document.createElement('canvas');
  atlas.width = cols * cw; atlas.height = rows * (h + 2);
  const ag = atlas.getContext('2d')!;
  const img = ag.createImageData(atlas.width, atlas.height);
  const glyphs = new Map<string, Glyph>();
  raw.forEach((r, idx) => {
    const ox = (idx % cols) * cw, oy = Math.floor(idx / cols) * (h + 2);
    // Glyph box starts at x=2 (draw origin) so bearings are kept.
    const startX = r.ch === ' ' ? 2 : Math.min(2, r.minX);
    const w = r.ch === ' ' ? Math.max(1, r.adv) : Math.max(r.maxX, 2 + r.adv - 1) - startX + 1;
    const mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = r.data[(y + top) * tmp.width + (x + startX)];
      if (v) {
        mask[y * w + x] = 1;
        const p = ((oy + y) * atlas.width + ox + x) * 4;
        img.data[p] = img.data[p + 1] = img.data[p + 2] = 255; img.data[p + 3] = 255;
      }
    }
    glyphs.set(r.ch, { x: ox, y: oy, w, h, adv: r.adv + spacing, mask });
  });
  ag.putImageData(img, 0, 0);
  const missing = raw.filter((r) => r.ch !== ' ' && r.maxX < 0).map((r) => r.ch).join('');
  if (missing) console.warn('font', key, 'missing glyphs:', missing);
  const font: BakedFont = { key, lineHeight: h + lineGap, glyphs, canvas: atlas };
  FONTS[key] = font;
  return font;
}

export async function bakeFonts() {
  await load('LCTiny', [tinyLat, tinyCyr]);
  await load('LCPress', [psLat, psCyr]);
  for (const [u, w] of [[ptLat, '400'], [ptCyr, '400'], [ptLatB, '700'], [ptCyrB, '700']] as const) {
    const f = new FontFace('LCSans', `url(${u})`, { weight: w });
    await f.load(); (document.fonts as any).add(f);
  }
  bake('pix', 'LCTiny', 8, 0, 3);
  bake('head', 'LCPress', 8, 0, 3);
}

/** Register baked fonts with a Phaser scene's texture + bitmap-font caches. */
export function registerFonts(scene: Phaser.Scene) {
  for (const f of Object.values(FONTS)) {
    if (scene.textures.exists('font_' + f.key)) continue;
    const tex = scene.textures.addCanvas('font_' + f.key, f.canvas)!;
    const W = f.canvas.width, H = f.canvas.height;
    const chars: Record<number, any> = {};
    f.glyphs.forEach((g, ch) => {
      const code = ch.charCodeAt(0);
      chars[code] = {
        x: g.x, y: g.y, width: g.w, height: g.h,
        centerX: Math.floor(g.w / 2), centerY: Math.floor(g.h / 2),
        xOffset: 0, yOffset: 0, xAdvance: g.adv, data: {}, kerning: {},
        u0: g.x / W, v0: g.y / H, u1: (g.x + g.w) / W, v1: (g.y + g.h) / H,
      };
      if (g.w && g.h) {
        const fr = tex.add(ch, 0, g.x, g.y, g.w, g.h);
        fr?.setUVs(g.w, g.h, g.x / W, g.y / H, (g.x + g.w) / W, (g.y + g.h) / H);
      }
    });
    scene.cache.bitmapFont.add(f.key, {
      data: { font: f.key, size: f.lineHeight, lineHeight: f.lineHeight, chars },
      texture: 'font_' + f.key, frame: null,
    } as any);
  }
}

export function measure(text: string, key = 'body'): number {
  if (isVector(key)) return vmeasure(text, key);
  const f = FONTS[key];
  let w = 0;
  for (const ch of text) w += f.glyphs.get(ch)?.adv ?? f.glyphs.get('?')!.adv;
  return w;
}

/** Greedy word wrap in pixels using real glyph advances. */
export function wrap(text: string, maxW: number, key = 'body'): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (measure(test, key) > maxW && line) { out.push(line); line = word; }
      else line = test;
    }
    out.push(line);
  }
  return out;
}

/** Draw text straight into a PixelCanvas-like target (used for in-world signage). */
export function drawTextMask(
  target: { mask: (m: Uint8Array, w: number, h: number, x: number, y: number, c: string) => void },
  text: string, x: number, y: number, color: string, key = 'body',
) {
  const f = FONTS[key === 'body' ? 'pix' : key];
  let cx = x;
  for (const ch of text) {
    const g = f.glyphs.get(ch);
    if (!g) { cx += 4; continue; }
    target.mask(g.mask, g.w, g.h, cx, y, color);
    cx += g.adv;
  }
  return cx - x;
}
