// Level 1 from the title to Level 2's first minute, played by scripts/playtests/level-1-run.js, and what happened, in order.
//   node scripts/level-1-run.ts [--root <another checkout>] [--out dir] [--mortal] [--skip] [--to <stage>] [--gpu]
// `--gpu` also writes down what makes the machine work in bursts: shaders made in play, pictures over 20 MB sent, steps over 25 ms.
// Exits 1 only if it stopped short or the page threw. `--to pulse` stops at a stage (13 s), for trying a change to the script many times.
// To compare with an older version: `git worktree add --detach playtest-out/base <commit>`, link node_modules, run this
// with `--root playtest-out/base`, and `diff` the two events.txt (times left out). Remove the worktree before `npm test`.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2), after = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const HERE = resolve(import.meta.dirname, '..'), ROOT = resolve(after('--root') ?? HERE), out = resolve(after('--out') ?? join(HERE, 'playtest-out/level-1-run'));
mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('FAIL: gave up after 25 minutes'); process.exit(1); }, 1_500_000).unref();
const server = await createServer({ root: ROOT, logLevel: 'silent', cacheDir: join(ROOT, 'node_modules/.vite-level1'), server: { port: 5450, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), errors = new Set<string>();
page.on('pageerror', (e) => errors.add(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load')) errors.add(m.text().slice(0, 300)); });
await page.addInitScript(() => { let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
let n = 0;
await page.exposeFunction('__shot', async (name: string) => { writeFileSync(join(out, `${String(n++).padStart(2, '0')}-${name.replace(/\W+/g, '-')}.jpg`), await page.screenshot({ type: 'jpeg', quality: 80 })); });
await page.goto(`${server.resolvedUrls!.local[0]}?playtest`);
await page.waitForFunction(() => (window as any).__cryo?.playtest, null, { timeout: 120_000 });
await page.evaluate(() => document.getElementById('startBtn')!.click());
await page.waitForFunction(() => { const g = (window as any).__cryo.game; return g.def.id === 'wake-cycle' && g.started; }, null, { timeout: 120_000 });
await page.addScriptTag({ content: readFileSync(join(HERE, 'scripts/playtests/level-1-run.js'), 'utf8') });
const got = await page.evaluate((o) => (window as any).playLevel1({ c: (window as any).__cryo, shot: (window as any).__shot }, o), { mortal: args.includes('--mortal'), skip: args.includes('--skip'), gpu: args.includes('--gpu'), to: after('--to') ?? null }) as { log: [number, string, string][]; snags: string[]; stopped: string | null; peak: Record<string, number> };
let arrival = 'not reached';
if (got.log.some(([, kind]) => kind === 'finish')) {
  arrival = await page.evaluate(() => document.getElementById('nextBtn')!.textContent!);
  await page.evaluate(() => document.getElementById('nextBtn')!.click());
  await page.waitForFunction(() => { const g = (window as any).__cryo.game; return g.def.id === 'hydroponics' && g.started; }, null, { timeout: 120_000 });
  arrival += await page.evaluate(async () => { const c = (window as any).__cryo, g = c.game; for (let i = 0; i < 12; i++) { c.playtest.step(1); } c.playtest.render(); await (window as any).__shot('level 2'); return ` -> ${g.def.id}, ${g.weapons.owned.size} weapons, "${g.objectiveText?.() ?? ''}"`; });
}
writeFileSync(join(out, 'events.txt'), got.log.filter(([, kind]) => kind !== 'drop').map(([, kind, what]) => `${kind}\t${what}`).join('\n') + '\n');
writeFileSync(join(out, 'timed.txt'), got.log.map((l) => l.join('\t')).join('\n') + '\n');
console.log(`${got.log.length} events, ${got.log.at(-1)?.[0]}s; ${arrival}\npeak draws ${JSON.stringify(got.peak)}\nsnags it got past (usually its own clumsiness in a fight; a new one on an open route is worth a look):\n${got.snags.join('\n') || 'none'}\nstopped short: ${got.stopped ?? 'no'}\npage errors: ${[...errors].join(' | ') || 'none'}`);
await browser.close(); await server.close();
process.exit(got.stopped || errors.size ? 1 : 0);
