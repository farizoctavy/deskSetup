import { type RGB, packRgb } from './palette';

// 4x4 Bayer ordered dithering matrix normalized to [0..15]
const BAYER_4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

// 8x8 Bayer ordered dithering matrix [0..63] for ultra-smooth Pixelquarium-style dot gradients
const BAYER_8 = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
];

// Minimal crisp 3x5 pixel font for tiny diegetic labels (TUKU, book spines)
const TINY_FONT: Record<string, readonly string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['110', '101', '101', '101', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'],
  '.': ['000', '000', '000', '000', '010'],
  ':': ['000', '010', '000', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  ' ': ['000', '000', '000', '000', '000'],
};

export class PixelBuffer {
  readonly width: number;
  readonly height: number;
  readonly offscreen: HTMLCanvasElement;
  readonly offCtx: CanvasRenderingContext2D;
  readonly imageData: ImageData;
  readonly data32: Uint32Array;
  readonly data8: Uint8ClampedArray;
  private clipX0 = 0;
  private clipY0 = 0;
  private clipX1: number;
  private clipY1: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.clipX1 = width;
    this.clipY1 = height;
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = width;
    this.offscreen.height = height;
    const ctx = this.offscreen.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Unable to acquire 2D offscreen context');
    this.offCtx = ctx;
    this.imageData = ctx.createImageData(width, height);
    this.data8 = this.imageData.data;
    this.data32 = new Uint32Array(this.imageData.data.buffer);
  }

  setClip(x: number, y: number, w: number, h: number): void {
    this.clipX0 = Math.max(0, x | 0);
    this.clipY0 = Math.max(0, y | 0);
    this.clipX1 = Math.min(this.width, (x + w) | 0);
    this.clipY1 = Math.min(this.height, (y + h) | 0);
  }

  clearClip(): void {
    this.clipX0 = 0;
    this.clipY0 = 0;
    this.clipX1 = this.width;
    this.clipY1 = this.height;
  }

  bayer4(x: number, y: number): number {
    return (BAYER_4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
  }

  bayer8(x: number, y: number): number {
    return (BAYER_8[((y & 7) << 3) | (x & 7)] + 0.5) / 64;
  }

  px(x: number, y: number, color: RGB): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < this.clipX0 || ix >= this.clipX1 || iy < this.clipY0 || iy >= this.clipY1) return;
    this.data32[iy * this.width + ix] = packRgb(color);
  }

  pxPacked(x: number, y: number, packed: number): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < this.clipX0 || ix >= this.clipX1 || iy < this.clipY0 || iy >= this.clipY1) return;
    this.data32[iy * this.width + ix] = packed;
  }

  blendPx(x: number, y: number, color: RGB, alpha: number): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < this.clipX0 || ix >= this.clipX1 || iy < this.clipY0 || iy >= this.clipY1 || alpha <= 0) return;
    if (alpha >= 1) {
      this.data32[iy * this.width + ix] = packRgb(color);
      return;
    }
    const idx = (iy * this.width + ix) << 2;
    const inv = 1 - alpha;
    this.data8[idx] = (this.data8[idx] * inv + color[0] * alpha) | 0;
    this.data8[idx + 1] = (this.data8[idx + 1] * inv + color[1] * alpha) | 0;
    this.data8[idx + 2] = (this.data8[idx + 2] * inv + color[2] * alpha) | 0;
    this.data8[idx + 3] = 255;
  }

  addLightPx(x: number, y: number, color: RGB, strength: number): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < this.clipX0 || ix >= this.clipX1 || iy < this.clipY0 || iy >= this.clipY1 || strength <= 0) return;
    const idx = (iy * this.width + ix) << 2;
    const nr = this.data8[idx] + color[0] * strength;
    const ng = this.data8[idx + 1] + color[1] * strength;
    const nb = this.data8[idx + 2] + color[2] * strength;
    this.data8[idx] = nr > 255 ? 255 : nr | 0;
    this.data8[idx + 1] = ng > 255 ? 255 : ng | 0;
    this.data8[idx + 2] = nb > 255 ? 255 : nb | 0;
  }

  darkenPx(x: number, y: number, factor: number): void {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < this.clipX0 || ix >= this.clipX1 || iy < this.clipY0 || iy >= this.clipY1) return;
    const idx = (iy * this.width + ix) << 2;
    this.data8[idx] = (this.data8[idx] * factor) | 0;
    this.data8[idx + 1] = (this.data8[idx + 1] * factor) | 0;
    this.data8[idx + 2] = (this.data8[idx + 2] * factor) | 0;
  }

  rect(x: number, y: number, w: number, h: number, color: RGB): void {
    const x0 = Math.max(this.clipX0, x | 0);
    const y0 = Math.max(this.clipY0, y | 0);
    const x1 = Math.min(this.clipX1, (x + w) | 0);
    const y1 = Math.min(this.clipY1, (y + h) | 0);
    if (x0 >= x1 || y0 >= y1) return;
    const packed = packRgb(color);
    for (let yy = y0; yy < y1; yy++) {
      const row = yy * this.width;
      for (let xx = x0; xx < x1; xx++) {
        this.data32[row + xx] = packed;
      }
    }
  }

  rectOutline(x: number, y: number, w: number, h: number, color: RGB): void {
    this.rect(x, y, w, 1, color);
    this.rect(x, y + h - 1, w, 1, color);
    this.rect(x, y, 1, h, color);
    this.rect(x + w - 1, y, 1, h, color);
  }

  rectAlpha(x: number, y: number, w: number, h: number, color: RGB, alpha: number): void {
    const x0 = Math.max(this.clipX0, x | 0);
    const y0 = Math.max(this.clipY0, y | 0);
    const x1 = Math.min(this.clipX1, (x + w) | 0);
    const y1 = Math.min(this.clipY1, (y + h) | 0);
    if (x0 >= x1 || y0 >= y1 || alpha <= 0) return;
    const inv = 1 - alpha;
    const cr = color[0] * alpha;
    const cg = color[1] * alpha;
    const cb = color[2] * alpha;
    for (let yy = y0; yy < y1; yy++) {
      let idx = (yy * this.width + x0) << 2;
      for (let xx = x0; xx < x1; xx++) {
        this.data8[idx] = (this.data8[idx] * inv + cr) | 0;
        this.data8[idx + 1] = (this.data8[idx + 1] * inv + cg) | 0;
        this.data8[idx + 2] = (this.data8[idx + 2] * inv + cb) | 0;
        idx += 4;
      }
    }
  }

  ditherGradV(x: number, y: number, w: number, h: number, stops: readonly RGB[]): void {
    if (stops.length < 2) return;
    const x0 = Math.max(this.clipX0, x | 0);
    const y0 = Math.max(this.clipY0, y | 0);
    const x1 = Math.min(this.clipX1, (x + w) | 0);
    const y1 = Math.min(this.clipY1, (y + h) | 0);
    const packedStops = stops.map((c) => packRgb(c));
    const segs = stops.length - 1;
    const span = Math.max(1, h - 1);

    for (let yy = y0; yy < y1; yy++) {
      const norm = Math.max(0, Math.min(1, (yy - y) / span));
      const scaled = norm * segs;
      const idx = Math.min(segs - 1, scaled | 0);
      const frac = scaled - idx;
      const pA = packedStops[idx];
      const pB = packedStops[idx + 1];
      const row = yy * this.width;
      const bRow = (yy & 7) << 3;
      for (let xx = x0; xx < x1; xx++) {
        const thresh = (BAYER_8[bRow | (xx & 7)] + 0.5) / 64;
        this.data32[row + xx] = frac > thresh ? pB : pA;
      }
    }
  }

  ditherMistBand(
    x: number,
    y: number,
    w: number,
    h: number,
    color: RGB,
    peakDensity: number,
    phaseOffset = 0,
  ): void {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.width, (x + w) | 0);
    const y1 = Math.min(this.height, (y + h) | 0);
    for (let yy = y0; yy < y1; yy++) {
      const ny = (yy - y) / Math.max(1, h);
      const bell = Math.sin(ny * Math.PI);
      const bRow = (yy & 7) << 3;
      for (let xx = x0; xx < x1; xx++) {
        const wave = 0.72 + 0.28 * Math.sin((xx + phaseOffset) * 0.045 + yy * 0.06);
        const density = peakDensity * bell * wave;
        if (density <= 0.02) continue;
        const thresh = (BAYER_8[bRow | (xx & 7)] + 0.5) / 64;
        if (density > thresh) {
          this.blendPx(xx, yy, color, 0.34);
        }
      }
    }
  }

  /**
   * Bayer-dithered radial warm light (core visual link to Pixelquarium's printed-dot gradients)
   */
  ditherRadialGlow(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: RGB,
    strength: number,
    yMin = 0,
    yMax = this.height,
  ): void {
    if (strength <= 0.01) return;
    const x0 = Math.max(0, (cx - rx) | 0);
    const x1 = Math.min(this.width, (cx + rx) | 0);
    const y0 = Math.max(yMin | 0, (cy - ry) | 0);
    const y1 = Math.min(yMax | 0, (cy + ry) | 0);
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);

    for (let yy = y0; yy < y1; yy++) {
      const dy = yy - cy;
      const dy2 = dy * dy * invRy2;
      const bRow = (yy & 7) << 3;
      for (let xx = x0; xx < x1; xx++) {
        const dx = xx - cx;
        const d2 = dx * dx * invRx2 + dy2;
        if (d2 >= 1) continue;
        const falloff = (1 - d2) * (1 - d2);
        const thresh = (BAYER_8[bRow | (xx & 7)] + 0.5) / 64;
        // Quantized dithered glow bands for tactile halftone light falloff
        const levels = falloff * 5;
        const baseLevel = Math.floor(levels);
        const frac = levels - baseLevel;
        const quantized = (baseLevel + (frac > thresh ? 1 : 0)) / 5;
        if (quantized > 0) {
          this.addLightPx(xx, yy, color, quantized * strength);
        }
      }
    }
  }

  /**
   * Fill a convex trapezoid / horizontal-edge quad (top-left, top-right, bottom-right, bottom-left)
   */
  fillTrapezoid(
    topY: number,
    botY: number,
    topX0: number,
    topX1: number,
    botX0: number,
    botX1: number,
    colTop: RGB,
    colBot?: RGB,
  ): void {
    const y0 = Math.max(0, topY | 0);
    const y1 = Math.min(this.height, botY | 0);
    const spanY = Math.max(1, botY - topY);
    const pTop = packRgb(colTop);
    const pBot = colBot ? packRgb(colBot) : pTop;

    for (let yy = y0; yy < y1; yy++) {
      const t = (yy - topY) / spanY;
      const lx = Math.max(0, Math.round(topX0 + (botX0 - topX0) * t));
      const rx = Math.min(this.width, Math.round(topX1 + (botX1 - topX1) * t));
      const row = yy * this.width;
      if (!colBot) {
        for (let xx = lx; xx < rx; xx++) this.data32[row + xx] = pTop;
      } else {
        const bRow = (yy & 7) << 3;
        for (let xx = lx; xx < rx; xx++) {
          const thresh = (BAYER_8[bRow | (xx & 7)] + 0.5) / 64;
          this.data32[row + xx] = t > thresh ? pBot : pTop;
        }
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: RGB): void {
    const x0 = Math.max(this.clipX0, (cx - rx) | 0);
    const x1 = Math.min(this.clipX1 - 1, (cx + rx) | 0);
    const y0 = Math.max(this.clipY0, (cy - ry) | 0);
    const y1 = Math.min(this.clipY1 - 1, (cy + ry) | 0);
    const invRx2 = 1 / Math.max(1, rx * rx);
    const invRy2 = 1 / Math.max(1, ry * ry);
    const packed = packRgb(color);
    for (let yy = y0; yy <= y1; yy++) {
      const dy = yy - cy;
      const dy2 = dy * dy * invRy2;
      const row = yy * this.width;
      for (let xx = x0; xx <= x1; xx++) {
        const dx = xx - cx;
        if (dx * dx * invRx2 + dy2 <= 1) {
          this.data32[row + xx] = packed;
        }
      }
    }
  }

  ellipseShadow(cx: number, cy: number, rx: number, ry: number, darkness: number): void {
    const x0 = Math.max(this.clipX0, (cx - rx) | 0);
    const x1 = Math.min(this.clipX1 - 1, (cx + rx) | 0);
    const y0 = Math.max(this.clipY0, (cy - ry) | 0);
    const y1 = Math.min(this.clipY1 - 1, (cy + ry) | 0);
    const invRx2 = 1 / Math.max(1, rx * rx);
    const invRy2 = 1 / Math.max(1, ry * ry);
    for (let yy = y0; yy <= y1; yy++) {
      const dy = yy - cy;
      const dy2 = dy * dy * invRy2;
      const bRow = (yy & 3) << 2;
      for (let xx = x0; xx <= x1; xx++) {
        const dx = xx - cx;
        const d2 = dx * dx * invRx2 + dy2;
        if (d2 <= 1) {
          const thresh = (BAYER_4[bRow | (xx & 3)] + 0.5) / 16;
          if (1 - d2 * 0.7 > thresh) {
            this.darkenPx(xx, yy, darkness);
          }
        }
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, color: RGB, alpha = 1): void {
    let ix0 = x0 | 0;
    let iy0 = y0 | 0;
    const ix1 = x1 | 0;
    const iy1 = y1 | 0;
    const dx = Math.abs(ix1 - ix0);
    const dy = -Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;
    const packed = packRgb(color);
    for (;;) {
      if (alpha >= 1) this.pxPacked(ix0, iy0, packed);
      else this.blendPx(ix0, iy0, color, alpha);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err << 1;
      if (e2 >= dy) {
        err += dy;
        ix0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  thickLine(x0: number, y0: number, x1: number, y1: number, radius: number, color: RGB): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x0 + (x1 - x0) * t;
      const cy = y0 + (y1 - y0) * t;
      this.ellipse(cx, cy, radius, radius, color);
    }
  }

  tinyText(text: string, x: number, y: number, color: RGB): void {
    const upper = text.toUpperCase();
    let cx = x | 0;
    const packed = packRgb(color);
    for (let i = 0; i < upper.length; i++) {
      const glyph = TINY_FONT[upper[i]] ?? TINY_FONT[' '];
      for (let gy = 0; gy < 5; gy++) {
        const row = glyph[gy];
        for (let gx = 0; gx < 3; gx++) {
          if (row[gx] === '1') {
            this.pxPacked(cx + gx, (y | 0) + gy, packed);
          }
        }
      }
      cx += 4;
    }
  }

  commit(): void {
    this.offCtx.putImageData(this.imageData, 0, 0);
  }
}

/**
 * Create a lightweight repeating dot-print screen tile that gives the upscaled
 * pixel art a subtle Pixelquarium-style tactile printed-dot finish.
 */
export function createDotPrintTile(cellSize: number): HTMLCanvasElement {
  const size = Math.max(2, Math.round(cellSize));
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const ctx = tile.getContext('2d');
  if (!ctx) return tile;

  // Very subtle corner micro-vignette per pixel cell so each pixel reads like an ink dot
  ctx.fillStyle = 'rgba(7, 11, 16, 0.14)';
  ctx.fillRect(0, 0, size, 1);
  ctx.fillRect(0, 0, 1, size);
  if (size >= 4) {
    ctx.fillStyle = 'rgba(255, 250, 240, 0.035)';
    ctx.fillRect(1, 1, size - 2, size - 2);
  }
  return tile;
}
