import {
  PALETTE,
  type OutdoorPalette,
  type RGB,
  getOutdoorPalette,
} from '../engine/palette';
import { type PixelBuffer } from '../engine/pixelBuffer';
import {
  type RainIntensity,
  type Season,
  type TimeOfDay,
  type WorkspaceState,
} from '../engine/state';

interface WeatherParticle {
  x: number;
  y: number;
  speed: number;
  len: number;
  layer: 0 | 1;
  swaySeed: number;
}

interface GlassBead {
  x: number;
  y: number;
  vy: number;
  size: number;
  trail: number;
  wobbleSeed: number;
}

interface RiverRipple {
  x: number;
  y: number;
  phase: number;
  speed: number;
  maxR: number;
}

interface AmbientFloat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

interface ForestTree {
  x: number;
  baseY: number;
  height: number;
  width: number;
  layer: 0 | 1 | 2;
  seed: number;
  isAccent: boolean; // blossoms in spring, fiery maple in autumn
}

interface Star {
  x: number;
  y: number;
  phase: number;
  bright: boolean;
}

function seeded(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

export class ForestWindowScene {
  private readonly weather: WeatherParticle[] = [];
  private readonly glassBeads: GlassBead[] = [];
  private readonly ripples: RiverRipple[] = [];
  private readonly floats: AmbientFloat[] = [];
  private readonly trees: ForestTree[] = [];
  private readonly stars: Star[] = [];

  constructor() {
    const rand = seeded(42077);

    // Rain / Snow particles across two depth layers
    for (let i = 0; i < 240; i++) {
      const near = i % 3 === 0;
      this.weather.push({
        x: rand() * 520 - 20,
        y: rand() * 180,
        speed: near ? 120 + rand() * 55 : 68 + rand() * 35,
        len: near ? 9 + ((rand() * 6) | 0) : 5 + ((rand() * 4) | 0),
        layer: near ? 1 : 0,
        swaySeed: rand() * Math.PI * 2,
      });
    }

    // Raindrops clinging and sliding down the window glass
    for (let i = 0; i < 40; i++) {
      this.glassBeads.push({
        x: 12 + rand() * 456,
        y: 12 + rand() * 158,
        vy: 3 + rand() * 10,
        size: rand() > 0.65 ? 2 : 1,
        trail: 4 + rand() * 10,
        wobbleSeed: rand() * Math.PI * 2,
      });
    }

    // River surface ripples
    for (let i = 0; i < 22; i++) {
      const t = rand();
      const ry = 112 + t * 56;
      const center = this.getRiverCenterX(t);
      const halfW = 10 + t * 40;
      this.ripples.push({
        x: center + (rand() - 0.5) * halfW * 1.35,
        y: ry,
        phase: rand(),
        speed: 0.45 + rand() * 0.45,
        maxR: 3 + rand() * 4,
      });
    }

    // Seasonal floating details: sakura petals (spring), autumn leaves (autumn), fireflies (summer/spring night)
    for (let i = 0; i < 36; i++) {
      this.floats.push({
        x: 12 + rand() * 456,
        y: 16 + rand() * 152,
        vx: -10 - rand() * 14,
        vy: 8 + rand() * 12,
        phase: rand() * Math.PI * 2,
        size: rand() > 0.5 ? 2 : 1,
      });
    }

    // Night sky stars
    for (let i = 0; i < 64; i++) {
      this.stars.push({
        x: 12 + ((rand() * 456) | 0),
        y: 13 + ((rand() * 58) | 0),
        phase: rand() * Math.PI * 2,
        bright: rand() > 0.65,
      });
    }

    // Layer 0: Far conifer ridge
    for (let x = 0; x < 485; x += 11) {
      if (x > 332 && x < 386 && rand() > 0.3) continue;
      this.trees.push({
        x: x + (rand() - 0.5) * 6,
        baseY: 112 + ((rand() * 10) | 0),
        height: 28 + ((rand() * 24) | 0),
        width: 12 + ((rand() * 8) | 0),
        layer: 0,
        seed: rand() * 100,
        isAccent: rand() > 0.65,
      });
    }

    // Layer 1: Midground forest hugging both sides of the winding river
    for (let x = 0; x < 486; x += 14) {
      if (x > 334 && x < 406) continue;
      this.trees.push({
        x: x + (rand() - 0.5) * 6,
        baseY: 138 + ((rand() * 16) | 0),
        height: 52 + ((rand() * 38) | 0),
        width: 18 + ((rand() * 12) | 0),
        layer: 1,
        seed: rand() * 100,
        isAccent: rand() > 0.58,
      });
    }

    // Layer 2: Foreground framing pines
    const heroSpecs: Array<[number, number, number, number, boolean]> = [
      [18, 174, 126, 36, false],
      [48, 168, 98, 28, true],
      [104, 166, 92, 26, false],
      [142, 162, 78, 22, true],
      [296, 164, 86, 25, true],
      [436, 170, 112, 32, false],
      [466, 174, 132, 36, true],
    ];
    for (const [tx, by, h, w, acc] of heroSpecs) {
      this.trees.push({
        x: tx,
        baseY: by,
        height: h,
        width: w,
        layer: 2,
        seed: rand() * 100,
        isAccent: acc,
      });
    }
  }

  private getRiverCenterX(ny: number): number {
    return 358 + ny * 26 + Math.sin(ny * 2.6 - 0.4) * 18;
  }

  addGlassSplash(normX: number, normY: number): void {
    const x = Math.max(14, Math.min(466, normX));
    const y = Math.max(14, Math.min(164, normY));
    for (let i = 0; i < 4; i++) {
      const idx = Math.floor(Math.random() * this.glassBeads.length);
      this.glassBeads[idx] = {
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vy: 8 + Math.random() * 14,
        size: i === 0 ? 2 : 1,
        trail: 8 + Math.random() * 10,
        wobbleSeed: Math.random() * Math.PI * 2,
      };
    }
  }

  update(dt: number, intensity: RainIntensity, season: Season, reducedMotion: boolean): void {
    const isClear = intensity === 'off';
    const speedMult =
      intensity === 'drizzle' ? 0.65 : intensity === 'downpour' ? 1.45 : isClear ? 0.4 : 1.0;
    const motion = reducedMotion ? 0.12 : 1.0;
    const isSnow = season === 'winter';

    if (!isClear) {
      for (const d of this.weather) {
        if (isSnow) {
          d.y += d.speed * 0.22 * speedMult * motion * dt;
          d.x += Math.sin(d.y * 0.06 + d.swaySeed) * 14 * motion * dt - 6 * motion * dt;
        } else {
          d.y += d.speed * speedMult * motion * dt;
          d.x -= d.speed * 0.22 * speedMult * motion * dt;
        }
        if (d.y > 176) {
          d.y = -d.len - Math.random() * 18;
          d.x = Math.random() * 540;
        }
        if (d.x < -20) d.x += 540;
        if (d.x > 520) d.x -= 540;
      }

      for (const b of this.glassBeads) {
        b.y += b.vy * (isSnow ? 0.25 : 1) * speedMult * motion * dt;
        if (b.y > 170) {
          b.y = 10 + Math.random() * 24;
          b.x = 12 + Math.random() * 456;
        }
      }

      for (const r of this.ripples) {
        r.phase = (r.phase + r.speed * speedMult * motion * dt) % 1;
      }
    }

    for (const f of this.floats) {
      f.x += (f.vx + Math.sin(f.phase + f.y * 0.05) * 6) * motion * dt;
      f.y += f.vy * motion * dt;
      if (f.y > 170 || f.x < 8) {
        f.y = 12 + Math.random() * 40;
        f.x = 40 + Math.random() * 430;
      }
    }
  }

  render(buf: PixelBuffer, state: WorkspaceState): void {
    const isClear = state.rainIntensity === 'off';
    const pal = getOutdoorPalette(state.timeOfDay, state.season, isClear);
    const t = state.reducedMotion ? 0 : state.time;

    // 1. Dynamic time-of-day & season sky gradient
    buf.ditherGradV(0, 8, 480, 112, pal.sky);

    // 2. Celestial bodies (Stars & Moon at night; Soft Sun glow in morning / evening)
    this.drawCelestial(buf, state.timeOfDay, pal, t);

    // Soft drifting cloud bands
    this.drawCloudBand(buf, 22 + ((t * 2.0) % 520) - 40, 22, 130, 18, pal.cloud);
    this.drawCloudBand(buf, 260 + ((t * 1.5) % 520) - 40, 34, 160, 20, pal.cloud);
    this.drawCloudBand(buf, 110 + ((t * 1.1) % 520) - 40, 15, 110, 14, pal.cloud);

    // 3. Distant misty mountain ridges
    this.drawRidge(buf, 74, 18, 0.015, 0.4, pal.mountainFar);
    this.drawRidge(buf, 90, 15, 0.022, 2.1, pal.mountainMid);

    // 4. Far treeline (Layer 0)
    for (const tree of this.trees) {
      if (tree.layer === 0) {
        this.drawTree(buf, tree, t, state.season, pal, pal.forestBack, pal.mountainMid, pal.forestBack);
      }
    }

    // Valley mist band (lighter when rain is off!)
    buf.ditherMistBand(0, 88, 480, 32, pal.mist, pal.isNight ? 0.25 : isClear ? 0.34 : 0.58, t * 5);

    // 5. Forest floor & riverbanks
    buf.ditherGradV(0, 112, 480, 64, [pal.floorTop, pal.floorMid, pal.floorDark]);

    // 6. Midground forest trees (Layer 1)
    for (const tree of this.trees) {
      if (tree.layer === 1) {
        this.drawTree(buf, tree, t, state.season, pal, pal.forestMidDark, pal.forestMid, pal.forestMidLight);
      }
    }

    // 7. Flowing Forest River reflecting the sky, sunset gold, or moonlight
    this.drawFlowingRiver(buf, t, state.rainIntensity, pal);

    // Soft low mist over water
    buf.ditherMistBand(0, 114, 480, 28, pal.mist, pal.isNight ? 0.18 : isClear ? 0.2 : 0.36, -t * 7);

    // 8. Foreground pines (Layer 2)
    for (const tree of this.trees) {
      if (tree.layer === 2) {
        this.drawTree(buf, tree, t, state.season, pal, pal.forestNearDark, pal.forestNear, pal.forestNearLight);
      }
    }

    // Natural corner boughs adapted to season
    this.drawCornerCanopy(buf, 10, 11, 1, t, state.season, pal);
    this.drawCornerCanopy(buf, 470, 11, -1, t, state.season, pal);

    // 9. Seasonal airborne details (Sakura petals, Autumn leaves, Night fireflies)
    this.drawSeasonalFloats(buf, state.season, state.timeOfDay, pal, t);

    // 10. Weather precipitation: OFF when clear; Snow in Winter; Rain in Spring/Summer/Autumn
    if (!isClear) {
      const count =
        state.rainIntensity === 'drizzle'
          ? 95
          : state.rainIntensity === 'downpour'
            ? this.weather.length
            : 165;

      for (let i = 0; i < count; i++) {
        const d = this.weather[i];
        if (pal.isSnow) {
          const col = d.layer === 0 ? pal.accentFoliage : pal.accentFoliageHi;
          const alpha = d.layer === 0 ? 0.55 : 0.88;
          buf.blendPx(d.x, d.y, col, alpha);
          if (d.layer === 1) {
            buf.blendPx(d.x + 1, d.y, col, alpha * 0.7);
            buf.blendPx(d.x, d.y + 1, col, alpha * 0.65);
          }
        } else {
          const col = d.layer === 0 ? pal.rainFar : pal.rainNear;
          const alpha = d.layer === 0 ? 0.32 : 0.54;
          buf.line(d.x, d.y, d.x - d.len * 0.24, d.y + d.len, col, alpha);
        }
      }
    }

    // 11. Windowpane reflections & sliding wet beads (dry clean glass when rain is OFF!)
    this.drawWindowGlassEffects(buf, t, state.rainIntensity, pal);

    // 12. Warm Wooden Cabin Window Frame
    this.drawWoodenWindowFrame(buf, pal);
  }

  private drawCelestial(buf: PixelBuffer, timeOfDay: TimeOfDay, pal: OutdoorPalette, t: number): void {
    if (timeOfDay === 'night') {
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(t * 2.2 + s.phase);
        if (twinkle < 0.32) continue;
        const col = s.bright ? PALETTE.lampCore : pal.cloud;
        buf.blendPx(s.x, s.y, col, s.bright ? twinkle * 0.92 : twinkle * 0.6);
      }
      const mx = 404;
      const my = 30;
      buf.ditherRadialGlow(mx, my, 24, 20, PALETTE.lampCore, 0.22, 10, 80);
      buf.ellipse(mx, my, 8, 8, PALETTE.lampCore);
      buf.ellipse(mx + 3, my - 2, 7, 7, pal.sky[0]);
    } else if (timeOfDay === 'evening') {
      const sx = 242;
      const sy = 76;
      buf.ditherRadialGlow(sx, sy, 68, 34, PALETTE.lampGlow, 0.35, 10, 120);
      buf.ellipse(sx, sy, 10, 10, PALETTE.lampCore);
    } else if (timeOfDay === 'morning') {
      const sx = 374;
      const sy = 62;
      buf.ditherRadialGlow(sx, sy, 56, 30, PALETTE.lampCore, 0.26, 10, 110);
      buf.ellipse(sx, sy, 8, 8, PALETTE.lampCore);
    }
  }

  private drawCloudBand(
    buf: PixelBuffer,
    cx: number,
    cy: number,
    w: number,
    h: number,
    color: RGB,
  ): void {
    const wrappedX = ((cx % 560) + 560) % 560 - 60;
    buf.ditherMistBand(wrappedX, cy, w, h, color, 0.42, 0);
  }

  private drawRidge(
    buf: PixelBuffer,
    baseY: number,
    amp: number,
    freq: number,
    phase: number,
    color: RGB,
  ): void {
    for (let x = 0; x < buf.width; x++) {
      const h =
        Math.sin(x * freq + phase) * amp * 0.55 +
        Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.28 +
        Math.cos(x * freq * 0.6) * amp * 0.2;
      const topY = Math.round(baseY - h);
      for (let y = Math.max(10, topY); y < 140; y++) {
        if (y < topY + 2 && buf.bayer4(x, y) > 0.65) continue;
        buf.px(x, y, color);
      }
    }
  }

  private drawTree(
    buf: PixelBuffer,
    tree: ForestTree,
    t: number,
    season: Season,
    pal: OutdoorPalette,
    dark: RGB,
    mid: RGB,
    light: RGB,
  ): void {
    const sway = Math.sin(t * 1.2 + tree.seed) * (tree.layer === 2 ? 1.5 : 0.8);
    const baseX = Math.round(tree.x);
    const baseY = Math.round(tree.baseY);
    const tiers = tree.layer === 2 ? 7 : 5;

    const trunkW = tree.layer === 2 ? 3 : 2;
    buf.rect(
      baseX - (trunkW >> 1),
      baseY - Math.round(tree.height * 0.35),
      trunkW,
      Math.round(tree.height * 0.38),
      PALETTE.frameWoodDeep,
    );

    const isSakura = season === 'spring' && tree.isAccent;
    const isMaple = season === 'autumn' && tree.isAccent;
    const isWinter = season === 'winter';

    for (let tier = 0; tier < tiers; tier++) {
      const f = tier / tiers;
      const tierTop = Math.round(baseY - tree.height + f * tree.height * 0.78);
      const tierH = Math.round((tree.height / tiers) * 1.55);
      const maxHalfW = Math.max(2, Math.round(tree.width * (0.24 + f * 0.55)));
      const tierSway = sway * (1 - f);

      for (let dy = 0; dy < tierH; dy++) {
        const py = tierTop + dy;
        if (py < 10 || py > 173) continue;
        const progress = dy / Math.max(1, tierH);
        const halfW = Math.round(maxHalfW * progress);
        const cx = Math.round(baseX + tierSway * (1 - progress * 0.3));

        for (let dx = -halfW; dx <= halfW; dx++) {
          const px = cx + dx;
          if (Math.abs(dx) === halfW && ((px + py + (tree.seed | 0)) & 1) === 0) continue;
          const sideNorm = (dx + halfW) / Math.max(1, halfW * 2);
          const shade = sideNorm * 0.65 + progress * 0.35;
          const b = buf.bayer4(px, py);

          let col: RGB;
          if (isWinter && progress < 0.38 + b * 0.16) {
            // Crisp snow blanket draped across top edge of each pine bough!
            col = progress < 0.22 + b * 0.1 ? pal.accentFoliageHi : pal.accentFoliage;
          } else if (isSakura && shade < 0.55 + b * 0.16) {
            // Soft pink sakura blossoms mixed into spring forest
            col = shade < 0.28 + b * 0.12 ? pal.accentFoliageHi : pal.accentFoliage;
          } else if (isMaple && shade < 0.62 + b * 0.16) {
            // Warm golden-amber & fiery orange autumn maple boughs
            col = shade < 0.3 + b * 0.12 ? pal.accentFoliageHi : pal.accentFoliage;
          } else {
            col = shade < 0.32 + b * 0.14 ? light : shade < 0.66 + b * 0.14 ? mid : dark;
          }
          buf.px(px, py, col);
        }
      }
    }
  }

  private drawFlowingRiver(
    buf: PixelBuffer,
    t: number,
    intensity: RainIntensity,
    pal: OutdoorPalette,
  ): void {
    for (let y = 110; y <= 172; y++) {
      const ny = (y - 110) / 62;
      const center = this.getRiverCenterX(ny);
      const halfW = 10 + ny * 46;
      this.drawRiverRow(buf, y, center - halfW, center + halfW, ny, t, pal);
    }

    const rocks: Array<[number, number, number, number]> = [
      [330, 140, 8, 4],
      [338, 154, 10, 4],
      [344, 164, 10, 5],
      [406, 138, 9, 4],
      [424, 154, 12, 5],
    ];
    for (const [rx, ry, rw, rh] of rocks) {
      buf.ellipse(rx, ry, rw, rh, pal.floorDark);
      buf.ellipse(rx - 1, ry - 1, Math.max(2, rw - 2), Math.max(1, rh - 2), pal.isSnow ? pal.accentFoliage : pal.riverRock);
    }

    if (!pal.isSnow && intensity !== 'off') {
      const activeRipples =
        intensity === 'drizzle' ? 10 : intensity === 'downpour' ? this.ripples.length : 16;
      for (let i = 0; i < activeRipples; i++) {
        const rp = this.ripples[i];
        const rad = 1 + rp.phase * rp.maxR;
        const alpha = (1 - rp.phase) * 0.52;
        const cx = Math.round(rp.x);
        const cy = Math.round(rp.y);
        const steps = Math.max(8, Math.round(rad * 6));
        for (let s = 0; s < steps; s++) {
          const ang = (s / steps) * Math.PI * 2;
          const px = Math.round(cx + Math.cos(ang) * rad);
          const py = Math.round(cy + Math.sin(ang) * rad * 0.35);
          buf.blendPx(px, py, pal.riverFoam, alpha);
        }
      }
    }
  }

  private drawRiverRow(
    buf: PixelBuffer,
    y: number,
    xStart: number,
    xEnd: number,
    depth: number,
    t: number,
    pal: OutdoorPalette,
  ): void {
    if (y < 10 || y > 173) return;
    const x0 = Math.max(0, Math.round(xStart));
    const x1 = Math.min(buf.width - 1, Math.round(xEnd));
    const span = Math.max(1, x1 - x0);

    for (let x = x0; x <= x1; x++) {
      const edgeDist = Math.min((x - x0) / span, (x1 - x) / span);
      const b = buf.bayer4(x, y);
      const flow =
        Math.sin((x - t * (10 + depth * 12)) * 0.14 + y * 0.55) * 0.5 +
        Math.cos((x + t * 5) * 0.08 - y * 0.9) * 0.5;

      let col: RGB;
      if (edgeDist < 0.08) {
        col = pal.isSnow
          ? b > 0.35
            ? pal.accentFoliageHi
            : pal.riverLight
          : b > 0.45
            ? pal.floorDark
            : pal.riverDeep;
      } else if (edgeDist < 0.18) {
        col = flow > 0.3 + b * 0.3 ? pal.riverMid : pal.riverDeep;
      } else if (flow > 0.6 + b * 0.25) {
        col = pal.riverFoam;
      } else if (flow > 0.1 + b * 0.28) {
        col = pal.riverLight;
      } else if (flow > -0.35 + b * 0.25) {
        col = pal.riverMid;
      } else {
        col = pal.riverDeep;
      }
      buf.px(x, y, col);
    }
  }

  private drawCornerCanopy(
    buf: PixelBuffer,
    originX: number,
    originY: number,
    dir: 1 | -1,
    t: number,
    season: Season,
    pal: OutdoorPalette,
  ): void {
    const sway = Math.sin(t * 1.4 + dir) * 1.2;
    const boughs: Array<[number, number, number, number]> = [
      [0, 0, 26, 7],
      [12, 4, 22, 6],
      [28, 1, 18, 5],
      [6, 10, 17, 5],
      [20, 9, 14, 4],
      [38, 0, 13, 4],
    ];
    for (let i = 0; i < boughs.length; i++) {
      const [dx, dy, rw, rh] = boughs[i];
      const cx = originX + dir * (dx + sway * (0.4 + i * 0.12));
      const cy = originY + dy + Math.sin(t * 1.1 + i) * 0.6;
      for (let py = Math.round(cy - rh); py <= Math.round(cy + rh); py++) {
        if (py < 10 || py > 52) continue;
        for (let px = Math.round(cx - rw); px <= Math.round(cx + rw); px++) {
          const ndx = (px - cx) / rw;
          const ndy = (py - cy) / rh;
          const d2 = ndx * ndx + ndy * ndy;
          const jagged = ((px * 3 + py * 7 + i * 11) & 3) * 0.08;
          if (d2 + jagged <= 1) {
            let col: RGB = pal.forestNearDark;
            if (season === 'winter' && ndy < -0.1) col = pal.accentFoliage;
            else if ((season === 'spring' || season === 'autumn') && ndy < 0.05 && buf.bayer4(px, py) > 0.45) {
              col = pal.accentFoliage;
            } else if (ndy < -0.15 && buf.bayer4(px, py) > 0.35) {
              col = pal.forestNearLight;
            }
            buf.px(px, py, col);
          }
        }
      }
    }
  }

  private drawSeasonalFloats(
    buf: PixelBuffer,
    season: Season,
    timeOfDay: TimeOfDay,
    pal: OutdoorPalette,
    t: number,
  ): void {
    // Spring: drifting pink sakura petals
    if (season === 'spring') {
      for (let i = 0; i < 24; i++) {
        const f = this.floats[i];
        const col = i % 2 === 0 ? pal.accentFoliageHi : pal.accentFoliage;
        buf.blendPx(f.x, f.y, col, 0.82);
        if (f.size > 1) buf.blendPx(f.x + 1, f.y + (i & 1), col, 0.65);
      }
    }
    // Autumn: fluttering orange/gold maple leaves
    if (season === 'autumn') {
      for (let i = 0; i < 26; i++) {
        const f = this.floats[i];
        const col = i % 2 === 0 ? pal.accentFoliageHi : pal.accentFoliage;
        buf.blendPx(f.x, f.y, col, 0.88);
        buf.blendPx(f.x + 1, f.y, pal.forestMidLight, 0.72);
      }
    }
    // Warm night fireflies drifting in Spring & Summer nights
    if (timeOfDay === 'night' && (season === 'spring' || season === 'summer')) {
      for (let i = 0; i < 16; i++) {
        const f = this.floats[i];
        const glow = Math.max(0, Math.sin(t * 2.6 + f.phase));
        if (glow < 0.2) continue;
        const fx = Math.round(((f.x + Math.sin(t * 0.7 + i) * 14 + 480) % 456) + 12);
        const fy = Math.round(96 + ((f.y * 0.45 + Math.cos(t * 0.9 + i) * 8) % 68));
        buf.addLightPx(fx, fy, PALETTE.lampCore, glow * 0.95);
        buf.addLightPx(fx - 1, fy, PALETTE.lampGlow, glow * 0.35);
        buf.addLightPx(fx + 1, fy, PALETTE.lampGlow, glow * 0.35);
        buf.addLightPx(fx, fy - 1, PALETTE.lampGlow, glow * 0.35);
        buf.addLightPx(fx, fy + 1, PALETTE.lampGlow, glow * 0.35);
      }
    }
  }

  private drawWindowGlassEffects(
    buf: PixelBuffer,
    t: number,
    intensity: RainIntensity,
    pal: OutdoorPalette,
  ): void {
    // Subtle diagonal glass reflections
    for (let i = 0; i < 3; i++) {
      const startX = 52 + i * 162;
      for (let y = 12; y < 168; y++) {
        const rx = startX - (((y - 12) * 0.35) | 0);
        if (buf.bayer8(rx, y) < 0.18) {
          buf.blendPx(rx, y, pal.cloud, pal.isNight ? 0.08 : 0.15);
          buf.blendPx(rx + 1, y, pal.cloud, pal.isNight ? 0.05 : 0.09);
        }
      }
    }

    // Dry clean glass when precipitation is turned OFF
    if (intensity === 'off') return;

    // Sliding wet glass droplets (or gentle frost specs in winter)
    const beadCount = intensity === 'drizzle' ? 18 : intensity === 'downpour' ? this.glassBeads.length : 28;
    for (let i = 0; i < beadCount; i++) {
      const b = this.glassBeads[i];
      const wobble = Math.sin(t * 2.0 + b.wobbleSeed + b.y * 0.08) * 0.7;
      const bx = Math.round(b.x + wobble);
      const by = Math.round(b.y);

      if (!pal.isSnow) {
        const trailLen = Math.round(b.trail);
        for (let dy = 1; dy <= trailLen; dy++) {
          const ty = by - dy;
          if (ty < 12) break;
          buf.blendPx(bx, ty, pal.rainNear, (1 - dy / trailLen) * 0.24);
        }
      }

      buf.blendPx(bx, by + 1, PALETTE.wallDark, 0.32);
      buf.blendPx(bx, by, pal.isSnow ? pal.accentFoliageHi : pal.cloud, 0.72);
      if (b.size > 1) {
        buf.blendPx(bx + 1, by, pal.rainNear, 0.48);
      }
    }
  }

  private drawWoodenWindowFrame(buf: PixelBuffer, pal: OutdoorPalette): void {
    // Warm cedar/walnut timber header beam
    buf.rect(0, 0, 480, 10, PALETTE.frameWoodDark);
    buf.rect(0, 0, 480, 2, PALETTE.frameWoodDeep);
    for (let x = 0; x < 480; x++) {
      const grain = Math.sin(x * 0.07) > 0.25;
      buf.px(x, 3, grain ? PALETTE.frameWoodMid : PALETTE.frameWoodDark);
      buf.px(x, 6, !grain ? PALETTE.frameWoodWarm : PALETTE.frameWoodMid);
    }
    buf.rect(0, 9, 480, 2, PALETTE.frameWoodWarm);
    buf.rect(0, 11, 480, 1, PALETTE.frameWoodHi);
    buf.rect(0, 12, 480, 1, PALETTE.frameWoodDeep);

    // Side wooden jambs
    this.drawWoodVerticalBar(buf, 0, 10, 10, 162);
    this.drawWoodVerticalBar(buf, 470, 10, 10, 162);

    // Horizontal warm wood transom bar
    buf.rect(10, 48, 460, 6, PALETTE.frameWoodMid);
    buf.rect(10, 48, 460, 1, PALETTE.frameWoodHi);
    buf.rect(10, 50, 460, 1, PALETTE.frameWoodWarm);
    buf.rect(10, 53, 460, 1, PALETTE.frameWoodDeep);
    for (let x = 10; x < 470; x += 6) {
      buf.rect(x, 51, 3, 1, PALETTE.frameWoodDark);
    }

    // Two slim wooden vertical mullions
    const mullions = [150, 324];
    for (const mx of mullions) {
      this.drawWoodVerticalBar(buf, mx, 11, 7, 159);
      buf.rect(mx, 48, 7, 6, PALETTE.frameWoodMid);
      buf.rect(mx + 1, 49, 5, 1, PALETTE.frameWoodHi);
      buf.rect(mx, 53, 7, 1, PALETTE.frameWoodDeep);
    }

    // Warm wooden sill ledge (slightly dusted with frost tint on top pixel in winter)
    buf.rect(0, 168, 480, 2, pal.isSnow ? pal.accentFoliage : PALETTE.frameWoodHi);
    buf.rect(0, 170, 480, 4, PALETTE.sillTop);
    buf.rect(0, 174, 480, 2, PALETTE.sillDark);
    for (let x = 0; x < 480; x += 9) {
      buf.rect(x, 171, 4, 1, PALETTE.frameWoodWarm);
    }

    // Subtle night shading on wooden window frame so it harmonizes with night sky
    if (pal.nightDim > 0.1) {
      buf.rectAlpha(0, 0, 480, 12, PALETTE.macMidDeep, pal.nightDim * 0.65);
      buf.rectAlpha(10, 48, 460, 6, PALETTE.macMidDeep, pal.nightDim * 0.65);
      for (const mx of mullions) {
        buf.rectAlpha(mx, 11, 7, 159, PALETTE.macMidDeep, pal.nightDim * 0.6);
      }
    }
  }

  private drawWoodVerticalBar(buf: PixelBuffer, x: number, y: number, w: number, h: number): void {
    buf.rect(x, y, w, h, PALETTE.frameWoodDark);
    buf.rect(x + 1, y, Math.max(1, w - 3), h, PALETTE.frameWoodMid);
    buf.rect(x + 2, y, Math.max(1, w - 5), h, PALETTE.frameWoodWarm);
    buf.rect(x, y, 1, h, PALETTE.frameWoodDeep);
    buf.rect(x + w - 2, y, 1, h, PALETTE.frameWoodHi);
    buf.rect(x + w - 1, y, 1, h, PALETTE.frameWoodDeep);
    for (let yy = y + 3; yy < y + h - 3; yy += 7) {
      buf.rect(x + 2, yy, 1, 3, PALETTE.frameWoodDark);
      if (w >= 7) buf.rect(x + 4, yy + 3, 1, 2, PALETTE.frameWoodDark);
    }
  }
}

