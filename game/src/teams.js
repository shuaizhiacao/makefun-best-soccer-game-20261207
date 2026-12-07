// Five-a-side roles and home positions for Ochre Rams and Teal Jackdaws.
import { PITCH, PLAYER, TEAMS } from './config.js';
import { pitchCenterX, pitchCenterY } from './pitch.js';

export const ROLE_KEEPER = 'keeper';
export const ROLE_SWEEP = 'sweep';
export const ROLE_LEFT = 'left';
export const ROLE_RIGHT = 'right';
export const ROLE_STRIKER = 'striker';

const ROLES = [ROLE_KEEPER, ROLE_SWEEP, ROLE_LEFT, ROLE_RIGHT, ROLE_STRIKER];

function sideOf(which) {
  return which === 'away' ? TEAMS.away : TEAMS.home;
}

/**
 * Resting spots. Home attacks right (sign +1). Away is mirrored.
 * Index 0 is the keeper and is never the human-controlled outfield player.
 */
export function homeSpots(which) {
  const team = sideOf(which);
  const sign = team.attackSign;
  const cx = pitchCenterX();
  const cy = pitchCenterY();
  const depth = PITCH.width * 0.36;
  const spots = [
    { x: cx - sign * (PITCH.width * 0.46), y: cy },
    { x: cx - sign * (PITCH.width * 0.28), y: cy },
    { x: cx - sign * (PITCH.width * 0.05), y: cy - 150 },
    { x: cx - sign * (PITCH.width * 0.05), y: cy + 150 },
    { x: cx + sign * (PITCH.width * 0.22), y: cy },
  ];
  return spots.map((spot, index) => ({
    role: ROLES[index],
    x: spot.x,
    y: spot.y,
    number: index + 1,
  }));
}

export function createRoster(which) {
  const team = sideOf(which);
  const spots = homeSpots(which);
  return spots.map((spot) => ({
    side: which,
    teamId: team.id,
    role: spot.role,
    number: spot.number,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    facing: team.attackSign,
    stamina: PLAYER.staminaMax,
    kickCooldown: 0,
    tackleCooldown: 0,
    hasBall: false,
    pressing: false,
    sprinting: false,
    human: false,
    celebrate: 0,
  }));
}

export function teamMeta(which) {
  return sideOf(which);
}

/** The outfield player the human steers: the striker. */
export function humanIndex() {
  return 4;
}

export function isKeeper(player) {
  return player.role === ROLE_KEEPER;
}
