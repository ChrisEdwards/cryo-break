// Is this commit good? One call that waits, runs everything, prints a line for each check, and exits 1 if any fails.
// Skill: .claude/skills/playtest/SKILL.md. Node 22.18+ runs this TypeScript directly.
//
//   npm run check                              typecheck, tests, build
//   npm run check -- foundry-refit             the same, then every walk and the level's full runs (RUNS below)
//   npm run check -- foundry-refit --walk=rl,low --cull=low,loft --run 'scripts/playtests/doors.js::globalThis.DOORS=["dCD"]'
//     --only types,tests,build,walk,runs,cull  these alone      --fresh  don't reuse a kept pass
//
// A pass is kept in the shared .git folder under its commit, so every worktree sees it. It is kept and reused only when
// nothing is uncommitted (Chris's own TODO.md aside: nothing here reads it). Failures are never kept.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const ROOT = join(import.meta.dirname, '..');
/** The runs that play a whole level: name, script, setup, and what its answer must contain to have reached the end. */
const PLAYED = ['--intro', '--hud', '--fight']; // as a player gets it
const RUNS: Record<string, { name: string; file?: string; js: string; args?: string[]; reached: RegExp }[]> = {
  'foundry-refit': [
    { name: 'full run, high lane', file: 'scripts/playtests/foundry-run.js', js: 'globalThis.trial=1;globalThis.high=true;globalThis.full=true', reached: /\["report"/ },
    { name: 'full run, low lane', file: 'scripts/playtests/foundry-run.js', js: 'globalThis.trial=3;globalThis.high=false;globalThis.full=true', reached: /\["report"/ },
  ],
  habitation: [
    { name: 'full run', file: 'scripts/playtests/habitation-run.js', js: 'globalThis.trial=1; return 0', args: PLAYED, reached: /finished in/ },
    { name: 'full run, slow and wide of the mark', file: 'scripts/playtests/habitation-run.js', js: 'globalThis.trial=3;globalThis.clumsy=true; return 0', args: PLAYED, reached: /finished in/ },
    { name: 'shutters, arch and tram pushed at', file: 'scripts/playtests/habitation-review.js', js: 'return 0', args: PLAYED, reached: /^finished$|"finished"/m },
    { name: 'the truce pushed at', file: 'scripts/playtests/habitation-truce.js', js: 'return 0', args: PLAYED, reached: /restart beyond the yellow line/ },
    { name: 'the quiet stretch done wrong', file: 'scripts/playtests/habitation-quiet.js', js: 'return 0', args: PLAYED, reached: /\b0 of \d+ failed/ },
  ],
};
const STEPS = ['types', 'tests', 'build', 'walk', 'runs', 'cull'];

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { walk: { type: 'string' }, cull: { type: 'string' }, run: { type: 'string', multiple: true }, only: { type: 'string' }, fresh: { type: 'boolean' } },
});
const stop = (why: string): never => { console.error(why); process.exit(1); };
const level = positionals[0];
if (positionals.length > 1) stop(`one level at a time, not "${positionals.join(' ')}"`);
if (!level && (opt.walk || opt.cull || opt.run)) stop('--walk, --cull and --run need a level');
const only = opt.only?.split(',') ?? STEPS;
for (const s of only) if (!STEPS.includes(s)) stop(`no step "${s}" (have: ${STEPS.join(', ')})`);
if (opt.only && only.includes('cull') && !opt.cull) stop('cull needs routes: --cull=tunnel,low (without them nothing is checked)');

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
/** The commit, or nothing when the files on disk aren't exactly that commit. */
const clean = () => (git('status', '--porcelain', '-uall').split('\n').filter((l) => l && !/^\s*\S+ TODO\.md$/.test(l)).length ? undefined : git('rev-parse', 'HEAD'));
const commit = clean();
const ledgerDir = join(resolve(ROOT, git('rev-parse', '--git-common-dir')), 'cryo-checks');
const ledgerFile = commit && join(ledgerDir, `${commit}.json`);
const read = (): Record<string, { note: string; at: string }> => (ledgerFile && existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : {});
const kept = opt.fresh ? {} : read();

const logs = join(ROOT, 'playtest-out/check');
interface Check { name: string; cmd: string[]; judge: (out: string, dir: string) => { ok: boolean; note: string } }
const last = (out: string, re: RegExp) => out.match(new RegExp(re.source, 'gm'))?.at(-1)?.trim();
const playtest = (name: string, args: string[], judge: Check['judge']): Check => ({ name: `${level}: ${name}`, cmd: ['node', 'scripts/playtest.ts', level!, '--timeout', '1800', ...args], judge });
const answer = (out: string, dir: string) => out + (existsSync(join(dir, 'result.json')) ? readFileSync(join(dir, 'result.json'), 'utf8') : '');

