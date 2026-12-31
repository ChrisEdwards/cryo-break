// Check the running game without driving a browser by hand. One call boots its own dev server and headless Chrome,
// runs the commands, prints a short report and saves small images. Both Claude and Codex use it:
// .claude/skills/playtest/SKILL.md. Node 22.18+ runs this TypeScript directly.
//
//   npm run playtest -- <level> [info] [shots[=a,b]] [walk[=a,b]] [vault[=a,b]] [profile=a,b] [compare[=ph1,ph2]] [-e 'js'] [--run file.js]
//
// Spots and routes: src/levels/<level>/playtest.json (every zone checkpoint is a spot without any).
import { chromium, type Page } from 'playwright-core';
import { createServer } from 'vite';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

type Point = [number, number, number];
interface Spot { from: Point; at?: Point; yaw?: number }
interface Config { spots?: Record<string, Spot>; routes?: Record<string, Point[]>; vaults?: Record<string, { from: Point; over: Point }> }

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const USAGE = `usage: npm run playtest -- <level> [info] [shots[=a,b]] [walk[=a,b]] [vault[=a,b]] [-e 'js'] [--run file.js]
  info           zones, doors, spots and routes
  shots[=names]  one contact sheet of spots (one name: full size)
  walk[=names]   routes both ways, off-centre and strafing
  vault[=names]  run at a railing and jump it: is there headroom to leave the deck
  profile=names median draws and triangles, average frame time at each spot
  compare[=codes] each reference camera's frame beside its picture in reference-images/<level>/, one sheet of them all,
                 and brightness (10th/50th/90th percentile) and red over blue, picture then game
  -e, --run      js in the loaded level: c=__cryo, g=game, p=playtest, V=Vector3, await shot('name')
  --size 480x270   size of each shot      --out playtest-out   where images go
  --sheet          put every shot('name') of a script into one labelled picture
  --hud            keep the HUD in shots  --intro              keep the level's opening
  --fight          keep robots and locks on walks   --headed             show the window
  --purge          wake-cycle only, start the atrium fight with fully developed coolant mist
  --png            shots without compression, for pictures the game will ship
  --quality low    high (the default), medium or low graphics
  --timeout 300    give up after this many seconds`;

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    eval: { type: 'string', short: 'e' }, run: { type: 'string' }, size: { type: 'string' }, out: { type: 'string', default: 'playtest-out' },
    hud: { type: 'boolean' }, intro: { type: 'boolean' }, fight: { type: 'boolean' }, headed: { type: 'boolean' }, sheet: { type: 'boolean' },
    purge: { type: 'boolean' }, png: { type: 'boolean' }, quality: { type: 'string', default: 'high' }, timeout: { type: 'string', default: '300' }, help: { type: 'boolean', short: 'h' },
  },
});
const [level, ...words] = positionals;
if (!level || opt.help) { console.log(USAGE); process.exit(level || opt.help ? 0 : 1); }

const commands = new Map<string, string[]>();
for (const w of words) {
  const [name, list] = w.split('=');
  if (!['info', 'shots', 'walk', 'vault', 'profile', 'compare'].includes(name!)) { console.error(`unknown command "${w}"\n${USAGE}`); process.exit(1); }
  commands.set(name!, list?.split(',').filter(Boolean) ?? []);
}
// With both, -e runs first, in a scope of its own: it sets up what the script reads through globalThis, and its names can't
// clash with the script's.
const compare = commands.get('compare');
if (compare) opt.run ??= join(import.meta.dirname, 'playtests/reference.js');
const pieces = [compare?.length ? `globalThis.ONLY = ${JSON.stringify(compare)}; return` : '', opt.eval ?? '', opt.run ? readFileSync(opt.run, 'utf8') : ''].filter(Boolean);
if (opt.run && /^export /m.test(pieces.at(-1)!)) { console.error(`${opt.run} is a module: import it with -e (its first lines say how)`); process.exit(1); }
if (!commands.size && !pieces.length) commands.set('info', []);

const configFile = join(ROOT, 'src/levels', level, 'playtest.json');
const config: Config = existsSync(configFile) ? JSON.parse(readFileSync(configFile, 'utf8')) : {};
const out = resolve(ROOT, opt.out!);
const one = commands.get('shots')?.length === 1;
const size = Object.fromEntries((opt.size ?? (compare ? '1280x720' : one ? '960x540' : '480x270')).split('x').map((n, i) => [i ? 'height' : 'width', Number(n)])) as { width: number; height: number };
const { width, height } = size;

