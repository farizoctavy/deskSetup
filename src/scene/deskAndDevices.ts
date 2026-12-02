import { PALETTE, type RGB } from '../engine/palette';
import { type PixelBuffer } from '../engine/pixelBuffer';
import { type WorkspaceState } from '../engine/state';
import { renderForestPhoto } from './forestWindow';

/**
 * Renders the first-person warm wood desk, striped green deskmat,
 * the open/close laptop displaying a matching seasonal photo,
 * and the white earpods (plugged into left port toward viewer when open,
 * or coiled neatly beside & lightly draping over the closed laptop when shut).
 */
export function renderDeskAndDevices(buf: PixelBuffer, state: WorkspaceState): void {
  renderWoodDesk(buf);
  renderStripedGreenDeskmat(buf);
  renderLaptop(buf, state);
  renderEarpods(buf, state);
}

function renderWoodDesk(buf: PixelBuffer): void {
  const topY = 175;
  buf.ditherGradV(0, topY, 480, 95, [
    PALETTE.woodDark,
    PALETTE.woodMid,
    PALETTE.woodWarm,
    PALETTE.woodMid,
  ]);

  const grainYs = [184, 198, 214, 232, 250];
  for (const gy of grainYs) {
    for (let x = 0; x < 480; x++) {
      const wave = Math.sin(x * 0.05 + gy * 0.3);
      if (wave > 0.25 && buf.bayer4(x, gy) < 0.55) {
        buf.blendPx(x, gy, PALETTE.woodDeep, 0.35);
      } else if (wave < -0.55 && buf.bayer4(x, gy) < 0.35) {
        buf.blendPx(x, gy, PALETTE.woodHi, 0.22);
      }
    }
  }

  buf.rectAlpha(0, topY, 480, 3, PALETTE.skyMid, 0.16);
  buf.rect(0, 265, 480, 2, PALETTE.woodHi);
  buf.rect(0, 267, 480, 3, PALETTE.woodDeep);
}

function renderStripedGreenDeskmat(buf: PixelBuffer): void {
  const topY = 186;
  const botY = 263;
  const topX0 = 96;
  const topX1 = 384;
  const botX0 = 66;
  const botX1 = 414;
  const spanY = botY - topY;

  buf.fillTrapezoid(topY + 1, botY + 2, topX0 - 2, topX1 + 2, botX0 - 2, botX1 + 2, PALETTE.woodDeep);

  for (let y = topY; y < botY; y++) {
    const f = (y - topY) / spanY;
    const lx = Math.round(topX0 + (botX0 - topX0) * f);
    const rx = Math.round(topX1 + (botX1 - topX1) * f);
    const rowW = Math.max(1, rx - lx);

    for (let x = lx; x < rx; x++) {
      const u = (x - lx) / rowW;
      const stripePos = u * 26;
      const stripeIdx = Math.floor(stripePos);
      const frac = stripePos - stripeIdx;
      const b = buf.bayer4(x, y);

      let col: RGB;
      if (frac < 0.14 && stripeIdx % 2 === 0) {
        col = f > 0.65 && b > 0.5 ? PALETTE.matGreenStripe : PALETTE.matGreenCream;
      } else if (stripeIdx % 2 === 0) {
        col = f > 0.55 + b * 0.25 ? PALETTE.matGreenDark : PALETTE.matGreenMid;
      } else {
        col = f > 0.55 + b * 0.25 ? PALETTE.matGreenDeep : PALETTE.matGreenDark;
      }
      buf.px(x, y, col);
    }
  }

  for (let x = topX0 + 3; x < topX1 - 3; x += 3) {
    buf.px(x, topY + 2, PALETTE.matGreenStripe);
  }
  for (let x = botX0 + 3; x < botX1 - 3; x += 3) {
    buf.px(x, botY - 3, PALETTE.matGreenStripe);
  }
  for (let y = topY + 3; y < botY - 3; y += 3) {
    const f = (y - topY) / spanY;
    const lx = Math.round(topX0 + (botX0 - topX0) * f) + 2;
    const rx = Math.round(topX1 + (botX1 - topX1) * f) - 3;
    buf.px(lx, y, PALETTE.matGreenStripe);
    buf.px(rx, y, PALETTE.matGreenStripe);
  }
}

