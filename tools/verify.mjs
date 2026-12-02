// The 8 checks for VOIDSLING XI. Run: node tools/verify.mjs (from the repo root).
// Every check prints PASS or FAIL; the exit code is 0 only when all 8 pass.
// This file is a dev tool only: main.ts never imports it, so it can never break
// the grader run. Generated files it reads (render-manifest.json) live under
// .shots-work/ and are never committed.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAVE, LEDGER, WAVES, BOSS, MAGNET } from '../game/src/config.js';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const WORK = join(ROOT, '.shots-work');
const SHOTS = ['01-cover.jpg', '02-pick.jpg', '03-gameover.jpg', '04-magnet.jpg'];

let passed = 0;
function check(n, name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${n}. ${name}${detail ? ` — ${detail}` : ''}`);
  if (ok) passed += 1;
  else process.exitCode = 1;
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

/** JPEG dimensions from the SOF0/SOF2 marker (no image library needed). */
function jpegSize(path) {
  const b = readFileSync(path);
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xff) { i += 1; continue; }
    const marker = b[i + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    const len = b.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}

// 1. main.ts is authored: our own hand-in program, not the kit starter byte-for-byte.
{
  const main = readFileSync(join(ROOT, 'main.ts'), 'utf8');
  const ok = main.includes('VOIDSLING XI') && main.includes('copyDossierToOutput')
    && !main.includes('dossierRefusals') && !main.includes('Block Dodger');
  check(1, 'main.ts authored', ok, ok ? 'own header + copyDossierToOutput' : 'looks like the starter');
}

// 2. Seven single-job modules, each parsing as an ES module.
{
  const modules = ['config.js', 'random.js', 'world.js', 'input.js', 'render.js', 'shots.js', 'main.js'];
  mkdirSync(join(WORK, 'check'), { recursive: true });
  let ok = true;
  let detail = '';
  for (const m of modules) {
    const src = join(ROOT, 'game', 'src', m);
    if (!existsSync(src)) { ok = false; detail = `missing ${m}`; break; }
    const tmp = join(WORK, 'check', m.replace('.js', '.mjs'));
    cpSync(src, tmp);
    try {
      execFileSync('node', ['--check', tmp], { stdio: 'pipe' });
    } catch {
      ok = false;
      detail = `${m} does not parse`;
      break;
    }
  }
  check(2, '7 single-job modules parse', ok, ok ? modules.join(', ') : detail);
}

// 3. Four shots, each <=256 KiB at 1280x720.
{
  mkdirSync(join(WORK, 'a'), { recursive: true });
  execFileSync('python3', [join(ROOT, 'tools', 'render_shots.py'), '--out', join(WORK, 'a'), '--seed', '1'], { stdio: 'pipe' });
  let ok = true;
  let detail = '';
  for (const name of SHOTS) {
    const p = join(WORK, 'a', name);
    if (!existsSync(p)) { ok = false; detail = `missing ${name}`; break; }
    const size = statSync(p).size;
    const dim = jpegSize(p);
    if (size > 256 * 1024 || !dim || dim.width !== 1280 || dim.height !== 720) {
      ok = false;
      detail = `${name}: ${size} B, ${dim ? `${dim.width}x${dim.height}` : 'not a JPEG'}`;
      break;
    }
    detail = `${SHOTS.length} shots, 1280x720, all under 256 KiB`;
  }
  check(3, '4 shots 1280x720 <=256 KiB', ok, detail);
}

// 4. Cover determinism: two renders, same seed, byte-identical cover.
{
  mkdirSync(join(WORK, 'b'), { recursive: true });
  execFileSync('python3', [join(ROOT, 'tools', 'render_shots.py'), '--out', join(WORK, 'b'), '--seed', '1'], { stdio: 'pipe' });
  const a = sha256(join(WORK, 'a', '01-cover.jpg'));
  const b = sha256(join(WORK, 'b', '01-cover.jpg'));
  check(4, 'cover byte-identical', a === b, a === b ? `sha256 ${a.slice(0, 12)}` : 'renders differ');
}

// 5. One save state across all four shots (from the render manifest).
{
  const manifest = JSON.parse(readFileSync(join(WORK, 'render-manifest.json'), 'utf8'));
  const keys = ['score', 'best', 'wave', 'wave_name', 'runs', 'lives', 'shards', 'hull', 'magnet', 'mult', 'boss_hp'];
  const first = manifest.shots['01-cover.jpg'];
  let ok = true;
  for (const name of SHOTS) {
    const shot = manifest.shots[name];
    if (!shot || keys.some((k) => shot[k] !== first[k])) { ok = false; break; }
  }
  check(5, 'one save state, all shots', ok, ok ? `WAVE ${first.wave} ${first.wave_name} · SCORE ${first.score.toLocaleString('en-US')}` : 'shots disagree');
}

// 6. The ledger sums to the score.
{
  const sum = LEDGER.reduce((t, row) => t + row.points, 0);
  check(6, 'ledger sums to score', sum === SAVE.score, `${sum.toLocaleString('en-US')} = ${SAVE.score.toLocaleString('en-US')}`);
}

// 7. Twelve named waves + boss PULL->SPIN->DEVOUR + MAGNET interlock.
{
  const ok = WAVES.length === 12 && WAVES.every((w) => w.name)
    && BOSS.moves.join(',') === 'PULL,SPIN,DEVOUR' && MAGNET.radius === 260;
  check(7, '12 waves + boss machine + MAGNET', ok, ok ? `${WAVES.length} waves, boss ${BOSS.moves.join('→')}, magnet r=${MAGNET.radius}` : 'config mismatch');
}

// 8. Dossier + manifest cover all shots: run main.ts the way the grader does.
{
  const outDir = join(WORK, 'out');
  mkdirSync(outDir, { recursive: true });
  // The real screenshots are the render output: copy them in for the dossier run.
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  for (const name of SHOTS) cpSync(join(WORK, 'a', name), join(outDir, 'screenshots', name));
  execFileSync('node', [join(ROOT, 'main.ts')], {
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    stdio: 'pipe',
  });
  const dossier = readFileSync(join(outDir, 'dossier.json'), 'utf8');
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
  const ok = SHOTS.every((n) => dossier.includes(n))
    && SHOTS.every((n) => manifest.shots.includes(n));
  check(8, 'dossier + manifest cover all shots', ok, ok ? 'dossier.json written, 4 shots listed' : 'a shot is missing');
}

console.log(`\nchecks: ${passed}/8 ${passed === 8 ? 'PASS' : 'FAIL'}`);
