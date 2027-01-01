// Where a level's loading time goes, on the built game as players get it:
//   npm run load-time -- [level] [--runs 5] [--profile] [--timeline] [--against <commit>] [--continue [seconds]] [--windows]
// `--timeline`: each run on one clock, page and workers side by side.
// `--against main`: this tree and that commit by turns, in pairs: the only fair comparison on a machine others are using.
// `--continue`: a saved run at that level; from the click on Continue, that many seconds after the title is up (0), to
// the level's first frame. It also says how long the click took to be answered on screen.
// `--windows`: shaders take as long, and hold the page in the same places, as in Chrome on Windows on a first visit (windows-shim.js).
// `--linux`: shaders are linked one after another on the thread that draws the browser. It says how long the browser would have stood
//   still (`--unpaced`: if the game asked for them as it does elsewhere). The seconds are a guess: 0.15 of Windows'.
// Each run is a fresh page with a warm HTTP cache, timed until the title has been drawn and the page answers. Compare runs on a machine doing nothing else.
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), args = process.argv.slice(2), profile = args.includes('--profile'), timeline = args.includes('--timeline');
const runs = Number(args[args.indexOf('--runs') + 1]) || 5, level = args.find((a, i) => !a.startsWith('--') && !/^\d/.test(a) && args[i - 1] !== '--against') ?? 'hydroponics';
const against = args.includes('--against') ? args[args.indexOf('--against') + 1]! : null;
const resume = args.includes('--continue'), think = Number(args[args.indexOf('--continue') + 1]) || 0;
/** The title, or the level, is up. (Before 2026-12-24 the loading line vanished; now the loading screen fades.) */
const up = () => { const e = document.getElementById('loading')!; return e.classList.contains('off') || getComputedStyle(e).display === 'none'; };
/** ms since the page was asked for, once the title has been drawn and the page answers. */
const answers = () => new Promise<number>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now()))));
const linux = args.includes('--linux'), windows = linux || args.includes('--windows'), shim = windows ? (linux ? 'window.__shimLine = true;' : '') + readFileSync(join(ROOT, 'scripts/windows-shim.js'), 'utf8') : '';
const outDir = join(tmpdir(), `cryo-load-${process.pid}`);
if (against) await compare(against);
await build({ root: ROOT, logLevel: 'error', build: { outDir, emptyOutDir: true, minify: profile ? false : undefined } });
const server = await preview({ root: ROOT, logLevel: 'silent', build: { outDir }, preview: { port: 5400 } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...(linux && !args.includes('--unpaced') ? { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36' } : {}) }), times: number[] = [];
if (windows) await context.addInitScript({ content: shim });
if (resume) await context.addInitScript((id) => localStorage.setItem('cryo-break.save', JSON.stringify({ v: 1, difficulty: 'veteran', level: id, loadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 60, lanceAmmo: 0 }, results: {} })), level);
for (let i = 0; i <= runs; i++) {
  const page = await context.newPage(), cdp = await context.newCDPSession(page), last = profile && i === runs;
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  if (timeline && i) await browser.startTracing(page, { categories: ['blink.user_timing', '__metadata', 'devtools.timeline', 'disabled-by-default-v8.gc'] });
  if (last) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await page.goto(`${server.resolvedUrls!.local[0]}${resume ? '' : `?level=${level}`}`);
  await page.waitForFunction(up, undefined, { timeout: 300000 });
  if (!i) {
    const scripts = await page.evaluate(() => Object.fromEntries((performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(e => e.name.endsWith('.js')).map(e => [e.name.split('/').pop()!, e.decodedBodySize])));
    console.log(resume ? 'Title' : level, Object.values(scripts).reduce((a, b) => a + b, 0), 'unique JS bytes (unpacked)', scripts);
  }
  let from = 0, answered = 0;
  if (resume) {
    await page.waitForTimeout(think * 1000);
    [from, answered] = await page.evaluate(() => new Promise<[number, number]>((done) => {
      const t = performance.now(); performance.clearMeasures(); document.getElementById('contBtn')!.click();
      requestAnimationFrame(() => requestAnimationFrame(() => done([t, document.getElementById('loading')!.classList.contains('off') ? NaN : performance.now() - t])));
    }));
    await page.waitForFunction(() => document.getElementById('loading')!.classList.contains('off'), undefined, { timeout: 300000 });
  }
  const now = await page.evaluate(answers), ms = await page.evaluate((total) => ({ total, marks: performance.getEntriesByType('measure').filter((m) => m.name.startsWith('load:')).map((m) => `${m.name.slice(5)} ${Math.round(m.duration)}`) }), now);
  ms.total -= from; if (resume) ms.marks.push(`answered in ${Math.round(answered)} ms`);
  if (windows) ms.marks.push(`\n       ${JSON.stringify(await page.evaluate(() => (window as unknown as { __shim: { sum(): unknown } }).__shim.sum()))}`);
  if (i) times.push(ms.total); // the first fills the caches
  console.log(`${i ? `run ${i}` : 'cold '}  ${(ms.total / 1000).toFixed(2)}s  ${ms.marks.join(' · ')}`);
  if (timeline && i) lanes(JSON.parse((await browser.stopTracing()).toString()) as { traceEvents: Slice[] });
  if (last) report((await cdp.send('Profiler.stop')).profile);
  await page.close();
}
times.sort((a, b) => a - b);
console.log(`${level}: median ${(times[times.length >> 1]! / 1000).toFixed(2)}s, best ${(times[0]! / 1000).toFixed(2)}s of ${times.length}`);
await browser.close(); server.httpServer.close(); process.exit(0);

async function compare(commit: string): Promise<never> {
  const there = `${outDir}-src`, git = (...a: string[]) => execFileSync('git', a, { cwd: ROOT, stdio: 'pipe' });
  git('worktree', 'add', '--detach', there, commit); symlinkSync(join(ROOT, 'node_modules'), join(there, 'node_modules'));
  const urls: string[] = [], names = ['here', commit], took: number[][] = [[], []];
  try {
    // (its own build, by its own config: the bake is made by the code it is for)
    for (const [i, root] of [ROOT, there].entries()) {
      execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--outDir', `${outDir}-${i}`, '--emptyOutDir', '--logLevel', 'error'], { cwd: root, stdio: 'inherit' });
      urls.push((await preview({ root, logLevel: 'silent', build: { outDir: `${outDir}-${i}` }, preview: { port: 5400 + i } })).resolvedUrls!.local[0]!);
    }
    const chrome = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] }), context = await chrome.newContext({ viewport: { width: 1280, height: 720 } });
    for (let n = 0; n <= runs; n++) for (const i of n % 2 ? [0, 1] : [1, 0]) {
      const page = await context.newPage(); await page.goto(`${urls[i]}?level=${level}`);
      await page.waitForFunction(up, undefined, { timeout: 300000 });
      const ms = await page.evaluate(answers); if (n) took[i]!.push(ms / 1000); await page.close();
    }
    await chrome.close();
  } finally { rmSync(join(there, 'node_modules')); git('worktree', 'remove', '--force', there); for (const i of [0, 1]) rmSync(`${outDir}-${i}`, { recursive: true, force: true }); }
  took.forEach((t, i) => { const s = [...t].sort((a, b) => a - b); console.log(`${names[i]!.padEnd(10)} best ${s[0]!.toFixed(2)}s, median ${s[s.length >> 1]!.toFixed(2)}s`); });
  const gained = took[0]!.map((t, n) => t - took[1]![n]!); console.log(`${level}, pair by pair: ${gained.map((d) => d.toFixed(2)).join(' ')} (faster in ${gained.filter((d) => d < 0).length} of ${gained.length})`);
  process.exit(0);
}

interface Slice { name: string; ph: string; ts: number; dur?: number; pid: number; tid: number; id?: string; id2?: { local?: string }; cat: string; args?: { name?: string } }
function lanes({ traceEvents }: { traceEvents: Slice[] }) {
  const open = new Map<string, Slice>(), marks: { t: number; d: number; tid: string; name: string }[] = [], names = new Map<string, string>();
  for (const e of traceEvents) if (e.name === 'thread_name') names.set(`${e.pid}/${e.tid}`, e.args!.name!);
  for (const e of traceEvents.sort((a, b) => a.ts - b.ts)) {
    if (!e.cat.includes('user_timing') || !/^(load|crew|paint):/.test(e.name)) continue;
    const k = `${e.pid} ${e.tid} ${e.name} ${e.id ?? e.id2?.local}`;
    if (e.ph === 'b') open.set(k, e); else if (e.ph === 'e') { const b = open.get(k); if (b) marks.push({ t: b.ts, d: (e.ts - b.ts) / 1000, tid: `${e.pid}/${e.tid}`, name: e.name }); }
  }
  const zero = marks.find((m) => m.name === 'load:code')?.t ?? Math.min(...marks.map((m) => m.t));
  for (const tid of new Set(marks.map((m) => m.tid))) {
    const own = marks.filter((m) => m.tid === tid).sort((a, b) => a.t - b.t || b.d - a.d);
    console.log(`\n${names.get(tid)} ${tid}`);
    for (const m of own) console.log(`  ${((m.t - zero) / 1000).toFixed(0).padStart(5)} +${m.d.toFixed(0).padStart(4)}  ${m.name}`);
  }
}

interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }
function report(p: { nodes: Node[]; samples?: number[]; timeDeltas?: number[] }) {
  const byId = new Map(p.nodes.map((n) => [n.id, n])), self = new Map<number, number>();
  p.samples!.forEach((s, i) => self.set(s, (self.get(s) ?? 0) + p.timeDeltas![i]! / 1000));
  const own = new Map<string, number>(), all = new Map<string, number>(), name = (n: Node) => `${n.callFrame.functionName || '(anonymous)'}:${n.callFrame.lineNumber}`;
  const walk = (id: number, above: Set<string>): number => {
    const n = byId.get(id)!, k = name(n), fresh = !above.has(k); if (fresh) above.add(k);
    let t = self.get(id) ?? 0; own.set(k, (own.get(k) ?? 0) + t);
    for (const c of n.children ?? []) t += walk(c, above);
    if (fresh) { above.delete(k); all.set(k, (all.get(k) ?? 0) + t); }
    return t;
  };
  walk(p.nodes[0]!.id, new Set());
  for (const [title, m, n] of [['WITH WHAT THEY CALL', all, 55], ['OWN TIME', own, 30]] as const) {
    console.log(`\n${title} (ms)`); console.log([...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, t]) => `${Math.round(t)} ${k}`).join(' | '));
  }
}
