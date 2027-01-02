// foundry-refit --fight --sheet --run scripts/playtests/attendant.js
p.unlock(); p.clearRobots(); g.guide.cancelAll();
g.script.hostilitiesHeld = () => false;
p.pose([-46, 0.04, -9], [-46, 4, -14]);
const robot = g.spawnEnemy('attendant', new V(-46, 5, -17), true, undefined, false);
robot.rail = [new V(-46, 6, -17), new V(-46, 6, -6)];
const frames = [];
for (const dt of [0.23, 0.55, 0.32, 0.51, 0.36, 0.34, 0.49, 0.32, 7.23, 0.36, 0.43, 0.35]) {
  p.step(dt);
  const { y, z } = robot.pos;
  frames.push([robot.mode, y.toFixed(2), z.toFixed(2)]);
  if (frames.length >= 3) p.camera([-40.5, 2.2, -8], [-46, frames.length >= 6 && frames.length <= 8 ? 0.9 : 2.5, -10]);
  await shot(String(frames.length).padStart(2, '0') + '-' + robot.mode);
}
return frames;
