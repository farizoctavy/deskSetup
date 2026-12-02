import { type Season, type TimeOfDay } from './state';

export type RGB = readonly [number, number, number];

export function hex(code: string): RGB {
  const clean = code.startsWith('#') ? code.slice(1) : code;
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}

export function packRgb(c: RGB, a = 255): number {
  return ((a & 255) << 24) | ((c[2] & 255) << 16) | ((c[1] & 255) << 8) | (c[0] & 255);
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ] as const;
}

function tintRgb(base: RGB, tint: RGB, amount: number): RGB {
  return lerpRgb(base, tint, amount);
}

function scaleRgb(c: RGB, mult: number): RGB {
  return [
    Math.min(255, Math.max(0, Math.round(c[0] * mult))),
    Math.min(255, Math.max(0, Math.round(c[1] * mult))),
    Math.min(255, Math.max(0, Math.round(c[2] * mult))),
  ] as const;
}

export interface OutdoorPalette {
  sky: readonly [RGB, RGB, RGB, RGB];
  cloud: RGB;
  mountainFar: RGB;
  mountainMid: RGB;
  forestBack: RGB;
  forestMidDark: RGB;
  forestMid: RGB;
  forestMidLight: RGB;
  forestNearDark: RGB;
  forestNear: RGB;
  forestNearLight: RGB;
  accentFoliage: RGB;
  accentFoliageHi: RGB;
  floorTop: RGB;
  floorMid: RGB;
  floorDark: RGB;
  riverDeep: RGB;
  riverMid: RGB;
  riverLight: RGB;
  riverFoam: RGB;
  riverRock: RGB;
  mist: RGB;
  rainFar: RGB;
  rainNear: RGB;
  windowTint: RGB;
  windowTintStrength: number;
  nightDim: number;
  isNight: boolean;
  isSnow: boolean;
}

const TIME_SKIES: Record<TimeOfDay, {
  sky: readonly [RGB, RGB, RGB, RGB];
  cloud: RGB;
  mist: RGB;
  tint: RGB;
  tintAmt: number;
  brightness: number;
  windowGlow: RGB;
  windowStrength: number;
  nightDim: number;
}> = {
  morning: {
    sky: [hex('#6d92b5'), hex('#96b6cc'), hex('#cfccd4'), hex('#f0d8c8')],
    cloud: hex('#f7e8dc'),
    mist: hex('#e2dcd8'),
    tint: hex('#f0d2c0'),
    tintAmt: 0.14,
    brightness: 1.04,
    windowGlow: hex('#ffdcc4'),
    windowStrength: 0.13,
    nightDim: 0.0,
  },
  afternoon: {
    sky: [hex('#5488b0'), hex('#7ba8c7'), hex('#a8cadb'), hex('#cfe2e8')],
    cloud: hex('#eaf3f7'),
    mist: hex('#cde0e6'),
    tint: hex('#bfe0ed'),
    tintAmt: 0.1,
    brightness: 1.12,
    windowGlow: hex('#b9dceb'),
    windowStrength: 0.14,
    nightDim: 0.0,
  },
  evening: {
    sky: [hex('#4e587a'), hex('#8a6875'), hex('#cf896b'), hex('#f2bc85')],
    cloud: hex('#f5c99b'),
    mist: hex('#e3b193'),
    tint: hex('#e89964'),
    tintAmt: 0.24,
    brightness: 0.94,
    windowGlow: hex('#f0a86e'),
    windowStrength: 0.16,
    nightDim: 0.08,
  },
  night: {
    sky: [hex('#0f1729'), hex('#182640'), hex('#243857'), hex('#324c6b')],
    cloud: hex('#4c688a'),
    mist: hex('#4c6885'),
    tint: hex('#23385e'),
    tintAmt: 0.56,
    brightness: 0.56,
    windowGlow: hex('#567ca8'),
    windowStrength: 0.11,
    nightDim: 0.34,
  },
};