/**
 * Renders a crisp STILL pixel-art photograph on the laptop screen
 * that dynamically adapts to the EXACT current time of day + season behind the window.
 */
export function renderForestPhoto(
  buf: PixelBuffer,
  x: number,
  y: number,
  w: number,
  h: number,
  timeOfDay: TimeOfDay,
  season: Season,
  isClear = false,
): void {
  buf.setClip(x, y, w, h);
  const pal = getOutdoorPalette(timeOfDay, season, isClear);

  // 1. Sky gradient matching outside
  const skyH = Math.round(h * 0.56);
  buf.ditherGradV(x, y, w, skyH, pal.sky);

  // Celestial element in photograph
  if (timeOfDay === 'night') {
    for (let i = 0; i < 20; i++) {
      const sx = x + ((i * 29 + 11) % (w - 4)) + 2;
      const sy = y + ((i * 13 + 5) % Math.max(6, skyH - 8)) + 2;
      buf.blendPx(sx, sy, PALETTE.lampCore, i % 3 === 0 ? 0.9 : 0.55);
    }
    const mx = x + Math.round(w * 0.82);
    const my = y + Math.round(h * 0.22);
    buf.ellipse(mx, my, 4, 4, PALETTE.lampCore);
    buf.ellipse(mx + 2, my - 1, 4, 4, pal.sky[0]);
  } else if (timeOfDay === 'evening') {
    buf.ditherRadialGlow(x + Math.round(w * 0.5), y + Math.round(h * 0.48), Math.round(w * 0.26), Math.round(h * 0.22), PALETTE.lampGlow, 0.36, y, y + h);
    buf.ellipse(x + Math.round(w * 0.5), y + Math.round(h * 0.48), 5, 5, PALETTE.lampCore);
  } else if (timeOfDay === 'morning') {
    buf.ditherRadialGlow(x + Math.round(w * 0.76), y + Math.round(h * 0.4), Math.round(w * 0.22), Math.round(h * 0.18), PALETTE.lampCore, 0.28, y, y + h);
    buf.ellipse(x + Math.round(w * 0.76), y + Math.round(h * 0.4), 4, 4, PALETTE.lampCore);
  }

  // Static soft cloud wisp
  buf.ditherMistBand(x + Math.round(w * 0.14), y + Math.round(h * 0.15), Math.round(w * 0.36), Math.max(4, (h * 0.15) | 0), pal.cloud, 0.45, 0);

  // 2. Distant mountain ridges
  const ridgeBase1 = y + Math.round(h * 0.46);
  const ridgeBase2 = y + Math.round(h * 0.55);
  for (let px = x; px < x + w; px++) {
    const nx = (px - x) / Math.max(1, w);
    const r1 = ridgeBase1 - Math.round((Math.sin(nx * 7.2 + 0.4) * 0.55 + Math.sin(nx * 16.5 + 1.7) * 0.25) * h * 0.1);
    const r2 = ridgeBase2 - Math.round((Math.sin(nx * 10.4 + 2.1) * 0.55 + Math.cos(nx * 5.2) * 0.25) * h * 0.08);
    for (let py = Math.max(y, r1); py < y + h; py++) buf.px(px, py, pal.mountainFar);
    for (let py = Math.max(y, r2); py < y + h; py++) buf.px(px, py, pal.mountainMid);
  }

  // 3. Seasonal valley floor
  const floorY = y + Math.round(h * 0.62);
  buf.ditherGradV(x, floorY, w, y + h - floorY, [pal.floorTop, pal.floorMid, pal.floorDark]);

  // 4. Lush layered seasonal forest trees in still photograph (matching the rich canopy outside!)
  // Back treeline silhouette
  for (let i = 0; i < 16; i++) {
    const fx = (i + 0.4) / 16;
    if (fx > 0.67 && fx < 0.78) continue;
    const tx = x + Math.round(w * fx);
    const by = floorY + 6;
    const th = Math.max(7, Math.round(h * (0.24 + ((i * 7) % 5) * 0.035)));
    const tw = Math.max(5, Math.round(w * 0.075));
    for (let dy = 0; dy < th; dy++) {
      const py = by - th + dy;
      if (py < y || py >= y + h) continue;
      const p = dy / Math.max(1, th);
      const hw = Math.max(1, Math.round(tw * 0.5 * (0.2 + p * 0.8)));
      for (let dx = -hw; dx <= hw; dx++) {
        buf.px(tx + dx, py, pal.forestBack);
      }
    }
  }

  // Mid & foreground fuller conifers
  const photoTrees: Array<[number, number, number, number, boolean, boolean]> = [
    [0.04, 0.98, 0.64, 0.16, true, false],
    [0.12, 0.94, 0.54, 0.14, true, true],
    [0.2, 0.92, 0.52, 0.14, false, false],
    [0.28, 0.9, 0.48, 0.13, false, true],
    [0.36, 0.9, 0.5, 0.13, false, false],
    [0.44, 0.91, 0.54, 0.14, true, true],
    [0.53, 0.9, 0.48, 0.13, false, false],
    [0.61, 0.93, 0.56, 0.14, true, true],
    [0.85, 0.94, 0.56, 0.14, true, false],
    [0.94, 0.98, 0.66, 0.16, true, true],
  ];

  for (const [fx, fby, fh, fw, near, accent] of photoTrees) {
    const tx = x + Math.round(w * fx);
    const by = y + Math.round(h * fby);
    const th = Math.max(8, Math.round(h * fh));
    const tw = Math.max(6, Math.round(w * fw));

    for (let dy = 0; dy < th; dy++) {
      const py = by - th + dy;
      if (py < y || py >= y + h) continue;
      const p = dy / Math.max(1, th);
      const tierBump = ((dy * 5) / Math.max(1, th)) % 1;
      const hw = Math.max(1, Math.round(tw * 0.5 * (0.22 + p * 0.78) * (0.68 + tierBump * 0.42)));
      for (let dx = -hw; dx <= hw; dx++) {
        const px = tx + dx;
        let col: RGB;
        if (season === 'winter' && tierBump < 0.36) {
          col = pal.accentFoliageHi;
        } else if ((season === 'spring' || season === 'autumn') && accent && dx <= hw * 0.35) {
          col = buf.bayer4(px, py) > 0.42 ? pal.accentFoliageHi : pal.accentFoliage;
        } else {
          col =
            dx < 0 && buf.bayer4(px, py) > 0.35
              ? near
                ? pal.forestNearLight
                : pal.forestMidLight
              : near
                ? pal.forestNearDark
                : pal.forestMidDark;
        }
        buf.px(px, py, col);
      }
    }
  }

  // 5. Same natural S-curved river
  for (let py = floorY; py < y + h; py++) {
    const ny = (py - floorY) / Math.max(1, y + h - floorY);
    const center = x + w * (0.72 + ny * 0.06 + Math.sin(ny * 2.6 - 0.4) * 0.04);
    const halfW = w * (0.025 + ny * 0.1);
    const rx0 = Math.max(x, Math.round(center - halfW));
    const rx1 = Math.min(x + w - 1, Math.round(center + halfW));
    for (let px = rx0; px <= rx1; px++) {
      const b = buf.bayer4(px, py);
      const wave = Math.sin(px * 0.25 + py * 0.65);
      const col =
        wave > 0.55 + b * 0.25
          ? pal.riverFoam
          : wave > 0.05 + b * 0.25
            ? pal.riverLight
            : wave > -0.45
              ? pal.riverMid
              : pal.riverDeep;
      buf.px(px, py, col);
    }
  }

  // Soft still mist & frozen seasonal atmospheric accents (petals / leaves / snow / fireflies)
  buf.ditherMistBand(x, floorY - 2, w, Math.max(5, (h * 0.18) | 0), pal.mist, pal.isNight ? 0.2 : 0.34, 0);

  if (season === 'winter' && !isClear) {
    for (let i = 0; i < 24; i++) {
      const fx = x + ((i * 23 + 7) % w);
      const fy = y + ((i * 17 + 9) % h);
      buf.blendPx(fx, fy, pal.accentFoliageHi, 0.78);
    }
  } else if (season === 'spring' || season === 'autumn') {
    for (let i = 0; i < 12; i++) {
      const fx = x + ((i * 31 + 13) % w);
      const fy = y + ((i * 19 + 11) % h);
      buf.blendPx(fx, fy, pal.accentFoliageHi, 0.85);
    }
  }

  buf.clearClip();
}
