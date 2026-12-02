// VOIDSLING XI — MAGNET + CANDY POP.
// Every tuning number, colour, wave, planet and the one save state in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Candy pop means saturated
// candy colours on a deep grape-black field, chunky shapes with thick dark
// outlines, big bubbly type, and halftone dots for texture — a cabinet with a
// face, not a schematic.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const TITLE = 'VOIDSLING XI';
export const TAGLINE = 'SLINGSHOT THE PLANETS — THE CLOSER, THE FASTER. EAT THE SHARDS. DON\'T TOUCH THE DARK.';

/** The one save state every screenshot shows. Ledger below sums to SCORE exactly. */
export const SAVE = {
  wave: 11,
  waves: 12,
  waveName: 'LAST LIGHT',
  score: 58940,
  best: 61200,
  runs: 67,
  lives: 5,
  shards: 83,
  hull: 71,
  magnet: 64,
  multiplier: 17,
  bossHp: 4,
  bossMax: 5,
  timer: '0:29',
};

/** The score breakdown. Sums to SAVE.score (58,940). */
export const LEDGER = [
  { label: 'SLINGSHOT CHAIN', points: 15200 },
  { label: 'STAR SHARDS', points: 11300 },
  { label: 'MAGNET HAULS', points: 9400 },
  { label: 'WAVE CLEARS', points: 6800 },
  { label: 'BOSS DAMAGE', points: 5600 },
  { label: 'FLARE DODGES', points: 3900 },
  { label: 'ORBIT HARVESTS', points: 6740 },
];

/** Twelve named waves. Wave 11 is the save state's wave; wave 12 DAWN is the final. */
export const WAVES = [
  { name: 'DRIFT', note: 'shards drift slow, rocks rare' },
  { name: 'SHOWER', note: 'shard rain' },
  { name: 'THE KING', note: 'boss wave' },
  { name: 'CROSSWIND', note: 'solar wind shoves the comet' },
  { name: 'ROCK STORM', note: 'rocks pour in' },
  { name: 'FLARE RUN', note: 'flares cross the field' },
  { name: 'STARFALL', note: 'shards and rocks pour in' },
  { name: 'THE KING RETURNS', note: 'boss wave, faster' },
  { name: 'MAGNET STORM', note: 'shards rain, rocks swarm' },
  { name: 'EMBER RAIN', note: 'burning shards everywhere' },
  { name: 'LAST LIGHT', note: 'the field burns brightest before dawn' },
  { name: 'DAWN', note: 'final wave' },
];

/** The three candy planets. Thick dark outline + a white highlight arc + a dashed gravity ring. */
export const PLANETS = [
  { name: 'GUMDROP', color: '#ff4d8d', dark: '#c2185b', x: 330, y: 300, r: 92, ringR: 150 },
  { name: 'LOLLIPOP', color: '#ffb400', dark: '#e65100', x: 900, y: 250, r: 78, ringR: 132 },
  { name: 'JAWBREAKER', color: '#37e08b', dark: '#1b7a43', x: 640, y: 520, r: 84, ringR: 140 },
];

/** The boss: a black hole with a candy corona. Its next move is always telegraphed. */
export const BOSS = {
  name: 'THE VOID KING',
  moves: ['PULL', 'SPIN', 'DEVOUR'],
  next: 'PULL',
  hp: 4,
  max: 5,
  x: 1050,
  y: 400,
};

/** The second interlock: MAGNET. [M] toggles it. ON pulls shards in AND rocks in. */
export const MAGNET = {
  key: 'M',
  radius: 260,
  drainPerSecond: 9,
  rechargeClose: 18,
  rechargeFar: 10,
  shardPull: 420,
  rockPull: 150,
  haulPoints: 40,
};

/** The two priced abilities from the family rules. */
export const BURST = { key: 'B', cost: 10, label: 'BURST 10' };
export const ORBIT_LOCK = { key: 'O', cost: 5, label: 'ORBIT LOCK 5' };

/** Hull: the fourth vital. Shards refill it; rock grazes and hits drain it. */
export const HULL = { graze: 1, hit: 3, shardHeal: 1 };

export const COMET = { radius: 14, thrust: 620, drag: 0.4, maxSpeed: 640 };
export const SHARD = { points: 50, radius: 7 };
export const FLARES = { incoming: 2, countdown: 8 };

/** The pick-1-of-3 cards shown between waves. */
export const PICKS = [
  { name: 'WIDER MAGNET', cost: 'FREE', effect: '+60 MAGNET RADIUS' },
  { name: '+1 MAGNET CELL', cost: 'FREE', effect: '+25 MAX CHARGE' },
  { name: 'CANDY ARMOUR', cost: 'FREE', effect: '+15 HULL, SLOWER DRAIN' },
];

/** The cover rule, printed on the cover in one line. */
export const COVER_RULE = 'MAGNET ON PULLS SHARDS — AND ROCKS. SLINGSHOT TO RECHARGE.';

/** Candy-pop palette: saturated candy on deep grape-black. */
export const PALETTE = {
  field: '#1b0b2e',
  fieldDeep: '#12061f',
  grape: '#2d1150',
  pink: '#ff4d8d',
  lemon: '#ffe14d',
  lime: '#37e08b',
  sky: '#4dc3ff',
  tangerine: '#ff8a3d',
  white: '#fff6e8',
  ink: '#14081f',
  lead: '#241433',
  boss: '#0a0512',
  bossCorona: '#ff4d8d',
  shard: '#ffe14d',
  rock: '#8a6fb0',
  flare: '#ff5a2a',
};

export const FONT = '"Arial Black", "Helvetica Neue", system-ui, sans-serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'voidsling-xi.best';
