// Tuning and palette for Quarry Whistle: a 90-second five-a-side in a limestone bowl.
// The playfield is a fixed 1280x720 logical area. The renderer scales it to the window.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;

export const MATCH_SECONDS = 90;

/** Pitch rectangle inside the quarry bowl, in field coordinates. */
export const PITCH = {
  x: 96,
  y: 118,
  width: 1088,
  height: 496,
  goalWidth: 18,
  goalDepth: 118,
};

export const BALL = {
  radius: 11,
  maxSpeed: 720,
  friction: 0.85,
  bounce: 0.72,
  kickSpeed: 430,
  passSpeed: 420,
  shotSpeed: 640,
  shotLift: 150,
  controlRadius: 22,
  trail: 10,
};

export const PLAYER = {
  radius: 16,
  speed: 196,
  sprint: 268,
  accel: 920,
  friction: 6.4,
  staminaMax: 100,
  staminaDrain: 28,
  staminaRecover: 16,
  pressRadius: 78,
  tackleReach: 26,
  tackleCooldown: 0.85,
  kickCooldown: 0.28,
};

export const TEAMS = {
  home: {
    id: 'rams',
    name: 'Ochre Rams',
    short: 'RAMS',
    kit: '#d2642a',
    kitDark: '#8a3a16',
    trim: '#f3d2a2',
    attackSign: 1,
  },
  away: {
    id: 'jackdaws',
    name: 'Teal Jackdaws',
    short: 'JACKDAWS',
    kit: '#1f8a86',
    kitDark: '#0e4e4c',
    trim: '#d7f3ef',
    attackSign: -1,
  },
};

export const PALETTE = {
  sky: '#8ea4b0',
  skyDeep: '#5d7382',
  cliff: '#c8b89a',
  cliffShadow: '#8d7b62',
  terrace: '#a89478',
  dust: '#e7dcc4',
  pitch: '#c4b48a',
  pitchStripe: '#b7a67c',
  line: '#f4efe4',
  ball: '#f7f4ee',
  ballSeam: '#2b2620',
  hud: '#1c1814',
  hudText: '#f6f1e6',
  hudMuted: '#cbbfa8',
  whistle: '#f2c14e',
  danger: '#c4452d',
};

export const FONT = '"Archivo Narrow", "Arial Narrow", "Nimbus Sans Narrow", sans-serif';
export const FONT_DISPLAY = '"Archivo Black", "Arial Black", Impact, sans-serif';

/** Human team is always the Ochre Rams (left, attacking right). */
export const HUMAN_SIDE = 'home';
