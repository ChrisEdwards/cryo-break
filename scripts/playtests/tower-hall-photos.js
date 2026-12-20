// npm run playtest -- hydroponics --run scripts/playtests/tower-hall-photos.js --size 960x540
const { spots } = await (await fetch('/src/levels/hydroponics/playtest.json')).json();
const frames = {};
g.player.god = true;
async function capture(name, pose = spots[name]) {
  p.pose(pose.from, pose.at);
  p.step(0.5);
  p.render();
  // Lamp shadows refresh in turn and are counted apart from the picture's budget.
  const frame = c.render(), calls = frame.calls - frame.shadowCalls, triangles = frame.triangles - frame.shadowTriangles;
  if (calls > 300 || triangles > 1_500_000) throw new Error(name + ' exceeded the render budget');
  frames[name] = { calls, triangles };
  g.vmScene.visible = g.spark.visible = false;
  await shot(name);
  g.vmScene.visible = g.spark.visible = true;
}

await capture('th1');
p.clearRobots();
for (const name of ['th2', 'th3', 'th8']) await capture(name);
p.pose(spots['east-deck'].from, spots['east-deck'].at);
c.emit('tower-hall-return');
if (!g.sealed.has('tower-hall-shutter')) throw new Error('TH4 requires the locked return fight');
await capture('th4');
await capture('return-ice');
await capture('return-runoff', spots.th3);
return frames;