const SEASON_BASES: Record<Season, {
  mountainFar: RGB;
  mountainMid: RGB;
  forestBack: RGB;
  forestMidDark: RGB;
  forestMid: RGB;
  forestMidLight: RGB;
  forestNearDark: RGB;
  forestNear: RGB;
  forestNearLight: RGB;
  accentFoliage: RGB;
  accentFoliageHi: RGB;
  floorTop: RGB;
  floorMid: RGB;
  floorDark: RGB;
  riverDeep: RGB;
  riverMid: RGB;
  riverLight: RGB;
  riverFoam: RGB;
  riverRock: RGB;
  skyMix: RGB;
  skyMixAmt: number;
}> = {
  spring: {
    mountainFar: hex('#5a7c82'),
    mountainMid: hex('#426966'),
    forestBack: hex('#345e52'),
    forestMidDark: hex('#254d3e'),
    forestMid: hex('#346b4f'),
    forestMidLight: hex('#4f8f64'),
    forestNearDark: hex('#1e4033'),
    forestNear: hex('#2d5c45'),
    forestNearLight: hex('#49825d'),
    accentFoliage: hex('#e89db6'),
    accentFoliageHi: hex('#fbd0de'),
    floorTop: hex('#315944'),
    floorMid: hex('#234535'),
    floorDark: hex('#1b3329'),
    riverDeep: hex('#3c6e7a'),
    riverMid: hex('#588f9c'),
    riverLight: hex('#82b8c2'),
    riverFoam: hex('#cbe3e8'),
    riverRock: hex('#5a6d6e'),
    skyMix: hex('#d9e2e6'),
    skyMixAmt: 0.08,
  },
  summer: {
    mountainFar: hex('#4c7075'),
    mountainMid: hex('#36595b'),
    forestBack: hex('#264a47'),
    forestMidDark: hex('#1a3833'),
    forestMid: hex('#234c3f'),
    forestMidLight: hex('#336851'),
    forestNearDark: hex('#132b26'),
    forestNear: hex('#1d4035'),
    forestNearLight: hex('#2d5e49'),
    accentFoliage: hex('#488260'),
    accentFoliageHi: hex('#6aa678'),
    floorTop: hex('#214036'),
    floorMid: hex('#173028'),
    floorDark: hex('#11241e'),
    riverDeep: hex('#34606d'),
    riverMid: hex('#4c7e8c'),
    riverLight: hex('#73a4b0'),
    riverFoam: hex('#b9d6dc'),
    riverRock: hex('#4b5d61'),
    skyMix: hex('#8fb3bd'),
    skyMixAmt: 0.0,
  },
  autumn: {
    mountainFar: hex('#666775'),
    mountainMid: hex('#574e54'),
    forestBack: hex('#5e4338'),
    forestMidDark: hex('#4d2c22'),
    forestMid: hex('#7a3e28'),
    forestMidLight: hex('#b55c2f'),
    forestNearDark: hex('#381e18'),
    forestNear: hex('#633020'),
    forestNearLight: hex('#9c4a26'),
    accentFoliage: hex('#d97832'),
    accentFoliageHi: hex('#f2b44b'),
    floorTop: hex('#523020'),
    floorMid: hex('#3b2218'),
    floorDark: hex('#291812'),
    riverDeep: hex('#3d5461'),
    riverMid: hex('#5a727d'),
    riverLight: hex('#84979e'),
    riverFoam: hex('#cfc9bf'),
    riverRock: hex('#61564f'),
    skyMix: hex('#d9bfa7'),
    skyMixAmt: 0.12,
  },
  winter: {
    mountainFar: hex('#6f8596'),
    mountainMid: hex('#566d7e'),
    forestBack: hex('#3f5563'),
    forestMidDark: hex('#263842'),
    forestMid: hex('#334a54'),
    forestMidLight: hex('#4c6873'),
    forestNearDark: hex('#1d2c34'),
    forestNear: hex('#293e47'),
    forestNearLight: hex('#405b66'),
    accentFoliage: hex('#cadbe3'),
    accentFoliageHi: hex('#eef6fa'),
    floorTop: hex('#a9c0cc'),
    floorMid: hex('#8ca5b5'),
    floorDark: hex('#698294'),
    riverDeep: hex('#3a5c73'),
    riverMid: hex('#587d94'),
    riverLight: hex('#88adc2'),
    riverFoam: hex('#dcebf2'),
    riverRock: hex('#6e7f8a'),
    skyMix: hex('#d8e6ee'),
    skyMixAmt: 0.16,
  },
};