// a hung level must not hang the agent
setTimeout(() => { console.error(`FAIL: gave up after ${opt.timeout}s (a frozen game loop? try a smaller command)`); process.exit(1); }, Number(opt.timeout) * 1000).unref();

const t0 = Date.now();
// its own cache and no file watching: another dev server or an edit mid-run can't reload the page under us
const server = await createServer({ root: ROOT, logLevel: 'silent', cacheDir: join(ROOT, 'node_modules/.vite-playtest'), server: { port: 5300, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({
  channel: 'chrome', headless: !opt.headed,
  args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
});

let failed = false;
const errors = new Map<string, number>();
const fail = (line: string) => { failed = true; console.log(`FAIL ${line}`); };

/** save the view; returns the path relative to the repo */
async function save(page: Page, name: string, jpeg: Buffer) {
  mkdirSync(out, { recursive: true });
  const file = join(out, `${level}-${name.replace(/[^\w.-]+/g, '_')}.${opt.png ? 'png' : 'jpg'}`);
  writeFileSync(file, jpeg);
  return relative(ROOT, file);
}
const grab = (page: Page) => page.screenshot(opt.png ? { type: 'png' } : { type: 'jpeg', quality: 72 });

/** labelled tiles in one image: one read instead of many */
async function sheet(tiles: { name: string; jpeg: Buffer }[], { width, height, cols } = { ...size, cols: Math.min(3, Math.ceil(Math.sqrt(tiles.length))) }) {
  const page = await browser.newPage({ viewport: { width: cols * width, height } });
  await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${width}px);background:#000">${tiles.map((t) =>
    `<div style="position:relative;height:${height}px"><img style="width:${width}px;height:${height}px" src="data:image/jpeg;base64,${t.jpeg.toString('base64')}"><b style="position:absolute;left:0;top:0;padding:2px 6px;background:#000c;color:#0ff;font:14px monospace">${t.name.replace(/</g, '')}</b></div>`).join('')}</body>`);
  const image = await page.screenshot({ type: 'jpeg', quality: 72, fullPage: true });
  await page.close();
  return image;
}

/** The picture we are after, left, and the frame, right, at the same height. */
async function beside(name: string, jpeg: Buffer) {
  const picture = join(ROOT, 'reference-images', level!, `${name.toUpperCase()}.jpeg`);
  if (!existsSync(picture)) { console.log(`     ${name}: no ${relative(ROOT, picture)}, frame only`); return jpeg; }
  const page = await browser.newPage({ viewport: { width: width * 2 + 8, height } });
  const img = (data: Buffer) => `<img style="width:${width}px;height:${height}px;object-fit:contain" src="data:image/jpeg;base64,${data.toString('base64')}">`;
  await page.setContent(`<body style="margin:0;display:flex;gap:8px;background:#000">${img(readFileSync(picture))}${img(jpeg)}`);
  // brightness and hue of both, so nobody has to write a histogram script again
  const [want, have] = await page.evaluate(() => Promise.all([...document.images].map(async (image) => {
    await image.decode();
    const w = 320, h = 180, ctx = new OffscreenCanvas(w, h).getContext('2d')!;
    ctx.drawImage(image, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h), light: number[] = [];
    let red = 0, blue = 0;
    for (let i = 0; i < data.length; i += 4) { light.push(0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!); red += data[i]!; blue += data[i + 2]!; }
    light.sort((a, b) => a - b);
    return `${[0.1, 0.5, 0.9].map((q) => Math.round(light[Math.floor(q * light.length)]!)).join('/')} r/b ${(red / Math.max(blue, 1)).toFixed(2)}`;
  })));
  console.log(`     ${name}: picture ${want} · game ${have}`);
  const image = await page.screenshot({ type: 'jpeg', quality: 85 });
  await page.close();
  return image;
}

try {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => errors.set(e.message, (errors.get(e.message) ?? 0) + 1));
  // a failed load names its URL here; the console's own message doesn't
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.set(m.text(), (errors.get(m.text()) ?? 0) + 1); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) { const k = `${r.status()} ${new URL(r.url()).pathname}`; errors.set(k, (errors.get(k) ?? 0) + 1); } });
  // the same dice every run, so two runs can be compared
  await page.addInitScript(() => {
    let a = 0x9e3779b9;
    Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(`${server.resolvedUrls!.local[0]}?level=${encodeURIComponent(level)}&playtest&q=${opt.quality}`);
  await page.waitForFunction(() => (window as any).__cryo?.playtest || document.getElementById('loading')?.classList.contains('failed'), null, { timeout: 120_000 });
  const booted = await page.evaluate(() => (window as any).__cryo?.game.def.id as string | undefined);
  if (booted !== level) throw new Error(booted ? `no level "${level}" (the game opened ${booted})` : `the game failed to boot: ${await page.evaluate(() => document.getElementById('l-warn')?.textContent)}`);
  await page.evaluate(() => (window as any).__cryo.start());
  await page.waitForFunction(() => (window as any).__cryo.game.started, null, { timeout: 120_000 });
  const gpu = await page.evaluate(() => {
    const gl = (window as any).__cryo.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
  });
  if (!opt.intro) await page.evaluate(() => { const c = (window as any).__cryo; c.playtest.ready(() => {
    c.thaw();
    c.game.script.skipArrival?.();
  }); });
  console.log(`${level} ready in ${((Date.now() - t0) / 1000).toFixed(1)}s${/swiftshader/i.test(gpu) ? ' · WARNING: software rendering, shots are not representative' : ''}`);
  if (!opt.hud) await page.addStyleTag({ content: '#hud, #caption, #cine, #fps { display: none !important; }' });

  if (opt.purge) {
    if (level !== 'wake-cycle' || opt.intro) throw new Error('--purge needs wake-cycle without --intro');
    const state = await page.evaluate((deck) => {
      const { game: g, playtest: p } = (window as any).__cryo;
      g.emit('pod_broken');
      p.pose(deck.from, deck.at);
      g.cards.add('amber');
      g.emit('lockdown');
      const atrium = g.script.atrium;
      for (let i = 0; i < 60 && !atrium.revealing; i++) p.step(0.5); // the alarm waits for HALCYON to finish her warning
      atrium.respawn(); // skip the story beat, leave the real fight running
      p.step(13);
      const mist = atrium.coolant.mist;
      if (!g.flags.has('coolant_purge') || mist.amount < 0.99 || !mist.pass.enabled) throw new Error('Purge did not start');
      const target = mist.effect.target;
      return { age: mist.age, width: target.width, height: target.height };
    }, config.spots!['atrium-mist-deck']!);
    console.log(`purge active at ${state.age.toFixed(1)}s · mist ${state.width}×${state.height}`);
  }

  const strip: { name: string; jpeg: Buffer }[] = [], pairs: { name: string; jpeg: Buffer }[] = [];
  await page.exposeFunction('__shot', async (name: string) => {
    if (compare) {
      const jpeg = await beside(name, await grab(page)), file = await save(page, `${name}-compare`, jpeg);
      pairs.push({ name, jpeg });
      return file;
    }
    if (!opt.sheet) return save(page, name, await grab(page));
    strip.push({ name, jpeg: await grab(page) });
    return name;
  });

  if (commands.has('info')) {
    const i = await page.evaluate(() => (window as any).__cryo.playtest.info());
    console.log(`start ${JSON.stringify(i.at)}`);
    for (const z of i.zones) console.log(`zone ${z.id} "${z.name}" at ${JSON.stringify(z.checkpoint)} yaw ${z.yaw}`);
    for (const d of i.doors) console.log(`door ${d.id} at ${JSON.stringify(d.pos)}${d.card ? ` card ${d.card}` : ''}${d.lockedUntil ? ` locked until ${d.lockedUntil}` : ''}`);
    console.log(`spots: ${Object.keys(config.spots ?? {}).join(', ') || '(zones only)'}\nroutes: ${Object.keys(config.routes ?? {}).join(', ') || `(none: add them to ${relative(ROOT, configFile)})`}`);
  }

  if (commands.has('vault')) {
    const all = config.vaults ?? {}, names = commands.get('vault')!.length ? commands.get('vault')! : Object.keys(all);
    if (!names.length) fail(`vault: no vaults in ${relative(ROOT, configFile)}`);
    for (const name of names) {
      const v = all[name];
      if (!v) { fail(`vault ${name}: not a vault here (have: ${Object.keys(all).join(', ') || 'none'})`); continue; }
      const r = await page.evaluate(([from, over]) => (window as any).__cryo.playtest.vaultFrom(from, over), [v.from, v.over] as const);
      const line = `vault ${name}: feet rose ${r.rise}m, dropped ${r.drop}m`;
      if (r.ok) console.log(`ok   ${line}`);
      else {
        fail(`${line} · ${r.problem === 'ceiling' ? 'jump cut short: no headroom over the deck' : r.problem === 'blocked' ? 'full jump, still stopped by the guard' : r.problem === 'perched' ? 'over the rail, but standing on something at deck height' : r.problem} at ${JSON.stringify(r.at)}`);
        await page.evaluate(([at, to]) => (window as any).__cryo.playtest.snagView(at, to), [v.from, v.over] as const);
        console.log(`     view: ${await save(page, `vault-${name}`, await grab(page))}`);
      }
    }
  }

  if (commands.has('walk')) {
    const all = config.routes ?? {}, names = commands.get('walk')!.length ? commands.get('walk')! : Object.keys(all);
    if (!names.length) fail(`walk: no routes in ${relative(ROOT, configFile)}`);
    for (const name of names) {
      const points = all[name];
      if (!points || points.length < 2) { fail(`walk ${name}: not a route here (have: ${Object.keys(all).join(', ') || 'none'})`); continue; }
      const { results } = await page.evaluate(([pts, fight]) => (window as any).__cryo.playtest.route(pts, fight), [points, !!opt.fight] as const);
      const bad = results.filter((r: any) => !r.ok);
      const air = Math.max(...results.map((r: any) => r.airtime));
      const line = `walk ${name}: ${results[0].metres}m · ${results.map((r: any) => `${r.pass} ${r.ok ? `${r.seconds}s` : 'X'}`).join(', ')}${air > 0.6 ? ` · ${air}s airborne (a drop, or a lip that launches you?)` : ''}`;
      if (!bad.length) console.log(`ok   ${line}`);
      else {
        fail(line);
        for (const r of bad) console.log(`     ${r.pass}: ${r.problem} at ${JSON.stringify(r.at)} heading to point ${r.waypoint}${r.near ? `, at ${r.near}` : ''}`);
        // one picture of the first failure: usually enough to say whether it's the level or the route
        await page.evaluate(([at, to]) => (window as any).__cryo.playtest.snagView(at, to), [bad[0].at, bad[0].to] as const);
        console.log(`     view: ${await save(page, `snag-${name}`, await grab(page))}`);
      }
    }
  }

  if (commands.has('shots') || commands.has('profile')) {
    const zones = await page.evaluate(() => (window as any).__cryo.playtest.info().zones);
    const all: Record<string, Spot> = Object.fromEntries(zones.map((z: any) => [z.id, { from: z.checkpoint, yaw: z.yaw }]));
    Object.assign(all, config.spots);
    const shots = commands.get('shots');
    const names = shots?.length === 0 ? Object.keys(all) : shots ?? [];
    const tiles: { name: string; jpeg: Buffer }[] = [];
    for (const name of names) {
      const s = all[name];
      if (!s) { fail(`shots: no spot "${name}" (have: ${Object.keys(all).join(', ')})`); continue; }
      const { calls, triangles } = await page.evaluate((spot) => {
        const c = (window as any).__cryo;
        c.playtest.pose(spot.from, spot.at, spot.yaw);
        return c.render();
      }, s);
      console.log(`     ${name}: ${calls} draws · ${triangles.toLocaleString('en-US')} tris`);
      tiles.push({ name, jpeg: await grab(page) });
    }
    if (tiles.length) console.log(`shots: ${await save(page, tiles.length === 1 ? tiles[0]!.name : 'shots', tiles.length === 1 ? tiles[0]!.jpeg : await sheet(tiles))} (${tiles.map((t) => t.name).join(', ')})`);
    const profiles = commands.get('profile');
    if (profiles && !profiles.length) fail('profile: specify a spot by name');
    for (const name of profiles ?? []) {
      const spot = all[name];
      if (!spot) { fail(`profile: no spot "${name}" (have: ${Object.keys(all).join(', ')})`); continue; }
      const { calls, shadowCalls, triangles, shadowTriangles, ms, comparison, size } = await page.evaluate(({ s, purge }) => {
        const c = (window as any).__cryo, p = c.playtest;
        p.pose(s.from, s.at, s.yaw);
        // Drain queued GPU work at the batch boundaries only. This measures throughput, not display FPS.
        const gl = c.renderer.getContext() as WebGL2RenderingContext, pixel = new Uint8Array(4);
        const drain = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        drain();
        const start = performance.now();
        const frames = Array.from({ length: 24 }, () => { p.step(); p.render(); return c.render(); });
        drain();
        const ms = (performance.now() - start) / frames.length;
        const median = (key: string) => {
          const sorted = frames.map((f) => f[key] as number).sort((a, b) => a - b);
          const mid = sorted.length / 2;
          return Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
        };
        const size = `${gl.drawingBufferWidth}×${gl.drawingBufferHeight}`;
        let comparison = '';
        if (purge) {
          const mist = c.game.script.atrium.coolant.mist;
          if (!mist.pass.enabled || mist.amount < 0.99) throw new Error('Purge no longer active');
          // Hold the same simulation frame for both batches, including smoke sprites and lighting.
          const time = (enabled: boolean) => {
            mist.pass.enabled = enabled;
            p.render(); drain();
            const t = performance.now();
            for (let i = 0; i < 8; i++) p.render();
            drain();
            return (performance.now() - t) / 8;
          };
          const off = time(false), on = time(true);
          comparison = ` · held frame ${off.toFixed(1)} ms without mist, ${on.toFixed(1)} ms with mist`;
        }
        return { ms, comparison, size, calls: median('calls'), shadowCalls: median('shadowCalls'), triangles: median('triangles'), shadowTriangles: median('shadowTriangles') };
      }, { s: spot, purge: !!opt.purge });
      console.log(`profile ${name}: ${ms.toFixed(1)} ms/frame at ${size} · ${calls} draws (${shadowCalls} shadow) · ${triangles.toLocaleString('en-US')} tris (${shadowTriangles.toLocaleString('en-US')} shadow)${comparison}`);
    }
  }

  if (pieces.length) {
    const result = await page.evaluate(async (sources) => {
      const c = (window as any).__cryo, p = c.playtest, Async = Object.getPrototypeOf(async () => {}).constructor;
      const args = ['c', 'g', 'p', 'V', 'shot'];
      const shot = async (name: string) => { p.render(); return (window as any).__shot(name); };
      let value;
      for (const src of sources) {
        let fn;
        // a bare expression is returned as is; anything longer says `return` itself
        try { fn = new Async(...args, `return (${src}\n)`); } catch { fn = new Async(...args, `{${src}\n}`); } // a block, so its names may match the arguments
        value = await fn(c, c.game, p, c.game.player.pos.constructor, shot);
      }
      try { return JSON.stringify(value, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)); }
      catch { return '(result is not serializable: return plain values)'; }
    }, pieces);
    if (result !== undefined && result.length > 1500) {
      mkdirSync(opt.out, { recursive: true });
      writeFileSync(join(opt.out, 'result.json'), result);
      console.log(`${result.slice(0, 600)}… (${result.length} chars, all of it in ${join(opt.out, 'result.json')})`);
    } else if (result?.startsWith('{"caseLines":')) {
      for (const line of JSON.parse(result).caseLines) console.log(line);
    } else if (result !== undefined) console.log(result);
    // a replay that hands back what it had when it failed
    const { error } = (result?.startsWith('{"error"') ? JSON.parse(result) : {}) as { error?: string };
    if (error) fail(error.slice(0, 600));
    if (pairs.length) console.log(`compare: ${await save(page, `${pairs[0]!.name}-compare`, pairs[0]!.jpeg)}${pairs.length > 1 ? ` and ${pairs.length - 1} more like it\nsheet: ${await save(page, 'compare-sheet', await sheet(pairs, { width: 1288, height: 360, cols: 1 }))} (picture left, game right: ${pairs.map((t) => t.name).join(', ')})` : ''}`);
    if (strip.length) console.log(`sheet: ${await save(page, 'sheet', await sheet(strip))}`);
  }
} catch (e) {
  // the first line says what went wrong; the stack is all harness
  fail((e as Error).message.split('\n')[0]!.slice(0, 300));
} finally {
  if (errors.size) {
    failed = true;
    console.log(`page errors:`);
    for (const [message, n] of [...errors].slice(0, 6)) console.log(`  ${n}× ${message.split('\n')[0]!.slice(0, 220)}`);
    if (errors.size > 6) console.log(`  …and ${errors.size - 6} more`);
  }
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
