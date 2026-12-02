import { PALETTE, type RGB, getOutdoorPalette } from '../engine/palette';
import { type PixelBuffer } from '../engine/pixelBuffer';
import { type WorkspaceState } from '../engine/state';

/**
 * Renders Fariz's cozy personal desk objects & time-of-day / seasonal atmospheric lighting:
 * - Minimalist Desk Lamp (left)
 * - Stacked Books & Manga (Timun Jelita 1 & 2, MYTSKM, Storyworthy, Atomic Habits, Naruto, Conan)
 * - Iced Kopi Susu Tuku on cork coaster (right foreground)
 * - Field Notebook, Muji Pen & Mini Succulent (far right)
 * - Dynamic Warm Lamp Glow vs Time-of-Day Window Light + Laptop Screen Bounce (only when open)
 */
export function renderPropsAndLighting(buf: PixelBuffer, state: WorkspaceState): void {
  const t = state.reducedMotion ? 0 : state.time;

  renderMiniSucculent(buf, 424, 178);
  const lampHead = renderDeskLamp(buf, state);
  renderBooksAndManga(buf, state);
  renderFieldNotebook(buf, state);
  renderTukuCoffee(buf, state, t);
  renderAtmosphericLighting(buf, state, lampHead.x, lampHead.y, t);
}

function renderMiniSucculent(buf: PixelBuffer, cx: number, cy: number): void {
  buf.ellipseShadow(cx, cy + 16, 11, 3, 0.5);
  buf.fillTrapezoid(cy + 6, cy + 16, cx - 8, cx + 8, cx - 6, cx + 6, PALETTE.potTerra, PALETTE.potTerraDark);
  buf.rect(cx - 9, cy + 4, 18, 3, PALETTE.potTerra);
  buf.rect(cx - 8, cy + 4, 16, 1, PALETTE.woodHi);
  buf.ellipse(cx - 5, cy + 2, 4, 3, PALETTE.succulent);
  buf.ellipse(cx + 5, cy + 2, 4, 3, PALETTE.succulent);
  buf.ellipse(cx, cy, 5, 4, PALETTE.succulentLight);
  buf.ellipse(cx - 2, cy - 2, 3, 2, PALETTE.forestLeafHi);
  buf.ellipse(cx + 3, cy - 1, 3, 2, PALETTE.succulentLight);
}

function renderDeskLamp(
  buf: PixelBuffer,
  state: WorkspaceState,
): { x: number; y: number } {
  const bx = 56;
  const by = 188;

  buf.ellipseShadow(bx + 2, by + 3, 18, 5, 0.45);
  buf.ellipse(bx, by + 2, 16, 4, PALETTE.bezel);
  buf.ellipse(bx, by, 15, 4, PALETTE.lampMetalDark);
  buf.ellipse(bx - 3, by - 1, 8, 2, PALETTE.lampMetalMid);

  const elbowX = 36;
  const elbowY = 132;
  const topJointX = 76;
  const topJointY = 104;

  buf.thickLine(bx - 2, by - 2, elbowX, elbowY, 2, PALETTE.lampMetalDark);
  buf.line(bx - 3, by - 2, elbowX - 1, elbowY, PALETTE.lampMetalMid);
  buf.thickLine(elbowX, elbowY, topJointX, topJointY, 1.6, PALETTE.lampMetalDark);
  buf.line(elbowX, elbowY - 1, topJointX, topJointY - 1, PALETTE.lampMetalMid);

  buf.ellipse(elbowX, elbowY, 3, 3, PALETTE.lampBrass);
  buf.px(elbowX - 1, elbowY - 1, PALETTE.lampBrassHi);
  buf.ellipse(topJointX, topJointY, 3, 3, PALETTE.lampBrass);
  buf.px(topJointX - 1, topJointY - 1, PALETTE.lampBrassHi);

  const headX = 90;
  const headY = 112;
  buf.fillTrapezoid(
    headY - 7,
    headY + 2,
    topJointX + 1,
    headX + 8,
    topJointX - 3,
    headX + 15,
    PALETTE.lampMetalDark,
    PALETTE.bezel,
  );
  buf.line(topJointX + 1, headY - 7, headX + 8, headY - 7, PALETTE.lampMetalMid);

  const bulbCol =
    state.lampMode === 'warm'
      ? PALETTE.lampCore
      : state.lampMode === 'dim'
        ? PALETTE.lampAmber
        : PALETTE.chassisMid;
  buf.fillTrapezoid(headY + 2, headY + 5, topJointX + 1, headX + 12, topJointX + 4, headX + 10, bulbCol);

  if (state.hoveredTarget === 'lamp') {
    buf.rectOutline(elbowX - 5, topJointY - 6, 76, 94, PALETTE.lampGlow);
  }

  return { x: headX + 4, y: headY + 5 };
}

