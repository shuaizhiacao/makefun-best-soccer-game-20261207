// Staged frames for ?shot=cover|press|goal|whistle (also 1-cover, 2-press, 3-goal, 4-whistle).
// Each scene runs the real rules from a fixed seed, then poses the ball and score so a still
// frame shows the gate: pitch, goals, both teams, ball, scoreboard, clock, and a live match.
import { BALL, PITCH, STEP } from './config.js';
import { kickBall } from './ball.js';
import { reactGoal } from './crowdReact.js';
import { attackingGoal, centerSpot } from './pitch.js';
import { SCREEN_FULLTIME, SCREEN_PLAY } from './render.js';
import { EVENT_GOAL, EVENT_WHISTLE } from './world.js';

function byRole(list, role) {
  for (let index = 0; index < list.length; index += 1) if (list[index].role === role) return list[index];
  return list[0];
}

function place(player, x, y, facing) {
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  player.facing = facing;
  player.hasBall = false;
  player.pressing = false;
  player.sprinting = false;
}

function settleTrail(ball) {
  for (let index = 0; index < ball.trail.length; index += 1) {
    ball.trail[index].x = ball.x;
    ball.trail[index].y = ball.y;
    ball.trail[index].z = ball.z;
  }
}

/** Run a few real steps so stamina, crowd phase, and physics are not a blank boot frame. */
function warm(world, seconds, intent) {
  const ticks = Math.round(seconds / STEP);
  for (let index = 0; index < ticks; index += 1) {
    const events = world.step(STEP, intent, false);
    if (events & EVENT_WHISTLE) break;
  }
}

function humanDrive(world, seconds, ax, ay) {
  warm(world, seconds, {
    move: { x: ax, y: ay, sprint: true },
    aim: { x: PITCH.x + PITCH.width - 20, y: PITCH.y + PITCH.height / 2 },
    actions: 0,
  });
}

function layoutBase(state) {
  const home = state.home;
  const away = state.away;
  const cy = PITCH.y + PITCH.height / 2;
  place(byRole(home, 'keeper'), PITCH.x + 36, cy, 1);
  place(byRole(home, 'sweep'), PITCH.x + 230, cy + 10, 1);
  place(byRole(home, 'left'), PITCH.x + 430, cy - 110, 1);
  place(byRole(home, 'right'), PITCH.x + 450, cy + 120, 1);
  place(byRole(home, 'striker'), PITCH.x + 620, cy + 36, 1);
  place(byRole(away, 'keeper'), PITCH.x + PITCH.width - 36, cy, -1);
  place(byRole(away, 'sweep'), PITCH.x + PITCH.width - 250, cy - 8, -1);
  place(byRole(away, 'left'), PITCH.x + 760, cy - 70, -1);
  place(byRole(away, 'right'), PITCH.x + 790, cy + 130, -1);
  place(byRole(away, 'striker'), PITCH.x + 680, cy + 20, -1);
  byRole(home, 'striker').stamina = 74;
  byRole(home, 'left').stamina = 61;
  byRole(home, 'right').stamina = 48;
  byRole(home, 'sweep').stamina = 88;
  byRole(away, 'striker').stamina = 36;
  byRole(away, 'left').stamina = 22;
  byRole(away, 'right').stamina = 55;
  byRole(away, 'sweep').stamina = 70;
}

