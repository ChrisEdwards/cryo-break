// The picture behind a level's loading bar, 2560x1440: the room and nothing else, its subject right of the middle, since the
// words are on the left. Show an early room, never a surprise. AT: { from: eye, at: point } to try another view.
//   npm run playtest -- hydroponics --png --size 2560x1440 --run scripts/playtests/loading-art.js
//   avifenc -s 2 -q 55 -y 420 playtest-out/hydroponics-loading.png public/loading/hydroponics.avif
const VIEWS = {
  'wake-cycle': { spot: 'at1', turn: 0.24, rise: 0.02 },
  hydroponics: { spot: 'tower-hall-entry', turn: 0.3, rise: 0.04 },
  habitation: { spot: 'commons-entry', turn: 0.2, rise: 0.06 },
  'foundry-refit': { spot: 'qc1', turn: 0.18, rise: 0.02 },
};
const view = globalThis.AT ?? VIEWS[g.def.id], { spots = {} } = await (await fetch(`/src/levels/${g.def.id}/playtest.json`)).json().catch(() => ({}));
const s = view.spot ? spots[view.spot] : view;
g.player.god = true;
if (g.def.id === 'wake-cycle') { g.weapons.give('wrench'); g.weapons.give('pulse'); } else { c.give(); p.unlock(); }
p.pose(s.from, s.at, s.yaw); p.step(3); p.clearRobots(); p.pose(s.from, s.at, s.yaw); p.step(0.2);
g.spark.visible = false; const place = g.camera.position.clone(), look = g.camera.getWorldDirection(new V()).applyAxisAngle(new V(0, 1, 0), view.turn ?? 0); look.y += view.rise ?? 0;
p.camera(place.toArray(), place.add(look).toArray());
for (let i = 0; i < 20; i++) { p.step(1 / 60); g.spark.visible = false; p.render(); } // the lamps' shadow maps are drawn a few a frame
await shot('loading'); return 'ok';
