// Both ends of the pipe between Hydroponics and the Foundry, without playing the level first. They must show one place.
//   npm run playtest -- hydroponics --sheet --size 960x540 --out /tmp/join-a --run scripts/playtests/pipe-join.js
//   npm run playtest -- foundry-refit --intro --size 960x540 --out /tmp/join-b --run scripts/playtests/pipe-join.js
const settle = () => { for (let i = 0; i < 10; i++) p.render(); };
if (g.def.id === 'foundry-refit') {
  p.step(0.44); settle(); await shot('first');
  p.step(0.8); settle(); await shot('first-later');
} else {
  const Z = await import('/src/levels/hydroponics/riser-layout.ts'), { T } = await import('/src/tuning.ts');
  p.unlock();
  const last = g.level.ladders.find((l) => Math.abs(l.top.y - Z.LAST_RUNGS_TOP) < 0.1), fades = Z.TANK_FLOOR + T.headerTank.fadeAbove;
  // The foot of the climb, where it starts to fade, and where it is black.
  for (const [name, y] of [['foot', Z.HIGH_SHELF + 0.05], ['last', fades - 0.05], ['black', fades + 2.4]]) {
    const at = last.base.clone().addScaledVector(last.out, T.climb.standOff).setY(y);
    g.player.teleport(at, Math.atan2(last.out.x, last.out.z), 0.95);
    for (let i = 0; i < 36; i++) { g.player.pos.y = y; p.step(1 / 60); } // held there: a player who slides down takes the lamps with them
    p.camera([at.x, y + 1.62, at.z], [at.x - last.out.x * 2, y + 1.62 + 2 * Math.tan(0.95), at.z - last.out.z * 2]);
    settle(); await shot(name);
    p.camera();
  }
}
