// Pixels that aren't numbers (NaN or infinite). Bloom spreads one of them over the whole screen as black, so a player sees
// the picture cut out for a moment. This reads every picture the game draws, world and weapon, just before bloom.
//   npm run playtest -- hydroponics --size 960x540 --timeout 300 -e '(await import("/scripts/playtests/bad-pixels.js")).fights({ c, p, V }, { spots: ["gh1"] })'
//     every robot against every weapon, frozen and shattered, at each photo spot named
//   npm run playtest -- hydroponics --size 960x540 --timeout 900 -e '(await import("/scripts/playtests/bad-pixels.js")).watch(c);' --run scripts/playtests/tower-return.js
//     watches another script's play. What it finds is reported as a page error, so it survives that script failing
const BAD = 0x7c00; // a half float whose exponent is all ones
const first = (o) => [o.material].flat()[0], label = (o) => `${first(o).name || first(o).type} on ${o.name || o.parent?.name || o.type}`;

/** Look at one frame in `every`, whatever drives the game, through reloads. */
export function watch(c, every = 3) {
  const p = c.playtest, { renderer } = c, seen = { frames: 0, bad: 0, blackest: 0, found: {} };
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
  const game = Object.getPrototypeOf(c.game), update = game.update;
  game.update = function (dt) {
    update.call(this, dt);
    if (busy || ++n % every) return;
    busy = true;
    try {
      seen.frames++; const total = look(); if (!total) return;
      const where = at, dark = black(); seen.bad++; seen.blackest = Math.max(seen.blackest, dark);
      if (seen.bad > 40 && seen.bad % 25) return; // enough of them blamed
      const cause = blame(this, total);
      const isNew = !seen.found[cause];
      const row = seen.found[cause] ??= { times: 0, kind: where[2], first: { zone: this.zone?.id, eye: this.camera.position.toArray().map((v) => +v.toFixed(1)), pixel: where.slice(0, 2), values: total, black: dark, weapon: this.weapons.current,
        robots: [...new Set(this.enemies.filter((e) => e.pos.distanceTo(this.player.pos) < 30).map((e) => `${e.type}:${e.mode ?? ''}${e.frozen > 0 ? ':frozen' : ''}`))].join(' ') } };
      row.times++;
      if (isNew) console.error(`BAD PIXELS from ${cause}: ${JSON.stringify(row)}`);
    } finally { busy = false; }
  };
  globalThis.badPixels = seen;
  return seen;
}

const ROBOTS = ['crawler', 'pollinator', 'eel', 'wasp', 'bulwark', 'strider', 'prime'], WEAPONS = ['pulse', 'scatter', 'lance', 'nova', 'wrench'];
/** Stand at each spot and fight each robot with each weapon in turn, then freeze one and shatter it. */
export async function fights({ c, p, V }, { spots: names, robots = ROBOTS, weapons = WEAPONS, seconds = 1.2, every = 3 }) {
  const seen = watch(c, every), { spots } = await (await fetch(`/src/levels/${c.game.def.id}/playtest.json`)).json();
  c.give(); c.game.weapons.give('nova'); c.game.player.god = true;
  for (const name of names) {
    const g = c.game, { from, at } = spots[name], ahead = new V(at[0] - from[0], 0, at[2] - from[2]).normalize();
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
  return seen;
}
