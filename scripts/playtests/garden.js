// The Heart's plants: the reference poses, 1 m close-ups, and what the plants alone cost in each.
//   npm run playtest -- hydroponics --run scripts/playtests/garden.js --size 1600x900 --out playtest-out/garden
//   the worst view anywhere on the routes and ladders (40 s): -e 'globalThis.SWEEP = 1', with --timeout 400
//   some of them: -e 'globalThis.ONLY = ["gh1", "near-shelf"]' before --run
const { spots } = await (await fetch('/src/levels/hydroponics/playtest.json')).json();
const eye = ({ from: [x, y, z], at }) => ({ from: [x, y + 1.62, z], at });
const VIEWS = {
  gh1: eye(spots.gh1), gh2: eye(spots.gh2), gh3: eye(spots.gh3), gh4: eye(spots.gh4),
  west: eye(spots['heart-west-terrace']), balcony: eye(spots['heart-balcony']), back: eye(spots['heart-look-back']),
  climb: { from: [100, 38, -61.4], at: [92, 15, -66] }, down: { from: [104.6, 27, -56], at: [122, 14.8, -44] },
  'near-trough': { from: [100.2, 21.3, -70.6], at: [99.6, 20.4, -69.2] }, 'near-shelf': { from: [79.2, 19.1, -59.6], at: [81, 17.1, -58] },
  'near-vines': { from: [98.6, 21.9, -73.2], at: [98.4, 22.2, -75.6] }, 'near-pond': { from: [96, 15.9, -42.8], at: [95.4, 14.8, -45.6] },
  'near-wall': { from: [72.6, 19.9, -62.6], at: [68.6, 19.7, -64.2] }, 'near-fig': { from: [74.1, 20.2, -58.6], at: [70.4, 22.4, -58.6] },
  'near-nook': { from: [118, 16.2, -68], at: [118, 16, -71] },
};
const drawn = { triangles: 0, calls: 0 }, shades = g.foliage.living[0].shadows, cull = shades.onBeforeShadow;
shades.onBeforeShadow = function (...a) { cull.apply(this, a); if (this._multiDrawCount) drawn.calls++; for (let i = 0; i < this._multiDrawCount; i++) drawn.triangles += this._multiDrawCounts[i] / 3; };
const garden = g.foliage.living[0], costs = { size: garden.size };
g.player.god = true;
/** Detail levels for a camera that arrived here a while ago. */
const settle = (from, at) => {
  const F = new V(at[0] - from[0], at[1] - from[1], at[2] - from[2]).normalize();
  garden.update(1 / 60, new V(), [], F);
  for (let i = 0; i < 3; i++) garden.update(1, new V(...from), [], F);
};
for (const [name, { from, at }] of Object.entries(VIEWS)) {
  if (globalThis.ONLY && !ONLY.includes(name)) continue;
  p.pose([from[0], from[1] - 1.62, from[2]], at);
  p.camera(from, at);
  p.clearRobots();
  p.step(0.4);
  settle(from, at); // the player may have fallen out of the pose by now
  g.spark.visible = false;
  drawn.triangles = drawn.calls = 0;
  p.render();
  const shadows = drawn.triangles, shadowCalls = drawn.calls;
  const all = c.render();
  garden.root.visible = false; p.render(); const bare = c.render(); garden.root.visible = true; p.render(); c.render();
  costs[name] = { triangles: all.triangles - all.shadowTriangles - bare.triangles + bare.shadowTriangles, shadows, shadowCalls, total: all.triangles, pull: +garden.pull.toFixed(2) };
  await shot(name);
  p.camera();
  g.spark.visible = true;
}
if (globalThis.SWEEP) {
  // Every way a player can face along the Heart's routes and up the ladders: what is the most the plants ever draw?
  const { routes } = await (await fetch('/src/levels/hydroponics/playtest.json')).json();
  const stands = [...Object.entries(routes).filter(([k]) => k.startsWith('heart-')).flatMap(([, r]) => r), ...[4, 9, 14, 19, 23].flatMap((y) => [0, 90, 180, 270].map((a) => [100 + 3.6 * Math.cos(a * Math.PI / 180), 14.8 + y, -56 + 3.6 * Math.sin(a * Math.PI / 180)]))];
  let worst = { triangles: 0 };
  for (const [x, y, z] of stands) for (let a = 0; a < 8; a++) {
    const yaw = a * Math.PI / 4, from = [x, y + 1.62, z], at = [x + Math.cos(yaw) * 5, y + (y > 19.5 ? -1.5 : 1.2), z + Math.sin(yaw) * 5];
    p.pose([x, y, z], at); p.camera(from, at);
    settle(from, at);
    p.render(); const all = c.render(); garden.root.visible = false; p.render(); const bare = c.render(); garden.root.visible = true;
    const triangles = all.triangles - all.shadowTriangles - bare.triangles + bare.shadowTriangles;
    if (triangles > worst.triangles) worst = { triangles, from, at, pull: +garden.pull.toFixed(2) };
  }
  p.camera(); costs.worst = worst;
}
const t = performance.now(), V0 = new V(110, 21.4, -71.6), F = new V(-0.39, 0, 0.92);
for (let i = 0; i < 200; i++) garden.update(1 / 60, V0, [], F);
costs.msPerUpdate = +((performance.now() - t) / 200).toFixed(3);
return costs;