function renderBooksAndManga(buf: PixelBuffer, state: WorkspaceState): void {
  const x = 34;
  const baseY = 252;

  buf.ellipseShadow(x + 42, baseY + 2, 48, 7, 0.45);

  const books: Array<{
    dx: number;
    w: number;
    h: number;
    spine: RGB;
    band: RGB;
    top: RGB;
    ink: RGB;
    label: string;
  }> = [
    { dx: 0, w: 60, h: 9, spine: PALETTE.bookAtomic, band: PALETTE.bookAtomicBand, top: PALETTE.notebookPaper, ink: PALETTE.woodDeep, label: 'ATOMIC' },
    { dx: 2, w: 57, h: 9, spine: PALETTE.bookStory, band: PALETTE.bookStoryDark, top: PALETTE.lampAmber, ink: PALETTE.woodDeep, label: 'STORY' },
    { dx: 1, w: 56, h: 8, spine: PALETTE.bookMytskm, band: PALETTE.bookMytskmDark, top: PALETTE.skyMid, ink: PALETTE.notebookPaper, label: 'MYTSKM' },
    { dx: 3, w: 53, h: 8, spine: PALETTE.bookTimun2, band: PALETTE.woodDark, top: PALETTE.bookTimun2, ink: PALETTE.notebookPaper, label: 'TIMUN2' },
    { dx: 4, w: 50, h: 8, spine: PALETTE.bookTimun1, band: PALETTE.forestMidDark, top: PALETTE.succulentLight, ink: PALETTE.woodDeep, label: 'TIMUN1' },
  ];

  let curY = baseY;
  for (let i = 0; i < books.length; i++) {
    const b = books[i];
    curY -= b.h;
    const bx = x + b.dx;

    buf.rect(bx, curY, b.w, b.h, b.spine);
    buf.rect(bx + 4, curY, 3, b.h, b.band);
    buf.rect(bx + b.w - 6, curY, 2, b.h, b.band);
    buf.rect(bx + b.w, curY + 1, 5, b.h - 2, PALETTE.notebookPaper);
    buf.rect(bx + b.w + 1, curY + 3, 4, 1, PALETTE.notebookShade);
    buf.rect(bx + b.w + 1, curY + 5, 4, 1, PALETTE.notebookShade);

    if (i === books.length - 1) {
      buf.fillTrapezoid(curY - 8, curY, bx + 5, bx + b.w + 8, bx, bx + b.w + 4, b.top, b.spine);
      buf.rect(bx + 13, curY - 6, 19, 4, PALETTE.notebookPaper);
    } else {
      buf.rect(bx, curY, b.w, 1, PALETTE.bezel);
    }

    buf.tinyText(b.label, bx + 11, curY + 2, b.ink);
  }

  // Leaning Manga Pair beside the stack: Naruto (orange) & Detective Conan (crimson/blue)
  const mx = x + 66;
  const my = 206;
  buf.rect(mx, my, 8, 35, PALETTE.mangaNaruto);
  buf.rect(mx, my + 4, 8, 4, PALETTE.mangaNarutoBand);
  buf.rect(mx + 1, my + 12, 6, 10, PALETTE.bezel);
  buf.rect(mx + 2, my + 14, 4, 6, PALETTE.lampGlow);
  buf.rect(mx + 7, my, 1, 35, PALETTE.woodDeep);

  buf.rect(mx + 9, my + 2, 8, 33, PALETTE.mangaConan);
  buf.rect(mx + 9, my + 6, 8, 4, PALETTE.notebookPaper);
  buf.rect(mx + 9, my + 18, 8, 5, PALETTE.mangaConanBlue);
  buf.rect(mx + 11, my + 26, 4, 4, PALETTE.notebookPaper);
  buf.rect(mx + 16, my + 2, 1, 33, PALETTE.bezel);

  if (state.hoveredTarget === 'books') {
    buf.rectOutline(x - 2, my - 4, 88, 56, PALETTE.lampGlow);
  }
}

