// Does the sound keep up? Plays three loud moments of Level 1 in real time (into Cold Storage, the crane's fireball, the strike and the
// purge) and two of Level 2's (a crowd in the Tower Hall, the ice going in the Pump Hall) and watches three things that are all heard as "the sound cut out":
//   the mixer      how long Chrome takes to make each slice of sound, against the time it has (from a trace of its audio thread);
//   the music      how long the score is missing or faint when the track changes, on the connection you give it;
//   the whole mix  every stretch where almost nothing comes out.
//   node scripts/sound-gaps.ts [--net <Mbit/s>] [--delay <ms>] [--only entry,fire,strike | crowd,ice] [--out dir] [--root <another checkout>]
//                               [--nodes]  what each kind of node costs   [--linux]  as a Linux browser is served: the longer buffer
// The Mac's audio thread has real-time priority and a fast core, so nothing drops here: read the shares, not the absence of gaps.
import { chromium, type CDPSession } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2), after = (name: string, or: string) => args.includes(name) ? args[args.indexOf(name) + 1]! : or;
const ROOT = resolve(after('--root', resolve(import.meta.dirname, '..'))), out = resolve(after('--out', join(ROOT, 'playtest-out/sound-gaps')));
const net = Number(after('--net', '0')), delay = Number(after('--delay', '60')), head = Number(after('--head', net ? '40' : '0')), only = after('--only', 'entry,fire,strike').split(','), LEVEL = only.some((s) => /crowd|ice/.test(s)) ? 'hydroponics' : 'wake-cycle';
mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('FAIL: gave up after 5 minutes'); process.exit(1); }, 300_000).unref();
const server = await createServer({ root: ROOT, logLevel: 'silent', cacheDir: join(out, '.vite'), server: { port: 5470, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 }, ...(args.includes('--linux') ? { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36' } : {}) });
page.on('pageerror', (e) => { console.log('PAGE ERROR', e.message); process.exitCode = 1; });
page.on('console', (m) => { if (/\[audio\]/.test(m.text())) console.log('  page:', m.text()); });
await page.goto(`${server.resolvedUrls!.local[0]}?level=${LEVEL}&dev`);
await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('off'), null, { timeout: 180_000 });
const cdp: CDPSession = await page.context().newCDPSession(page);
if (net) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: delay, downloadThroughput: net * 125_000, uploadThroughput: net * 125_000 });
await page.evaluate(() => (window as any).__cryo.start());
await page.waitForFunction(() => { const c = (window as any).__cryo; return c.game.started && c.audio.ready; }, null, { timeout: 120_000 });
const traced: any[] = [];
cdp.on('Tracing.dataCollected', (e: any) => { for (const v of e.value) traced.push(v); });
for (const scene of only) {
  traced.length = 0;
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['webaudio', 'audio', ...(args.includes('--nodes') ? ['disabled-by-default-webaudio.audionode'] : [])] }, transferMode: 'ReportEvents' } as any);
  const r = await page.evaluate(play, [scene, head] as const);
  const done = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok)); await cdp.send('Tracing.end'); await done;
  writeFileSync(join(out, `${scene}.json`), JSON.stringify({ ...r, trace: traced.filter((e) => !/audionode/.test(e.cat)) }));
  // A slice is made in one call; its length is the time there was to make it.
  const calls = traced.filter((e) => e.ph === 'X' && /(AudioDestination|RendererWebAudioDeviceImpl|RealtimeAudioDestination)\w*::\w*Render/.test(e.name)), names = [...new Set(calls.map((e) => e.name))];
  const main = names.map((n) => calls.filter((e) => e.name === n)).sort((a, b) => b.length - a.length)[0] ?? [], ms = main.map((e) => e.dur / 1000).sort((a, b) => a - b), q = (p: number) => ms[Math.min(ms.length - 1, Math.floor(p * ms.length))] ?? NaN;
  const span = main.length > 1 ? (main.at(-1)!.ts - main[0]!.ts) / 1000 / (main.length - 1) : NaN;
  console.log(`${scene}: ${r.seconds.toFixed(0)} s · a slice every ${span.toFixed(1)} ms takes ${q(0.5).toFixed(2)} ms, 99% ${q(0.99).toFixed(2)}, worst ${q(1).toFixed(2)} (${(100 * q(0.99) / span).toFixed(0)}% and ${(100 * q(1) / span).toFixed(0)}% of its time) · audio clock lost ${r.lost.toFixed(0)} ms · slowest frame ${r.frame.toFixed(0)} ms`);
  for (const l of r.notes) console.log(`   ${l}`);
  if (args.includes('--nodes')) { // what each kind of node takes, its inputs left out
    const by = new Map<string, [number, number]>(), open: any[] = [];
    const nodes = traced.filter((e) => e.ph === 'X' && /webaudio\.audionode/.test(e.cat)).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
    for (const e of nodes) { e.self = e.dur; while (open.length && open.at(-1).ts + open.at(-1).dur <= e.ts) open.pop(); if (open.length) open.at(-1).self -= e.dur; open.push(e); }
    for (const e of nodes) { const k = by.get(e.name) ?? [0, 0]; k[0]++; k[1] += e.self / 1000; by.set(e.name, k); }
    for (const [k, [n, t]] of [...by].sort((a, b) => b[1][1] - a[1][1]).slice(0, 14)) console.log(`   ${k.padEnd(44)} ${(n / main.length).toFixed(1)} a slice, ${(1000 * t / main.length).toFixed(0)} us a slice`);
  }
}
console.log('load report says:', await page.evaluate(() => JSON.parse(localStorage.getItem('cryo-break.loads') ?? '[]')[0]?.sound));
await browser.close(); await server.close();
process.exit(process.exitCode ?? 0);

