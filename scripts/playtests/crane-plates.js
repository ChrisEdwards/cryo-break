// Plates for the crane walk (docs/level-3/crane-walk.md): the hall from the stairs' head, the track, the beam and the cab.
// npm run -s playtest -- foundry-refit --run scripts/playtests/crane-plates.js --size 1600x900 --out <dir>
p.clearRobots(); p.step(1);
const eye = 1.62, walk = 18.4 + eye, beam = 23.1 + eye, cab = 16 + eye;
const views = {
  CW1: [[-41, walk, -1.6], [-54, 6.5, -38]],
  CW2: [[-24.6, walk, -17.5], [-62, 11, -38]],
  CW3: [[-27, beam, -37], [-72, 19, -37]],
  CW4: [[-47.5, beam, -33.9], [-52.6, 5, -32.6]],
  CW5: [[-71.6, cab, -36.6], [-89, 2.2, -30]],
  CW6: [[-71, cab, -36], [-46, 6, -29]],
};
const { info } = g.renderer ?? c.renderer ?? {}, cost = {};
for (const [k, [from, at]] of Object.entries(views)) {
  p.camera(from, at);
  for (let i = 0; i < 20; i++) { p.step(1 / 60); p.render(); }
  if (info) cost[k] = [info.render.calls, info.render.triangles];
  await shot(k);
}
p.camera();
return cost;
