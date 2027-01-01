// foundry-refit --sheet --run scripts/playtests/loft-secret.js
// The night shift's hideaway in the Ingot Gallery, by input alone: up the far side of the last rack (centre and both edges of the rungs),
// along the board, over to the loft by an early jump, a late one and a walk-off, the secret counted once, and down again by every side.
p.unlock(); p.clearRobots();
const pl = g.player, at = pl.pos; pl.god = true;
const need = (ok, what) => { if (!ok) throw Error(what + ' at ' + at.toArray().map((v) => +v.toFixed(2))); };
const up = g.level.ladders.find((l) => Math.abs(l.top.y - 7.2) < 0.01);
need(up, 'no rungs');
const face = Math.atan2(up.out.x, up.out.z), aim = (x, z) => Math.atan2(at.x - x, at.z - z);
const climb = (side) => {
  pl.teleport(up.base.clone().addScaledVector(up.out, 0.8).addScaledVector(up.side, side).setY(2.03), face); p.step(0.1);
  let t = 0;
  for (; (at.y < 7.18 || pl.climb.active) && t < 9; t += 1 / 60) p.step(1 / 60, { keys: ['KeyW'] });
  need(at.y > 7.17 && !pl.climb.active, 'climb ' + side);
  return +t.toFixed(1);
};
const out = { climb: [], over: {}, down: [] };
for (const side of [-0.45, 0, 0.45]) out.climb.push(climb(side));
p.step(0.3, { keys: [] }); await shot('on the rack');
for (const [how, keys] of [['jump early', ['KeyW', 'Space']], ['jump late', ['KeyW', 'Space']], ['walk off', ['KeyW']]]) {
  climb(0);
  // Turn along the board and go.
  let t = 0, jumped = false;
  for (; t < 4 && !(pl.grounded && at.y < 6); t += 1 / 60) {
    pl.yaw = aim(-67.5, 16);
    const edge = at.z < (how === 'jump early' ? 20.9 : 19.9);
    p.step(1 / 60, { keys: edge && !jumped ? keys : ['KeyW'] });
    if (edge) jumped = true;
    if (at.z < 15.4) break;
  }
  p.step(0.8);
  out.over[how] = at.toArray().map((v) => +v.toFixed(1));
  if (how === 'walk off') continue; // may fall short: the floor is there to try again from
  need(Math.abs(at.y - 5.35) < 1.1 && at.z < 16.7, how);
}
need(g.stats.secrets.has('night-shift') && g.stats.secrets.size === 1, 'not counted');
for (const [name, from, look] of [['in', [-66.6, 5.36, 14.9], [-65.4, 6.2, 11]], ['table', [-65.9, 5.36, 12.7], [-65.2, 5.9, 11.1]], ['far', [-69, 5.36, 14], [-74.7, 6, 12.6]], ['bed', [-67.3, 5.36, 13.2], [-69.2, 5.6, 11.2]]]) { p.pose(from, look); await shot(name); }
// Every way off.
for (const [x, z] of [[-67, 20], [-70, 20], [-60, 13], [-60, 15.5], [-72, 20]]) {
  pl.teleport(new V(-67.5, 5.4, 14.4), 0); pl.yaw = aim(x, z); p.step(0.1);
  let t = 0; for (; t < 5 && at.y > 2.5; t += 1 / 30) { pl.yaw = aim(x, z); p.step(1 / 30, { keys: Math.floor(t * 2) % 2 ? ['KeyW', 'Space'] : ['KeyW'] }); }
  need(at.y < 2.5, 'kept on the way to ' + [x, z]); out.down.push(+t.toFixed(1));
}
return out;
