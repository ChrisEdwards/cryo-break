import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { LevelBuilder, type V3 } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { buildLevel1 } from '../src/levels/wake-cycle/build';

describe('the Grand Atrium', () => {
  let physics: Physics, b: LevelBuilder;
  beforeAll(async () => { physics = new Physics(); await physics.init(); b = new LevelBuilder(physics); buildLevel1(b); physics.step(); }, 60000);
  const CZ = -81, down = new Vector3(0, -1, 0);

  // Its colliders are the old hall's and its floors are the kit's: they can come apart without anything looking wrong from the door.
  it('draws a floor facing up wherever you can stand: the deck, the well, the bridges, the dais, the walk and the ramps', () => {
    const cells = new Map<string, number[][]>(), key = (x: number, z: number) => `${Math.floor(x)} ${Math.floor(z)}`;
    for (const [mat, list] of b.geometry()) if (!/^(decal|emi_)|lens|leaf|stars/.test(mat)) for (const g of list) {
      const p = g.getAttribute('position'), index = g.index, n = index ? index.count : p.count;
      const v = (i: number): V3 => { const k = index ? index.getX(i) : i; return [p.getX(k), p.getY(k), p.getZ(k)]; };
      for (let i = 0; i < n; i += 3) {
        const [a, c, d] = [v(i), v(i + 1), v(i + 2)], up = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]);
        if (up < 1e-7 || Math.max(a[1], c[1], d[1]) > 7) continue;
        const xs = [a[0], c[0], d[0]], zs = [a[2], c[2], d[2]];
        if (Math.max(...xs) < -21 || Math.min(...xs) > 21 || Math.max(...zs) < -102 || Math.min(...zs) > -60) continue;
        for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) {
          const cell = key(x, z); if (!cells.has(cell)) cells.set(cell, []); cells.get(cell)!.push([...a, ...c, ...d]);
        }
      }
    }
    const drawn = (x: number, z: number) => (cells.get(key(x, z)) ?? []).flatMap(([ax, ay, az, cx, cy, cz, dx, dy, dz]) => {
      const den = (cz! - dz!) * (ax! - dx!) + (dx! - cx!) * (az! - dz!), u = ((cz! - dz!) * (x - dx!) + (dx! - cx!) * (z - dz!)) / den, w = ((dz! - az!) * (x - dx!) + (ax! - dx!) * (z - dz!)) / den;
      return u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6 ? [u * ay! + w * cy! + (1 - u - w) * dy!] : [];
    });
    const holes: string[] = []; let looked = 0;
    for (const from of [9, 5.4]) for (let x = -19.4; x < 19.5; x += 0.37) for (let z = CZ - 19.4; z < CZ + 19.5; z += 0.37) {
      if (Math.abs(x) + Math.abs(z - CZ) > 35) continue;
      const hit = physics.ray(new Vector3(x, from, z), down, 12, Q_WORLD); if (!hit || hit.normal.y < 0.6) continue;
      const floor = hit.point.y;
      // The top of a crate or a console is not a floor: floors are level at four heights, or they slope.
      if (hit.normal.y > 0.999 && ![-2.4, 0, 1.2, 6].some((y) => Math.abs(floor - y) < 0.06)) continue;
      // Where a body can't stand, against a wall or under something low, nothing need be drawn.
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, w]) => physics.ray(new Vector3(x, floor + 0.9, z), new Vector3(u, 0, w), 0.4, Q_WORLD))) continue;
      looked++;
      // Under the treads of the well and the dais's stairs the collider is one smooth slope.
      const slack = Math.hypot(x, z - CZ) < 11.05 || (floor > 0.05 && floor < 1.15) ? 0.26 : 0.1;
      if (!drawn(x, z).some((h) => Math.abs(h - floor) < slack)) holes.push(`${x.toFixed(1)}, ${floor.toFixed(2)}, ${z.toFixed(1)}`);
    }
    expect(looked).toBeGreaterThan(12000);
    expect(holes).toEqual([]);
  });
});