function renderFieldNotebook(buf: PixelBuffer, state: WorkspaceState): void {
  const nx = 388;
  const ny = 218;

  buf.fillTrapezoid(ny + 2, ny + 39, nx + 2, nx + 58, nx - 4, nx + 64, PALETTE.woodDeep);
  buf.fillTrapezoid(ny, ny + 36, nx + 4, nx + 56, nx - 2, nx + 62, PALETTE.notebookCover);

  buf.fillTrapezoid(ny + 2, ny + 33, nx + 6, nx + 29, nx + 1, nx + 28, PALETTE.notebookPaper, PALETTE.notebookShade);
  buf.fillTrapezoid(ny + 2, ny + 33, nx + 31, nx + 54, nx + 31, nx + 59, PALETTE.notebookPaper, PALETTE.notebookShade);

  buf.line(nx + 30, ny + 2, nx + 30, ny + 34, PALETTE.woodDark);

  buf.rectOutline(nx + 8, ny + 7, 15, 11, PALETTE.chassisMid);
  buf.rect(nx + 10, ny + 10, 11, 2, PALETTE.woodMid);
  buf.rect(nx + 8, ny + 21, 16, 1, PALETTE.chassisLight);
  buf.rect(nx + 8, ny + 25, 12, 1, PALETTE.chassisLight);

  buf.rect(nx + 35, ny + 8, 16, 1, PALETTE.chassisMid);
  buf.rect(nx + 35, ny + 12, 12, 1, PALETTE.chassisLight);
  buf.rect(nx + 35, ny + 16, 15, 1, PALETTE.chassisLight);
  buf.rect(nx + 35, ny + 21, 10, 6, PALETTE.figmaBlue);

  buf.thickLine(nx + 39, ny + 32, nx + 56, ny + 13, 1, PALETTE.penBody);
  buf.line(nx + 39, ny + 32, nx + 42, ny + 29, PALETTE.bezel);
  buf.px(nx + 53, ny + 16, PALETTE.chassisMid);

  if (state.hoveredTarget === 'notebook') {
    buf.rectOutline(nx - 4, ny - 2, 68, 40, PALETTE.lampGlow);
  }
}

function renderTukuCoffee(buf: PixelBuffer, state: WorkspaceState, t: number): void {
  const cx = 358;
  const baseY = 247;

  buf.ellipseShadow(cx + 2, baseY + 3, 22, 6, 0.48);
  buf.ellipse(cx, baseY + 1, 20, 5, PALETTE.woodDeep);
  buf.ellipse(cx, baseY, 19, 4, PALETTE.coaster);
  buf.ellipse(cx - 2, baseY - 1, 14, 2, PALETTE.coasterHi);

  const topY = baseY - 43;
  const botY = baseY - 1;
  const topHalfW = 14;
  const botHalfW = 10;

  const strawTopX = cx + 8;
  const strawTopY = topY - 14;
  buf.thickLine(cx + 2, topY + 2, strawTopX, strawTopY, 1, PALETTE.tukuStraw);
  buf.line(cx + 3, topY + 2, strawTopX + 1, strawTopY, PALETTE.tukuRim);

  buf.fillTrapezoid(topY, botY, cx - topHalfW, cx + topHalfW, cx - botHalfW, cx + botHalfW, PALETTE.tukuGlass, PALETTE.chassisMid);

  const fillFraction = state.coffeeLevel / 4;
  if (fillFraction > 0) {
    const rippleY = Math.sin(t * 14) * state.coffeeRipple * 2.2;
    const liqTopY = Math.round(botY - 3 - fillFraction * 34 + rippleY);
    const spanCup = botY - topY;

    for (let y = Math.max(topY + 3, liqTopY); y < botY - 1; y++) {
      const fCup = (y - topY) / spanCup;
      const halfW = Math.round(topHalfW + (botHalfW - topHalfW) * fCup) - 1;
      const fLiq = (y - liqTopY) / Math.max(1, botY - 1 - liqTopY);

      for (let x = cx - halfW; x <= cx + halfW; x++) {
        const b = buf.bayer4(x, y);
        let col: RGB;
        if (fLiq < 0.22 + b * 0.14) {
          col = PALETTE.tukuEspresso;
        } else if (fLiq < 0.52 + b * 0.18) {
          col = PALETTE.tukuCaramel;
        } else if (fLiq < 0.8 + b * 0.16) {
          col = PALETTE.tukuMilk;
        } else {
          col = PALETTE.tukuCream;
        }
        buf.px(x, y, col);
      }
    }

    const iceBob = Math.round(Math.sin(t * 2.5) * 0.6 + state.coffeeRipple * Math.sin(t * 18) * 1.8);
    const iceY = Math.max(topY + 4, liqTopY + 1 + iceBob);
    if (iceY < botY - 8) {
      buf.rect(cx - 8, iceY, 5, 5, PALETTE.tukuIce);
      buf.rect(cx - 8, iceY + 3, 5, 2, PALETTE.tukuIceShade);
      buf.rect(cx - 1, iceY + 2, 6, 5, PALETTE.tukuIce);
      buf.rect(cx - 1, iceY + 5, 6, 2, PALETTE.tukuIceShade);
      buf.rect(cx + 5, iceY, 4, 4, PALETTE.tukuIce);
    }
  } else {
    buf.rect(cx - 5, botY - 6, 4, 4, PALETTE.tukuIce);
    buf.rect(cx + 1, botY - 5, 5, 3, PALETTE.tukuIceShade);
  }

  const sleeveTop = topY + 15;
  const sleeveBot = topY + 27;
  const fS0 = (sleeveTop - topY) / (botY - topY);
  const fS1 = (sleeveBot - topY) / (botY - topY);
  const sw0 = Math.round(topHalfW + (botHalfW - topHalfW) * fS0);
  const sw1 = Math.round(topHalfW + (botHalfW - topHalfW) * fS1);
  buf.fillTrapezoid(sleeveTop, sleeveBot, cx - sw0, cx + sw0, cx - sw1, cx + sw1, PALETTE.tukuSleeve, PALETTE.tukuSleeveShade);
  buf.tinyText('TUKU', cx - 8, sleeveTop + 4, PALETTE.tukuInk);
  buf.rect(cx - 8, sleeveTop + 10, 15, 1, PALETTE.tukuCaramel);

  buf.ellipse(cx, topY, topHalfW + 1, 3, PALETTE.tukuRim);
  buf.ellipse(cx, topY - 1, topHalfW, 2, PALETTE.tukuGlass);
  buf.line(cx - topHalfW + 2, topY + 4, cx - botHalfW + 2, botY - 3, PALETTE.tukuRim, 0.55);
  buf.line(cx + topHalfW - 2, topY + 4, cx + botHalfW - 2, botY - 3, PALETTE.skyBright, 0.3);

  buf.px(cx - 6, botY - 7, PALETTE.tukuRim);
  buf.px(cx + 6, botY - 10, PALETTE.tukuRim);
  buf.px(cx + 4, topY + 9, PALETTE.tukuRim);

  if (state.hoveredTarget === 'coffee') {
    buf.rectOutline(cx - 19, topY - 15, 38, 66, PALETTE.tukuCream);
  }
}