function renderLaptop(buf: PixelBuffer, state: WorkspaceState): void {
  const lx = 166;
  const lw = 148;
  const hingeY = 204;
  const deckTop = hingeY + 1;
  const deckBot = deckTop + 37;
  const deckBotL = lx - 17;
  const deckBotR = lx + lw + 17;
  const openT = Math.max(0, Math.min(1, state.lidProgress));

  // Grounded contact shadow beneath the MacBook on the striped green deskmat
  buf.ellipseShadow(lx + lw / 2, deckBot + 2, 92, 8, 0.5);

  // ---- STATE A: CLOSED MIDNIGHT BLUE MACBOOK CLAMSHELL ----
  if (openT <= 0.08) {
    // Sleek closed Midnight Blue aluminum top shell resting flat on the deskmat
    buf.fillTrapezoid(
      deckTop - 2,
      deckBot,
      lx - 1,
      lx + lw + 1,
      deckBotL,
      deckBotR,
      PALETTE.macMidLight,
      PALETTE.macMidBase,
    );

    // Subtle brushed Midnight Blue diagonal metallic catchlight across closed top cover
    for (let y = deckTop; y < deckBot - 2; y++) {
      const f = (y - deckTop) / Math.max(1, deckBot - deckTop);
      const rowL = Math.round(lx + (deckBotL - lx) * f) + 4;
      const rowR = Math.round(lx + lw + (deckBotR - (lx + lw)) * f) - 4;
      for (let x = rowL; x < rowR; x++) {
        const diag = (x - rowL) * 0.55 + (y - deckTop) * 1.4;
        if (diag > 36 && diag < 68 && buf.bayer8(x, y) < 0.28) {
          buf.blendPx(x, y, PALETTE.macMidSheen, 0.25);
        }
      }
    }

    // Back spine edge highlight & slim side chamfer bevels
    buf.rect(lx, deckTop - 2, lw, 1, PALETTE.macMidHi);
    buf.line(lx - 1, deckTop - 1, deckBotL, deckBot, PALETTE.macMidHi);
    buf.line(lx + lw + 1, deckTop - 1, deckBotR, deckBot, PALETTE.macMidDark);

    // Minimal glossy dark-navy Apple emblem silhouette centered on the closed Midnight Blue lid!
    const acx = lx + (lw >> 1);
    const acy = deckTop + 18;
    buf.ellipse(acx - 2, acy, 3, 4, PALETTE.macMidDeep);
    buf.ellipse(acx + 2, acy, 3, 4, PALETTE.macMidDeep);
    buf.px(acx + 4, acy - 1, PALETTE.macMidBase); // tiny signature bite cutout
    buf.px(acx + 1, acy - 5, PALETTE.macMidDeep); // leaf stem
    buf.px(acx + 2, acy - 6, PALETTE.macMidDeep);
    // Subtle glossy rim highlight on emblem
    buf.px(acx - 3, acy - 2, PALETTE.macMidHi);

    // Front clamshell seam + slim aluminum lower chassis + centered thumb notch
    buf.rect(deckBotL, deckBot, deckBotR - deckBotL, 5, PALETTE.macMidDeep);
    buf.rect(deckBotL, deckBot, deckBotR - deckBotL, 1, PALETTE.macMidHi); // lid edge shine
    buf.rect(deckBotL + 1, deckBot + 2, deckBotR - deckBotL - 2, 1, PALETTE.macMidBase); // seam
    const thumbX = lx + (lw >> 1) - 11;
    buf.rect(thumbX, deckBot + 1, 22, 2, PALETTE.bezel);
    buf.rect(thumbX + 1, deckBot + 3, 20, 1, PALETTE.macMidLight);

    if (state.hoveredTarget === 'laptop') {
      buf.rectOutline(deckBotL - 2, deckTop - 4, deckBotR - deckBotL + 4, deckBot - deckTop + 11, PALETTE.macMidSheen);
    }
    return;
  }

  // ---- STATE B: OPEN (OR OPENING/CLOSING) MIDNIGHT BLUE MACBOOK ----
  const fullLidH = 86;
  const curLidH = Math.max(10, Math.round(fullLidH * openT));
  const ly = hingeY - curLidH;

  // Outer Midnight Blue anodized aluminum lid housing
  buf.rect(lx, ly - 1, lw, curLidH + 2, PALETTE.macMidLight);
  buf.rect(lx - 1, ly, lw + 2, curLidH, PALETTE.macMidBase);
  buf.rect(lx, ly - 1, lw, 1, PALETTE.macMidSheen); // cool Midnight Blue top rim catchlight
  buf.rect(lx, ly, lw, curLidH, PALETTE.bezel); // slim dark glass screen bezel

  // Screen interior: STILL PHOTO matching the exact current Time of Day + Season outside!
  const sx = lx + 4;
  const sy = ly + 4;
  const sw = lw - 8;
  const sh = Math.max(2, curLidH - 9);

  if (sh >= 14) {
    // Crisp dark macOS desktop / Photos viewer surround
    buf.rect(sx, sy, sw, sh, PALETTE.macMidDeep);

    // Subtle macOS Photos top bar (tiny traffic lights, no video scrubber!)
    buf.rect(sx, sy, sw, 7, PALETTE.macMidDark);
    buf.px(sx + 4, sy + 3, PALETTE.figmaCoral);
    buf.px(sx + 8, sy + 3, PALETTE.lampGlow);
    buf.px(sx + 12, sy + 3, PALETTE.figmaGreen);

    // Clean crisp white-trimmed photograph mat framed neatly inside macOS screen
    const px0 = sx + 5;
    const py0 = sy + 9;
    const pw = sw - 10;
    const ph = Math.max(4, sh - 13);
    if (ph >= 8) {
      buf.rect(px0 - 1, py0 - 1, pw + 2, ph + 2, PALETTE.figmaCream);
      renderForestPhoto(buf, px0, py0, pw, ph, state.timeOfDay, state.season, state.rainIntensity === 'off');
    }
  }

  // Iconic MacBook top camera notch centered on bezel
  if (curLidH > 24) {
    const notchW = 18;
    const notchX = lx + ((lw - notchW) >> 1);
    buf.rect(notchX, ly + 1, notchW, 6, PALETTE.bezel);
    buf.px(notchX + (notchW >> 1), ly + 4, PALETTE.macMidHi);
  }

  // Bottom dark glass chin + gentle diagonal glass reflection
  buf.rect(lx + 1, hingeY - 4, lw - 2, 4, PALETTE.bezel);
  if (sh > 24) {
    buf.line(sx + 3, sy + 9, sx + 15, sy + 21, PALETTE.figmaCream, 0.08);
  }

  // ---- Midnight Blue Unibody Aluminum Base Deck ----
  buf.fillTrapezoid(
    deckTop,
    deckBot,
    lx - 1,
    lx + lw + 1,
    deckBotL,
    deckBotR,
    PALETTE.macMidLight,
    PALETTE.macMidBase,
  );
  // Subtle Midnight Blue edge highlights
  buf.line(lx - 1, deckTop, deckBotL, deckBot, PALETTE.macMidHi);
  buf.line(lx + lw + 1, deckTop, deckBotR, deckBot, PALETTE.macMidDark);

  // Dark hinge clutch bar
  buf.rect(lx + 14, deckTop, lw - 28, 3, PALETTE.bezel);
  buf.rect(lx + 16, deckTop + 1, lw - 32, 1, PALETTE.macMidDark);

  // Subtle left-side USB-C port slots along left bevel edge
  buf.rect(lx - 5, deckTop + 9, 2, 3, PALETTE.bezel);
  buf.rect(lx - 7, deckTop + 14, 2, 3, PALETTE.bezel);

  // Side speaker grille perforations
  for (let row = 0; row < 6; row++) {
    const gy = deckTop + 6 + row * 3;
    const f = (gy - deckTop) / (deckBot - deckTop);
    const leftEdge = Math.round(lx + (deckBotL - lx) * f) + 6;
    const rightEdge = Math.round(lx + lw + (deckBotR - (lx + lw)) * f) - 12;
    for (let dx = 0; dx < 6; dx += 2) {
      buf.px(leftEdge + dx, gy, PALETTE.macMidDeep);
      buf.px(rightEdge + dx, gy, PALETTE.macMidDeep);
    }
  }

  // Recessed black MacBook keyboard well (5 clean rows of keys)
  const kbTop = deckTop + 5;
  const kbBot = deckTop + 23;
  buf.fillTrapezoid(kbTop, kbBot, lx + 14, lx + lw - 14, lx + 7, lx + lw - 7, PALETTE.bezel);
  for (let r = 0; r < 5; r++) {
    const ry = kbTop + 2 + r * 3;
    const f = (ry - deckTop) / (deckBot - deckTop);
    const kStart = Math.round(lx + 15 + (deckBotL - lx) * f * 0.45);
    const kEnd = Math.round(lx + lw - 15 + (deckBotR - (lx + lw)) * f * 0.45);
    let cx = kStart;
    let idx = 0;
    while (cx < kEnd - 4) {
      let kw = 6;
      if (r === 4 && idx === 4) kw = 32;
      else if (idx === 0 || cx + 9 >= kEnd) kw = 9;
      if (cx + kw > kEnd) kw = kEnd - cx;
      if (kw < 3) break;
      buf.rect(cx, ry, kw, 2, PALETTE.macKey);
      buf.rect(cx, ry, kw, 1, PALETTE.macKeyHi);
      cx += kw + 1;
      idx++;
    }
  }

  // Large centered Midnight Blue Force Touch trackpad
  const tpTop = deckTop + 25;
  const tpBot = deckBot - 3;
  buf.fillTrapezoid(tpTop, tpBot, lx + 46, lx + lw - 46, lx + 43, lx + lw - 43, PALETTE.macMidDeep);
  buf.fillTrapezoid(tpTop + 1, tpBot - 1, lx + 47, lx + lw - 47, lx + 44, lx + lw - 44, PALETTE.macMidBase);

  // Front Midnight Blue unibody aluminum lip + centered thumb-open cutout
  buf.rect(deckBotL, deckBot, deckBotR - deckBotL, 4, PALETTE.macMidDeep);
  buf.rect(deckBotL, deckBot, deckBotR - deckBotL, 1, PALETTE.macMidHi);
  buf.rect(deckBotL + 1, deckBot + 1, deckBotR - deckBotL - 2, 1, PALETTE.macMidBase);
  const thumbX = lx + (lw >> 1) - 11;
  buf.rect(thumbX, deckBot, 22, 2, PALETTE.bezel);
  buf.rect(thumbX + 1, deckBot + 2, 20, 1, PALETTE.macMidLight);

  if (state.hoveredTarget === 'laptop') {
    buf.rectOutline(lx - 2, ly - 2, lw + 4, curLidH + 4, PALETTE.macMidSheen);
  }
}

