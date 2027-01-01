// How much memory a level's load takes, on the built game: the page's process (workers included) and the graphics process, peak and after.
// A browser that runs out on Linux shows "Aw, Snap! Error code: 5".
//   node scripts/load-memory.ts [level ...] [--what] [--threads n] [--memory GB]      `a>b` loads b from a's title screen, as Continue does. `--what`: who holds it, at the peak and after
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), asked = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !/--(threads|memory)/.test(all[i - 1] ?? '')), what = process.argv.includes('--what'), threads = process.argv.includes('--threads') ? Number(process.argv[process.argv.indexOf('--threads') + 1]) : 0, memory = process.argv.includes('--memory') ? Number(process.argv[process.argv.indexOf('--memory') + 1]) : 0, outDir = join(tmpdir(), `cryo-memory-${process.pid}`);
setTimeout(() => { console.error('FAIL: gave up after 5 minutes'); process.exit(1); }, 300_000).unref();
await build({ root: ROOT, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const server = await preview({ root: ROOT, logLevel: 'silent', build: { outDir }, preview: { port: 5480 } }), at = server.resolvedUrls!.local[0]!;
for (const way of asked.length ? asked : ['wake-cycle', 'hydroponics', 'foundry-refit', 'wake-cycle>foundry-refit']) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--mute-audio', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), cdp = await browser.newBrowserCDPSession(), own = await page.context().newCDPSession(page);
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); page.on('crash', () => console.log('THE PAGE CRASHED'));
  const peak: Record<string, number> = {}, now: Record<string, number> = {}; let on = true, heap = 0, buffers = 0;
  const look = async () => {
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo') as { processInfo: { type: string; id: number }[] }, ids = processInfo.filter((p) => /renderer|GPU/.test(p.type));
    const rss = new Map(execFileSync('ps', ['-o', 'pid=,rss=', '-p', ids.map((p) => p.id).join()], { encoding: 'utf8' }).trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number) as [number, number]));
    for (const t of ['renderer', 'GPU']) { now[t] = Math.max(0, ...ids.filter((p) => p.type === t).map((p) => (rss.get(p.id) ?? 0) / 1024)); peak[t] = Math.max(peak[t] ?? 0, now[t]!); }
    const h = await own.send('Runtime.getHeapUsage') as { usedSize: number; backingStorageSize?: number }; heap = Math.max(heap, h.usedSize / 2 ** 20); buffers = Math.max(buffers, (h.backingStorageSize ?? 0) / 2 ** 20);
  };
  const watch = (async () => { while (on) { await look().catch(() => {}); await new Promise((r) => setTimeout(r, 120)); } })();
  const up = () => page.waitForFunction(() => document.getElementById('loading')!.classList.contains('off'), undefined, { timeout: 120_000 });
  if (threads) await page.addInitScript((n) => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => n }), threads);
  if (memory) await page.addInitScript((n) => Object.defineProperty(navigator, 'deviceMemory', { get: () => n }), memory);
  const [first, then] = way.split('>'), events: any[] = []; let dumped = 0;
  const dump = async () => { await cdp.send('Tracing.requestMemoryDump', { levelOfDetail: 'detailed' } as any).catch((e) => console.log(String(e))); };
  if (what) { cdp.on('Tracing.dataCollected', (e: any) => { for (const v of e.value) events.push(v); }); await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } }, transferMode: 'ReportEvents' } as any); }
  const dumping = what ? setInterval(() => { if ((now.renderer ?? 0) > 2500 && dumped < 8) { dumped++; void dump(); } }, 700) : null;
  if (then) await page.addInitScript((id) => localStorage.setItem('cryo-break.save', JSON.stringify({ v: 1, difficulty: 'veteran', level: id, loadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 60, lanceAmmo: 0 }, heatReadout: true })), then);
  const began = performance.now(); await page.goto(then ? at : `${at}?level=${first}`); await up();
  const took = ((performance.now() - began) / 1000).toFixed(1);
  if (then) { await page.waitForTimeout(1500); await page.evaluate(() => document.getElementById('contBtn')!.click()); await page.waitForTimeout(300); await up(); }
  await page.waitForTimeout(3000); on = false; await watch; await look(); if (dumping) { clearInterval(dumping); await dump(); const end = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await end; tell(events); }
  const f = (x = 0) => `${x.toFixed(0)} MB`;
  console.log(`${way.padEnd(26)} page peak ${f(peak.renderer)}, after ${f(now.renderer)} (its own heap at most ${f(heap)}, arrays ${f(buffers)}) · up in ${took} s · graphics peak ${f(peak.GPU)}, after ${f(now.GPU)}`);
  await browser.close();
}
server.httpServer.close(); rmSync(outDir, { recursive: true, force: true }); process.exit(0);

/** the biggest holders in the page's process, dump by dump */
function tell(events: any[]) {
  const by = new Map<string, Map<string, number>>();
  for (const e of events) if (e.ph === 'v' && e.args?.dumps?.allocators) {
    const list = e.args.dumps.allocators as Record<string, { attrs?: { size?: { value: string }; effective_size?: { value: string } } }>, k = `${e.pid} ${e.id ?? e.id2?.global}`, into = by.get(k) ?? new Map<string, number>(); by.set(k, into);
    for (const [name, d] of Object.entries(list)) { if (name.split('/').length > 3 || /^global/.test(name)) continue; const v = parseInt(d.attrs?.size?.value ?? '0', 16) / 2 ** 20; if (v > 40) into.set(name, v); }
  }
  for (const [k, m] of by) if (m.size) console.log(`  ${k}: ${[...m].sort((a, b) => b[1] - a[1]).slice(0, 26).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(' · ')}`);
}
