// Does any room of a level draw pixels that aren't numbers? One of them can black out the screen.
//   npm run bad-pixels -- <level> [zone ...] [--part 3] [--quality low]
// Runs `sweep` in scripts/playtests/bad-pixels.js a part at a time (about a minute each, a fresh game for every one), then
// lists every zone. It fails on a bad pixel, and on a zone not seen standing, moving and fighting, or a route that
// stopped short: a gap isn't a pass. A whole fight is about 560 frames: far fewer, and the player was knocked into the next zone.
import { execFile, execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';

interface Tally { still: number; moving: number; fight: number; bad: number }
interface Part { of: number; seconds: number; took: Record<string, number>; names: Record<string, string>; zones: Record<string, Tally>; found: Record<string, { times: number; kind: string; first: unknown }>; problems: string[] }

const { values: opt, positionals: [level, ...only] } = parseArgs({ allowPositionals: true, options: { part: { type: 'string' }, quality: { type: 'string', default: 'high' } } });
if (!level) { console.error('usage: npm run bad-pixels -- <level> [zone ...] [--part 3] [--quality low]'); process.exit(1); }
const run = promisify(execFile), root = join(import.meta.dirname, '..');
/** another game on the same GPU slows both down */
async function quiet() { for (;;) { try { execFileSync('pgrep', ['-f', 'node scripts/playtest.ts']); } catch { return; } await new Promise((r) => setTimeout(r, 1000)); } }

const zones: Record<string, Tally> = {}, problems: string[] = [], found: string[] = [];
let names: Record<string, string> = {}, of = Number(opt.part ?? 1);
for (let part = Number(opt.part ?? 1); part <= of; part++) {
  await quiet();
  const js = `return (await import('/scripts/playtests/bad-pixels.js')).sweep({ c, p, V }, ${JSON.stringify({ part, only })})`;
  const { stdout } = await run('node', ['scripts/playtest.ts', level, '--size', '960x540', '--timeout', '300', '--quality', opt.quality!, '-e', js], { cwd: root, maxBuffer: 1 << 26 }).catch((e) => e as { stdout: string });
  const line = stdout.split('\n').find((l) => l.startsWith('{"part"'));
  if (!line) { problems.push(`part ${part} gave no result: ${stdout.trim().split('\n').slice(-3).join(' · ').slice(0, 600)}`); if (part === 1 && !opt.part) break; continue; }
  const saved = /all of it in (.+)\)$/.exec(line)?.[1]; // the harness prints only the start of a long result
  const r = JSON.parse(saved ? readFileSync(join(root, saved), 'utf8') : line) as Part;
  if (!opt.part) of = r.of;
  names = r.names;
  for (const [id, t] of Object.entries(r.zones)) { const z = zones[id] ??= { still: 0, moving: 0, fight: 0, bad: 0 }; for (const k of Object.keys(z) as (keyof Tally)[]) z[k] += t[k]; }
  problems.push(...r.problems);
  for (const [cause, f] of Object.entries(r.found)) found.push(`${cause} · ${f.kind} · ${f.times} frames · first ${JSON.stringify(f.first)}`);
  console.log(`part ${part} of ${r.of}: ${r.seconds} s (${Object.entries(r.took).map(([k, s]) => `${k} ${s.toFixed(0)}`).join(', ')})`);
}

console.log(`\n${'zone'.padEnd(22)}${'still'.padStart(7)}${'moving'.padStart(8)}${'fight'.padStart(7)}${'bad'.padStart(6)}`);
const gaps = [...only.filter((id) => !names[id]).map((id) => `${id} (no such zone)`), ...problems]; // a route that stopped wasn't all seen
let frames = 0, bad = 0;
for (const id of new Set([...Object.keys(names), ...Object.keys(zones)])) {
  const t = zones[id] ?? { still: 0, moving: 0, fight: 0, bad: 0 }, missing = (['still', 'moving', 'fight'] as const).filter((k) => !t[k]);
  frames += t.still + t.moving + t.fight; bad += t.bad;
  if (missing.length && names[id] && !opt.part) gaps.push(`${id} (${missing.join(', ')})`);
  console.log(`${id.padEnd(22)}${String(t.still).padStart(7)}${String(t.moving).padStart(8)}${String(t.fight).padStart(7)}${String(t.bad).padStart(6)}`);
}
console.log(`${frames} frames, ${bad} with bad pixels`);
for (const f of found) console.log(`BAD   ${f}`);
if (opt.part) console.log('one part only: not a full check');
for (const g of gaps) console.log(`NOT COVERED  ${g}`);
if (!opt.part && !gaps.length) console.log(only.length ? 'every zone named was covered' : 'every zone covered');
if (bad || gaps.length) process.exitCode = 1;