export function stageShot(name, world) {
  const key = String(name || 'cover');
  world.reset();
  const state = world.state;

  if (key === 'whistle' || key === '4-whistle' || key === 'end') {
    world.stageTime(0.35, 1, 1);
    // Finish the clock with the real rule so the end screen is earned, not painted over a title.
    warm(world, 0.5, { move: { x: 0, y: 0, sprint: false }, aim: centerSpot(), actions: 0 });
    return { screen: SCREEN_FULLTIME };
  }

  if (key === 'goal' || key === '3-goal') {
    world.stageTime(52, 0, 0);
    humanDrive(world, 1.2, 1, 0);
    layoutBase(state);
    const scorer = byRole(state.home, 'striker');
    const goal = attackingGoal(1);
    place(scorer, goal.x - 150, goal.y + goal.height / 2 + 36, 1);
    scorer.celebrate = 0.95;
    scorer.stamina = 41;
    place(byRole(state.away, 'keeper'), goal.x - 8, goal.y + 18, -1);
    byRole(state.away, 'keeper').x = PITCH.x + PITCH.width - 46;
    byRole(state.away, 'keeper').y = goal.y + 22;
    // Ball in the net, still off the scorer's feet, with a rising trail into the goal.
    const ball = state.ball;
    ball.carrier = null;
    kickBall(ball, 40, -10, 40, 'home');
    ball.x = goal.x - 6;
    ball.y = goal.y + goal.height * 0.62;
    ball.z = 10;
    ball.vx = 30;
    ball.vy = 0;
    ball.vz = -20;
    for (let index = 0; index < ball.trail.length; index += 1) {
      const t = index / ball.trail.length;
      ball.trail[index].x = ball.x - 14 - t * 110;
      ball.trail[index].y = ball.y + t * 16;
      ball.trail[index].z = 8 + (1 - t) * 20;
    }
    world.score('home');
    state.goalFlash = 1.05;
    state.phase = 'goal';
    state.kickoffTimer = 1.05;
    reactGoal(state.crowd, 'home');
    state.crowd.burst = 0.92;
    state.crowd.heat = 1;
    return { screen: SCREEN_PLAY };
  }

  if (key === 'press' || key === '2-press' || key === 'play') {
    world.stageTime(61, 1, 0);
    humanDrive(world, 2.4, 1, -0.2);
    layoutBase(state);
    const passer = byRole(state.home, 'sweep');
    const target = byRole(state.home, 'left');
    place(passer, PITCH.x + 250, PITCH.y + 300, 1);
    place(target, PITCH.x + 700, PITCH.y + 160, 1);
    place(byRole(state.home, 'striker'), PITCH.x + 760, PITCH.y + 340, 1);
    byRole(state.home, 'striker').stamina = 28;
    byRole(state.home, 'striker').sprinting = true;
    const presser = byRole(state.away, 'striker');
    place(presser, PITCH.x + 330, PITCH.y + 250, -1);
    presser.pressing = true;
    presser.sprinting = true;
    presser.stamina = 33;
    byRole(state.away, 'left').pressing = true;
    byRole(state.away, 'left').stamina = 19;
    place(byRole(state.away, 'left'), PITCH.x + 430, PITCH.y + 175, -1);
    // Pass already left the passer and has not arrived: trail shows travel.
    const ball = state.ball;
    ball.carrier = null;
    for (let index = 0; index < state.players.length; index += 1) state.players[index].hasBall = false;
    kickBall(ball, BALL.passSpeed * 0.7, -BALL.passSpeed * 0.28, 12, 'home');
    ball.x = PITCH.x + 460;
    ball.y = PITCH.y + 220;
    ball.z = 4;
    for (let index = 0; index < ball.trail.length; index += 1) {
      const t = index / (ball.trail.length - 1);
      ball.trail[index].x = ball.x - t * 190;
      ball.trail[index].y = ball.y + t * 72;
      ball.trail[index].z = 0;
    }
    passer.stamina = 64;
    target.stamina = 81;
    return { screen: SCREEN_PLAY };
  }

  // Cover: mid-match, real score, clock neither 1:30 nor 0:00, ball clearly off feet.
  world.stageTime(47, 1, 0);
  humanDrive(world, 1.6, 1, 0.1);
  layoutBase(state);
  const shooter = byRole(state.home, 'right');
  place(shooter, PITCH.x + 620, PITCH.y + 400, 1);
  shooter.stamina = 52;
  const ball = state.ball;
  ball.carrier = null;
  for (let index = 0; index < state.players.length; index += 1) state.players[index].hasBall = false;
  const goal = attackingGoal(1);
  kickBall(ball, 240, -40, BALL.shotLift, 'home');
  ball.x = PITCH.x + 860;
  ball.y = PITCH.y + 200;
  ball.z = 64;
  ball.vz = 90;
  for (let index = 0; index < ball.trail.length; index += 1) {
    const t = index / (ball.trail.length - 1);
    ball.trail[index].x = ball.x - t * 180;
    ball.trail[index].y = ball.y + t * 160;
    ball.trail[index].z = Math.max(0, ball.z * (1 - t * 0.85));
  }
  byRole(state.away, 'keeper').x = goal.x - 24;
  byRole(state.away, 'keeper').y = goal.y + 36;
  byRole(state.home, 'striker').stamina = 67;
  byRole(state.away, 'striker').stamina = 24;
  byRole(state.away, 'striker').pressing = true;
  place(byRole(state.away, 'striker'), PITCH.x + 560, PITCH.y + 230, -1);
  void EVENT_GOAL;
  settleTrail;
  return { screen: SCREEN_PLAY };
}
