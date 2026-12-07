// Match rules: five-a-side movement, possession, passes, shots, pressing, goals, and the clock.
// step() takes one fixed tick. Nothing here draws or touches the DOM after createWorld.
import { BALL, PITCH, PLAYER, STEP } from './config.js';
import { createBall, kickBall, resetBall, stepBall } from './ball.js';
import { createCrowd, reactGoal, stepCrowd } from './crowdReact.js';
import { glueBall, tryPass, tryShot } from './passShoot.js';
import { attackingGoal, centerSpot, clampPlayer, containCircle, pitchCenterX, pitchCenterY } from './pitch.js';
import { addGoal, createScoreclock, resetScoreclock, stepClock } from './scoreclock.js';
import { canSprint, stepStamina } from './staminaPress.js';
import { createRoster, humanIndex, isKeeper, teamMeta } from './teams.js';

export const EVENT_GOAL = 1;
export const EVENT_WHISTLE = 2;
export const EVENT_KICK = 4;
export const EVENT_RESTART = 8;

const SEPARATE = PLAYER.radius * 1.7;

function length(x, y) {
  return Math.hypot(x, y);
}

function approach(body, tx, ty, dt, sprinting) {
  const dx = tx - body.x;
  const dy = ty - body.y;
  const dist = length(dx, dy);
  const tired = body.stamina < 8 ? 0.76 : 1;
  const speed = (sprinting && canSprint(body) ? PLAYER.sprint : PLAYER.speed) * tired;
  if (dist < 4) {
    body.vx *= Math.exp(-PLAYER.friction * dt);
    body.vy *= Math.exp(-PLAYER.friction * dt);
    return;
  }
  body.vx += ((dx / dist) * speed - body.vx) * Math.min(1, dt * 8);
  body.vy += ((dy / dist) * speed - body.vy) * Math.min(1, dt * 8);
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  if (Math.abs(dx) > 6) body.facing = dx > 0 ? 1 : -1;
}

