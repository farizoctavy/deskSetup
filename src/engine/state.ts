export type HotspotId =
  | 'window'
  | 'lamp'
  | 'laptop'
  | 'earpods'
  | 'books'
  | 'coffee'
  | 'notebook';

export type LampMode = 'warm' | 'dim' | 'off';
export type RainIntensity = 'off' | 'drizzle' | 'steady' | 'downpour';
type ActiveRainIntensity = Exclude<RainIntensity, 'off'>;
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface WorkspaceState {
  lampMode: LampMode;
  rainIntensity: RainIntensity;
  lastActiveRain: ActiveRainIntensity;
  timeOfDay: TimeOfDay;
  season: Season;
  laptopOpen: boolean;
  lidProgress: number; // 0 = closed, 1 = open
  coffeeLevel: number; // 0..4
  coffeeRipple: number; // 0..1
  rainAudioEnabled: boolean;
  musicAudioEnabled: boolean;
  nikiPlaying: boolean;
  hoveredTarget: HotspotId | null;
  mobilePanTarget: number;
  mobilePan: number;
  reducedMotion: boolean;
  time: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const LOGICAL_WIDTH = 480;
export const LOGICAL_HEIGHT = 270;

export const HOTSPOT_RECTS: Record<HotspotId, Rect> = {
  window: { x: 12, y: 12, w: 456, h: 158 },
  lamp: { x: 30, y: 96, w: 80, h: 98 },
  laptop: { x: 162, y: 118, w: 168, h: 132 },
  earpods: { x: 118, y: 208, w: 46, h: 60 },
  books: { x: 30, y: 196, w: 86, h: 62 },
  coffee: { x: 334, y: 180, w: 50, h: 76 },
  notebook: { x: 386, y: 212, w: 68, h: 48 },
};

export const HOTSPOT_LABELS: Record<HotspotId, string> = {
  window: 'forest window — click to cycle rain / clear',
  lamp: 'desk lamp — click to adjust warm light',
  laptop: 'laptop — click to close',
  earpods: 'earpods — click to play NIKI - Backburner',
  books: 'books & manga — click to view stack',
  coffee: 'es kopi susu tuku — click to take a sip',
  notebook: 'field notebook — click to read desk notes',
};

export function createInitialState(): WorkspaceState {
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  return {
    lampMode: 'warm',
    rainIntensity: 'steady',
    lastActiveRain: 'steady',
    timeOfDay: 'evening',
    season: 'summer',
    laptopOpen: true,
    lidProgress: 1,
    coffeeLevel: 4,
    coffeeRipple: 0,
    rainAudioEnabled: false,
    musicAudioEnabled: false,
    nikiPlaying: false,
    hoveredTarget: null,
    mobilePanTarget: 0,
    mobilePan: 0,
    reducedMotion,
    time: 0,
  };
}
