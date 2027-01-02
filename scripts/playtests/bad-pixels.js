// Pixels that aren't numbers (NaN or infinite). Bloom spreads one of them over the whole screen as black, so a player sees
// the picture cut out for a moment. This reads every picture the game draws, world and weapon, just before bloom.
//   npm run bad-pixels -- hydroponics                 every zone of a level (scripts/bad-pixels.ts runs `sweep` below, a minute at a time)
//   npm run playtest -- hydroponics --size 960x540 --timeout 300 -e '(await import("/scripts/playtests/bad-pixels.js")).fights({ c, p, V }, { spots: ["gh1"] })'
//     every robot against every weapon, frozen and shattered, at each photo spot named
//   npm run playtest -- hydroponics --size 960x540 --timeout 900 -e '(await import("/scripts/playtests/bad-pixels.js")).watch(c);' --run scripts/playtests/tower-return.js
//     watches another script's play. What it finds is reported as a page error, so it survives that script failing
const BAD = 0x7c00; // a half float whose exponent is all ones
const first = (o) => [o.material].flat()[0], label = (o) => `${first(o).name || first(o).type} on ${o.name || o.parent?.name || o.type}`;

/** Look at one frame in `every`, whatever drives the game, through reloads. */
export function watch(c, every = 3) {
  const p = c.playtest, { renderer } = c, seen = { frames: 0, bad: 0, blackest: 0, found: {}, zones: {}, kind: 'moving', every }; // every: 0 to look only when told
  let n = 0, buf = new Uint16Array(4), at = null, count = 0, busy = false;
  const read = (_r, input) => {
    const W = input.width, H = input.height; if (buf.length !== W * H * 4) buf = new Uint16Array(W * H * 4);
    renderer.readRenderTargetPixels(input, 0, 0, W, H, buf); count = 0; at = null;
    for (let i = 0; i < buf.length; i++) if ((buf[i] & BAD) === BAD && i % 4 !== 3) { count++; at ??= [(i >> 2) % W, Math.floor((i >> 2) / W), buf[i] & 0x3ff ? 'NaN' : 'infinite']; }
  };
  const hooked = new WeakSet();
  const look = () => {
    const bloom = c.game.post.composer.passes.at(-2);
    if (!hooked.has(bloom)) { hooked.add(bloom); const draw = bloom.render; bloom.render = function (...args) { read(...args); return draw.apply(this, args); }; }
    const { vmScene } = c.game, gun = vmScene.visible; p.render(); vmScene.visible = gun; return count; // a moving shot hides the gun, and render() shows it
  };
  /** the share of the finished picture that is pure black */
  const black = () => { const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); let k = 0; for (let i = 0; i < b.length; i += 4) if (!(b[i] | b[i + 1] | b[i + 2])) k++; return +(100 * k / (w * h)).toFixed(1); };
  /** what makes them: leave out one kind of thing at a time from the same held frame */
  const blame = (g, total) => {
    const groups = new Map();
    for (const scene of [g.scene, g.vmScene]) scene.traverseVisible((o) => { if (o.material) { const k = label(o); (groups.get(k) ?? groups.set(k, []).get(k)).push(o); } });
    const guilty = [];
    for (const [k, list] of groups) { const was = list.map((o) => o.layers.mask); for (const o of list) o.layers.mask = 1 << 30; if (look() < total) guilty.push(k); list.forEach((o, i) => { o.layers.mask = was[i]; }); }
    return guilty.join(' + ') || 'nothing in the scenes: a pass';
  };
  /** draw one frame and look at it */
  function check(g) {
    if (busy) return;
    busy = true;
    try {
      const zone = seen.zones[g.zone?.id ?? 'none'] ??= { still: 0, moving: 0, fight: 0, bad: 0 };
      seen.frames++; zone[seen.kind]++; const total = look(); if (!total) return; zone.bad++;
      const where = at, dark = black(); seen.bad++; seen.blackest = Math.max(seen.blackest, dark);
      if (seen.bad > 40 && seen.bad % 25) return; // enough of them blamed
      const cause = blame(g, total);
      const isNew = !seen.found[cause];
      const row = seen.found[cause] ??= { times: 0, kind: where[2], first: { zone: g.zone?.id, eye: g.camera.position.toArray().map((v) => +v.toFixed(1)), pixel: where.slice(0, 2), values: total, black: dark, weapon: g.weapons.current,
        robots: [...new Set(g.enemies.filter((e) => e.pos.distanceTo(g.player.pos) < 30).map((e) => `${e.type}:${e.mode ?? ''}${e.frozen > 0 ? ':frozen' : ''}`))].join(' ') } };
      row.times++;
      if (isNew) console.error(`BAD PIXELS from ${cause}: ${JSON.stringify(row)}`);
    } finally { busy = false; }
  }
  seen.check = () => check(c.game);
  const game = Object.getPrototypeOf(c.game), update = game.update;
  game.update = function (dt) { update.call(this, dt); if (seen.every && ++n % seen.every === 0) check(this); };
  globalThis.badPixels = seen;
  return seen;
}