const first: Check[] = [], browsers: Check[] = [];
if (only.includes('types')) first.push({ name: 'typecheck', cmd: ['npx', 'tsc', '--noEmit'], judge: (o) => ({ ok: true, note: last(o, /error TS.*/) ?? '' }) });
if (only.includes('tests')) first.push({ name: 'tests', cmd: ['npx', 'vitest', 'run'], judge: (o) => ({ ok: /Tests\s+.*\d+ passed/.test(o.replace(/\x1b\[[\d;]*m/g, '')), note: last(o.replace(/\x1b\[[\d;]*m/g, ''), /Tests\s+.*/) ?? 'no tests ran' }) });
const build: Check[] = only.includes('build') ? [{ name: 'build', cmd: ['npx', 'vite', 'build'], judge: (o) => ({ ok: /built in/.test(o), note: last(o, /.*built in.*/) ?? 'did not finish' }) }] : [];

if (level) {
  const file = join(ROOT, 'src/levels', level, 'playtest.json');
  const routes: Record<string, unknown> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).routes ?? {} : stop(`no ${file}`);
  const pick = (list: string) => list.split(',').map((n) => (routes[n] ? n : stop(`no route "${n}" (have: ${Object.keys(routes).join(', ')})`)));
  // (reads the build's answer from dist/, so it goes with the build)
  if (only.includes('build')) browsers.push(playtest('bake taken by Chrome', ['--run', 'scripts/playtests/bake.js'], (o, dir) => ({ ok: /bake taken/.test(answer(o, dir)), note: last(o, /\d+ pieces, \d+ moves/) ?? '' })));
  if (only.includes('walk')) {
    const names = opt.walk ? pick(opt.walk) : Object.keys(routes);
    browsers.push(playtest(opt.walk ? `walk ${names.join(',')}` : 'every walk', [`walk=${names.join(',')}`], (o) => {
      const good = (o.match(/^ok   walk /gm) ?? []).length;
      return { ok: good === names.length, note: `${good} of ${names.length} routes` };
    }));
  }
  if (only.includes('runs')) {
    for (const r of RUNS[level] ?? []) browsers.push(playtest(r.name, [...(r.args ?? []), '-e', r.js, '--run', r.file!], (o, dir) => {
      const ok = r.reached.test(answer(o, dir));
      return { ok, note: ok ? 'reached the end' : 'never reached the end' };
    }));
    if (!RUNS[level]) console.log(`note: no full run is listed for ${level} (RUNS in scripts/check.ts)`);
    for (const given of opt.run ?? []) {
      const [script, js] = given.split('::');
      if (!existsSync(join(ROOT, script!))) stop(`no script ${script}`);
      browsers.push(playtest(given, [...(js ? ['-e', js] : []), '--run', script!], () => ({ ok: true, note: '' })));
    }
  }
  if (only.includes('cull') && opt.cull) {
    const names = pick(opt.cull), paths = JSON.stringify(Object.fromEntries(names.map((n) => [n, routes[n]])));
    browsers.push(playtest(`culling along ${names.join(',')}`, ['-e', `globalThis.PATHS=${paths}`, '--run', 'scripts/playtests/culling.js'], (o, dir) => {
      const found = /"views":(\d+),"differ":(\d+)/.exec(answer(o, dir));
      return { ok: !!found && +found[1]! > 0 && found[2] === '0', note: found ? `${found[2]} of ${found[1]} views differ` : 'no answer' };
    }));
  }
}

let failed = 0;
async function run(check: Check) {
  const was = kept[check.name];
  if (commit && was) { console.log(`ok   ${check.name} ${was.note ? `· ${was.note} ` : ''}· kept from ${was.at}`); return; }
  const slug = check.name.replace(/[^\w.-]+/g, '_').slice(0, 80), dir = join(logs, slug), log = join(logs, `${slug}.log`), t0 = Date.now();
  rmSync(dir, { recursive: true, force: true });
  const args = check.cmd.includes('scripts/playtest.ts') ? [...check.cmd, '--out', dir] : check.cmd;
  let out = '';
  const code = await new Promise<number>((done) => {
    const child = spawn(args[0]!, args.slice(1), { cwd: ROOT, env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } });
    for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { out += d; });
    child.on('error', (e) => { out += e.message; done(1); });
    child.on('close', (c) => done(c ?? 1));
  });
  writeFileSync(log, out);
  const { ok, note } = check.judge(out, dir), good = code === 0 && ok, took = `${Math.round((Date.now() - t0) / 1000)} s`;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${check.name}${note ? ` · ${note}` : ''} · ${took}`);
  if (!good) {
    failed++;
    const lines = out.split('\n').filter((l) => /FAIL|rror[: ]|blocked|expected|^ {2}\d+× /.test(l)).slice(0, 6);
    for (const l of lines.length ? lines : out.trim().split('\n').slice(-4)) console.log(`     ${l.trim().slice(0, 240)}`);
    console.log(`     log: playtest-out/check/${slug}.log`);
  } else if (commit && ledgerFile && clean() === commit) { // still the same files as when it began
    mkdirSync(ledgerDir, { recursive: true });
    writeFileSync(ledgerFile, JSON.stringify({ ...read(), [check.name]: { note, at: new Date().toLocaleString('sv').slice(0, 16) } }, null, 1));
  }
}

mkdirSync(logs, { recursive: true });
console.log(commit ? `checking ${commit.slice(0, 7)}` : 'checking uncommitted files: nothing is reused or kept');
await Promise.all([...first, ...build].map(run));
// two browsers at most, and none beside the tests: three made thirty tests time out
const queue = [...browsers];
await Promise.all([0, 1].map(async () => { for (let c; (c = queue.shift());) await run(c); }));
if (commit && clean() !== commit) console.log('note: files changed during the run, so later passes were not kept');
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
