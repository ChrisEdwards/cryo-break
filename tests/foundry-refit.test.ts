import { it, expect } from 'vitest';
import { Vector3 } from 'three';
import { walk, type Point } from '../src/dev/playtest';
import { LevelBuilder, JUMP_HEADROOM } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { foundryRefit } from '../src/levels/foundry-refit';
import * as L from '../src/levels/foundry-refit/layout';
import config from '../src/levels/foundry-refit/playtest.json';
import { lone } from './lone-player';
import { T } from '../src/tuning';

it('keeps both triangles of each curved tread facing the same way, even at flared ends', () => {
  const turn = ([x, z]: L.Point, [u, v]: L.Point, [a, b]: L.Point) => (u - x) * (b - z) - (v - z) * (a - x);
  for (const [name, path] of Object.entries({
    channel: L.channel,
    tunnel: L.tunnel,
    store: L.store,
    line: L.line,
    pit: L.pit,
    trench: L.trench,
    crib: L.cribSlope,
  })) {
    const sign = Math.sign(turn(path[0].left, path[1].left, path[0].right));
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const corners = [a.left, b.left, b.right, a.right];
      for (let j = 0; j < 4; j++)
        expect(turn(corners[j], corners[(j + 1) % 4], corners[(j + 2) % 4]) * sign, name + ' ' + i).toBeGreaterThan(0);
    }
  }
});

it('keeps the views, overhead clearance and continuous routes from the riser to the lift', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    const b = new LevelBuilder(physics);
    foundryRefit.build(b);
    physics.step();
    for (const [from, to] of L.views) {
      const eye = new Vector3(...from);
      eye.y += T.player.eye;
      expect(physics.los(eye, new Vector3(...to)), String(from)).toBe(true);
    }
    for (const { left, right, y } of [...L.tunnel, ...L.channel]) {
      for (const offset of [0.18, 0.5, 0.82]) {
        const point = new Vector3(...L.feet(left, y + 0.05)).lerp(new Vector3(...L.feet(right, y + 0.05)), offset);
        expect(physics.ray(point, new Vector3(0, 1, 0), JUMP_HEADROOM - 0.05, Q_WORLD), point.toArray().join()).toBeNull();
      }
    }
    const { body } = lone(physics);
    const r = config.routes;
    for (const [stock, repair] of [
      [r.trench, r.low],
      [r.racks, r.store],
    ]) {
      const path = [
        ...r['channel-control'],
        ...r['control-stock'],
        ...stock,
        ...r.crib,
        ...r.ring.slice(0, 7),
        ...r['blue-link'],
        ...r.blue,
        ...repair,
        ...r.bay.slice(0, 2),
        ...r.tunnel,
        ...r.lift,
      ] as Point[];
      body.place(new Vector3(...L.start));
      const result = walk(body, path);
      expect(result, JSON.stringify(result)).toMatchObject({ ok: true });
    }
  } finally {
    physics.world.free();
  }
});
