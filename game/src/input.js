// Keyboard (and click/tap) input: arrows/WASD steer, [B] BURST, [O] ORBIT LOCK,
// [M] toggles the MAGNET, [R] instant restart, Space/Enter confirms, [P] pauses.
// Every action answers in the same frame it is pressed.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BURST = 4;
export const ACTION_LOCK = 8;
export const ACTION_MAGNET = 16;
export const ACTION_RESTART = 32;

const KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
  w: 'up',
  W: 'up',
  s: 'down',
  S: 'down',
};

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;

  function press(action) {
    actions |= action;
  }

  function onKeyDown(event) {
    const dir = KEYS[event.key];
    if (dir) {
      held.add(dir);
      event.preventDefault();
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') press(ACTION_CONFIRM);
    else if (event.key === 'p' || event.key === 'P') press(ACTION_PAUSE);
    else if (event.key === 'b' || event.key === 'B') press(ACTION_BURST);
    else if (event.key === 'o' || event.key === 'O') press(ACTION_LOCK);
    else if (event.key === 'm' || event.key === 'M') press(ACTION_MAGNET);
    else if (event.key === 'r' || event.key === 'R') press(ACTION_RESTART);
  }

  function onKeyUp(event) {
    const dir = KEYS[event.key];
    if (dir) held.delete(dir);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', () => press(ACTION_CONFIRM));

  return {
    /** -1, 0 or 1 on each axis, from the keys held this frame. */
    direction() {
      const x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      const y = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
      return { x, y };
    },
    /** The actions pressed since the last call; each is reported once. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
