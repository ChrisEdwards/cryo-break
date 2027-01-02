// foundry-refit --fight --sheet --run scripts/playtests/porter.js
p.unlock(); p.clearRobots(); g.guide.cancelAll();
g.script.hostilitiesHeld = () => false;
p.pose([-46, 0.04, -9], [-46, 1, -17]);
const porter = g.spawnEnemy('porter', new V(-46, 0, -17), true, undefined, false);
const frames = [];
for (const dt of [0.22, 0.57, 0.34, 0.26, 0.12, 0.28, 0.76, 0.4]) {
  p.step(dt);
  const { x, y, z } = porter.pos;
  frames.push([porter.mode, z.toFixed(2), g.player.pos.z.toFixed(2)]);
  if (frames.length >= 4) p.camera([x+4, y+1.65, z+2.7], [x,y+1,z+0.5]);
  await shot(frames.length + '-' + porter.mode);
}
p.camera();
c.give();
for (const weapon of ['pulse', 'wrench']) {
  p.clearRobots();
  g.player.pinImmuneUntil = 0;
  g.weapons.select(weapon);
  p.pose([-46, 0.04, -9], [-46, 1.3, -17]);
  const unit = g.spawnEnemy('porter', new V(-46, 0, -17), true, undefined, false);
  p.step(1.58);
  if (unit.mode !== 'pin') throw Error(weapon + ' missed the pin ' + unit.mode);
  await shot(weapon + '-pinned');
  g.player.yaw += Math.PI / 2; // even a missed shot or swing should free you
  const before = g.weapons.attacks;
  p.step(0.07, { fire: true });
  p.step(0.05);
  if (before === g.weapons.attacks || !g.restraint.allows('move')) throw Error(weapon + ' failed to escape');
  frames.push([weapon, unit.mode]);
}
return frames;
