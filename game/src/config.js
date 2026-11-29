// Ember Clash — every tuning number, colour and fighter definition in one place.
// The arena is a fixed 1280x720 logical stage; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 628 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the round clock, and rounds a fighter must win to take the match. */
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const PHYSICS = {
  gravity: 2600,
  jumpVelocity: -980,
  groundFriction: 2400,
  airControl: 0.55,
};

export const HEALTH = 100;
export const METER_MAX = 100;
export const SPECIAL_COST = 50;

/**
 * One move: how it plays out in frames at 60fps, how far it reaches, and what
 * it does on hit. startup = frames before the hit lands, active = frames the
 * hitbox is live, recovery = frames before the fighter can act again.
 */
export const MOVES = {
  light: { startup: 6, active: 4, recovery: 14, range: 96, damage: 6, knockback: 190, hitstun: 14, blockstun: 9, hitstop: 0.07, meter: 9 },
  heavy: { startup: 15, active: 6, recovery: 30, range: 138, damage: 14, knockback: 430, hitstun: 24, blockstun: 14, hitstop: 0.11, meter: 14 },
  special: { startup: 18, active: 2, recovery: 28, range: 0, damage: 12, knockback: 320, hitstun: 20, blockstun: 12, hitstop: 0.09, meter: 0 },
};

export const PROJECTILE = { speed: 540, radius: 16, life: 1.6 };

/** Chip damage a blocked hit still deals, as a share of the move's damage. */
export const CHIP_SHARE = 0.1;
/** Bonus damage when a hit interrupts the other fighter mid-attack. */
export const COUNTER_BONUS = 1.25;
/** Frames after a hit during which another hit keeps the combo alive. */
export const COMBO_WINDOW = 50;

/** Two fighters with genuinely different bodies and movesets. */
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2f',
    dark: '#c94a12',
    glow: '#ffb347',
    height: 178,
    width: 70,
    walkSpeed: 345,
    jumpSpeed: 1010,
    // Kira is quick and light: her heavy is a spinning kick, her special a fireball.
    lightName: 'Ember Jab',
    heavyName: 'Foxfire Spin',
    specialName: 'Fireball',
    blurb: 'Fast jabs, a spinning kick and a fireball. Low health per hit, high tempo.',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Golem',
    color: '#6b9cc2',
    dark: '#3d5a75',
    glow: '#bfe3ff',
    height: 202,
    width: 98,
    walkSpeed: 235,
    jumpSpeed: 880,
    // Bram is slow and heavy: his heavy is a long hammer sweep, his special a boulder.
    lightName: 'Stone Fist',
    heavyName: 'Quake Sweep',
    specialName: 'Boulder Toss',
    blurb: 'Slow, huge reach, hits like a landslide. Wins the trade, loses the race.',
  },
};

export const PALETTE = {
  skyTop: '#1a1033',
  skyMid: '#3d1a3d',
  skyLow: '#7a2d1e',
  mountainFar: '#2c1e3f',
  mountainNear: '#1f1530',
  ground: '#241a20',
  groundTop: '#3a2a24',
  lava: '#ff5a1f',
  lavaGlow: '#ffb347',
  ember: '#ffcf7d',
  torch: '#ff9a3d',
  panel: '#171019',
  panelEdge: '#4a2c33',
  text: '#fff3e0',
  muted: '#c9a58e',
  timer: '#ffe9b0',
  ko: '#ff3b30',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'ember-clash.record';
