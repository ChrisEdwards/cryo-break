// One picture of each living plant in the garden lab, and what each detail level costs.
//   npm run playtest -- garden-lab --run scripts/playtests/garden-lab.js --sheet --size 640x640
//   'bed' is a planted bed, for picture GH5.
//   some of them, from further off: -e 'globalThis.KINDS = ["fig"]; globalThis.AWAY = 9' before --run
const { PLINTHS, BED } = await import('/src/dev/garden-lab.ts');
const { kindOf } = await import('/src/render/foliage-living/species.ts');
const { plantModel } = await import('/src/render/foliage-living/mesh.ts');
const costs = {};
p.pose([0, 0, 16], [0, 1, 0]);
for (const { kind, x, z, top } of PLINTHS) {
  if (globalThis.KINDS && !KINDS.includes(kind)) continue;
  const { height, hangs } = kindOf(kind), { sphere } = plantModel(kind, 0), r = Math.max(0.35, sphere.radius);
  const away = globalThis.AWAY ?? r * 1.05 + 0.12, cy = top + (hangs ? -height / 2 : sphere.center.y), low = globalThis.LOW ?? 0.45;
  const eye = [x + (hangs ? 0.5 + away * 0.92 : away * 0.55), cy + away * low * (hangs ? 0.2 : 1), z + away * (hangs ? 0.4 : 0.75)];
  p.pose([eye[0], 0, eye[2]], [x, cy, z]);
  p.camera(eye, [x + (hangs ? 0.5 : 0), cy, z]);
  g.spark.visible = false;
  g.foliage.update(0.4, new V(...eye), [], null);
  await shot(kind);
  p.camera();
  costs[kind] = plantModel(kind, 0).levels.map((l) => l.index.count / 3).join('/');
}
if (!globalThis.KINDS || KINDS.includes('bed')) {
  const [x0, x1, , z1, top] = BED, x = (x0 + x1) / 2, eye = [x + 0.6, top + 0.85, z1 + 2.5];
  p.pose([eye[0], 0, eye[2]], [x, top, z1]);
  p.camera(eye, [x, top + 0.25, z1 - 0.5]);
  g.spark.visible = false;
  g.foliage.update(0.4, new V(...eye), [], null);
  await shot('bed');
  p.camera();
}
return costs;