export function getOutdoorPalette(time: TimeOfDay, season: Season, isClear = false): OutdoorPalette {
  const tm = TIME_SKIES[time];
  const sb = SEASON_BASES[season];
  const clearLift = isClear && time !== 'night' ? 1.07 : 1.0;

  const adapt = (c: RGB, extraTint = 0): RGB => {
    const tinted = tintRgb(c, tm.tint, Math.min(0.85, tm.tintAmt + extraTint));
    return scaleRgb(tinted, tm.brightness * clearLift);
  };

  const sky: readonly [RGB, RGB, RGB, RGB] = [
    scaleRgb(tintRgb(tm.sky[0], sb.skyMix, sb.skyMixAmt), clearLift),
    scaleRgb(tintRgb(tm.sky[1], sb.skyMix, sb.skyMixAmt), clearLift),
    scaleRgb(tintRgb(tm.sky[2], sb.skyMix, sb.skyMixAmt), clearLift),
    scaleRgb(tintRgb(tm.sky[3], sb.skyMix, sb.skyMixAmt), clearLift),
  ];

  const riverTintAmt = time === 'evening' ? 0.34 : time === 'night' ? 0.45 : time === 'morning' ? 0.18 : 0.06;

  return {
    sky,
    cloud: scaleRgb(tintRgb(tm.cloud, sb.skyMix, sb.skyMixAmt), clearLift),
    mountainFar: adapt(sb.mountainFar, 0.12),
    mountainMid: adapt(sb.mountainMid, 0.08),
    forestBack: adapt(sb.forestBack, 0.05),
    forestMidDark: adapt(sb.forestMidDark),
    forestMid: adapt(sb.forestMid),
    forestMidLight: adapt(sb.forestMidLight),
    forestNearDark: adapt(sb.forestNearDark),
    forestNear: adapt(sb.forestNear),
    forestNearLight: adapt(sb.forestNearLight),
    accentFoliage: adapt(sb.accentFoliage, time === 'night' ? -0.1 : 0),
    accentFoliageHi: adapt(sb.accentFoliageHi, time === 'night' ? -0.18 : 0),
    floorTop: adapt(sb.floorTop),
    floorMid: adapt(sb.floorMid),
    floorDark: adapt(sb.floorDark),
    riverDeep: adapt(sb.riverDeep, riverTintAmt * 0.5),
    riverMid: adapt(sb.riverMid, riverTintAmt * 0.7),
    riverLight: tintRgb(adapt(sb.riverLight), tm.sky[3], riverTintAmt),
    riverFoam: tintRgb(adapt(sb.riverFoam), tm.cloud, riverTintAmt * 0.9),
    riverRock: adapt(sb.riverRock),
    mist: tm.mist,
    rainFar: tintRgb(hex('#a8c2cc'), tm.cloud, 0.45),
    rainNear: tintRgb(hex('#d4e6ed'), tm.cloud, 0.5),
    windowTint: tm.windowGlow,
    windowTintStrength: tm.windowStrength * (isClear ? 1.15 : 1.0),
    nightDim: tm.nightDim,
    isNight: time === 'night',
    isSnow: season === 'winter',
  };
}

