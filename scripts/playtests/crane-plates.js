// npm run -s playtest -- foundry-refit --run scripts/playtests/crane-plates.js --size 1600x900 --out <dir>
// A few of them: -e "globalThis.only=['CB1','CB2']"
p.clearRobots();
g.flags.add('casting_clear');
p.pose([-37.5, 18.4, -3.1]);
g.spark.visible = false;
const eye = 1.62,
  walk = 18.4 + eye,
  beam = 23.1 + eye,
  cab = 16 + eye;
const { stairPoint: st } = await import('/src/levels/foundry-refit/layout.ts');
const review = {
  ST3: [st(7.6, 11.82, -1.4), st(-5, 12.2, -1.2)],
  ST5: [st(-6.2, 20.02, 3.4), st(-8, 17.6, -2.6)],
  ST6: [st(-3.4, 14.4, -0.85), st(-6.2, 10.4, -0.4)],
  ST4: [st(-7.7, 3.62, 2.6), st(2, 6.2, -2.2)],
  ST1: [
    [-48, 1.62, -19.5],
    [-43, 11.8, 3.8],
  ],
  ST2: [
    [-40.3, 5.75, 4.4],
    [-49.8, 11.6, 5.85],
  ],
  WH1: [
    [-21.94, 19.55, -24.94],
    [-20, 19.43, -28.56],
  ],
  WH2: [
    [-21.35, 20.02, -30.6],
    [-20.15, 19.75, -29.6],
  ],
  BR1: [
    [-26, 1.62, -15],
    [-51, 23, -30],
  ],
  BR2: [
    [-35, 24.72, -30],
    [-60, 22.2, -29.5],
  ],
  CB1: [
    [-78.7, 18.95, -35.2],
    [-72.6, 17.62, -30.3],
  ],
  CB2: [
    [-73.83, cab, -29.96],
    [-71.44, 16.94, -28.68],
  ],
  BT3: [
    [-85.3, 1.62, -32.9],
    [-87.45, 0.6, -33.0],
  ],
  BT1: [
    [-85.49, 1.62, -31.85],
    [-87.38, 0.55, -33.1],
  ],
  BT2: [
    [-75.65, 1.62, -33.1],
    [-87.5, 1.1, -33.1],
  ],
  CB3: [
    [-72.82, cab, -28.56],
    [-89, 2, -30],
  ],
  CB4: [
    [-70.75, cab, -30.0],
    [-73.3, 16.95, -28.2],
  ],
  CB5: [
    [-73.0, cab, -28.75],
    [-72.0, 16.9, -30.5],
  ],
  CB7: [
    [-76.5, cab, -31.6],
    [-68.5, 16.6, -29.9],
  ],
  CB6: [
    [-62, 1.62, -44],
    [-72, 17.5, -29.5],
  ],
};
const views = globalThis.legacyCrane
  ? {
      CW1: [
        [-37.5, walk, -3.1],
        [-57, 7, -32],
      ],
      CW2: [
        [-24.27, walk, -17.07],
        [-32, 17, -39],
      ],
      CW3: [
        [-32, beam, -30],
        [-72, 21.7, -30],
      ],
      CW4: [
        [-55.2, beam, -25.88],
        [-59.1, 10, -26.75],
      ],
      CW5: [
        [-73.36, cab, -29.61],
        [-89, 2, -30],
      ],
      CW6: [
        [-69.62, cab, -31.35],
        [-51, 9, -24],
      ],
      CW7: [
        [-29.652, walk, -7.73],
        [-28.35, 12.6, -13.44],
      ],
      // Clip the roof and near wall at the lens. Keep the entire runway and its supports.
      plan: [[-52, 86, -30], [-52, 0, -30.0001], 60],
      level: [[-52, 18.6, 60], [-52, 18.6, -30], 86.9],
    }
  : review;
const masks = g.zoneMeshes.map((mesh) => mesh.layers.mask);
const { camera } = g,
  zoom = camera.zoom,
  near = camera.near,
  cost = {};
try {
  for (const [k, [from, at, cut]] of Object.entries(views)) {
    if (globalThis.only && !globalThis.only.includes(k)) continue;
    // Light selection follows the player. For the lean over the ladle stand inside the guard.
    if (!cut) p.pose([from[0], from[1] - eye, k === 'CW4' ? -27.4 : from[2]]);
    if (k === 'CW5' || k === 'CB3') {
      g.emit('freight_open');
      g.guide.cancelAll(); // the plate is from the cab
      p.step(0.93);
    }
    camera.zoom = k === 'WH1' ? 1.47 : k === 'level' ? 2.63 : k === 'plan' ? 1.23 : zoom;
    camera.near = cut ?? near;
    camera.updateProjectionMatrix();
    // For the two section cuts isolate the casting hall from the neighbouring rooms.
    if (cut) for (const mesh of g.zoneMeshes) if (mesh.userData.zone !== 'cast') mesh.layers.disable(0);
    p.camera(from, at);
    for (let i = 0; i < 20; i++) {
      p.step(1 / 60);
      p.render();
    }
    if (k === 'BT2' || k === 'BT3') {
      // Catch the button's spark by its flash.
      let fired = false;
      const flash = g.fx.flash;
      g.fx.flash = (...a) => {
        fired = true;
        return flash.apply(g.fx, a);
      };
      try {
        for (let i = 0; !fired && i < 370; i++) p.step(1 / 60);
        if (!fired) throw Error('No spark in six seconds');
        p.step(0.07);
        p.render();
      } finally {
        g.fx.flash = flash;
      }
    }
    const { calls, triangles } = c.renderer.info.render;
    cost[k] = [calls, triangles, calls - c.render().shadowCalls];
    await shot(k);
  }
} finally {
  g.zoneMeshes.forEach((mesh, i) => (mesh.layers.mask = masks[i]));
  camera.zoom = zoom;
  camera.near = near;
  camera.updateProjectionMatrix();
  p.camera();
}
return cost;
