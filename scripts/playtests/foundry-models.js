// hydroponics --size 1600x900 --out /tmp/studies --run scripts/playtests/foundry-models.js
const T = await import('/node_modules/three/build/three.module.js');
const { castingLadle } = await import('/src/levels/foundry-refit/ladle.ts');
const { bigPump } = await import('/src/levels/hydroponics/pump-machines.ts');
const { ringMaterial } = await import('/src/render/materials/ring.ts');
const rig = new T.Group();
rig.position.set(0, 700, 0);
g.scene.add(rig);
g.scene.fog = null;
g.scene.background = new T.Color(0x273543);
const key = new T.DirectionalLight(0xffefdc, 3.4),
  fill = new T.DirectionalLight(0xc0e4ff, 2.5);
for (const [light, pos] of [
  [key, [7, 9, 4]],
  [fill, [-5, 3, -6]],
]) {
  light.position.set(...pos);
  rig.add(light, light.target);
}
rig.add(new T.HemisphereLight(0xfff5ee, 0xbac0d0, 0.93));
const model = castingLadle(),
  ref = new T.Mesh(
    bigPump({ w: 5, l: 5, h: 11, seed: 2, tag: 'P-02', riser: 1.57, reach: 12, ladder: 0 }).bake(),
    ringMaterial(),
  );
const results = {};
for (const [name, obj, y, z] of [
  ['ladle', model, 8, -4],
  ['pump', ref, 5.5, 0],
]) {
  obj.position.set(0, -y, -z);
  rig.add(obj);
  let draws = 0,
    tris = 0;
  obj.traverse((o) => {
    if (o.isMesh) {
      draws++;
      tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    }
  });
  results[name] = { draws, tris };
  for (const [view, x, h, d] of [
    ['pit', 0, -9.4, 15.4],
    ['window', 24, -8.18, 27],
    ['east', 21, -10, 4],
    ['west', -21, -10, 4],
  ]) {
    p.camera([x, 700 + h, d], [0, 700, 0]);
    p.render();
    await shot(name + '-' + view);
  }
  rig.remove(obj);
}
return results;
