// Clean plates from the reference cameras: no hands, robots or SPARK. The same poses frame the pictures in
// reference-images/hydroponics/, so a plate lies straight over its picture.
//   npm run playtest -- hydroponics compare=ph1,ph2      each beside its picture; all of them without a list
//   npm run playtest -- hydroponics --run scripts/playtests/reference.js --size 1600x900      the plates alone
const { spots } = await (await fetch('/src/levels/hydroponics/playtest.json')).json();
const codes = globalThis.ONLY ?? Object.keys(spots).filter((name) => /^(hs|ph|bg|cv|jl|sa|gh|wt|ip|th|el|nu|td|tf|hw)\d/.test(name));
const frames = {};
g.player.god = true;
/** Pictures of a room after something has happened to it. */
const after = {
  ph3: async () => { // the lake has come down
    const { DRAIN_OPEN, SUPPLY_SHUT } = await import('/src/levels/hydroponics/ring-valves.ts'), { COIL_FIGHT_CLEAR } = await import('/src/levels/hydroponics/coil-layout.ts');
    p.pose([172, 14.8, -65.3], [172, 16, -69]);
    g.flags.add(DRAIN_OPEN).add(COIL_FIGHT_CLEAR); g.emit(SUPPLY_SHUT);
    for (let i = 0; i < 70; i++) { p.step(0.2); p.clearRobots(); }
  },
};
for (const code of codes) {
  await after[code]?.();
  p.pose(spots[code].from, spots[code].at);
  p.clearRobots();
  p.step(0.6);
  p.clearRobots();
  const { from: [x, y, z], at } = spots[code];
  p.camera([x, y + 1.62, z], at); // its own lens: no hands, and no guided moment can turn it
  g.spark.visible = false;
  p.render();
  await new Promise((done) => setTimeout(done, 500)); // photographs load the first time something wearing them is drawn
  p.render();
  const frame = c.render();
  frames[code] = { calls: frame.calls - frame.shadowCalls, triangles: frame.triangles - frame.shadowTriangles };
  await shot(code);
  p.camera();
  g.spark.visible = true;
}
return frames;