const ROBOTS = ['porter', 'attendant', 'crawler', 'pollinator', 'eel', 'wasp', 'bulwark', 'strider', 'prime'], WEAPONS = ['pulse', 'scatter', 'lance', 'nova', 'wrench'];
/** Stand at each spot and fight each robot with each weapon in turn, then freeze one and shatter it. */
export async function fights({ c, p, V }, { spots: names, every = 3, ...how }) {
  const seen = watch(c, every), { spots } = await (await fetch(`/src/levels/${c.game.def.id}/playtest.json`)).json();
  for (const name of names) fight({ c, p, V }, spots[name], how);
  return seen;
}
function fight({ c, p, V }, { from, at }, { robots = ROBOTS, weapons = WEAPONS, seconds = 1.2 }) {
  const g = c.game, ahead = new V(at[0] - from[0], 0, at[2] - from[2]).normalize();
  c.give(); g.weapons.give('nova'); g.player.god = true;
  p.pose(from, at); p.clearRobots();
  const face = (e) => { const eye = g.player.eye(), to = e.chest; g.player.yaw = Math.atan2(eye.x - to.x, eye.z - to.z); g.player.pitch = Math.atan2(to.y - eye.y, Math.hypot(eye.x - to.x, eye.z - to.z)); };
  for (const type of robots) {
    const spawn = () => { const e = g.spawnEnemy(type, new V(from[0] + ahead.x * 4.5, from[1] + 0.6, from[2] + ahead.z * 4.5), true, undefined, false); e.alerted = true; return e; };
    let robot = spawn();
    for (const weapon of weapons) {
      g.weapons.select(weapon); Object.assign(g.weapons, { cells: 200, lanceAmmo: 20, novaAmmo: 20, heat: 0 });
      for (let t = 0; t < seconds; t += 0.1) { if (robot.dead) robot = spawn(); face(robot); p.step(0.1, { fire: weapon === 'wrench' ? t < seconds - 0.3 : t % 0.5 < 0.3 }); }
    }
    if (robot.dead) robot = spawn();
    robot.freeze(); p.step(0.5); face(robot);
    robot.damage({ kind: 'melee', amount: 999, point: robot.chest, dir: ahead.clone() }); p.step(0.8);
    p.clearRobots();
  }
}

/** One part of a whole level: every photo spot and checkpoint (a full turn, then small turns of the head, because a bad
 *  pixel comes and goes with the angle), every route there and back, and in each zone a fight with every robot in ROBOTS and
 *  every weapon. A zone no route enters is run about in instead.
 *  Frames are counted for the zone the player was really in, so a zone that was missed shows as 0. */
