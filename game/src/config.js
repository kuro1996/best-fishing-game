// Golden Hour Angler — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Water surface line; the pier deck the angler stands on. */
export const WATER_Y = 318;
export const PIER_Y = 268;

/** The rod tip, where the line leaves the rod. */
export const ROD_TIP = { x: 336, y: 118 };

/** One full fishing day: 06:00 to 18:00 in this many real seconds. */
export const DAY_SECONDS = 240;
/** Day value that makes the day a triumph. */
export const TARGET_VALUE = 60;
/** How long the hook may sit unbothered before the angler reels it in. */
export const MAX_WAIT_SECONDS = 14;

export const HOOK = {
  sinkSpeed: 150,
  /** Hook rest depth is picked by the cast: near casts stay shallow, far casts go deep. */
  minDepth: 60,
  maxDepth: 300,
};

/** Reel minigame: hold to reel, release to rest the line. */
export const REEL = {
  reelSpeed: 120,
  tensionPerSecond: 26,
  fightTensionPerSecond: 22,
  relaxPerSecond: 46,
  maxTension: 100,
  /** Tension above this flashes the line red: a warning, not a snap. */
  warnTension: 70,
};

/** Bait tiers: what they cost (coins earned from catches) and what they do. */
export const BAITS = [
  { key: 'bread', name: 'Bread', price: 0, bite: 1.0, rare: 1.0, blurb: 'Free — the fish know it' },
  { key: 'worms', name: 'Worms', price: 8, bite: 1.6, rare: 1.4, blurb: 'Wriggly. Fish come faster' },
  { key: 'lure', name: 'Shiny Lure', price: 20, bite: 2.2, rare: 3.0, blurb: 'Flashy — rare fish notice' },
];

/**
 * Fish species. `depth` is how far below the surface they cruise, `value` what
 * one is worth at the end of the day, `weight` how common it is, `fight` how
 * hard it pulls while being reeled, `interest` how fast it notices the hook.
 */
export const SPECIES = [
  { key: 'minnow', name: 'Minnow', value: 1, size: 44, depth: [40, 130], speed: 46, weight: 30, fight: 14, interest: 1.6, body: '#8fb8d8', belly: '#eaf6ff', fin: '#3f7fa8' },
  { key: 'bluegill', name: 'Bluegill', value: 3, size: 58, depth: [70, 170], speed: 58, weight: 24, fight: 22, interest: 1.2, body: '#ff8c1a', belly: '#ffd94d', fin: '#2563eb' },
  { key: 'perch', name: 'Perch', value: 5, size: 66, depth: [110, 210], speed: 66, weight: 18, fight: 30, interest: 1.0, body: '#65a30d', belly: '#fef08a', fin: '#ea580c' },
  { key: 'catfish', name: 'Catfish', value: 9, size: 96, depth: [170, 290], speed: 44, weight: 10, fight: 44, interest: 0.8, body: '#7c8aa0', belly: '#e2e8f0', fin: '#334155' },
  { key: 'koi', name: 'Golden Koi', value: 25, size: 88, depth: [190, 300], speed: 84, weight: 3, fight: 58, interest: 0.9, body: '#ffb300', belly: '#fff3b0', fin: '#ff6d00' },
  { key: 'boot', name: 'Old Boot', value: 0, size: 64, depth: [60, 300], speed: 12, weight: 4, fight: 6, interest: 0.5, body: '#6d4c2f', belly: '#a1887f', fin: '#4e342e', junk: true },
  { key: 'chest', name: 'Sunken Chest', value: 40, size: 96, depth: [260, 310], speed: 8, weight: 1, fight: 70, interest: 0.4, body: '#8d6e3f', belly: '#ffd700', fin: '#5d4037', junk: true, treasure: true },
];

export const FISH_COUNT = 9;
/** How many fish the lake holds at once; the pool is allocated at boot. */
export const POOL_SIZE = 16;

export const PALETTE = {
  skyTop: '#2b4a7f',
  skyMid: '#e8915a',
  skyLow: '#f6c453',
  sun: '#ffd94d',
  sunGlow: 'rgba(255, 217, 77, 0.35)',
  waterTop: '#3f7fa8',
  waterDeep: '#14425e',
  waterLine: '#bfe3f2',
  pier: '#7a5230',
  pierDark: '#5d3d22',
  pierPost: '#4a2f1a',
  anglerShirt: '#d94f3d',
  anglerSkin: '#e8b98a',
  anglerHat: '#f2c94c',
  line: '#eef3f6',
  lineWarn: '#ff5a4e',
  panel: 'rgba(10, 26, 40, 0.82)',
  panelEdge: '#7fb3d5',
  text: '#f4f7fa',
  muted: '#a9c6d8',
  gold: '#ffd94d',
  good: '#7fe08a',
  bad: '#ff6b5e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best day's value is kept between visits (this browser only). */
export const BEST_KEY = 'golden-hour-angler.best';
