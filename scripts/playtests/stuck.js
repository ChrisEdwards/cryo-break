// Is there anywhere in this level that holds the player for good? The live half of tests/stuck.test.ts: the same sweep in
// the running game, so it also meets what the level's scripts build (consoles, tanks, gates). Stops itself after SECONDS.
//   npm run playtest -- wake-cycle --run scripts/playtests/stuck.js
// One room, every spot:  -e 'globalThis.ZONE="E"; globalThis.EVERY=1'   Round one point:  -e 'globalThis.NEAR=[45.6,5,-83.5,4]'
const { edges, findStuck, seedsOf } = await import('/src/dev/stuck.ts');
const routes = (await (await fetch('/src/levels/' + g.def.id + '/playtest.json?raw&import')).text()).match(/export default (.*)/s)?.[1];
const pl = g.player, F = 1 / 60, end = performance.now() + (globalThis.SECONDS ?? 45) * 1000;
p.unlock(); p.clearRobots(); pl.god = true;
// the level's story would take the player away mid-sweep
g.level.triggers.length = 0; g.emit = () => {};
const quiet = () => { for (const e of [...g.enemies]) g.removeEnemy(e); g.unseal(); g.guide.cancelAll(); };
const w = {
  get pos() { return pl.pos; }, get grounded() { return pl.grounded; },
  held: () => (g.restraint.allows('move') ? null : 'held'),
  place(feet) { quiet(); pl.teleport(feet.clone(), 0); p.step(F); },
  frame(yaw, keys, press = []) { quiet(); pl.yaw = yaw; p.step(F, { keys: [...keys, ...press] }); },
};
const map = edges(g.physics, seedsOf(g.level, routes ? JSON.parse(JSON.parse(routes.replace(/;?\s*(\/\/.*)?$/s, ''))).routes : {}), pl.collider);
const zone = g.level.zones.find((z) => z.id === globalThis.ZONE), near = globalThis.NEAR;
const all = map.edges.filter(({ feet: f }) => (!zone || ['x', 'y', 'z'].every((k, i) => f[k] >= zone.min[i] - 0.5 && f[k] <= zone.max[i])) && (!near || Math.hypot(f.x - near[0], f.y - near[1], f.z - near[2]) < near[3]));
// spread evenly: a sweep that runs out of time has still been everywhere
const every = globalThis.EVERY ?? 1, stride = 101, spread = Array.from({ length: stride }, (_, k) => all.filter((_, i) => i % stride === k)).flat();
const r = findStuck(g.physics, w, spread, { body: pl.collider, every, from: globalThis.FROM ?? 0, seed: 7 + (globalThis.FROM ?? 0), until: () => performance.now() > end });
return `${map.cells} footings, ${r.tried} of ${all.length} edges tried · ${r.stuck.length} hold you${r.stuck.map((s) => `\n${s.how} at ${s.at.join(', ')}: moved ${s.moved} m, zone ${g.level.zones.find((z) => s.at.every((v, i) => v >= z.min[i] && v <= z.max[i]))?.id ?? '?'}`).join('')}`;
