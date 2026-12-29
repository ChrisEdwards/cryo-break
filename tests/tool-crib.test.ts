// The Tool Crib: every station stands clear of the wall, has its own tools, and has level floor in front of it (Chris: "No one stands
// on an angled floor").
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_MOVE_PLAYER } from '../src/game/physics';
import { foundryRefit } from '../src/levels/foundry-refit';
import { rampBeside } from '../src/levels/foundry-refit/crib-terrace';
import { crib, terraces } from '../src/levels/foundry-refit/layout';
import { DEEP, STATIONS } from '../src/levels/foundry-refit/tool-board';
import { stands } from '../src/levels/foundry-refit/tool-crib';
import { T } from '../src/tuning';

const physics = new Physics(), list = stands();
beforeAll(async () => { await physics.init(); foundryRefit.build(new LevelBuilder(physics)); physics.step(); }, 60_000);
afterAll(() => physics.world.free());

/** Metres from a point to the nearest wall line of the room. */
const toWall = (x: number, z: number) => Math.min(...crib.map(([ax, az], i) => {
  const [bx, bz] = crib[(i + 1) % crib.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}));

describe('the Tool Crib', () => {
  it.each(list.map((s) => [s.name, s] as const))('%s: out of the wall, on level floor you can stand on', (_, { at, out, y, w }) => {
    const side = [out[1], -out[0]], spot = (d: number, u: number) => [at[0] + out[0] * d + side[0] * u, at[1] + out[1] * d + side[1] * u] as const;
    // The back of the cabinet clears the wall's face and its bolted kick plate, corner to corner.
    for (const u of [-w / 2, w / 2]) expect(toWall(...spot(0.29, u))).toBeGreaterThan(0.24);
    const front = 0.29 + DEEP;
    for (const d of [0.15, 0.6, 1.1]) for (const u of [-0.45, 0, 0.45]) {
      const [x, z] = spot(front + d, u), hit = physics.ray(new Vector3(x, y + 1, z), new Vector3(0, -1, 0), 2, Q_MOVE_PLAYER);
      expect(hit && hit.point.y, `${d} out, ${u} along`).toBeCloseTo(y, 1);
    }
    const [x, z] = spot(front + 0.7, 0);
    expect(physics.ray(new Vector3(x, y + 0.1, z), new Vector3(0, 1, 0), T.player.eye + 1.35, Q_MOVE_PLAYER)).toBeNull();
  });
  it('gives every station a different trade, with its own tools', () => {
    expect(new Set(list.map((s) => s.name)).size).toBe(list.length);
    const kits = list.map((s) => STATIONS[s.name].tools(0.7).map(([kind]) => kind).join());
    expect(new Set(kits).size).toBe(kits.length);
  });
  it('lets you step on or off a platform anywhere along its edge', () => {
    for (const t of terraces) for (const { from, to, y } of t.platforms) for (let s = from; s <= to; s += 0.1)
      expect(Math.abs(y - rampBeside(t, s))).toBeLessThan(0.42); // the player walks up 0.45 m
  });
});
