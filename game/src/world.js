// The world simulation for VOIDSLING XI: comet physics, slingshot gravity, shards,
// rocks, flares, the boss machine, and the MAGNET interlock. No drawing here, no
// DOM — only numbers. Deterministic given the seed: every random choice comes from
// the passed `random`, never Math.random.

import {
  FIELD, STEP, SAVE, WAVES, PLANETS, BOSS, MAGNET, BURST, ORBIT_LOCK,
  HULL, COMET, SHARD, FLARES,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;

export const KIND_SHARD = 'shard';
export const KIND_ROCK = 'rock';

const WAVE_SECONDS = 60;
const BOSS_MOVE_SECONDS = 6;
const RESPAWN = { x: 640, y: 620 };
const INVULNERABLE_SECONDS = 2;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function freshState(random) {
  const planets = PLANETS.map((p) => ({ ...p }));
  const shardsArr = [];
  for (let i = 0; i < 22; i += 1) {
    shardsArr.push({
      x: random.range(60, FIELD.width - 60),
      y: random.range(80, FIELD.height - 80),
      active: true,
    });
  }
  const rocks = [];
  for (let i = 0; i < 8; i += 1) {
    rocks.push({
      x: random.range(80, FIELD.width - 80),
      y: random.range(80, 320),
      vx: random.range(-40, 40),
      vy: random.range(20, 70),
      r: random.range(14, 24),
      active: true,
      pulled: false,
    });
  }
  return {
    score: 0,
    best: 0,
    runs: 0,
    lives: 5,
    wave: 1,
    waves: 12,
    waveName: WAVES[0].name,
    timer: WAVE_SECONDS,
    shards: 0,
    hull: 100,
    magnet: 100,
    magnetOn: false,
    multiplier: 1,
    bossHp: BOSS.max,
    bossMax: BOSS.max,
    bossNext: BOSS.moves[0],
    bossMove: BOSS.moves[0],
    bossTimer: BOSS_MOVE_SECONDS,
    locked: false,
    lockTimer: 0,
    cause: '',
    over: false,
    comet: { x: RESPAWN.x, y: RESPAWN.y, vx: 0, vy: -60, angle: -Math.PI / 2, invulnerable: 0 },
    planets,
    shardsArr,
    rocks,
    flares: [],
    flareTimer: FLARES.countdown,
    trail: [],
  };
}

export function createWorld(random) {
  const world = {
    state: freshState(random),

    reset() {
      world.state = freshState(random);
    },

    setMagnet(on) {
      const s = world.state;
      if (on && s.magnet <= 0) return false;
      s.magnetOn = on;
      return true;
    },

    burst() {
      const s = world.state;
      if (s.shards < BURST.cost) return false;
      s.shards -= BURST.cost;
      let cleared = 0;
      for (const rock of s.rocks) {
        if (rock.active && dist(rock.x, rock.y, s.comet.x, s.comet.y) < 220) {
          rock.active = false;
          cleared += 1;
        }
      }
      s.score += cleared * 100 * s.multiplier;
      return true;
    },

    orbitLock() {
      const s = world.state;
      if (s.shards < ORBIT_LOCK.cost || s.locked) return false;
      s.shards -= ORBIT_LOCK.cost;
      s.locked = true;
      s.lockTimer = 8;
      return true;
    },

    /** The exact save state every screenshot shows. Fixed coordinates, no randomness. */
    stageSave() {
      const s = world.state;
      s.score = SAVE.score;
      s.best = SAVE.best;
      s.runs = SAVE.runs;
      s.lives = SAVE.lives;
      s.wave = SAVE.wave;
      s.waves = SAVE.waves;
      s.waveName = SAVE.waveName;
      s.timer = 29;
      s.shards = SAVE.shards;
      s.hull = SAVE.hull;
      s.magnet = SAVE.magnet;
      s.magnetOn = true;
      s.multiplier = SAVE.multiplier;
      s.bossHp = SAVE.bossHp;
      s.bossMax = SAVE.bossMax;
      s.bossNext = BOSS.next;
      s.bossMove = 'PULL';
      s.bossTimer = 3.5;
      s.locked = false;
      s.lockTimer = 0;
      s.cause = '';
      s.over = false;
      s.flareTimer = FLARES.countdown;
      s.comet = {
        x: 430, y: 210, vx: 420, vy: -260, angle: -0.55, invulnerable: 0,
      };
      s.trail = [
        { x: 205, y: 300 }, { x: 222, y: 363 }, { x: 268, y: 408 },
        { x: 330, y: 425 }, { x: 393, y: 408 }, { x: 438, y: 363 },
        { x: 455, y: 300 }, { x: 430, y: 210 },
      ];
      s.planets = PLANETS.map((p) => ({ ...p }));
      s.shardsArr = [
        { x: 480, y: 180, active: true }, { x: 520, y: 230, active: true },
        { x: 560, y: 160, active: true }, { x: 610, y: 260, active: true },
        { x: 700, y: 180, active: true }, { x: 760, y: 320, active: true },
        { x: 240, y: 420, active: true }, { x: 300, y: 480, active: true },
        { x: 520, y: 420, active: true }, { x: 830, y: 420, active: true },
        { x: 980, y: 380, active: true }, { x: 1050, y: 300, active: true },
        { x: 180, y: 180, active: true }, { x: 1120, y: 520, active: true },
      ];
      s.rocks = [
        { x: 560, y: 330, vx: -30, vy: 40, r: 20, active: true, pulled: true },
        { x: 640, y: 380, vx: -20, vy: 30, r: 16, active: true, pulled: true },
        { x: 820, y: 480, vx: 25, vy: -20, r: 22, active: true, pulled: false },
        { x: 980, y: 180, vx: -35, vy: 25, r: 18, active: true, pulled: false },
        { x: 200, y: 560, vx: 30, vy: -25, r: 15, active: true, pulled: false },
        { x: 1080, y: 620, vx: -25, vy: -30, r: 21, active: true, pulled: false },
      ];
      s.flares = [
        { x: 60, y: 120, vx: 260, active: true },
        { x: 40, y: 460, vx: 300, active: true },
      ];
      return s;
    },

    step(dt, input, attract) {
      const s = world.state;
      if (s.over) return 0;
      let events = 0;
      const c = s.comet;

      // Steering: thrust in the input direction, drag, speed cap.
      if (!attract) {
        c.vx += input.x * COMET.thrust * dt;
        c.vy += input.y * COMET.thrust * dt;
      }
      // Gravity from every planet: pull toward it, stronger when closer.
      for (const p of s.planets) {
        const d = dist(c.x, c.y, p.x, p.y);
        if (d > 1) {
          const pull = (90000 / (d * d + 4000)) * dt;
          c.vx += ((p.x - c.x) / d) * pull * 60;
          c.vy += ((p.y - c.y) / d) * pull * 60;
        }
        // Slingshot: inside the gravity ring while moving fast.
        if (d < p.ringR && d > p.r && Math.hypot(c.vx, c.vy) > 240) {
          if (s.multiplier < 17) s.multiplier += 1;
          s.score += 100 * s.multiplier;
          s.magnet = Math.min(100, s.magnet + (d < p.r + 26 ? MAGNET.rechargeClose : MAGNET.rechargeFar));
        }
        // Touching a planet kills.
        if (d < p.r + COMET.radius && c.invulnerable <= 0) {
          world.loseLife('PLANET HIT');
          return s.over ? EVENT_OVER : EVENT_HIT;
        }
      }

      // Orbit lock: circle the nearest planet and harvest.
      if (s.locked) {
        s.lockTimer -= dt;
        let nearest = s.planets[0];
        for (const p of s.planets) {
          if (dist(c.x, c.y, p.x, p.y) < dist(c.x, c.y, nearest.x, nearest.y)) nearest = p;
        }
        const a = Math.atan2(c.y - nearest.y, c.x - nearest.x) + dt * 1.6;
        c.x = nearest.x + Math.cos(a) * (nearest.ringR - 12);
        c.y = nearest.y + Math.sin(a) * (nearest.ringR - 12);
        if (Math.floor(s.lockTimer * 2) !== Math.floor((s.lockTimer + dt) * 2)) {
          s.shards += 2;
          s.score += 20 * s.multiplier;
        }
        if (s.lockTimer <= 0) s.locked = false;
      }

      // Drag + cap, then move.
      const drag = Math.max(0, 1 - COMET.drag * dt);
      c.vx *= drag;
      c.vy *= drag;
      const speed = Math.hypot(c.vx, c.vy);
      if (speed > COMET.maxSpeed) {
        c.vx = (c.vx / speed) * COMET.maxSpeed;
        c.vy = (c.vy / speed) * COMET.maxSpeed;
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (speed > 20) c.angle = Math.atan2(c.vy, c.vx);
      if (c.invulnerable > 0) c.invulnerable -= dt;

      // Bounce off the field edges (the field is a closed arena).
      if (c.x < COMET.radius) { c.x = COMET.radius; c.vx = Math.abs(c.vx); }
      if (c.x > FIELD.width - COMET.radius) { c.x = FIELD.width - COMET.radius; c.vx = -Math.abs(c.vx); }
      if (c.y < COMET.radius) { c.y = COMET.radius; c.vy = Math.abs(c.vy); }
      if (c.y > FIELD.height - COMET.radius) { c.y = FIELD.height - COMET.radius; c.vy = -Math.abs(c.vy); }

      // Trail: the last 24 comet positions, for the flame/ribbon behind it.
      s.trail.push({ x: c.x, y: c.y });
      while (s.trail.length > 24) s.trail.shift();

      // MAGNET: ON pulls shards in (score + hull) and rocks in (danger).
      if (s.magnetOn) {
        s.magnet -= MAGNET.drainPerSecond * dt;
        if (s.magnet <= 0) {
          s.magnet = 0;
          s.magnetOn = false;
        }
        for (const sh of s.shardsArr) {
          if (!sh.active) continue;
          const d = dist(sh.x, sh.y, c.x, c.y);
          if (d < MAGNET.radius && d > 1) {
            sh.x += ((c.x - sh.x) / d) * MAGNET.shardPull * dt;
            sh.y += ((c.y - sh.y) / d) * MAGNET.shardPull * dt;
          }
        }
        for (const rock of s.rocks) {
          if (!rock.active) continue;
          const d = dist(rock.x, rock.y, c.x, c.y);
          rock.pulled = d < MAGNET.radius;
          if (rock.pulled && d > 1) {
            rock.vx += ((c.x - rock.x) / d) * MAGNET.rockPull * dt;
            rock.vy += ((c.y - rock.y) / d) * MAGNET.rockPull * dt;
          }
        }
      } else {
        for (const rock of s.rocks) rock.pulled = false;
      }

      // Shards drift slowly and get collected on touch.
      for (const sh of s.shardsArr) {
        if (!sh.active) continue;
        if (dist(sh.x, sh.y, c.x, c.y) < COMET.radius + SHARD.radius + 4) {
          sh.active = false;
          s.shards += 1;
          s.score += SHARD.points * s.multiplier;
          if (s.magnetOn) s.score += MAGNET.haulPoints;
          s.hull = Math.min(100, s.hull + HULL.shardHeal);
          events |= EVENT_PICKUP;
        }
      }

      // Rocks drift; a touch hits, a near miss grazes.
      for (const rock of s.rocks) {
        if (!rock.active) continue;
        rock.x += rock.vx * dt;
        rock.y += rock.vy * dt;
        if (rock.x < 0 || rock.x > FIELD.width) rock.vx *= -1;
        if (rock.y < 0 || rock.y > FIELD.height) rock.vy *= -1;
        const d = dist(rock.x, rock.y, c.x, c.y);
        if (d < rock.r + COMET.radius && c.invulnerable <= 0) {
          rock.active = false;
          s.hull -= HULL.hit;
          events |= EVENT_HIT;
          if (s.hull <= 0) {
            s.hull = 0;
            world.loseLife('HULL BREACH');
            return s.over ? EVENT_OVER : EVENT_HIT;
          }
        } else if (d < rock.r + COMET.radius + 26 && c.invulnerable <= 0) {
          s.hull = Math.max(0, s.hull - HULL.graze * dt);
        }
      }

      // Boss machine: PULL -> SPIN -> DEVOUR, one move every 6 seconds.
      s.bossTimer -= dt;
      if (s.bossTimer <= 0) {
        s.bossTimer = BOSS_MOVE_SECONDS;
        const i = BOSS.moves.indexOf(s.bossMove);
        s.bossMove = BOSS.moves[(i + 1) % BOSS.moves.length];
        s.bossNext = BOSS.moves[(i + 2) % BOSS.moves.length];
        if (s.bossMove === 'PULL') {
          c.vx += (BOSS.x - c.x) * 0.35;
          c.vy += (BOSS.y - c.y) * 0.35;
        } else if (s.bossMove === 'SPIN') {
          for (let k = 0; k < 6; k += 1) {
            const a = (k / 6) * Math.PI * 2;
            s.rocks.push({
              x: BOSS.x + Math.cos(a) * 130, y: BOSS.y + Math.sin(a) * 130,
              vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
              r: 15, active: true, pulled: false,
            });
          }
        } else if (s.bossMove === 'DEVOUR') {
          for (let k = 0; k < 12; k += 1) {
            s.rocks.push({
              x: random.range(80, FIELD.width - 80), y: random.range(40, 160),
              vx: random.range(-30, 30), vy: random.range(40, 90),
              r: random.range(13, 20), active: true, pulled: false,
            });
          }
        }
      }

      // Flares: countdown, then one crosses the field.
      s.flareTimer -= dt;
      if (s.flareTimer <= 0) {
        s.flareTimer = FLARES.countdown;
        s.flares.push({
          x: -40, y: random.range(60, FIELD.height - 120), vx: random.range(240, 320), active: true,
        });
      }
      for (const f of s.flares) {
        if (!f.active) continue;
        f.x += f.vx * dt;
        if (f.x > FIELD.width + 60) f.active = false;
        if (Math.abs(f.y - c.y) < 26 && Math.abs(f.x - c.x) < 30 && c.invulnerable <= 0) {
          f.active = false;
          s.hull -= HULL.hit;
          events |= EVENT_HIT;
        }
      }

      // Wave timer: clear the wave, score, next wave.
      if (!attract) {
        s.timer -= dt;
        if (s.timer <= 0) {
          s.score += 500 * s.wave;
          if (s.wave < 12) {
            s.wave += 1;
            s.waveName = WAVES[s.wave - 1].name;
          }
          s.timer = WAVE_SECONDS;
          for (let k = 0; k < 6; k += 1) {
            s.shardsArr.push({
              x: random.range(60, FIELD.width - 60),
              y: random.range(80, FIELD.height - 80),
              active: true,
            });
          }
        }
      }
      return events;
    },

    loseLife(cause) {
      const s = world.state;
      s.lives -= 1;
      s.cause = cause;
      s.multiplier = 1;
      s.hull = Math.max(s.hull, 40);
      if (s.lives <= 0) {
        s.lives = 0;
        s.over = true;
        return;
      }
      s.comet.x = RESPAWN.x;
      s.comet.y = RESPAWN.y;
      s.comet.vx = 0;
      s.comet.vy = -60;
      s.comet.invulnerable = INVULNERABLE_SECONDS;
      s.trail = [];
    },
  };
  return world;
}