/**
 * Draws a crisp quadratic pixel Bezier cord with a subtle contact shadow beneath it.
 */
function drawCordCurve(
  buf: PixelBuffer,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  thick = false,
): void {
  const steps = 42;
  let prevX = x0;
  let prevY = y0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
    const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
    // Soft contact shadow directly below cable
    buf.line(prevX, prevY + 2, px, py + 2, PALETTE.bezel, 0.35);
    // Underside cool shade + crisp white EarPods cable top
    buf.line(prevX, prevY + 1, px, py + 1, PALETTE.earpodMid);
    buf.line(prevX, prevY, px, py, PALETTE.earpodWhite);
    if (thick) {
      buf.line(prevX + 1, prevY, px + 1, py, PALETTE.earpodWhite);
    }
    prevX = px;
    prevY = py;
  }
}

function drawEarPodBud(buf: PixelBuffer, x: number, y: number, flip: 1 | -1): void {
  // Contact shadow
  buf.ellipseShadow(x + flip, y + 3, 4, 2, 0.52);
  // Sculpted white Apple EarPod head + speaker vent dot
  buf.ellipse(x, y, 3, 2, PALETTE.earpodWhite);
  buf.px(x - flip, y + 1, PALETTE.earpodShade);
  buf.px(x + flip * 2, y, PALETTE.earpodMesh);
  // Short iconic downward stem
  buf.rect(x - (flip > 0 ? 1 : 0), y + 2, 2, 4, PALETTE.earpodWhite);
  buf.px(x - (flip > 0 ? 0 : 1), y + 5, PALETTE.earpodMid);
}

