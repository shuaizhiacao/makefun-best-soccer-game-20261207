// Boot and the one loop for Quarry Whistle. Input is read each frame. The match advances in
// fixed 1/60 s steps. When the clock hits 0 the final whistle ends the match.
//
// ?seed=N fixes CPU noise. ?shot=cover|press|goal|whistle stages a still frame and sets
// window.__shotReady after two paints, the same hook the starter used for screenshots.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_KICK, EVENT_WHISTLE } from './world.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_SHOOT, createInput } from './input.js';
import { createRenderer, SCREEN_FULLTIME, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { playGoal, playKick, playRestart, playWhistle, unlockAudio } from './audioWhistle.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  input.setMapper((x, y) => renderer.fieldPoint(x, y));
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startMatch() {
    unlockAudio();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    playRestart();
    announce('Kickoff. Ochre Rams against Teal Jackdaws. Ninety seconds.');
  }

  function finishMatch() {
    screen = SCREEN_FULLTIME;
    playWhistle();
    const clock = world.state.clock;
    announce(`Final whistle. Ochre Rams ${clock.home}, Teal Jackdaws ${clock.away}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if ((actions & ACTION_CONFIRM) && (screen === SCREEN_TITLE || screen === SCREEN_FULLTIME)) {
      startMatch();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Held.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    return actions;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = handleActions();
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_PLAY) {
      const move = input.move();
      const aim = input.aim();
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP, { move, aim, actions }, false);
        if (events & EVENT_KICK) playKick();
        if (events & EVENT_GOAL) {
          playGoal();
          const side = world.state.goalSide === 'home' ? 'Ochre Rams' : 'Teal Jackdaws';
          announce(`Goal. ${side}. ${world.state.clock.home} to ${world.state.clock.away}.`);
        }
        if (events & EVENT_WHISTLE) finishMatch();
        accumulator -= STEP;
        actions = 0;
      }
    } else if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, { move: { x: 0, y: 0, sprint: false }, aim: input.aim(), actions: 0 }, true);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Held.');
    }
  });

  announce('Quarry Whistle. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