export const PALETTE = {
  // Warm Wooden Cabin Window Frame
  wallDark: hex('#221712'),
  frameWoodDeep: hex('#342218'),
  frameWoodDark: hex('#4d3323'),
  frameWoodMid: hex('#684630'),
  frameWoodWarm: hex('#845b3e'),
  frameWoodHi: hex('#a67854'),
  sillDark: hex('#392519'),
  sillTop: hex('#5e3f2b'),

  // Warm wood desk
  woodDeep: hex('#3b271c'),
  woodDark: hex('#523626'),
  woodMid: hex('#6c4932'),
  woodWarm: hex('#8a5f40'),
  woodHi: hex('#ab7c56'),

  // Striped Cozy Green Deskmat
  matGreenDeep: hex('#1f382d'),
  matGreenDark: hex('#2a4b3b'),
  matGreenMid: hex('#39634d'),
  matGreenStripe: hex('#6e997d'),
  matGreenCream: hex('#9cb89f'),

  // Warm lamp glow
  lampCore: hex('#fff4cf'),
  lampGlow: hex('#ffd07b'),
  lampAmber: hex('#f09d42'),
  lampMetalDark: hex('#1f2329'),
  lampMetalMid: hex('#363c46'),
  lampBrass: hex('#b88a4d'),
  lampBrassHi: hex('#e2ba78'),

  // Dark navy anodized laptop chassis
  macMidDeep: hex('#0e1522'),
  macMidDark: hex('#162033'),
  macMidBase: hex('#1f2d47'),
  macMidLight: hex('#2d3f61'),
  macMidHi: hex('#4a628c'),
  macMidSheen: hex('#6c86b3'),
  macKey: hex('#10151f'),
  macKeyHi: hex('#28344a'),
  bezel: hex('#0b0f17'),

  // Earpods
  earpodWhite: hex('#f2f5f8'),
  earpodMid: hex('#cfd8e0'),
  earpodShade: hex('#96a4b3'),
  earpodMesh: hex('#4d5866'),
  usbMetal: hex('#bcc5cf'),

  // UI accents
  figmaBlue: hex('#29a3ff'),
  figmaGreen: hex('#39c785'),
  figmaCoral: hex('#f26e5c'),
  figmaCream: hex('#eef2f5'),
  chassisMid: hex('#495160'),
  chassisLight: hex('#6f798b'),
  skyBright: hex('#c7d7d8'),
  skyMid: hex('#8fa9b0'),
  forestLeafHi: hex('#437660'),
  forestMidDark: hex('#1e3836'),

  // Tuku iced coffee
  tukuGlass: hex('#d2e2e8'),
  tukuRim: hex('#eef5f7'),
  tukuIce: hex('#dce9ed'),
  tukuIceShade: hex('#9cb4bd'),
  tukuEspresso: hex('#4a2a16'),
  tukuCaramel: hex('#8e5832'),
  tukuMilk: hex('#c99562'),
  tukuCream: hex('#e7c79d'),
  tukuSleeve: hex('#f4ece0'),
  tukuSleeveShade: hex('#d9ccb9'),
  tukuInk: hex('#3b2417'),
  tukuStraw: hex('#cbb59a'),
  coaster: hex('#765134'),
  coasterHi: hex('#986d49'),

  // Books & Manga spines
  bookAtomic: hex('#ebe5d8'),
  bookAtomicBand: hex('#d4a23f'),
  bookStory: hex('#cf8736'),
  bookStoryDark: hex('#9b5c1c'),
  bookMytskm: hex('#6c87a3'),
  bookMytskmDark: hex('#4d6580'),
  bookTimun2: hex('#d97a66'),
  bookTimun1: hex('#8eb07c'),
  mangaNaruto: hex('#f0681a'),
  mangaNarutoBand: hex('#f5ede0'),
  mangaConan: hex('#b52b2b'),
  mangaConanBlue: hex('#2f64a1'),

  // Notebook & Succulent
  notebookPaper: hex('#efe7d6'),
  notebookShade: hex('#cec3ae'),
  notebookCover: hex('#354b45'),
  penBody: hex('#dce3e8'),
  succulent: hex('#5b946a'),
  succulentLight: hex('#7eb886'),
  potTerra: hex('#a66346'),
  potTerraDark: hex('#78422d'),
} as const;
