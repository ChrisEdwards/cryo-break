// The Heart's plants: the reference poses, 1 m close-ups, and what the plants alone cost in each.
//   npm run playtest -- hydroponics --run scripts/playtests/garden.js --size 1600x900 --out playtest-out/garden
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
for (const [name, { from, at }] of Object.entries(VIEWS)) {
  if (globalThis.ONLY && !ONLY.includes(name)) continue;
  p.pose([from[0], from[1] - 1.62, from[2]], at);
  p.camera(from, at);
  p.clearRobots();
  p.step(0.6);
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
const t = performance.now(), V0 = new V(110, 21.4, -71.6), F = new V(-0.39, 0, 0.92);
for (let i = 0; i < 200; i++) garden.update(1 / 60, V0, [], F);
costs.msPerUpdate = +((performance.now() - t) / 200).toFixed(3);
return costs;
