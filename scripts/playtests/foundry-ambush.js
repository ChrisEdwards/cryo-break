// foundry-refit --size 960x540 --sheet --run scripts/playtests/foundry-ambush.js
// The weighbridge ambush. Nobody shows before the plate drops, they come out one after another, and none gets stuck: once with
// the player standing in each corner of the bay. The last pass takes pictures.
const wave = () => g.waves.find((w) => w.def.id === 'ambush');
const crew = wave().stages[0], out = [];
for (const e of g.enemies) if (!crew.includes(e)) g.removeEnemy(e);
g.player.god = true;
const seen = () => crew.filter((e) => g.physics.los(g.player.eye(), e.chest)).length;
p.pose([-47.5, -6, -96.2], [-47.5, -4.7, -86]);
p.step(1);
if (seen() || crew.some((e) => !e.stowed)) throw Error('seen from the south');
await shot('before');
g.player.teleport(new V(-47.5, -5.94, -90.4), g.player.yaw, 0); // not `pose`: it lets time pass
const woke = [];
for (let t = 0; t < 4; t += 0.05) {
  p.step(0.05);
  crew.forEach((e, i) => { if (!e.stowed && woke[i] === undefined) woke[i] = +t.toFixed(2); });
  if (Math.abs(t - 1.4) < 0.01) await shot('out');
}
out.push(['woke', woke]);
if (!(woke[0] > 0.6 && woke[1] > woke[0] + 0.4 && woke[2] > woke[1] + 0.4)) throw Error('no warning ' + woke);
for (const e of crew) e.hp = e.maxHp = 1e6;
for (const [k, at] of Object.entries({ south: [-47.5, -6, -95.5], north: [-47.5, -6, -79.8], west: [-54.6, -6, -87.5], east: [-40.6, -6, -89.9], road: [-47.5, -6, -76] })) {
  p.pose(at, [-47.5, -4.7, -87.5]);
  const near = crew.map(() => 99);
  for (let t = 0; t < 14; t += 0.1) {
    p.step(0.1);
    if (g.player.pos.distanceTo(new V(...at)) > 1) g.player.teleport(new V(...at), g.player.yaw);
    crew.forEach((e, i) => { near[i] = Math.min(near[i], e.pos.distanceTo(g.player.pos)); });
  }
  out.push([k, near.map((n) => +n.toFixed(1)), crew.map((e) => e.pos.toArray().map((n) => +n.toFixed(1)))]);
  if (k === 'south') await shot('fight');
}
return out;
