import { Box3, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { cleared, loaded, rackGeometry } from '../src/levels/foundry-refit/stock-rack';
import { Finish } from '../src/levels/foundry-refit/stock-finish';

// Measure the rendered blanks, including their bevels, in both distance tiers.
for (const close of [true, false])
  it(`IG4 keeps every cut supported and stamped, close=${close}`, () => {
    const g = rackGeometry(loaded, close);
    const position = g.getAttribute('position'),
      blank = g.getAttribute('blank');
    const extent = g.getAttribute('extent'),
      heat = g.getAttribute('heat');
    const parts = new Map<number, { kind: Finish; box: Box3; lot: number }>();
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      const key = blank.getW(i);
      if (!parts.has(key)) parts.set(key, { kind: extent.getW(i), box: new Box3(), lot: heat.getX(i) });
      parts.get(key)!.box.expandByPoint(point.fromBufferAttribute(position, i));
    }
    const pieces = [...parts.values()];
    for (const [kind, count, lot] of [
      [Finish.Cast, 6, 57412],
      [Finish.Round, 10, 57826],
    ]) {
      const load = pieces.filter((p) => p.kind === kind);
      expect(load).toHaveLength(count);
      for (const { box, lot: stamp } of load) {
        expect(stamp).toBe(lot);
        const centre = box.getCenter(new Vector3());
        expect(
          pieces.some(
            (p) =>
              (p.kind === Finish.Oak || p.kind === kind) &&
              Math.abs(p.box.max.y - box.min.y) < 0.005 &&
              p.box.min.x <= centre.x &&
              centre.x <= p.box.max.x &&
              p.box.min.z <= centre.z &&
              centre.z <= p.box.max.z,
          ),
        ).toBe(true);
      }
    }
    const empty = rackGeometry(cleared, close).getAttribute('heat');
    expect(empty.array.every((n) => n === 0)).toBe(true);
  });

it('keeps the same numbered heats and cleared bays in both gallery detail tiers', () => {
  const issued = new Set<number>();
  const schedule = [4, 2, 0, 4, 2, 2, 4, 0, 3, 6];
  for (const [i, count] of schedule.entries()) {
    const bay = -19 + i * 4;
    const tiers = [true, false].map((close) => {
      const geometry = rackGeometry(bay, close);
      const heat = geometry.getAttribute('heat');
      const lots = new Set<number>();
      for (let v = 0; v < heat.count; v++) {
        const stamp = heat.getX(v);
        if (stamp) lots.add(stamp);
      }
      return { lots, triangles: geometry.index!.count / 3 };
    });
    const [near, far] = tiers;
    expect(near.lots.size).toBe(count);
    expect(far.lots).toEqual(near.lots);
    expect(far.triangles).toBeLessThan(near.triangles);
    for (const lot of near.lots) {
      expect(issued.has(lot)).toBe(false);
      issued.add(lot);
    }
  }
});
