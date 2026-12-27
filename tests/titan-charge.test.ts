import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { decks, feet, hall, walks, wheel } from '../src/levels/foundry-refit/layout';
import { ring } from '../src/levels/foundry-refit/pursuit';

const run = (from: Vector3, to: Vector3, max = 40) => ring.lane(from, to.clone().sub(from).setY(0).normalize(), max);
const at = (t: number, r: number) => new Vector3(...feet(wheel(t, r)));

describe("the Titan's charge on the casting floor", () => {
  it('never runs into the trench, through the wheel or through a wall, from anywhere on the ring', () => {
    for (let t = 0; t < 360; t += 7)
      for (const r of [16.6, 21, 25.6])
        for (let a = 0; a < 360; a += 11) {
          const from = at(t, r), dir = new Vector3(Math.cos(a), 0, Math.sin(a)).normalize();
          const end = from.clone().addScaledVector(dir, ring.lane(from, dir, 40).length);
          const x = end.x - ring.centre.x, z = end.z - ring.centre.z;
          expect(Math.hypot(x, z)).toBeGreaterThan(11);
          expect((x / 35.2) ** 2 + (z / 31.2) ** 2).toBeLessThan(1);
          if (z > 1) expect(Math.hypot(x, z)).toBeGreaterThan(15.4);
        }
  });
  it('ends against every walk and deck, close enough to shake all of it', () => {
    for (const [a, c] of [...walks, ...decks]) {
      const t = (a + c) / 2, stand = new Vector3(...feet(hall(t, 2)));
      const polar = (Math.atan2(stand.z - ring.centre.z, stand.x - ring.centre.x) * 180) / Math.PI;
      const from = at(polar, 17.5), lane = run(from, stand);
      expect(lane.stop, `${a}`).toBe('wall');
      expect(lane.length, `${a}`).toBeGreaterThan(4.5);
      expect(from.distanceTo(stand) - lane.length - 2, `${a}`).toBeLessThan(6);
    }
  });
  it('stops at the lip of the trench', () => expect(run(at(90, 24), at(90, 0)).stop).toBe('lip'));
  it('leads someone running round the ring along the curve, and someone standing still not at all', () => {
    const from = at(30, 21), still = ring.ahead(from, new Vector3(), 1);
    expect(still.distanceTo(from)).toBeLessThan(0.01);
    const vel = at(30.1, 21).sub(from).setLength(11), then = ring.ahead(from, vel, 1);
    expect(then.distanceTo(ring.centre)).toBeCloseTo(21, 1);
    expect(then.distanceTo(from)).toBeCloseTo(2 * 21 * Math.sin(11 / 21 / 2), 1);
  });
});
