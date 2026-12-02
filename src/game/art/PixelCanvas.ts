import { LOOKUP, RAMPS, RampName, packABGR } from './palette';

const BAYER = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

export function bayer(x: number, y: number): number {
  return BAYER[(y & 3) * 4 + (x & 3)];
}

/** Small seeded PRNG so every generated asset is identical on every run. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  const f = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return {
    next: f,
    int: (a: number, b: number) => a + Math.floor(f() * (b - a + 1)),
    pick: <T,>(arr: readonly T[]) => arr[Math.floor(f() * arr.length)],
    chance: (p: number) => f() < p,
  };
}

export type Pt = [number, number];

/**
 * A palette-locked pixel canvas. All drawing snaps to integer pixels and every
 * colour is a palette colour, so lighting can move colours along ramps.
 */
export class PixelCanvas {
  readonly w: number;
  readonly h: number;
  readonly buf: Uint32Array;
  private img: ImageData;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.img = this.ctx.createImageData(w, h);
    this.buf = new Uint32Array(this.img.data.buffer);
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.buf[y * this.w + x];
  }

  setRaw(x: number, y: number, v: number) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.buf[y * this.w + x] = v;
  }

  px(x: number, y: number, c: string) {
    this.setRaw(x, y, packABGR(c));
  }

  clear() { this.buf.fill(0); }

  rect(x: number, y: number, w: number, h: number, c: string) {
    const v = packABGR(c);
    const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + w)), y1 = Math.min(this.h, Math.round(y + h));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.buf[j * this.w + i] = v;
  }

  /** Ordered-dither mix of two colours; t=0 -> a, t=1 -> b */
  rectD(x: number, y: number, w: number, h: number, a: string, b: string, t: number) {
    const va = packABGR(a), vb = packABGR(b);
    for (let j = Math.round(y); j < Math.round(y + h); j++)
      for (let i = Math.round(x); i < Math.round(x + w); i++)
        this.setRaw(i, j, bayer(i, j) < t ? vb : va);
  }

  /** Vertical dithered gradient through a list of colours. */
  gradV(x: number, y: number, w: number, h: number, stops: string[]) {
    const vs = stops.map(packABGR);
    const n = vs.length - 1;
    for (let j = 0; j < h; j++) {
      const t = (j / Math.max(1, h - 1)) * n;
      const k = Math.min(n - 1, Math.floor(t));
      const f = t - k;
      for (let i = 0; i < w; i++) {
        const X = x + i, Y = y + j;
        this.setRaw(X, Y, f >= 0.5 ? vs[k + 1] : vs[k]);
      }
    }
  }

  gradH(x: number, y: number, w: number, h: number, stops: string[]) {
    const vs = stops.map(packABGR);
    const n = vs.length - 1;
    for (let i = 0; i < w; i++) {
      const t = (i / Math.max(1, w - 1)) * n;
      const k = Math.min(n - 1, Math.floor(t));
      const f = t - k;
      for (let j = 0; j < h; j++) {
        const X = x + i, Y = y + j;
        this.setRaw(X, Y, f >= 0.5 ? vs[k + 1] : vs[k]);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    const v = packABGR(c);
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.setRaw(x0, y0, v);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  hline(x: number, y: number, w: number, c: string) { this.rect(x, y, w, 1, c); }
  vline(x: number, y: number, h: number, c: string) { this.rect(x, y, 1, h, c); }

  /** Outline-only rectangle */
  frame(x: number, y: number, w: number, h: number, c: string) {
    this.hline(x, y, w, c); this.hline(x, y + h - 1, w, c);
    this.vline(x, y, h, c); this.vline(x + w - 1, y, h, c);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: string) {
    const v = packABGR(c);
    for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++)
      for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
        const dx = (i + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.setRaw(i, j, v);
      }
  }

  /** Scanline polygon fill (even-odd). */
  poly(pts: Pt[], c: string) {
    const v = packABGR(c);
    let minY = Infinity, maxY = -Infinity;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const yc = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
          xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.setRaw(x, y, v);
      }
    }
  }

  /** Re-light pixels. shift>0 brightens along the target ramp, shift<0 darkens. */
  private relight(x: number, y: number, amount: number, target: RampName | null) {
    const i = y * this.w + x;
    const cur = this.buf[i];
    if (!cur) return;
    const info = LOOKUP.get(cur);
    if (!info) return;
    if (!isFinite(amount)) return;
    const whole = Math.floor(Math.abs(amount));
    const frac = Math.abs(amount) - whole;
    // banded dither: solid steps with a narrow dithered transition, like hand-placed clusters
    const t = frac < 0.38 ? 0 : frac > 0.62 ? 1 : (frac - 0.38) / 0.24;
    let steps = whole + (t >= 0.5 ? 1 : 0); // hard bands: no checker noise
    if (steps === 0) return;
    if (amount < 0) steps = -steps;
    const ramp = target ?? info[0];
    const lvl = Math.max(0, Math.min(6, info[1] + steps));
    this.buf[i] = packABGR(RAMPS[ramp][lvl]);
  }

  relightPx(x: number, y: number, amount: number, target: RampName | null = null) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.relight(x | 0, y | 0, amount, target);
  }

  /** Coloured light only takes over the hue where it is strong; soft dithered edge. */
  private hueGate(x: number, y: number, a: number, target: RampName | null): RampName | null {
    if (!target) return null;
    const t = (Math.abs(a) - 0.9) / 0.6;
    if (t <= 0) return null;
    if (t >= 1) return target;
    return t >= 0.5 ? target : null;
  }

  /** Elliptical pool of light (or shadow if strength<0). */
  light(cx: number, cy: number, rx: number, ry: number, strength: number, target: RampName | null = null, falloff = 1.6) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      if (y < 0 || y >= this.h) continue;
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (x < 0 || x >= this.w) continue;
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d >= 1) continue;
        const a = strength * Math.pow(1 - d, falloff);
        this.relight(x, y, a, this.hueGate(x, y, a, target));
      }
    }
  }

  /** Trapezoid light cone pointing down from (x, y). */
  cone(x: number, y: number, topW: number, botW: number, h: number, strength: number, target: RampName | null) {
    for (let j = 0; j < h; j++) {
      const t = j / h;
      const half = (topW + (botW - topW) * t) / 2;
      for (let i = Math.floor(-half); i <= Math.ceil(half); i++) {
        const edge = Math.max(0, 1 - Math.abs(i) / Math.max(1, half));
        const a = strength * Math.pow(edge, 0.8) * (1 - t * 0.55);
        this.relight(Math.round(x + i), Math.round(y + j), a, this.hueGate(Math.round(x + i), Math.round(y + j), a, target));
      }
    }
  }

  /** Darken/brighten a rectangle with optional vertical falloff. */
  shade(x: number, y: number, w: number, h: number, amount: number, fadeDir: 'none' | 'down' | 'up' | 'left' | 'right' = 'none') {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let a = amount;
      if (fadeDir === 'down') a *= 1 - j / h;
      if (fadeDir === 'up') a *= j / h;
      if (fadeDir === 'right') a *= 1 - i / w;
      if (fadeDir === 'left') a *= i / w;
      const X = x + i, Y = y + j;
      if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      this.relight(X, Y, a, null);
    }
  }

  /** Random speckle texture using palette colours. */
  speckle(x: number, y: number, w: number, h: number, colors: string[], density: number, seed: number) {
    const r = rng(seed);
    const n = Math.floor(w * h * density);
    for (let k = 0; k < n; k++) this.px(x + r.int(0, w - 1), y + r.int(0, h - 1), r.pick(colors));
  }

  /** Copy pixels from another canvas (transparent pixels skipped). */
  blit(src: PixelCanvas, dx: number, dy: number, flipX = false) {
    for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
      const v = src.buf[j * src.w + (flipX ? src.w - 1 - i : i)];
      if (v >>> 24) this.setRaw(dx + i, dy + j, v);
    }
  }

  /** Draw a 1-bit mask (from the baked font) in a colour. */
  mask(mask: Uint8Array, mw: number, mh: number, dx: number, dy: number, c: string) {
    const v = packABGR(c);
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) if (mask[j * mw + i]) this.setRaw(dx + i, dy + j, v);
  }

  /** Outline every opaque pixel's transparent neighbours. */
  outline(c: string) {
    const v = packABGR(c);
    const copy = this.buf.slice();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (copy[y * this.w + x] >>> 24) continue;
      const n = (xx: number, yy: number) => xx >= 0 && yy >= 0 && xx < this.w && yy < this.h && (copy[yy * this.w + xx] >>> 24);
      if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) this.buf[y * this.w + x] = v;
    }
  }

  toCanvas(): HTMLCanvasElement {
    this.ctx.putImageData(this.img, 0, 0);
    return this.canvas;
  }

  clone(): PixelCanvas {
    const c = new PixelCanvas(this.w, this.h);
    c.buf.set(this.buf);
    return c;
  }
}