function renderAtmosphericLighting(
  buf: PixelBuffer,
  state: WorkspaceState,
  lampX: number,
  lampY: number,
  t: number,
): void {
  const pal = getOutdoorPalette(state.timeOfDay, state.season, state.rainIntensity === 'off');
  const flicker = state.reducedMotion ? 0 : Math.sin(t * 2.1) * 0.024 + Math.sin(t * 5.7) * 0.011;

  // Ambient indoor dimming at night or sore so the warm desk lamp glows extra cozy!
  const ambientDarken = pal.nightDim + (state.lampMode === 'off' ? 0.22 : 0);
  if (ambientDarken > 0.01) {
    buf.rectAlpha(0, 172, 480, 98, PALETTE.macMidDeep, Math.min(0.55, ambientDarken));
  }

  // Desk lamp warm amber cone
  if (state.lampMode !== 'off') {
    const nightBoost = pal.isNight ? 1.18 : 1.0;
    const baseStrength = (state.lampMode === 'warm' ? 0.5 : 0.24) * nightBoost;
    const strength = baseStrength + flicker;

    buf.ditherRadialGlow(lampX, lampY + 4, 34, 24, PALETTE.lampCore, strength * 0.8, 96, 175);
    buf.ditherRadialGlow(110, 206, 178, 88, PALETTE.lampAmber, strength * 0.68, 128, 270);
    buf.ditherRadialGlow(94, 224, 114, 54, PALETTE.lampGlow, strength * 0.4, 166, 270);
  }

  // Soft laptop screen glow onto keyboard & green deskmat (only when lid is open)
  if (state.lidProgress > 0.15) {
    buf.ditherRadialGlow(
      240,
      214,
      78,
      38,
      pal.windowTint,
      0.16 * state.lidProgress,
      180,
      266,
    );
  }

  // Outdoor time-of-day window spill onto right side of desk (sunset amber in sore, moonlight in malam!)
  buf.ditherRadialGlow(392, 198, 118, 62, pal.windowTint, pal.windowTintStrength, 168, 268);

  // Subtle cinematic edge vignette
  for (let y = 0; y < buf.height; y++) {
    const ny = (y / buf.height - 0.5) * 2;
    const ny2 = ny * ny;
    for (let x = 0; x < buf.width; x++) {
      const nx = (x / buf.width - 0.5) * 2;
      const dist = nx * nx * 0.65 + ny2 * 0.55;
      if (dist > 0.74) {
        const vig = Math.min(0.26, (dist - 0.74) * 0.46);
        if (vig > buf.bayer8(x, y) * 0.35) {
          buf.darkenPx(x, y, 1 - vig);
        }
      }
    }
  }
}