async function play([scene, head]: readonly [string, number]) {
  const c = (window as any).__cryo, g = c.game, a = c.audio, ctx: AudioContext = a.ctx, notes: string[] = [];
  const tap = (n: AudioNode) => { const t = ctx.createAnalyser(); t.fftSize = 4096; n.connect(t); const buf = new Float32Array(4096); return () => { t.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; return 10 * Math.log10(s / buf.length + 1e-10); }; };
  const music = tap(a.musicBus), ducked = tap(a.duckBus), all = tap(a.masterIn), log: { t: number; music: number; ducked: number; all: number; duck: number; cue: string }[] = [];
  c.god(); c.resume?.();
  const P = g.player.pos, put = (x: number, y: number, z: number) => { P.set(x, y, z); g.player.vel?.set(0, 0, 0); };
  const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000)), began = performance.now();
  const audio0 = ctx.currentTime; let frame = 0, last = performance.now(), on = true;
  const loop = () => { const t = performance.now(); frame = Math.max(frame, t - last); last = t; if (on) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  const watch = setInterval(() => log.push({ t: (performance.now() - began) / 1000, music: music(), ducked: ducked(), all: all(), duck: a.duckBus.gain.value, cue: a.cue }), 50);
  const mark = (what: string) => notes.push(`${((performance.now() - began) / 1000).toFixed(1)} s ${what}`);
  for (const w of g.waves) w.done ??= true;
  if (scene === 'crowd' || scene === 'ice') { await sleep(head); log.length = 0; } // nobody is this far in before the music has had time to come
  if (scene === 'entry') {
    for (const f of ['awake', 'atrium_clear', 'theatre_done']) g.flags.add(f);
    put(6, 0, -81); await sleep(5); mark('walks into Cold Storage');
    for (let x = 12; x < 27; x += 11 / 30) { put(x, 0, -81); g.player.yaw = -Math.PI / 2; await sleep(1 / 30); }
    await sleep(9);
  } else if (scene === 'fire') {
    for (const f of ['awake', 'atrium_clear', 'cold_clear']) g.flags.add(f);
    g.killAll?.(); c.killAll(); put(26.6, 0, -81); await sleep(4);
    const cs = g.script.coldStorage; cs.set('locked'); cs.set('vented'); await sleep(1.5); mark('the vapour lights'); cs.effects.ignite(cs.cloud.clone()); cs.set('thawing'); await sleep(8);
  } else if (scene === 'crowd') { // the second visit to the Tower Hall: everything it can field, one dying now and then, and your gun
    c.killAll(); const W = await import(/* @vite-ignore */ '/src/levels/hydroponics/' + 'tower-layout.ts'), V = P.constructor; put(100, W.HALL_FLOOR + 0.1, -130); await sleep(4); mark('the crowd arrives');
    const all = Array.from({ length: 12 }, (_, i) => { const a = i * 0.52, e = g.spawnEnemy(i % 3 ? 'crawler' : 'pollinator', new V(100 + Math.cos(a) * 9, W.HALL_FLOOR + (i % 3 ? 0.1 : 3), -130 + Math.sin(a) * 9), false, undefined, false); e.alert(); return e; });
    for (let t = 0; t < 110; t++) {
      a.play('pulse_fire'); if (t % 2) a.play('impact_metal', { pos: all[t % 12].chest }); g.player.yaw += 0.05;
      if (t % 9 === 8) { const e = all.find((x) => !x.dead); if (e) g.killEnemy(e, { amount: 999, kind: 'blast', point: e.chest.clone(), dir: new V(0, 1, 0) }); }
      await sleep(0.12);
    }
  } else if (scene === 'ice') {
    c.killAll(); const Q = await import(/* @vite-ignore */ '/src/levels/hydroponics/' + 'pump-layout.ts'), [x, z] = Q.ICE_MIDDLE; put(x + 9, Q.PUMP_FLOOR + 0.1, z); await sleep(4); mark('onto the ice'); put(x, Q.PUMP_FLOOR + 0.1, z); await sleep(9);
  } else {
    c.killAll(); put(11, 0, -78); await sleep(4); mark('the strike begins'); g.script.atrium.strike();
    await sleep(14); mark('the purge begins'); g.script.atrium.beginPurge(); if (!g.flags.has('coolant_purge')) mark('NO PURGE'); await sleep(8);
  }
  on = false; clearInterval(watch);
  // stretches where the score, before any ducking, or the whole mix is as good as silent
  const gaps = (k: 'music' | 'all', floor: number) => { let from = -1; for (const l of [...log, { t: 1e9, [k]: 0 } as any]) { if (l[k] < floor) { if (from < 0) from = l.t; } else { const end = Math.min(l.t, log.at(-1)!.t); if (from >= 0 && end - from > 0.25) notes.push(`${from.toFixed(1)} to ${end.toFixed(1)} s: ${k === 'music' ? 'no score' : 'the whole mix is silent'} (under ${floor} dB)`); from = -1; } } };
  gaps('music', -55); gaps('all', -50);
  let low = 0; for (const l of log) if (l.duck < 0.35) low += 0.05; if (low > 0.2) notes.push(`held down on purpose for ${low.toFixed(1)} s, to ${(20 * Math.log10(Math.min(...log.map((l) => l.duck)))).toFixed(0)} dB`);
  const seconds = (performance.now() - began) / 1000;
  return { seconds, lost: 1000 * (seconds - (ctx.currentTime - audio0)), frame, notes, log };
}
