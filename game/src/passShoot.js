// Aimed passes and rising shots. A pass travels flat; a shot adds lift so the ball leaves the turf.
import { BALL, PLAYER } from './config.js';
import { attackingGoal } from './pitch.js';
import { kickBall } from './ball.js';
import { teamMeta } from './teams.js';

function clampSpeed(vx, vy, max) {
  const speed = Math.hypot(vx, vy);
  if (speed < 1 || speed <= max) return { vx, vy };
  const scale = max / speed;
  return { vx: vx * scale, vy: vy * scale };
}

function aimFrom(player, aimX, aimY) {
  let dx = aimX - player.x;
  let dy = aimY - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 8) {
    const sign = teamMeta(player.side).attackSign;
    dx = sign;
    dy = 0;
  } else {
    dx /= len;
    dy /= len;
  }
  return { dx, dy };
}

export function tryPass(player, ball, aimX, aimY) {
  if (player.kickCooldown > 0) return false;
  const aim = aimFrom(player, aimX, aimY);
  const paced = clampSpeed(aim.dx * BALL.passSpeed, aim.dy * BALL.passSpeed, BALL.maxSpeed);
  kickBall(ball, paced.vx, paced.vy, 18, player.side);
  player.kickCooldown = PLAYER.kickCooldown;
  player.loose = 0.35;
  player.hasBall = false;
  return true;
}

export function tryShot(player, ball, aimX, aimY) {
  if (player.kickCooldown > 0) return false;
  const goal = attackingGoal(teamMeta(player.side).attackSign);
  const targetX = aimX || goal.x;
  const targetY = aimY || goal.y + goal.height / 2;
  const aim = aimFrom(player, targetX, targetY);
  const paced = clampSpeed(aim.dx * BALL.shotSpeed, aim.dy * BALL.shotSpeed * 0.72, BALL.maxSpeed);
  kickBall(ball, paced.vx, paced.vy, BALL.shotLift, player.side);
  player.kickCooldown = PLAYER.kickCooldown + 0.08;
  player.loose = 0.35;
  player.hasBall = false;
  return true;
}

/** Place the ball at a carrier's feet, slightly ahead of their facing. */
export function glueBall(ball, player) {
  const sign = player.facing >= 0 ? 1 : -1;
  ball.x = player.x + sign * (PLAYER.radius + 4);
  ball.y = player.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.carrier = player;
  ball.lastTouch = player.side;
}