function separate(players) {
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let dist = length(dx, dy);
      if (dist < 0.001) {
        dx = 1;
        dy = 0;
        dist = 1;
      }
      if (dist < SEPARATE) {
        const push = (SEPARATE - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

function nearestTeammate(players, player, ball) {
  const sign = teamMeta(player.side).attackSign;
  let best = null;
  let bestScore = -Infinity;
  for (let index = 0; index < players.length; index += 1) {
    const other = players[index];
    if (other === player || other.side !== player.side || isKeeper(other)) continue;
    const forward = (other.x - player.x) * sign;
    const dist = length(other.x - player.x, other.y - player.y);
    if (dist < 50) continue;
    const score = forward * 1.6 - Math.abs(dist - 160) * 0.4 + (other.role === 'striker' ? 30 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = other;
    }
  }
  if (!best) return { x: ball.x + sign * 140, y: ball.y + (player.number % 2 === 0 ? 50 : -50) };
  // Lead the runner into space so the pass is not played onto their feet.
  return { x: best.x + sign * 70, y: best.y };
}

function decideCpu(player, mates, foes, ball, random) {
  const sign = teamMeta(player.side).attackSign;
  const goal = attackingGoal(sign);
  const own = attackingGoal(-sign);
  const distBall = length(player.x - ball.x, player.y - ball.y);
  const carrier = ball.carrier;
  const weHave = carrier && carrier.side === player.side;
  const theyHave = carrier && carrier.side !== player.side;
  let tx = player.x;
  let ty = player.y;
  let sprint = false;
  let press = false;
  let wantPass = false;
  let wantShot = false;
  let aimX = goal.x;
  let aimY = goal.y + goal.height / 2;

  if (isKeeper(player)) {
    const mouthY = own.y + own.height / 2;
    tx = own.x + (sign > 0 ? -8 : own.width + 8);
    // Hold the centre of the mouth. A full chase would save every shot.
    const shift = Math.max(-42, Math.min(42, (ball.y - mouthY) * 0.35));
    ty = mouthY + shift;
    if (player.hasBall || (distBall < 36 && !carrier)) {
      wantPass = true;
      const outlet = nearestTeammate(mates.concat(player), player, ball);
      aimX = outlet.x + sign * 30;
      aimY = outlet.y;
    }
    return { tx, ty, sprint, press, wantPass, wantShot, aimX, aimY };
  }

  if (player.hasBall) {
    const goalDist = length(player.x - goal.x, player.y - (goal.y + goal.height / 2));
    const marked = foes.some((foe) => length(foe.x - player.x, foe.y - player.y) < PLAYER.pressRadius * 0.85);
    // Carry unless marked or close enough to rise a shot. A first touch is not an instant pass.
    player.carry = (player.carry || 0) + 1;
    if (goalDist < 200 && Math.abs(player.y - (goal.y + goal.height / 2)) < 70) {
      wantShot = true;
      aimX = goal.x;
      aimY = goal.y + 18 + random() * (goal.height - 36);
    } else if (marked && player.carry > 8) {
      wantPass = true;
      const outlet = nearestTeammate(mates, player, ball);
      aimX = outlet.x;
      aimY = outlet.y;
    } else if (player.carry > 50) {
      wantPass = true;
      const outlet = nearestTeammate(mates, player, ball);
      aimX = outlet.x + sign * 40;
      aimY = outlet.y;
    }
    tx = player.x + sign * 90;
    ty = player.y * 0.82 + (goal.y + goal.height / 2) * 0.18;
    sprint = goalDist > 160 && player.stamina > 35;
    return { tx, ty, sprint, press, wantPass, wantShot, aimX, aimY };
  }

  // Shape: the nearest teammate presses. Everyone else holds a lane and only shifts a little.
  const presser = pickPresser(mates.concat([player]).filter((mate) => mate.side === player.side && !isKeeper(mate)), ball);
  const home = player.home;
  if (!weHave && presser === player && distBall < 220) {
    tx = ball.x - sign * 16;
    ty = ball.y;
    press = distBall < PLAYER.pressRadius;
    sprint = distBall > 48 && distBall < 180 && player.stamina > 22;
  } else {
    const shift = weHave ? sign * 48 : theyHave ? -sign * 16 : 0;
    tx = home.x + shift + (ball.x - pitchCenterX()) * 0.08;
    ty = home.y + (ball.y - home.y) * 0.12;
  }
  return { tx, ty, sprint, press, wantPass, wantShot, aimX, aimY };
}

function pickPresser(outfield, ball) {
  let best = outfield[0];
  let bestDist = Infinity;
  for (let index = 0; index < outfield.length; index += 1) {
    const player = outfield[index];
    const dist = length(player.x - ball.x, player.y - ball.y) + (player.stamina < 15 ? 40 : 0);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

export function createWorld(random) {
  const home = createRoster('home');
  const away = createRoster('away');
  const players = home.concat(away);
  for (let index = 0; index < players.length; index += 1) {
    const player = players[index];
    player.home = { x: player.x, y: player.y };
  }
  const human = home[humanIndex()];
  human.human = true;
  const ball = createBall();
  const clock = createScoreclock();
  const crowd = createCrowd(random);
  const state = {
    players,
    home,
    away,
    human,
    ball,
    clock,
    crowd,
    phase: 'kickoff',
    kickoffTimer: 0.6,
    goalFlash: 0,
    goalSide: null,
    message: '',
    seedNote: 0,
  };

  function placeKickoff(toward) {
    const spot = centerSpot();
    for (let index = 0; index < players.length; index += 1) {
      const player = players[index];
      player.x = player.home.x;
      player.y = player.home.y;
      player.vx = 0;
      player.vy = 0;
      player.hasBall = false;
      player.kickCooldown = 0.2;
    }
    resetBall(ball, spot.x, spot.y);
    const kicker = toward === 'away' ? away[4] : home[4];
    const sign = teamMeta(kicker.side).attackSign;
    kicker.x = spot.x - sign * 28;
    kicker.y = spot.y + 36;
    kicker.hasBall = false;
    // A short pass starts the half, so the ball is already travelling at kickoff.
    resetBall(ball, spot.x, spot.y);
    kickBall(ball, sign * 220, -40, 16, kicker.side);
    state.phase = 'play';
    state.kickoffTimer = 0;
  }

  function reset() {
    resetScoreclock(clock);
    crowd.heat = 0;
    crowd.burst = 0;
    crowd.side = null;
    state.goalFlash = 0;
    state.goalSide = null;
    state.message = '';
    for (let index = 0; index < players.length; index += 1) {
      players[index].stamina = PLAYER.staminaMax;
      players[index].celebrate = 0;
    }
    placeKickoff('home');
    state.phase = 'play';
    state.kickoffTimer = 0;
  }

  function score(side) {
    addGoal(clock, side);
    reactGoal(crowd, side);
    state.goalFlash = 1.35;
    state.goalSide = side;
    state.message = side === 'home' ? 'OCHRE RAMS' : 'TEAL JACKDAWS';
    for (let index = 0; index < players.length; index += 1) {
      if (players[index].side === side) players[index].celebrate = 1.2;
    }
    state.phase = 'goal';
    state.kickoffTimer = 1.35;
    ball.carrier = null;
    return EVENT_GOAL;
  }

  function controlIntent(intent) {
    const move = intent.move || { x: 0, y: 0, sprint: false };
    const aim = intent.aim || { x: human.x + 80, y: human.y };
    const actions = intent.actions || 0;
    return { move, aim, actions };
  }

  /**
   * One fixed step. intent: { move:{x,y,sprint}, aim:{x,y}, actions }.
   * `frozen` holds the clock (title backdrop or pause is handled by the caller).
   */
  function step(dt, intent, frozen) {
    let events = 0;
    const input = controlIntent(intent || {});
    if (state.phase === 'goal') {
      if (!frozen && stepClock(clock, dt)) {
        state.phase = 'fulltime';
        state.message = 'FULL TIME';
        events |= EVENT_WHISTLE;
        return events;
      }
      state.kickoffTimer -= dt;
      state.goalFlash = Math.max(0, state.goalFlash - dt);
      stepCrowd(crowd, dt, false);
      for (let index = 0; index < players.length; index += 1) {
        const player = players[index];
        if (player.celebrate > 0) player.celebrate = Math.max(0, player.celebrate - dt);
        player.y += Math.sin((1.2 - player.celebrate) * 14 + player.number) * 18 * dt * (player.celebrate > 0 ? 1 : 0);
      }
      if (state.kickoffTimer <= 0 && !clock.ended) {
        placeKickoff(state.goalSide === 'home' ? 'away' : 'home');
        state.phase = 'play';
        events |= EVENT_RESTART;
      }
      return events;
    }

    if (state.phase === 'fulltime') {
      stepCrowd(crowd, dt, false);
      return events;
    }

    if (!frozen && stepClock(clock, dt)) {
      state.phase = 'fulltime';
      state.message = 'FULL TIME';
      ball.carrier = null;
      for (let index = 0; index < players.length; index += 1) {
        const player = players[index];
        player.hasBall = false;
        player.vx = 0;
        player.vy = 0;
        // Settle near the mark so the final frame is a team, not a pile in the corner.
        player.x = player.home.x + (player.side === 'home' ? -20 : 20);
        player.y = player.home.y;
      }
      resetBall(ball, pitchCenterX(), pitchCenterY());
      events |= EVENT_WHISTLE;
      return events;
    }

    const matesHome = home;
    const matesAway = away;

    for (let index = 0; index < players.length; index += 1) {
      const player = players[index];
      if (player.kickCooldown > 0) player.kickCooldown = Math.max(0, player.kickCooldown - dt);
      if (player.tackleCooldown > 0) player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
      if (player.loose > 0) player.loose = Math.max(0, player.loose - dt);
      let decision;
      if (player.human && !frozen) {
        const len = length(input.move.x, input.move.y) || 1;
        const tx = player.x + (input.move.x / len) * 80;
        const ty = player.y + (input.move.y / len) * 80;
        const sprint = input.move.sprint && (input.move.x !== 0 || input.move.y !== 0);
        decision = {
          tx: input.move.x === 0 && input.move.y === 0 ? player.x : tx,
          ty: input.move.x === 0 && input.move.y === 0 ? player.y : ty,
          sprint,
          press: false,
          wantPass: (input.actions & 4) !== 0,
          wantShot: (input.actions & 8) !== 0,
          aimX: input.aim.x,
          aimY: input.aim.y,
        };
        if (player.hasBall) player.carry = (player.carry || 0) + 1;
        if (input.move.x === 0 && input.move.y === 0) {
          player.vx *= Math.exp(-PLAYER.friction * dt);
          player.vy *= Math.exp(-PLAYER.friction * dt);
          // A still human still drifts toward the attack so a held ball is not a dead match.
          if (player.hasBall) {
            const sign = teamMeta(player.side).attackSign;
            player.x += sign * 70 * dt;
            player.facing = sign;
          }
          player.x += player.vx * dt;
          player.y += player.vy * dt;
          stepStamina(player, dt, false, false);
        } else {
          stepStamina(player, dt, sprint, false);
          approach(player, decision.tx, decision.ty, dt, sprint);
        }
      } else {
        const mates = player.side === 'home' ? matesHome : matesAway;
        const foes = player.side === 'home' ? matesAway : matesHome;
        decision = decideCpu(player, mates, foes, ball, random);
        stepStamina(player, dt, decision.sprint, decision.press);
        approach(player, decision.tx, decision.ty, dt, decision.sprint && player.stamina > 8);
      }
      player._decision = decision;
    }

    separate(players);
    for (let index = 0; index < players.length; index += 1) clampPlayer(players[index], PLAYER.radius);

    // Possession: a free ball near feet sticks, unless it is still rising hard.
    if (!ball.carrier && ball.z < 14 && ball.loose <= 0) {
      let best = null;
      let bestDist = BALL.controlRadius;
      for (let index = 0; index < players.length; index += 1) {
        const player = players[index];
        if (player.loose > 0) continue;
        const dist = length(player.x - ball.x, player.y - ball.y);
        const reach = isKeeper(player) ? BALL.controlRadius + 6 : BALL.controlRadius;
        if (dist < reach && dist < bestDist) {
          bestDist = dist;
          best = player;
        }
      }
      if (best) {
        for (let index = 0; index < players.length; index += 1) players[index].hasBall = false;
        best.hasBall = true;
        best.carry = 0;
        glueBall(ball, best);
      }
    }

    for (let index = 0; index < players.length; index += 1) {
      const player = players[index];
      const decision = player._decision;
      if (!player.hasBall) continue;
      glueBall(ball, player);
      const goal = attackingGoal(teamMeta(player.side).attackSign);
      const goalDist = length(player.x - goal.x, player.y - (goal.y + goal.height / 2));
      const closeEnough = goalDist < 200 && Math.abs(player.y - (goal.y + goal.height / 2)) < 70;
      if ((decision.wantShot || closeEnough) && player.kickCooldown <= 0) {
        const aimY = decision.aimY || goal.y + goal.height / 2;
        if (tryShot(player, ball, goal.x, aimY)) events |= EVENT_KICK;
      } else if ((decision.wantPass || (player.human && player.carry > 45)) && player.kickCooldown <= 0) {
        if (tryPass(player, ball, decision.aimX, decision.aimY)) events |= EVENT_KICK;
      } else if (!player.human && player.hasBall && player.kickCooldown <= 0 && random() < 0.015) {
        const goal = attackingGoal(teamMeta(player.side).attackSign);
        if (length(player.x - goal.x, player.y - goal.y) < 180) {
          if (tryShot(player, ball, goal.x, goal.y + goal.height / 2)) events |= EVENT_KICK;
        }
      }
    }

    // Press tackle: a pressing foe can poke the ball free.
    if (ball.carrier) {
      const holder = ball.carrier;
      for (let index = 0; index < players.length; index += 1) {
        const foe = players[index];
        if (foe.side === holder.side || foe.tackleCooldown > 0) continue;
        const dist = length(foe.x - holder.x, foe.y - holder.y);
        if (dist < PLAYER.tackleReach && (foe.pressing || foe.sprinting)) {
          const sign = teamMeta(foe.side).attackSign;
          holder.hasBall = false;
          holder.tackleCooldown = 0.25;
          foe.tackleCooldown = PLAYER.tackleCooldown;
          kickBall(ball, sign * 260 + foe.vx, foe.vy * 0.3, 8, foe.side);
          events |= EVENT_KICK;
          break;
        }
      }
    }

    if (!ball.carrier) {
      stepBall(ball, dt);
      const wall = containCircle(ball, BALL.radius, BALL.bounce);
      if (wall === 'goal-right' || wall === 'goal-left') {
        const attacking = wall === 'goal-right' ? 'home' : 'away';
        const defending = attacking === 'home' ? 'away' : 'home';
        const keeper = players.find((player) => player.side === defending && isKeeper(player));
        const onLine = keeper && Math.abs(keeper.x - (wall === 'goal-right' ? PITCH.x + PITCH.width : PITCH.x)) < 36;
        const reached = onLine && Math.abs(keeper.y - ball.y) < 18 && ball.z < 22;
        if (reached) {
          const sign = teamMeta(defending).attackSign;
          kickBall(ball, sign * 320, (ball.y - keeper.y) * -4, 36, defending);
          keeper.loose = 0.4;
        } else {
          events |= score(attacking);
        }
      }
    } else {
      stepBall(ball, dt);
    }

    stepCrowd(crowd, dt, state.phase === 'play');
    if (frozen) {
      // Title backdrop still animates dust, but the caller skips the clock via frozen before stepClock.
    }
    void STEP;
    return events;
  }

  /** Jump the clock for staged shots. Remaining seconds, still mid-match unless zero. */
  function stageTime(remaining, homeScore, awayScore) {
    clock.remaining = remaining;
    clock.home = homeScore;
    clock.away = awayScore;
    clock.running = remaining > 0;
    clock.ended = remaining <= 0;
  }

  reset();
  return { state, reset, step, placeKickoff, stageTime, score };
}
