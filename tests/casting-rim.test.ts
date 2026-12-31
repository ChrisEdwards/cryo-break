// The girder that runs round the casting floor over its doors: you land on it off the crane instead of falling through,
// you can always leave it, and no pad, dash and grab gets you up there out of the Titan's reach.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { foundryRefit } from '../src/levels/foundry-refit';
import { RIM, rimArcs } from '../src/levels/foundry-refit/casting-rim';
import * as L from '../src/levels/foundry-refit/layout';
import type { Key } from '../src/dev/playtest';
import { lone } from './lone-player';

/** (Not one of the keys a walk holds, so `Key` leaves it out.) */
const DASH = 'ShiftLeft' as Key;
let physics: Physics, b: LevelBuilder;
beforeAll(async () => {
  physics = new Physics();
  await physics.init();
  b = new LevelBuilder(physics);
  foundryRefit.build(b);
  physics.step();
}, 60000);
afterAll(() => physics.world.free());

const inward = ([x, z]: L.Point) => Math.atan2(x + 52, z + 30);
const every = (step: number) => rimArcs.tray.flatMap(([a, c]) => L.span(a + 2, c - 2, Math.ceil((c - a) / step)));

it('has no gap a body could drop through, from the wall to its lip', () => {
  for (const t of every(0.5)) for (const d of [0.3, 0.6, 0.9, 1.06, 1.25, 1.45]) {
    const [x, z] = L.hall(t, d), hit = physics.ray(new Vector3(x, 11, z), new Vector3(0, -1, 0), 3, Q_WORLD);
    // null inside a frame's own column
    if (hit) expect(hit.point.y, `${t}° ${d} m`).toBeGreaterThan(RIM.girder.top - 0.02);
    else expect(physics.embedded(new Vector3(x, 10.2, z), 0.1, 0.1, Q_WORLD), `${t}° ${d} m`).toBe(true);
  }
});

it('catches a fall from the crane, and lets you walk off it again', () => {
  const { body, player } = lone(physics);
  for (const t of every(7)) {
    const at = L.hall(t, 0.95);
    body.place(new Vector3(at[0], 14, at[1]));
    // The frames stand up through it: only start where a body fits.
    if (physics.embedded(player.pos, 0.5, 0.4, Q_WORLD)) continue;
    for (let i = 0; i < 90; i++) body.frame(0, []);
    // (One start is over the extractor duct's straps, 2 m higher.)
    expect(body.grounded && player.pos.y > 9.8 && (player.pos.y < 10.2 || t > 318 && t < 331), `${t}° fell to ${player.pos.y}`).toBe(true);
    for (let i = 0; i < 150; i++) body.frame(inward(at), i < 70 ? ['KeyW'] : []);
    expect(player.pos.y, `${t}° held at ${player.pos.toArray()}`).toBeLessThan(7.2);
  }
}, 60000);

it("can't be reached from the jump pads or the high decks, so it is no refuge from the Titan", () => {
  const { body, player } = lone(physics);
  let highest = 0;
  for (const [from, to] of L.pads) for (let wait = 10; wait < 100; wait += 3) for (const jump of [false, true]) {
    body.place(new Vector3(...from));
    body.frame(0, []);
    player.launch(new Vector3(...to));
    for (let i = 0; i < 170; i++) {
      const out = inward([player.pos.x, player.pos.z]) + Math.PI;
      body.frame(out, i >= wait ? ['KeyW'] : [], i === wait || i === wait + 20 ? [DASH] : jump && i > wait && i % 12 === 0 ? ['Space'] : []);
      if (body.grounded) highest = Math.max(highest, player.pos.y);
    }
  }
  expect(highest).toBeGreaterThan(5.9);
  expect(highest).toBeLessThan(9);
}, 60000);
