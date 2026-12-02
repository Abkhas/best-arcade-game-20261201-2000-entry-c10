// The screenshot scenes behind ?shot=cover|pick|gameover|magnet. Each one stages
// the exact save state (world.stageSave) and then, for the magnet scene, moves
// the comet to a second composition — so the frame is what a real game looks like
// and the same seed always gives the same frame. No autopilot, no simulation:
// the scenes are fixed, which is what makes the cover byte-identical.

import { SCREEN_OVER, SCREEN_PICK, SCREEN_PLAY } from './render.js';

/** The magnet moment, second composition: the comet hauls a shard stream in low. */
function stageMagnetScene(world) {
  const s = world.stageSave();
  s.comet = {
    x: 730, y: 420, vx: 380, vy: -180, angle: -0.45, invulnerable: 0,
  };
  s.trail = [
    { x: 525, y: 520 }, { x: 552, y: 594 }, { x: 620, y: 633 },
    { x: 697, y: 620 }, { x: 748, y: 559 }, { x: 748, y: 481 },
    { x: 730, y: 420 },
  ];
  s.shardsArr = [
    { x: 820, y: 300, active: true }, { x: 790, y: 340, active: true },
    { x: 760, y: 370, active: true }, { x: 730, y: 400, active: true },
    { x: 860, y: 380, active: true }, { x: 900, y: 330, active: true },
    { x: 620, y: 300, active: true }, { x: 560, y: 360, active: true },
    { x: 980, y: 500, active: true }, { x: 1040, y: 560, active: true },
    { x: 480, y: 200, active: true }, { x: 240, y: 420, active: true },
    { x: 300, y: 480, active: true }, { x: 1120, y: 300, active: true },
  ];
  s.rocks = [
    { x: 820, y: 480, vx: -40, vy: -20, r: 20, active: true, pulled: true },
    { x: 900, y: 380, vx: -30, vy: 10, r: 16, active: true, pulled: true },
    { x: 760, y: 560, vx: -20, vy: -30, r: 22, active: true, pulled: true },
    { x: 980, y: 180, vx: -35, vy: 25, r: 18, active: true, pulled: false },
    { x: 200, y: 560, vx: 30, vy: -25, r: 15, active: true, pulled: false },
    { x: 1080, y: 200, vx: -25, vy: 30, r: 21, active: true, pulled: false },
  ];
  return s;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Unknown names stage the cover.
 */
export function stageShot(name, world) {
  if (name === 'pick') {
    world.stageSave();
    return { screen: SCREEN_PICK, best: world.state.best };
  }
  if (name === 'gameover') {
    const s = world.stageSave();
    s.lives = 0;
    s.over = true;
    s.cause = 'PLANET HIT';
    return { screen: SCREEN_OVER, best: s.best };
  }
  if (name === 'magnet') {
    stageMagnetScene(world);
    return { screen: SCREEN_PLAY, best: world.state.best };
  }
  world.stageSave();
  return { screen: SCREEN_PLAY, best: world.state.best };
}
