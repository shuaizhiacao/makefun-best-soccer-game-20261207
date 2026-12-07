// Keyboard and mouse for Quarry Whistle.
// WASD / arrows move. Shift sprints. J or left click passes. K or right click shoots.
// Space starts or restarts. P pauses. Mouse aim is the pass and shot target.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_PASS = 4;
export const ACTION_SHOOT = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const PASS = new Set(['KeyJ']);
const SHOOT = new Set(['KeyK']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let sprint = false;
  let actions = 0;
  const pointer = { x: 640, y: 360, inside: false };
  let toField = (clientX, clientY) => ({ x: clientX, y: clientY });

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (SPRINT.has(event.code)) sprint = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (PASS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PASS;
    } else if (SHOOT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SHOOT;
    } else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (SPRINT.has(event.code)) sprint = false;
  });

  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    sprint = false;
  });

  function rememberPointer(event) {
    const mapped = toField(event.clientX, event.clientY);
    pointer.x = mapped.x;
    pointer.y = mapped.y;
    pointer.inside = true;
  }

  target.addEventListener('pointerdown', (event) => {
    rememberPointer(event);
    if (event.button === 2) actions |= ACTION_SHOOT;
    else if (event.button === 0) actions |= ACTION_PASS;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', rememberPointer);
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    move() {
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
        sprint,
      };
    },
    aim() {
      return pointer;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    setMapper(fn) {
      toField = fn;
    },
  };
}
