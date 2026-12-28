// foundry-refit compare=lb3,lb4 --size 1080x720 --run scripts/playtests/inspection-plates.js
// Use the documentation photos' 3:2 frame and a longer lens. LB1/2 retain the player lens.
const { spots } = await (await fetch('/src/levels/foundry-refit/playtest.json')).json();
const fov = g.camera.fov,
  frames = {};
p.clearRobots();
g.flags.add('bay_clear');
p.pose([-67, -3, -114], [-64, -1.32, -117]);
p.step(4);
g.spark.visible = false;
try {
  for (const code of ['lb3', 'lb4']) {
    const {
      from: [x, y, z],
      at,
    } = spots[code];
    p.camera([x, y + 1.62, z], at);
    g.camera.fov = 32.6;
    g.camera.updateProjectionMatrix();
    for (let i = 0; i < 10; i++) p.render();
    const f = c.render();
    frames[code] = [f.calls - f.shadowCalls, f.triangles - f.shadowTriangles];
    await shot(code);
  }
} finally {
  p.camera();
  g.spark.visible = true;
  g.camera.fov = fov;
  g.camera.updateProjectionMatrix();
}
return frames;
