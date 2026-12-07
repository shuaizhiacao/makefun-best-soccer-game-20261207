// Score and the 90-second match clock. Time hits zero and the whistle ends the match.
import { MATCH_SECONDS } from './config.js';

export function createScoreclock() {
  return {
    home: 0,
    away: 0,
    remaining: MATCH_SECONDS,
    running: false,
    ended: false,
    whistlePlayed: false,
  };
}

export function resetScoreclock(clock) {
  clock.home = 0;
  clock.away = 0;
  clock.remaining = MATCH_SECONDS;
  clock.running = true;
  clock.ended = false;
  clock.whistlePlayed = false;
}

export function addGoal(clock, side) {
  if (side === 'home') clock.home += 1;
  else clock.away += 1;
}

export function stepClock(clock, dt) {
  if (!clock.running || clock.ended) return false;
  clock.remaining = Math.max(0, clock.remaining - dt);
  if (clock.remaining <= 0) {
    clock.remaining = 0;
    clock.running = false;
    clock.ended = true;
    return true;
  }
  return false;
}

/** mm:ss with a leading zero on the seconds, for the large HUD. */
export function formatClock(remaining) {
  const total = Math.ceil(remaining - 1e-6);
  const clamped = Math.max(0, total);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export function scoreLine(clock) {
  return `${clock.home} - ${clock.away}`;
}
