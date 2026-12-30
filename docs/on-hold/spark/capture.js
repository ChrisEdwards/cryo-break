// Views with SPARK in his usual place, and the same views without him, for compare.py. Run by compare.sh.
const out = {}, spots = (await import(`/src/levels/${globalThis.LEVEL}/playtest.json`)).default.spots;
c.give(); g.flags.add('awake');
for (const name of globalThis.SPOTS) {
  const s = spots[name]; p.pose(s.from, s.at); p.step(1.5);
  const cam = g.camera; cam.updateMatrixWorld();
  const l = cam.worldToLocal(g.spark.position.clone()), q = g.spark.position.clone().project(cam);
  out[name] = [q.x, q.y, -l.z].map((n) => +n.toFixed(3));
  await shot(name); g.spark.visible = false; p.step(1 / 60); await shot(name + '-empty'); g.spark.visible = true;
}
return out;
