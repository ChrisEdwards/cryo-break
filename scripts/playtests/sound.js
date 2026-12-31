// Is the 3D sound right? Renders the game's own audio engine offline and measures what reaches each ear, then checks how
// sound finds its way through the loaded level. No one listens: it proves direction, walls and smoothness, not taste.
//   npm run -s playtest -- wake-cycle --fight --run scripts/playtests/sound.js      (and hydroponics, foundry-refit; about 30 s)
const { audio } = await import('/src/audio/index.ts'), { samples } = await import('/src/audio/samples.ts'), { SFX } = await import('/src/audio/sfx.ts');
const { Space } = await import('/src/audio/space.ts'), { LevelSound } = await import('/src/game/sound-world.ts'), { glide } = await import('/src/audio/stage.ts');
const SR = 48000, out = [], bad = [], f = (n, d = 1) => (+n).toFixed(d), check = (ok, what) => { if (!ok) bad.push(what); };
const dB = (x) => Math.max(-90, 20 * Math.log10(x || 1e-9)), rms = (x) => Math.sqrt(x.reduce((a, b) => a + b * b, 0) / x.length);
const fetchWas = window.fetch; // the offline engines need no recordings
const engine = async (seconds, mode = 'headphones') => {
  const c = new OfflineAudioContext(2, SR * seconds, SR), e = new audio.constructor();
  window.fetch = () => Promise.reject(new Error('offline')); try { await e.init(c); } finally { window.fetch = fetchWas; }
  e.setOutput(mode); e.setListener({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 });
  e.reverbReturn.gain.value = 0; // the room would blur the numbers
  return { c, e };
};
// 0.3 s of noise with every band in it, played as an ordinary effect
const c0 = new OfflineAudioContext(1, SR, SR), noise = c0.createBuffer(1, SR * 0.3, SR), steady = c0.createBuffer(1, SR * 5, SR), tone = c0.createBuffer(1, SR * 5, SR);
for (const b of [noise, steady]) { const d = b.getChannelData(0); let y = 0, s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; const w = s / 1073741823.5 - 1; y = 0.8 * y + 0.2 * w; d[i] = (y * 1.5 + w * 0.3) * 0.12 * Math.min(1, i / 200, (d.length - i) / 200); } }
tone.getChannelData(0).forEach((_, i, d) => { d[i] = 0.08 * Math.sin(2 * Math.PI * 440 * i / SR); });
const real = { take: samples.take, slap: SFX.impact_metal.slap, precise: SFX.impact_metal.precise, gap: SFX.impact_metal.minGap };
const spec = await (await fetch(`/src/levels/${g.def.id}/playtest.json`)).json();
let buf = noise; samples.take = () => ({ buf, offset: 0, gain: 1 });
Object.assign(SFX.impact_metal, { slap: 0, precise: true, minGap: 0 });
const listen = (b, t0, len = 0.28) => {
  const [l, r] = [0, 1].map((ch) => b.getChannelData(ch).subarray(t0 * SR, (t0 + len) * SR)), a = Math.exp(-2 * Math.PI * 4000 / SR);
  const high = (x) => { let y = 0, s = 0; for (const v of x) { y = (1 - a) * v + a * y; s += (v - y) ** 2; } return Math.sqrt(s / x.length); };
  let lag = 0, top = -1; for (let k = -48; k <= 48; k++) { let s = 0; for (let i = 100; i < l.length - 100; i += 2) s += l[i] * r[i + k]; if (s > top) { top = s; lag = k; } }
  return { ild: dB(rms(r) / rms(l)), all: dB(Math.hypot(rms(l), rms(r))), bright: dB(Math.hypot(high(l), high(r)) / Math.hypot(rms(l), rms(r))), itd: lag / SR * 1e6 };
};
/** one sound per render: the limiter and its neighbours can't touch it */
const one = async (at, { mode, world, opts = {}, name = 'impact_metal' } = {}) => {
  const { c, e } = await engine(0.4, mode); if (world) { e.setWorld(world); e.stage.space.update(e.stage.ear, 1); }
  e.play(name, { pos: at, ...opts }); return listen(await c.startRendering(), 0.012);
};
const from = (az, el, d = 6) => { const a = az * Math.PI / 180, q = el * Math.PI / 180; return { x: Math.sin(a) * Math.cos(q) * d, y: Math.sin(q) * d, z: -Math.cos(a) * Math.cos(q) * d }; };
try {
  // ---- directions
  const dirs = { ahead: [0, 0], 'ahead right': [45, 0], right: [90, 0], 'behind right': [135, 0], behind: [180, 0], left: [-90, 0], above: [0, 60], below: [0, -45] }, H = {}, L = {};
  for (const [n, [az, el]] of Object.entries(dirs)) { H[n] = await one(from(az, el)); L[n] = await one(from(az, el), { mode: 'speakers' }); out.push(`${n.padEnd(13)} between the ears ${f(H[n].ild).padStart(6)} dB ${f(H[n].itd, 0).padStart(5)} us, above 4 kHz ${f(H[n].bright)} dB, level ${f(H[n].all)} dB | speakers ${f(L[n].ild)} dB, level ${f(L[n].all)} dB`); }
  check(H.right.ild > 5 && H.left.ild < -5, 'left and right'); check(Math.abs(H.right.itd) > 350 && Math.sign(H.right.itd) !== Math.sign(H.left.itd), 'time between the ears'); check(Math.abs(H.ahead.ild) < 1.5, 'ahead is centred');
  check(H.ahead.bright - H.behind.bright > 2, 'front and back sound alike'); check(H.above.bright - H.below.bright > 2, 'above and below sound alike'); check(Math.abs(H.ahead.all - L.ahead.all) < 5, 'headphones and speakers differ in level');
  out.push(`distance: ${(await Promise.all([1, 2, 4, 8, 16, 32].map(async (d) => `${d} m ${f((await one(from(0, 0, d))).all)}`))).join(', ')} dB`);

  // ---- a wall of our own: 10 m wide, 0.3 thick, 3 m ahead; then the same with a doorway in it 2 m to the right
  const wall = (door) => ({ ray: (o, d, max) => { let best = null; for (const [x0, x1, z0, z1] of door ? [[-40, 1.4, -3.3, -3], [2.6, 40, -3.3, -3]] : [[-40, 40, -3.3, -3]]) { let a = 0, b = max; for (const [p, q, lo, hi] of [[o.x, d.x, x0, x1], [o.z, d.z, z0, z1]]) { if (Math.abs(q) < 1e-9) { if (p < lo || p > hi) a = 1e9; continue; } const s = (lo - p) / q, t = (hi - p) / q; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } if (a <= b && a < (best?.dist ?? max)) best = { dist: a, id: x0 === 2.6 ? 2 : 1, glass: false }; } return best; } });
  { const open = await one(from(0, 0, 7)), shut = await one(from(0, 0, 7), { world: wall(false) }), door = await one(from(0, 0, 7), { world: wall(true) }), warn = await one(from(0, 0, 7), { world: wall(false), name: 'wasp_charge' }), warnOpen = await one(from(0, 0, 7), { name: 'wasp_charge' });
    out.push(`7 m ahead: open ${f(open.all)} dB (${f(open.bright)} above 4 kHz); behind a wall ${f(shut.all)} (${f(shut.bright)}); by a doorway to the right ${f(door.all)} (${f(door.bright)}), ${f(door.ild)} dB to the right; a warning behind the wall loses ${f(warnOpen.all - warn.all)} dB`);
    check(open.all - shut.all > 9 && open.bright - shut.bright > 8, 'the wall does nothing'); check(door.all > shut.all + 3 && door.ild > 2.5, 'the doorway is not heard'); check(warnOpen.all - warn.all < 11, 'warnings get lost behind walls'); }

  // ---- moving: a pure tone going past at 12 m/s, and the listener running past one, must not buzz
  { const purity = async (move) => { const { c, e } = await engine(2); buf = tone; const at = new V(-9, 0, -2); if (move === 'ear') { at.set(0, 0, -2); e.setListener({ x: -9, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 }); }
      e.play('impact_metal', { follow: () => at }); for (let k = 1; k < 110; k++) c.suspend(k / 60).then(() => { const x = -9 + 12 * k / 60; if (move === 'ear') e.setListener({ x, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 }); else if (move) at.x = x; e.update(1 / 60); c.resume(); });
      const d = (await c.startRendering()).getChannelData(0).subarray(SR * 0.3, SR * 1.7); buf = noise; const a = Math.exp(-2 * Math.PI * 1500 / SR); // what is far above the tone is noise the moving made
      let x = d, all = rms(d); for (let pass = 0; pass < 4; pass++) { let y = x[0]; x = x.map((v) => { y = (1 - a) * v + a * y; return v - y; }); } return dB(rms(x) / all); };
    const still = await purity(''), src = await purity('source'), ear = await purity('ear'); out.push(`noise above a 440 Hz tone: still ${f(still)} dB, source going past ${f(src)}, running past it ${f(ear)}`); check(Math.max(src, ear) < still + 6, 'moving sounds buzz'); }

  // ---- SPARK: as loud as he was at his usual place, from the side he is on
  { const say = async (mode, at) => { const { c, e } = await engine(0.5, mode); e.placeSpark(at); e.playLine(noise, 'spark', 1); return listen(await c.startRendering(), 0.03, 0.25); };
    const home = { x: 1.25, y: 0, z: -1.5 }, was = await say('speakers', home), now = await say('headphones', home), left = await say('headphones', { x: -20, y: 3, z: 0 }), back = await say('headphones', { x: 0, y: 0, z: 3 });
    out.push(`SPARK at his usual place ${f(now.all)} dB, ${f(now.ild)} to the right (before: ${f(was.all)}, ${f(was.ild)}); 20 m to the left ${f(left.all)}, ${f(left.ild)}; behind ${f(back.all)}`); check(Math.abs(now.all - was.all) < 2.5 && left.ild < -4 && left.all > now.all - 6, 'SPARK is lost'); }

  // ---- cost to the audio thread, seconds of work per second of sound
  { const cost = async (mode, n) => { const { c, e } = await engine(5, mode); buf = steady; for (let i = 0; i < n; i++) e.play('impact_metal', { pos: from(i * 37, (i % 5) * 9, 9), volume: 0.1 }); buf = noise; const t = performance.now(); await c.startRendering(); return (performance.now() - t) / 50; };
    const [none, flat, ears] = [await cost('speakers', 0), await cost('speakers', 28), await cost('headphones', 28)]; out.push(`audio thread: ${f(none)}% with nothing playing, ${f(flat)}% with 28 panned by level, ${f(ears)}% with 28 through the ear model`); check(ears < 40, 'the ear model costs too much'); }

  // ---- the level: every room, from where a player stands
  { const world = new LevelSound(g.physics), s = new Space(world), spots = Object.entries(spec.routes).map(([, r]) => new V(...r[Math.floor(r.length / 2)])).slice(0, 40);
    const src = [...g.enemies.map((e) => e.chest), ...g.level.sounds.map((d) => new V(...d.pos))]; let us = 0, n = 0, worst = 0, open = 0, round = 0, through = 0, wrong = 0, rays = 0, ups = 0, un = 0; const sizes = [];
    for (const p0 of spots) { const ear = p0.clone(); ear.y += 1.62; s.update(ear, 1); sizes.push(f(s.size)); const t = performance.now(); for (let i = 0; i < 60; i++) s.update(ear, 1 / 60); ups += performance.now() - t; un += 60;
      for (const q of src) { if (q.distanceTo(ear) > 40) continue; const t0 = performance.now(), r0 = s.rays, h = s.route(q); const ms = performance.now() - t0; us += ms; worst = Math.max(worst, ms); rays += s.rays - r0; n++;
        if (h.open === 1) open++; else if (h.open === 0) through++; else round++; if (!(h.gain > 0 && h.gain <= 1) || !Number.isFinite(h.pos.x + h.dist + h.cutoff) || h.dist < q.distanceTo(ear) - 0.8) wrong++; } }
    out.push(`the level: ${n} pairs, ${open} in view, ${round} round something, ${through} only through a wall, ${wrong} wrong; ${f(rays / n, 0)} rays and ${f(us / n, 3)} ms each, worst ${f(worst, 2)}; the fan ${f(ups / un, 3)} ms a frame; room sizes ${sizes.join(' ')} m`); check(!wrong && n > 20, 'routes'); check(us / n < 0.5 && ups / un < 0.3, 'finding ways is slow');
    // walking the level's routes past its own hums: what you hear must glide
    let leaps = [], steps = 0;
    for (const [name, pts] of Object.entries(spec.routes).slice(0, 14)) { const near = src.filter((q) => pts.some((r) => q.distanceTo(new V(...r)) < 14)).slice(0, 8), state = near.map(() => null); let worstHere = 0, how = '';
      for (let i = 1; i < pts.length; i++) { const a = new V(...pts[i - 1]), b = new V(...pts[i]), N = Math.ceil(a.distanceTo(b) / 0.18); for (let k = 0; k < N; k++) { const ear = a.clone().lerp(b, k / N); ear.y += 1.62; s.update(ear, 1 / 60); steps++;
        near.forEach((q, j) => { const h = s.route(q), ref = 1.5, lv = h.gain * ref / (ref + 1.6 * Math.max(0, h.dist - ref)), was = state[j]; const now = was === null ? lv : was + (lv - was) * (1 - Math.exp(-1 / 60 / glide(was, lv))); const jump = was === null || Math.min(now, was) < 0.02 ? 0 : Math.abs(dB(now / was)); if (jump > worstHere) { worstHere = jump; how = `${f(dB(was))} to ${f(dB(now))}, on its way to ${f(dB(lv))} dB, ${f(h.dist)} m by a way ${f(q.distanceTo(ear))} m straight, open ${f(h.open, 2)}, at ${ear.toArray().map((x) => f(x))} from ${q.toArray().map((x) => f(x))}`; } state[j] = now; }); } }
      leaps.push([worstHere, `${name}: ${how}`]); }
    leaps.sort((a, b) => b[0] - a[0]); out.push(`running ${leaps.length} routes, ${steps} frames: biggest change in one frame ${leaps.slice(0, 3).map(([v, n]) => `${f(v)} dB (${n})`).join(', ')}`); check(leaps[0]?.[0] < 6, 'the level leaps'); }
  // ---- live: the real engine through a fight, for errors, leaks and the time it takes the page
  { samples.take = real.take; await audio.init(); const e = audio, st = e.stage, per = {}; e.paused = false; let t = 0, n = 0, most = 0, peak = 0; const was = e.update;
    e.update = function (...a) { const t0 = performance.now(); was.apply(this, a); const d = performance.now() - t0; t += d; n++; most = Math.max(most, d); peak = Math.max(peak, st.spots.size); };
    c.give(); const z = Object.entries(spec.routes).slice(0, 12); for (const [, r] of z) { p.pose(r[0], r[1]); p.step(1.2, { keys: ['KeyW'], fire: true }); (per[e.pendingReverb] ??= []).push(+f(st.space.size)); await new Promise((r) => setTimeout(r, 60)); }
    // six shots past the player's head, two of them over before the next: heard as they go, silent when gone
    p.pose(...z[z.length - 1][1].slice(0, 2)); let heard = 0; for (let i = 0; i < 6; i++) { const from = g.player.eye().add(new V(0.8, 0.1 * i, 0.9)); g.projectiles.enemyOrb(from, new V(-2, 0, 0), 0, 0xffaa55, 0.1); }
    for (let i = 0; i < 40; i++) { p.step(1 / 60); heard = Math.max(heard, e.emitters.moving.size); } g.projectiles.clearEnemy(); p.step(0.1); await new Promise((r) => setTimeout(r, 900));
    out.push(`shots going past: ${heard} heard at once, ${e.emitters.moving.size} left when they are gone`); check(heard >= 3, 'shots are silent');
    e.update = was; const moved = Object.entries(per).map(([k, v]) => `${k} ${v.join(' ')}`).join(', ');
    out.push(`live: engine ${e.ready ? 'up' : 'DOWN'}, ${n} frames, ${f(t / n, 3)} ms each, worst ${f(most, 2)}; at most ${peak} places at once, ${e.voices.length} voices, ${e.emitters.live.size} hums, ${st.binaural} binaural now; room size by reverb: ${moved}`);
    check(e.ready && st.spots.size <= 80, 'places leak'); check(t / n < 0.6, 'the stage is slow'); }
} finally { samples.take = real.take; Object.assign(SFX.impact_metal, { slap: real.slap, precise: real.precise, minGap: real.gap }); window.fetch = fetchWas; }
return '\n' + out.join('\n') + `\n${bad.length ? 'PROBLEMS: ' + bad.join('; ') : 'all checks pass'}`;
