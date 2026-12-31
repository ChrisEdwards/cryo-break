// Does the game pause as you play into a new room? The built game with its own frame loop (a playtest steps the game, so it can't see this):
//   node scripts/pauses.ts [level] [--walk a,b] [--flags x,y] [--think 5] [--same] [--runs 2] [--size 1920x1080] [--dist <built>]
// It presses Start, then carries the player along routes of playtest.json at a run (a guided shot is played out), and prints every
// frame over 50 ms: where, what the page was doing, and what it handed the graphics card. Default: the control room, the Titan's crossing, the gallery.
// It fails if a shader was made, or over 20 ms went on sending pictures, in one of those frames. The others may only be a busy Mac: run it again.
// `--think`: seconds at the title before Start. Every shader gets a new line in each run, so that the driver knows none (a first visit). `--same` leaves them alone.
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), args = process.argv.slice(2);
const opt = (name: string, or: string) => args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or;
const level = args[0] && !args[0].startsWith('--') ? args[0] : 'foundry-refit', foundry = level === 'foundry-refit';
const { routes } = JSON.parse(readFileSync(join(ROOT, 'src/levels', level, 'playtest.json'), 'utf8')) as { routes: Record<string, number[][]> };
const walk = opt('walk', foundry ? 'channel-control,control-direct,control-stock,trench' : Object.keys(routes).join(',')).split(',');
const flags = opt('flags', foundry ? 'channel_clear' : '').split(',').filter(Boolean), [width, height] = opt('size', '1920x1080').split('x').map(Number) as [number, number];
const outDir = opt('dist', join(tmpdir(), `cryo-pauses-${process.pid}`)), own = !args.includes('--dist');
if (own) await build({ root: ROOT, logLevel: 'error', build: { outDir, emptyOutDir: true, minify: false } });
const server = await preview({ root: ROOT, logLevel: 'silent', build: { outDir }, preview: { port: 5500 } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
for (let run = 1; run <= Number(opt('runs', '2')); run++) {
  const context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage();
  page.on('console', (m) => { if (/GL_INVALID|error/i.test(m.text())) console.log('   page:', m.text().slice(0, 300)); });
  page.on('pageerror', (e) => { console.log('PAGE ERROR', e.message); process.exitCode = 1; });
  await page.addInitScript(spy, args.includes('--same') ? 0 : Date.now() % 1e6 + run);
  await page.goto(`${server.resolvedUrls!.local[0]}?level=${level}&dev`);
  await page.waitForFunction(() => document.getElementById('loading')!.classList.contains('off'), undefined, { timeout: 300000 });
  const title = await page.evaluate(() => performance.now());
  await page.waitForTimeout(Number(opt('think', '5')) * 1000);
  await page.evaluate(() => (window as any).__cryo.start());
  await page.waitForFunction(() => (window as any).__cryo.game.started && document.getElementById('loading')!.classList.contains('off'), undefined, { timeout: 300000 });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(drive, { legs: walk.map((name) => ({ name, points: routes[name]! })), flags });
  bad += r.bad;
  console.log(`run ${run}: title after ${(title / 1000).toFixed(1)} s · ${r.frames} frames, median ${r.median.toFixed(1)} ms · over 50 ms: ${r.long.length}, worst ${r.worst.toFixed(0)} · ${JSON.stringify(r.memory)}`);
  for (const l of r.long) console.log(`   ${l}`);
  await context.close();
}
await browser.close(); server.httpServer.close(); if (own) rmSync(outDir, { recursive: true, force: true });
process.exit(process.exitCode ?? (bad ? 1 : 0));

/** Times what reaches the graphics card, and gives every shader a line of its own. */
function spy(nonce: number) {
  const did: Record<string, [n: number, ms: number, size: number]> = {}; (window as any).__did = did;
  const P = WebGL2RenderingContext.prototype as any;
  const wrap = (name: string, size: (a: any[]) => number = () => 0) => { const real = P[name]; P[name] = function (...a: any[]) { const t = performance.now(), r = real.apply(this, a), d = (did[name] ??= [0, 0, 0]); d[0]++; d[1] += performance.now() - t; d[2] += size(a); return r; }; };
  const bytes = (a: any[]) => { const x = a.find((v) => v && typeof v === 'object'); return x?.byteLength ?? (x?.width ? x.width * x.height * 4 : typeof a[1] === 'number' && a.length < 4 ? a[1] : 0); };
  const real = P.shaderSource;
  if (nonce) P.shaderSource = function (s: WebGLShader, text: string) { const i = text.lastIndexOf('}'), out = text.includes('gl_Position') ? 'if(gl_Position.w>1e30)gl_Position.x+=' : text.includes('pc_fragColor') ? 'if(gl_FragCoord.w>1e30)pc_fragColor.r+=' : ''; real.call(this, s, out && /void main\s*\(/.test(text) ? `${text.slice(0, i)}\n${out}${nonce}.0;\n}` : text); };
  for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'bufferData', 'bufferSubData']) wrap(n, bytes);
  for (const n of ['generateMipmap', 'linkProgram', 'getProgramParameter', 'getProgramInfoLog', 'getUniformLocation', 'getActiveUniform', 'texStorage2D', 'texStorage3D', 'checkFramebufferStatus', 'readPixels', 'drawElements', 'drawArrays', 'drawElementsInstanced']) wrap(n);
  for (const n of ['multiDrawElementsWEBGL']) { const get = P.getExtension; P.getExtension = function (x: string) { const e = get.call(this, x); if (e?.[n] && !e.__spied) { const f = e[n].bind(e); e.__spied = true; e[n] = (...a: any[]) => { const t = performance.now(); f(...a); const d = (did[n] ??= [0, 0, 0]); d[0]++; d[1] += performance.now() - t; }; } return e; }; }
}

async function drive({ legs, flags }: { legs: { name: string; points: number[][] }[]; flags: string[] }) {
  const c = (window as any).__cryo, did = (window as any).__did as Record<string, [number, number, number]>, long: string[] = [], all: number[] = [];
  c.resume(); c.god();
  for (const f of flags) c.game.emit(f);
  let bad = 0, where = '', last = performance.now();
  let script = 0;
  const raf = window.requestAnimationFrame; // the game's own frame, timed
  window.requestAnimationFrame = (f) => raf((t) => { const q = performance.now(); f(t); script += performance.now() - q; });
  let before = structuredClone(did), programs = c.gpu().programs;
  /** the draws that had to make a shader, and how each differs from the nearest one there was */
  const made: string[] = [], R = c.renderer, draw = R.renderBufferDirect;
  R.renderBufferDirect = function (...a: any[]) {
    const had = R.info.programs.length, t = performance.now(); draw.apply(this, a); const ms = performance.now() - t, [, , , m, o] = a;
    if (R.info.programs.length === had && ms < 15) return;
    const path = []; for (let q = o; q && path.length < 4; q = q.parent) path.push(q.name || q.type);
    made.push(`${m.name || m.type}${Object.keys(m.defines ?? {}).length ? ` {${Object.keys(m.defines)}}` : ''} on ${path.join(' < ')} ${o.isBatchedMesh ? 'batched ' : ''}${o.isInstancedMesh ? 'instanced ' : ''}${o.isSkinnedMesh ? 'skinned ' : ''}${ms.toFixed(0)} ms${R.info.programs.slice(had).map((q: any) => {
      const own = q.cacheKey.split(','); let best: string[] = [], n = Infinity;
      for (const r of R.info.programs.slice(0, had)) { const k = r.cacheKey.split(','); if (k.length !== own.length) continue; const d = k.map((v: string, i: number) => v === own[i] ? '' : `${i}: ${v.slice(0, 40)} → ${own[i].slice(0, 40)}`).filter(Boolean); if (d.length < n) { n = d.length; best = d; } }
      return ` · new, unlike the nearest in [${best.slice(0, 6).join(' | ')}]`; }).join('')}`);
  };
  const newer = () => made.splice(0).map((m) => `\n      ${m}`).join('');
  const tick = () => new Promise<void>((r) => raf(() => {
    const t = performance.now(), d = t - last; last = t; all.push(d);
    if (d > 50) {
      const sent = Object.entries(did).map(([k, v]) => [k, v[0] - (before[k]?.[0] ?? 0), v[1] - (before[k]?.[1] ?? 0), v[2] - (before[k]?.[2] ?? 0)] as const).filter(([, n, ms, size]) => n && (ms > 2 || size > 1e6)).map(([k, n, ms, size]) => `${k} ×${n} ${ms.toFixed(0)} ms${size ? ` ${(size / 1e6).toFixed(1)} MB` : ''}`);
      if (c.gpu().programs > programs || sent.some(([k, , ms]) => /Image/.test(k) && ms > 20)) bad++;
      long.push(`${where}: ${d.toFixed(0)} ms (page ${script.toFixed(0)}, +${c.gpu().programs - programs} programs) ${sent.join(', ')}${newer()}`);
    }
    made.length = 0; script = 0; programs = c.gpu().programs; for (const k in did) before[k] = [...did[k]!] as [number, number, number]; r();
  }));
  await tick(); all.length = long.length = bad = 0;
  for (const { name, points } of legs) for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)]!, b = points[i]!, far = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!), from = performance.now();
    for (let f = 0; f < 1;) {
      const g = c.game, p = g.player, busy = g.guide.active; where = `${name} ${i}${busy ? ` (${busy.id ?? 'shot'} ${((performance.now() - from) / 1000).toFixed(1)} s)` : ''} in ${g.zone?.id}`;
      if (!busy) { f = far ? Math.min(1, f + 11 / 60 / far) : 1; p.pos.set(...a.map((v, k) => v + (b[k]! - v) * f)); p.vel?.set(0, 0, 0); if (far) p.yaw = Math.atan2(a[0]! - b[0]!, a[2]! - b[2]!); p.pitch = 0; }
      await tick();
    }
  }
  for (let k = 0; k < 120; k++) await tick();
  const s = [...all].sort((x, y) => x - y);
  return { frames: all.length, median: s[s.length >> 1]!, worst: s.at(-1)!, bad, long, memory: c.gpu() };
}
