// Ball body: kick impulses, friction, height (rise on shots), and a short trail.
import { BALL } from './config.js';
import { centerSpot } from './pitch.js';

export function createBall() {
  const spot = centerSpot();
  const trail = [];
  for (let index = 0; index < BALL.trail; index += 1) trail.push({ x: spot.x, y: spot.y, z: 0 });
  return {
    x: spot.x,
    y: spot.y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    carrier: null,
    lastTouch: null,
    trail,
    loose: 0,
  };
}

export function resetBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.carrier = null;
  for (let index = 0; index < ball.trail.length; index += 1) {
    ball.trail[index].x = x;
    ball.trail[index].y = y;
    ball.trail[index].z = 0;
  }
}

export function kickBall(ball, vx, vy, vz, touch) {
  ball.carrier = null;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
  ball.lastTouch = touch;
  ball.loose = 0.12;
}

export function stepBall(ball, dt) {
  if (ball.carrier) {
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    const drag = Math.exp(-BALL.friction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    ball.vz -= 420 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (ball.vz < 0) ball.vz = -ball.vz * 0.28;
      if (Math.abs(ball.vz) < 40) ball.vz = 0;
    }
    if (ball.loose > 0) ball.loose = Math.max(0, ball.loose - dt);
  }
  // Shift trail one slot toward the past.
  for (let index = ball.trail.length - 1; index > 0; index -= 1) {
    const newer = ball.trail[index - 1];
    const older = ball.trail[index];
    older.x = newer.x;
    older.y = newer.y;
    older.z = newer.z;
  }
  ball.trail[0].x = ball.x;
  ball.trail[0].y = ball.y;
  ball.trail[0].z = ball.z;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function ballIsRising(ball) {
  return ball.z > 6 || ball.vz > 40;
}
