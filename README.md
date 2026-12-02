# VOIDSLING XI — Magnet + Candy Pop

[![make.fun](https://make.fun/badges/competition/best-arcade-game-20261201-2000/entry)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![make.fun](https://make.fun/badges/competition/best-arcade-game-20261201-2000/valid)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![make.fun](https://make.fun/badges/competition/best-arcade-game-20261201-2000/submitted)](https://make.fun/competitions/best-arcade-game-20261201-2000)

Pilot the comet EMBER through a collapsing star system. **Slingshot the planets — the closer, the faster.** Eat the shards. Don't touch the dark.

## The second interlock: MAGNET

Press **[M]** to switch the magnet on. Shards within 260px fly to the comet and auto-collect — but rocks within 260px are pulled in too, and a rock that reaches the comet hits it. The magnet drains charge while it is on; close slingshot passes recharge it. The trade-off is visible in play: a pulsing magenta ring around the comet, shards streaming in, pulled rocks marked with red warning arrows, and the rule printed on the cover: **MAGNET ON PULLS SHARDS — AND ROCKS. SLINGSHOT TO RECHARGE.**

## The look: CANDY POP

Saturated candy colours on a deep grape-black field — hot pink, lemon, lime, sky, tangerine — chunky shapes with thick dark outlines, big bubbly type, halftone dots for texture. The planets are candy: GUMDROP, LOLLIPOP, JAWBREAKER. The boss is THE VOID KING, a black hole with a candy corona.

## Controls

- **Arrows / WASD** — steer (thrust answers in the same frame)
- **[B] BURST** — spend 10 shards, clear nearby rocks
- **[O] ORBIT LOCK** — spend 5 shards, lock an orbit and harvest
- **[M] MAGNET** — toggle the magnet
- **[R]** — instant restart, no loading, no menu
- **[P]** — pause

## Save state

WAVE 11 OF 12 "LAST LIGHT" · SCORE 58,940 · BEST 61,200 · RUNS 67 · LIVES 5 · SHARDS 83 · HULL 71% · MAGNET 64% · ×17 · BOSS HP 4/5 · 0:29.

## Structure

- `game/src/config.js` — every tuning number, colour, wave, planet and the save state
- `game/src/random.js` — the seeded random generator
- `game/src/world.js` — comet physics, slingshot gravity, shards, rocks, flares, boss machine, magnet
- `game/src/input.js` — keyboard and pointer input
- `game/src/render.js` — the candy-pop canvas renderer and HUD
- `game/src/shots.js` — the four screenshot scenes
- `game/src/main.js` — boot and the one loop
- `tools/render_shots.py` — paints the four screenshots
- `tools/verify.mjs` — the 8 checks (`node tools/verify.mjs`)

Play it locally: `node tools/serve.mjs`, then open http://localhost:8080.