export async function sweep({ c, p, V }, { part = 1, seconds = 50, only } = {}) {
  let g = c.game; const id = g.def.id, { zones } = g.level, { insidePoly } = await import('/src/game/level.ts'), { walk } = await import('/src/dev/playtest.ts');
  const { spots = {}, routes = {} } = await (await fetch(`/src/levels/${id}/playtest.json`)).json(), within = (n, lo, hi) => n > lo - 0.2 && n < hi + 0.2;
  /** as the game does it when the player stands there (Game.update) */
  const zoneAt = ([x, y, z]) => zones.find((q) => within(x, q.min[0], q.max[0]) && within(y, q.min[1], q.max[1]) && within(z, q.min[2], q.max[2]) && (!q.plan || insidePoly(q.plan, x, z)))?.id;
  const along = ([x, y, z], yaw, n = 4) => [x - Math.sin(yaw) * n, y + 1.6, z - Math.cos(yaw) * n];
  const views = [...Object.entries(spots).map(([name, s]) => ({ name, from: s.from, at: s.at ?? along(s.from, s.yaw ?? 0) })),
    ...zones.map((z) => ({ name: z.id, from: z.checkpoint, at: along(z.checkpoint, z.yaw) }))];
  /** metres of clear floor ahead of a view, up to 8 */
  const clear = ({ from, at }) => { const d = new V(at[0] - from[0], 0, at[2] - from[2]).normalize(), o = new V(from[0], from[1] + 1, from[2]); let n = 0; while (n < 8 && g.physics.los(o, o.clone().addScaledVector(d, n + 1))) n++; return n; };
  const wanted = (z) => !only?.length || only.includes(z), jobs = [], walked = new Set(Object.values(routes).flatMap((r) => r.map(zoneAt)));
  // seconds each takes on an M4 Max: only for sharing the work out evenly
  for (const v of views) if (wanted(zoneAt(v.from))) jobs.push({ kind: 'still', name: v.name, cost: 0.4, run: () => still(v) });
  for (const [name, r] of Object.entries(routes)) if (r.some((q) => wanted(zoneAt(q)))) jobs.push({ kind: 'moving', name, cost: 0.2 + r.reduce((m, q, i) => m + (i ? Math.hypot(...q.map((n, k) => n - r[i - 1][k])) : 0), 0) * 0.025, run: () => route(name, r) });
  for (const z of zones) {
    if (!wanted(z.id)) continue;
    if (!walked.has(z.id)) jobs.push({ kind: 'moving', name: z.id, cost: 1, run: () => wander(z) });
    const arena = views.filter((v) => zoneAt(v.from) === z.id).map((v) => ({ v, n: clear(v) })).sort((a, b) => b.n - a.n)[0]?.v;
    if (arena) jobs.push({ kind: 'fight', name: z.id, cost: 13, run: () => fight({ c, p, V }, arena, { seconds: 0.5 }) });
  }
  const of = Math.ceil(jobs.reduce((n, j) => n + j.cost, 0) / seconds), shares = Array.from({ length: of }, () => ({ cost: 0, jobs: [] }));
  for (const j of [...jobs].sort((a, b) => b.cost - a.cost)) { const s = shares.reduce((a, b) => (b.cost < a.cost ? b : a)); s.jobs.push(j); s.cost += j.cost; }
  const seen = watch(c, 0), problems = [];

  function still({ from, at }) {
    p.pose(from, at); const { yaw, pitch } = g.player;
    const look = (dy) => { g.player.yaw = yaw + dy; g.player.pitch = pitch; g.player.applyCamera(g.camera, 1); g.camera.updateMatrixWorld(true); seen.check(); };
    for (let i = 0; i < 8; i++) look(i * Math.PI / 4);
    for (let i = 1; i <= 16; i++) look(i * 0.0137);
  }
  const body = {
    get pos() { return g.player.pos; }, get grounded() { return g.player.grounded; },
    frame(yaw, keys) { p.clearRobots(); g.sealed.clear(); if (!g.restraint.holding('guide')) g.player.yaw = yaw; p.step(1 / 60, { keys }); },
    held: () => (g.restraint.allows('move') ? null : g.restraint.who().join(', ') || 'held'),
  };
  async function route(name, points) {
    for (const [pts, strafe] of [[points], [[...points].reverse(), 'KeyD']]) { // and back looking sideways
      const go = () => { g.guide.cancelAll(); g.player.teleport(new V(...pts[0]), 0); p.step(0.25); return walk(body, pts, strafe); };
      let r = go();
      if (!r.ok) { await c.load(id); g = c.game; ready(); r = go(); } // an earlier job may have set the story going: again in a fresh level
      if (!r.ok) problems.push(`route ${name}: ${r.problem} at ${r.at}`);
    }
  }
  function wander({ checkpoint, yaw }) {
    for (let i = 0; i < 8; i++) { g.guide.cancelAll(); g.player.teleport(new V(...checkpoint), 0); for (let t = 0; t < 60; t++) body.frame(yaw + i * Math.PI / 4 + t * 0.01, ['KeyW']); }
  }
  const ready = () => { p.ready(() => c.thaw()); p.unlock(); g.player.god = true; };
  const began = performance.now(), took = { still: 0, moving: 0, fight: 0 }; ready();
  for (const job of shares[part - 1].jobs) {
    const t = performance.now(); seen.kind = job.kind; seen.every = { still: 0, moving: 6, fight: 3 }[job.kind];
    if (job.kind !== 'fight') p.clearRobots();
    try { await job.run(); } catch (e) { problems.push(`${job.kind} ${job.name}: ${e.message}`); }
    seen.every = 0; took[job.kind] += (performance.now() - t) / 1000;
  }
  const { frames, bad, blackest, found } = seen;
  return { part, of, seconds: Math.round((performance.now() - began) / 1000), took, names: Object.fromEntries(zones.filter((z) => wanted(z.id)).map((z) => [z.id, z.name])), zones: seen.zones, frames, bad, blackest, found, problems };
}
