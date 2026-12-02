// The canvas renderer for VOIDSLING XI: CANDY POP. Saturated candy colours on a
// deep grape-black field, chunky shapes with thick dark outlines, big bubbly type,
// halftone dots for texture. Every label is placed so it stays readable at
// 768x480: no overlap, no micro-text, no text over busy art without a pill behind it.
//
// HUD anatomy (deliberately different from v1): the score block sits TOP-CENTRE,
// the boss band stacks TOP-LEFT, wave + timer sit TOP-RIGHT, and one candy strip
// along the BOTTOM edge holds lives, hull, magnet, shards and the keybinds.

import { FIELD, PALETTE, FONT, FONT_BODY, SAVE, LEDGER, PICKS, COVER_RULE, BOSS, MAGNET } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_PICK = 'pick';

const W = FIELD.width;
const H = FIELD.height;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pill(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/** A card: a rounded rectangle with a small fixed radius (a pill's half-height
 *  radius would turn a tall card into a circle). */
function card(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, color, align = 'center', font = FONT) {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, outline = PALETTE.ink) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = outline;
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function halftone(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 24; y < H; y += 48) {
    for (let x = 24; x < W; x += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function field(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2d1150');
  g.addColorStop(0.55, PALETTE.field);
  g.addColorStop(1, PALETTE.fieldDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  halftone(ctx);
  // A few big soft candy stars so the field is never empty black.
  ctx.fillStyle = 'rgba(255,225,77,0.9)';
  for (const [x, y, r] of [[90, 90, 3], [1180, 130, 3], [1050, 620, 3], [150, 640, 3], [760, 80, 2.5], [420, 660, 2.5]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx, p) {
  // Dashed gravity ring first (under the planet).
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,246,232,0.55)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Chunky disc: radial candy gradient + thick ink outline.
  const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, p.color);
  g.addColorStop(1, p.dark);
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  // White highlight arc, top-left — the candy shine.
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r - 12, Math.PI * 0.95, Math.PI * 1.45);
  ctx.stroke();
  // Name pill above the planet.
  pill(ctx, p.x - 62, p.y - p.r - 34, 124, 26, PALETTE.lead, PALETTE.lemon);
  text(ctx, p.name, p.x, p.y - p.r - 20, 15, PALETTE.white);
}

function drawShard(ctx, sh) {
  if (!sh.active) return;
  ctx.save();
  ctx.translate(sh.x, sh.y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = PALETTE.shard;
  ctx.fillRect(-7, -7, 14, 14);
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeRect(-7, -7, 14, 14);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(sh.x - 2, sh.y - 2, 4, 4);
}

function drawRock(ctx, rock) {
  if (!rock.active) return;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const px = rock.x + Math.cos(a) * rock.r;
    const py = rock.y + Math.sin(a) * rock.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.rock;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  // The X on every rock: the threat reads at a glance.
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.white;
  ctx.beginPath();
  ctx.moveTo(rock.x - 6, rock.y - 6);
  ctx.lineTo(rock.x + 6, rock.y + 6);
  ctx.moveTo(rock.x + 6, rock.y - 6);
  ctx.lineTo(rock.x - 6, rock.y + 6);
  ctx.stroke();
  // A pulled rock gets a red warning arrow pointing at the comet.
  if (rock.pulled) {
    ctx.fillStyle = '#ff2e4d';
    ctx.beginPath();
    ctx.arc(rock.x, rock.y - rock.r - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', rock.x, rock.y - rock.r - 11, 14, PALETTE.white);
  }
}

function drawFlare(ctx, f) {
  if (!f.active) return;
  const g = ctx.createLinearGradient(f.x - 90, f.y, f.x + 40, f.y);
  g.addColorStop(0, 'rgba(255,90,42,0)');
  g.addColorStop(1, PALETTE.flare);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(f.x - 90, f.y - 10);
  ctx.lineTo(f.x + 40, f.y);
  ctx.lineTo(f.x - 90, f.y + 10);
  ctx.closePath();
  ctx.fill();
}

function drawComet(ctx, state) {
  const c = state.comet;
  // Trail ribbon, fading back.
  if (state.trail.length > 1) {
    for (let i = 1; i < state.trail.length; i += 1) {
      const a = i / state.trail.length;
      ctx.strokeStyle = `rgba(255,77,141,${(a * 0.8).toFixed(2)})`;
      ctx.lineWidth = 3 + a * 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(state.trail[i - 1].x, state.trail[i - 1].y);
      ctx.lineTo(state.trail[i].x, state.trail[i].y);
      ctx.stroke();
    }
  }
  // Magnet ring when ON: a pulsing magenta dashed circle + label.
  if (state.magnetOn) {
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,77,141,0.85)';
    ctx.beginPath();
    ctx.arc(c.x, c.y, MAGNET.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Short label on the ring's left, just outside it — it never leaves the
    // field and never covers a planet or the headline.
    pill(ctx, c.x - MAGNET.radius - 150, c.y - 12, 140, 24, PALETTE.pink, PALETTE.ink);
    text(ctx, 'MAGNET ON!', c.x - MAGNET.radius - 80, c.y + 1, 13, PALETTE.white);
  }
  // The comet: a candy ball with a thick ink outline and a white shine.
  const g = ctx.createRadialGradient(c.x - 5, c.y - 6, 2, c.x, c.y, 16);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, PALETTE.pink);
  g.addColorStop(1, '#c2185b');
  ctx.beginPath();
  ctx.arc(c.x, c.y, 14, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  // Multiplier rides with the comet, in lemon.
  outlinedText(ctx, `×${state.multiplier}`, c.x, c.y - 34, 22, PALETTE.lemon);
}

function drawBoss(ctx, state) {
  // Black disc + candy corona. Its position is BOSS.x/BOSS.y from config — the
  // same point the PULL move drags the comet toward.
  const bx = BOSS.x;
  const by = BOSS.y;
  ctx.beginPath();
  ctx.arc(bx, by, 46, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.boss;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = PALETTE.bossCorona;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx, by, 58, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,77,141,0.5)';
  ctx.stroke();
  pill(ctx, bx - 78, by - 78, 156, 26, PALETTE.lead, PALETTE.pink);
  text(ctx, BOSS.name, bx, by - 65, 14, PALETTE.white);
  text(ctx, `NEXT: ${state.bossNext}`, bx, by + 78, 15, PALETTE.tangerine);
}

function drawHud(ctx, state) {
  // TOP-CENTRE score block.
  pill(ctx, W / 2 - 130, 14, 260, 64, PALETTE.lead, PALETTE.lemon);
  text(ctx, 'SCORE', W / 2, 30, 13, PALETTE.lemon);
  text(ctx, String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, ','), W / 2, 56, 30, PALETTE.white);
  text(ctx, `BEST ${String(state.best).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, W / 2, 88, 13, PALETTE.white, 'center', FONT_BODY);
  // TOP-LEFT boss band (vertical stack).
  pill(ctx, 16, 14, 210, 86, PALETTE.lead, PALETTE.pink);
  text(ctx, BOSS.name, 121, 30, 14, PALETTE.white, 'center');
  for (let i = 0; i < state.bossMax; i += 1) {
    ctx.beginPath();
    ctx.arc(66 + i * 26, 56, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < state.bossHp ? PALETTE.pink : '#3a2350';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
  }
  text(ctx, `HP ${state.bossHp}/${state.bossMax} · NEXT: ${state.bossNext}`, 121, 82, 13, PALETTE.tangerine, 'center', FONT_BODY);
  // TOP-RIGHT wave + timer. The pill is 250 wide: the full line must fit inside it.
  pill(ctx, W - 266, 14, 250, 86, PALETTE.lead, PALETTE.sky);
  text(ctx, `WAVE ${state.wave} OF ${state.waves}`, W - 141, 30, 14, PALETTE.white, 'center');
  text(ctx, state.waveName, W - 141, 56, 18, PALETTE.lemon, 'center');
  text(ctx, `${state.timer} — WAVE ENDS · RUNS ${state.runs}`, W - 141, 82, 13, PALETTE.white, 'center', FONT_BODY);
  // Headline event, big, under the score block.
  outlinedText(ctx, `SLINGSHOT! ×${state.multiplier}`, W / 2, 132, 40, PALETTE.lemon);
  // Flares warning pill, under the headline.
  pill(ctx, W / 2 - 110, 158, 220, 26, '#3d1503', PALETTE.flare);
  text(ctx, 'FLARES · 2 INCOMING · 8s', W / 2, 171, 14, '#ffb59e', 'center', FONT_BODY);
  // The cover rule, one line: the magnet trade-off, readable in every shot.
  pill(ctx, W / 2 - 165, 192, 330, 26, PALETTE.lead, PALETTE.pink);
  text(ctx, 'MAGNET ON PULLS SHARDS — AND ROCKS', W / 2, 205, 15, PALETTE.white, 'center', FONT_BODY);
  // BOTTOM candy strip: lives, hull, magnet, shards, keybinds.
  ctx.fillStyle = PALETTE.lead;
  ctx.fillRect(0, H - 56, W, 56);
  ctx.fillStyle = PALETTE.lemon;
  ctx.fillRect(0, H - 59, W, 3);
  text(ctx, '♥'.repeat(state.lives), 90, H - 28, 26, PALETTE.pink, 'center', FONT_BODY);
  // Hull bar.
  pill(ctx, 170, H - 42, 150, 28, '#3a2350', PALETTE.ink);
  ctx.fillStyle = PALETTE.lime;
  roundRect(ctx, 174, H - 38, 142 * (state.hull / 100), 20, 8);
  ctx.fill();
  text(ctx, `HULL ${state.hull}%`, 245, H - 28, 14, PALETTE.white, 'center', FONT_BODY);
  // Magnet pips + label on the same baseline (never below the pips).
  const filled = Math.round(state.magnet / 10);
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i < filled ? PALETTE.pink : '#3a2350';
    roundRect(ctx, 420 + i * 22, H - 40, 18, 24, 4);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
  }
  text(ctx, `MAGNET ${state.magnet}%`, 400, H - 28, 14, PALETTE.white, 'right', FONT_BODY);
  text(ctx, `SHARDS ${state.shards}`, 730, H - 28, 18, PALETTE.shard, 'center');
  text(ctx, '[B] BURST 10 · [O] LOCK 5 · [M] MAGNET · [R] RESTART', 1040, H - 28, 14, PALETTE.white, 'center', FONT_BODY);
}

function drawWorld(ctx, state) {
  field(ctx);
  for (const p of state.planets) drawPlanet(ctx, p);
  drawBoss(ctx, state);
  for (const sh of state.shardsArr) drawShard(ctx, sh);
  for (const rock of state.rocks) drawRock(ctx, rock);
  for (const f of state.flares) drawFlare(ctx, f);
  drawComet(ctx, state);
}

function drawTitle(ctx, state, best) {
  drawWorld(ctx, state);
  ctx.fillStyle = 'rgba(18,6,31,0.55)';
  ctx.fillRect(0, 0, W, H);
  outlinedText(ctx, 'VOIDSLING XI', W / 2, 210, 84, PALETTE.lemon);
  outlinedText(ctx, 'MAGNET + CANDY POP', W / 2, 280, 30, PALETTE.pink);
  pill(ctx, W / 2 - 330, 320, 660, 40, PALETTE.lead, PALETTE.lemon);
  text(ctx, 'SLINGSHOT THE PLANETS — THE CLOSER, THE FASTER.', W / 2, 340, 17, PALETTE.white, 'center', FONT_BODY);
  text(ctx, COVER_RULE, W / 2, 392, 17, PALETTE.lemon, 'center', FONT_BODY);
  text(ctx, 'ARROWS / WASD STEER · [B] BURST 10 · [O] ORBIT LOCK 5 · [M] MAGNET', W / 2, 448, 17, PALETTE.white, 'center', FONT_BODY);
  outlinedText(ctx, 'PRESS SPACE TO PLAY', W / 2, 520, 30, PALETTE.white);
  text(ctx, `BEST ${String(best).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`, W / 2, 580, 18, PALETTE.lemon, 'center', FONT_BODY);
}

function drawPick(ctx, state) {
  drawWorld(ctx, state);
  ctx.fillStyle = 'rgba(18,6,31,0.45)';
  ctx.fillRect(0, 0, W, H);
  outlinedText(ctx, `WAVE ${state.wave} CLEARED — PICK 1 OF 3`, W / 2, 120, 40, PALETTE.lemon);
  const cardW = 300;
  const gap = 30;
  const x0 = W / 2 - (cardW * 3 + gap * 2) / 2;
  PICKS.forEach((pick, i) => {
    const x = x0 + i * (cardW + gap);
    const y = 190;
    card(ctx, x, y, cardW, 260, PALETTE.lead, i === 1 ? PALETTE.pink : PALETTE.lemon);
    text(ctx, pick.name, x + cardW / 2, y + 50, 24, PALETTE.white, 'center');
    pill(ctx, x + 90, y + 90, 120, 30, PALETTE.grape, PALETTE.lemon);
    text(ctx, pick.cost, x + cardW / 2, y + 105, 15, PALETTE.lemon, 'center', FONT_BODY);
    text(ctx, pick.effect, x + cardW / 2, y + 160, 16, PALETTE.white, 'center', FONT_BODY);
    pill(ctx, x + 85, y + 200, 130, 36, PALETTE.pink, PALETTE.ink);
    text(ctx, 'TAKE IT', x + cardW / 2, y + 218, 16, PALETTE.white, 'center');
  });
  text(ctx, `SCORE ${String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} · WAVE ${state.wave + 1} OF ${state.waves} NEXT`, W / 2, 520, 18, PALETTE.white, 'center', FONT_BODY);
}

function drawOver(ctx, state, best) {
  drawWorld(ctx, state);
  ctx.fillStyle = 'rgba(18,6,31,0.7)';
  ctx.fillRect(0, 0, W, H);
  outlinedText(ctx, 'GAME OVER', W / 2, 110, 64, PALETTE.pink);
  text(ctx, state.cause || 'PLANET HIT', W / 2, 168, 24, PALETTE.tangerine, 'center');
  text(ctx, 'FINAL SCORE', W / 2, 214, 16, PALETTE.lemon, 'center', FONT_BODY);
  outlinedText(ctx, String(state.score).replace(/\B(?=(\d{3})+(?!\d))/g, ','), W / 2, 262, 56, PALETTE.white);
  let y = 320;
  for (const row of LEDGER) {
    text(ctx, row.label, W / 2 - 190, y, 17, PALETTE.white, 'left', FONT_BODY);
    text(ctx, String(row.points).replace(/\B(?=(\d{3})+(?!\d))/g, ','), W / 2 + 190, y, 17, PALETTE.lemon, 'right', FONT_BODY);
    y += 28;
  }
  text(ctx, `BOSS ALIVE: THE VOID KING · HP ${state.bossHp}/5 · MAX CHAIN ×${state.multiplier}`, W / 2, y + 12, 17, PALETTE.tangerine, 'center', FONT_BODY);
  text(ctx, `BEST ${String(Math.max(best, state.score)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} · RUNS ${state.runs}`, W / 2, y + 42, 17, PALETTE.white, 'center', FONT_BODY);
  outlinedText(ctx, 'PRESS R — INSTANT RESTART', W / 2, y + 88, 26, PALETTE.lemon);
}

export function createRenderer(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      ctx.clearRect(0, 0, W, H);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
      else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
      else if (screen === SCREEN_PICK) drawPick(ctx, state);
      else {
        drawWorld(ctx, state);
        drawHud(ctx, state);
        if (screen === SCREEN_PAUSED) {
          ctx.fillStyle = 'rgba(18,6,31,0.6)';
          ctx.fillRect(0, 0, W, H);
          outlinedText(ctx, 'PAUSED', W / 2, H / 2, 56, PALETTE.white);
          text(ctx, 'PRESS P TO RESUME', W / 2, H / 2 + 60, 18, PALETTE.lemon, 'center', FONT_BODY);
        }
      }
    },
  };
}
