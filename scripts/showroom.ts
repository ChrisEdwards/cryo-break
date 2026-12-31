// Pictures of one model in the showroom (showroom.html): several views in one labelled sheet, or a bare `-e` in the page.
//   npm run -s showroom -- <robot> [view ...] [--pose rear] [--rig 0] [--frost] [--at 0.3] [--size 640x480] [-e 'js']
// A view is azimuth,elevation,distance: 0 looks at its face, 90 at its right side... e.g. 30,12,4 90,5,5 180,20,5
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { values: opt, positionals: [robot, ...views] } = parseArgs({ allowPositionals: true, options: {
  pose: { type: 'string' }, rig: { type: 'string', default: '0' }, frost: { type: 'boolean' }, atlas: { type: 'boolean' }, at: { type: 'string', default: '0.3' },
  settle: { type: 'string', default: '1.6' }, size: { type: 'string', default: '640x480' }, eval: { type: 'string', short: 'e' }, name: { type: 'string', default: 'show' }, cols: { type: 'string' },
} });
if (!robot) { console.log('usage: npm run -s showroom -- <robot> [az,el,dist ...] [--pose p[,q]] [--rig n] [--frost] [--at height] [--cols n] [--settle s] [-e js]'); process.exit(1); }
const [width, height] = opt.size!.split('x').map(Number) as [number, number];
const server = await createServer({ root: ROOT, logLevel: 'silent', cacheDir: join(ROOT, 'node_modules/.vite-playtest'), server: { port: 5400, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
try {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load')) console.log('ERROR', m.text()); });
  await page.goto(`${server.resolvedUrls!.local[0]}showroom.html?robot=${robot}`);
  await page.waitForFunction(() => (window as any).__show, null, { timeout: 60_000 });
  await page.evaluate(([rig, frost, atlas]) => { const s = (window as any).__show; s.rig(+rig!); s.frost(!!frost); if (atlas) s.atlas(true); }, [opt.rig, opt.frost, opt.atlas] as const);
  if (opt.eval) console.log(JSON.stringify(await page.evaluate(opt.eval)));
  const tiles: { name: string; jpeg: Buffer }[] = [];
  for (const pose of opt.pose?.split(',') ?? ['']) {
    if (pose) await page.evaluate((p) => (window as any).__show.eel(p), pose);
    await page.waitForTimeout(Number(opt.settle) * 1000);
    for (const view of views.length ? views : ['30,12,3', '90,8,4', '180,20,4']) {
      const [az, el, dist] = view.split(',').map(Number);
      await page.evaluate(([a, e, d, y]) => (window as any).__show.view(a, e, d, y), [az, el, dist, Number(opt.at)]);
      await page.waitForTimeout(150);
      tiles.push({ name: `${pose} ${view}`, jpeg: await page.screenshot({ type: 'jpeg', quality: 82 }) });
    }
  }
  const cols = Number(opt.cols ?? Math.min(3, Math.ceil(Math.sqrt(tiles.length)))), sheet = await browser.newPage({ viewport: { width: cols * width, height } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${width}px);background:#000">${tiles.map((t) => `<div style="position:relative"><img style="display:block" src="data:image/jpeg;base64,${t.jpeg.toString('base64')}"><b style="position:absolute;left:0;top:0;padding:2px 6px;background:#000c;color:#0ff;font:14px monospace">${t.name}</b></div>`).join('')}</body>`);
  mkdirSync(join(ROOT, 'playtest-out'), { recursive: true });
  const file = join(ROOT, 'playtest-out', `${robot}-${opt.name}.jpg`);
  writeFileSync(file, await sheet.screenshot({ type: 'jpeg', quality: 85, fullPage: true }));
  console.log(file);
} finally { await browser.close(); await server.close(); }