/**
 * Wired USB-C EarPods:
 * - OPEN MacBook: plugged into left USB-C port, white wire sweeping toward the viewer (first-person)!
 * - CLOSED MacBook: neatly stored beside the left of the closed MacBook with cable resting slightly over the lid!
 */
function renderEarpods(buf: PixelBuffer, state: WorkspaceState): void {
  if (state.lidProgress > 0.5) {
    // ---- PLUGGED INTO LEFT USB-C PORT & COMING TOWARD US ----
    // USB-C plug inserted cleanly into the left bezel port of the Midnight Blue MacBook
    const portX = 161;
    const portY = 216;
    // Tiny metal USB-C tip entering port + white connector housing + strain relief collar
    buf.rect(portX - 2, portY, 3, 3, PALETTE.usbMetal);
    buf.rect(portX - 8, portY, 6, 3, PALETTE.earpodWhite);
    buf.rect(portX - 8, portY + 2, 6, 1, PALETTE.earpodShade);
    buf.rect(portX - 11, portY + 1, 3, 2, PALETTE.earpodMid);

    // Main white cable sweeping out from the left USB-C port forward toward viewer!
    drawCordCurve(buf, portX - 11, portY + 1, 134, 224, 146, 250, true);
    // Y-split curving down toward left & right viewer ears at the bottom foreground edge!
    drawCordCurve(buf, 146, 250, 140, 260, 132, 270, false);
    drawCordCurve(buf, 146, 250, 158, 259, 174, 270, false);

    // Iconic white inline mic & volume remote pill on the right lead
    buf.rect(152, 254, 4, 2, PALETTE.earpodWhite);
    buf.px(153, 255, PALETTE.earpodShade);
    // Tiny Y-splitter collar
    buf.rect(145, 249, 3, 3, PALETTE.earpodWhite);
    buf.px(146, 251, PALETTE.earpodShade);
  } else {
    // ---- STORED BESIDE CLOSED MACBOOK, CABLE LIGHTLY RESTING ON LAPTOP ----
    // Soft coiled white EarPods wire resting on the green deskmat beside left of MacBook,
    // with one graceful loop and the USB-C end lightly touching/overlapping the left edge of the closed lid!
    drawCordCurve(buf, 132, 226, 114, 236, 128, 248, false);
    drawCordCurve(buf, 128, 248, 146, 256, 162, 242, false);
    // Upper arc of the white cord gently draping right onto the left edge of the closed Midnight Blue MacBook!
    drawCordCurve(buf, 162, 242, 173, 230, 164, 217, false);
    drawCordCurve(buf, 164, 217, 152, 211, 138, 222, false);

    // Secondary short earbud leads from the coil to the two white EarPods buds
    drawCordCurve(buf, 128, 248, 124, 238, 130, 230, false);
    drawCordCurve(buf, 144, 251, 147, 243, 141, 237, false);

    // Two sculpted white Apple EarPods earbuds resting right beside the closed MacBook
    drawEarPodBud(buf, 130, 225, 1);
    drawEarPodBud(buf, 142, 233, -1);

    // White inline volume/mic pill along the front loop
    buf.rect(121, 242, 5, 2, PALETTE.earpodWhite);
    buf.px(123, 243, PALETTE.earpodShade);

    // Unplugged USB-C connector resting slightly over the left edge of the closed Midnight Blue lid!
    buf.rect(164, 216, 6, 3, PALETTE.earpodWhite);
    buf.rect(164, 218, 6, 1, PALETTE.earpodShade);
    buf.rect(170, 216, 4, 3, PALETTE.usbMetal);
    buf.px(172, 217, PALETTE.bezel); // USB-C hollow tip detail
  }

  // Subtle pixel hover indicator or live floating music note when NIKI is playing!
  if (state.hoveredTarget === 'earpods' || state.nikiPlaying) {
    const bob = state.reducedMotion ? 0 : Math.round(Math.sin(state.time * 3.8) * 2);
    const nx = state.lidProgress > 0.5 ? 140 : 136;
    const ny = (state.lidProgress > 0.5 ? 212 : 206) + bob;
    const noteCol = state.nikiPlaying ? PALETTE.lampGlow : PALETTE.figmaCream;
    // Crisp tiny pixel eighth-note ♪
    buf.rect(nx + 2, ny, 1, 5, noteCol);
    buf.rect(nx + 3, ny, 2, 1, noteCol);
    buf.rect(nx + 4, ny + 1, 1, 1, noteCol);
    buf.rect(nx, ny + 4, 3, 2, noteCol);

    if (state.hoveredTarget === 'earpods') {
      if (state.lidProgress > 0.5) {
        buf.rectOutline(128, 212, 34, 54, PALETTE.lampGlow);
      } else {
        buf.rectOutline(112, 210, 64, 46, PALETTE.lampGlow);
      }
    }
  }
}
