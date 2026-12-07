// Limestone-bowl pitch geometry: bounds, goals, marked areas, and wall bounces.
import { PITCH } from './config.js';

export function pitchRect() {
  return PITCH;
}

export function centerSpot() {
  return { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2 };
}

/** Goal mouth the side attacks. sign +1 attacks the right goal, -1 the left. */
export function attackingGoal(sign) {
  const cy = PITCH.y + PITCH.height / 2;
  if (sign > 0) {
    return {
      x: PITCH.x + PITCH.width,
      y: cy - PITCH.goalDepth / 2,
      width: PITCH.goalWidth,
      height: PITCH.goalDepth,
      sign: 1,
    };
  }
  return {
    x: PITCH.x - PITCH.goalWidth,
    y: cy - PITCH.goalDepth / 2,
    width: PITCH.goalWidth,
    height: PITCH.goalDepth,
    sign: -1,
  };
}

export function defendingGoal(sign) {
  return attackingGoal(-sign);
}

/** True when a point sits inside the goal mouth (scoring volume, slightly inside the posts). */
export function inGoalMouth(x, y, sign) {
  const goal = attackingGoal(sign);
  const inset = 4;
  return y > goal.y + inset && y < goal.y + goal.height - inset && (sign > 0 ? x > goal.x - 2 : x < goal.x + goal.width + 2);
}

/**
 * Keep a circle inside the pitch, bouncing off the limestone walls except through an open goal.
 * Returns 'goal-right', 'goal-left', 'wall', or null.
 */
export function containCircle(body, radius, bounce) {
  const left = PITCH.x + radius;
  const right = PITCH.x + PITCH.width - radius;
  const top = PITCH.y + radius;
  const bottom = PITCH.y + PITCH.height - radius;
  const mouthTop = PITCH.y + (PITCH.height - PITCH.goalDepth) / 2 + radius * 0.35;
  const mouthBottom = PITCH.y + (PITCH.height + PITCH.goalDepth) / 2 - radius * 0.35;
  let hit = null;

  if (body.y < top) {
    body.y = top;
    body.vy = Math.abs(body.vy) * bounce;
    hit = 'wall';
  } else if (body.y > bottom) {
    body.y = bottom;
    body.vy = -Math.abs(body.vy) * bounce;
    hit = 'wall';
  }

  const inMouth = body.y > mouthTop && body.y < mouthBottom;
  if (body.x < left) {
    if (inMouth) {
      if (body.x < PITCH.x - 2) return 'goal-left';
    } else {
      body.x = left;
      body.vx = Math.abs(body.vx) * bounce;
      hit = hit || 'wall';
    }
  } else if (body.x > right) {
    if (inMouth) {
      if (body.x > PITCH.x + PITCH.width + 2) return 'goal-right';
    } else {
      body.x = right;
      body.vx = -Math.abs(body.vx) * bounce;
      hit = hit || 'wall';
    }
  }
  return hit;
}

/** Clamp a player so they stay on the dust, able to step just into the six-yard box. */
export function clampPlayer(body, radius) {
  const pad = 6;
  body.x = Math.min(PITCH.x + PITCH.width - radius + pad, Math.max(PITCH.x + radius - pad, body.x));
  body.y = Math.min(PITCH.y + PITCH.height - radius, Math.max(PITCH.y + radius, body.y));
}

export function pitchCenterX() {
  return PITCH.x + PITCH.width / 2;
}

export function pitchCenterY() {
  return PITCH.y + PITCH.height / 2;
}
