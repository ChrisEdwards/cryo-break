import { expect, it } from 'vitest';
import { InstancedMesh, Mesh, Vector3 } from 'three';
import { Vent } from '../src/levels/foundry-refit/quench-vent';
import { SHEET } from '../src/render/materials/sheet-ice';
import { TripLight } from '../src/levels/foundry-refit/dispatch-tunnel';
import { StrippedLoaders } from '../src/levels/foundry-refit/repair-line';

it('keeps burst ice after a restart even without any static puddles', () => {
  const vent = new Vent();
  const visibleIce = () => {
    let count = 0;
    vent.traverseVisible(o => {
      if (o instanceof Mesh && o.material.name === SHEET) count++;
    });
    return count;
  };
  const flags = new Set<string>();
  vent.restore(flags);
  expect(visibleIce()).toBe(0);
  flags.add('pipe_burst');
  vent.tick(0.01);
  vent.tick(1);
  expect(visibleIce()).toBe(1);
  vent.restore(flags);
  expect(visibleIce()).toBe(1);
  vent.restore(new Set());
  expect(visibleIce()).toBe(0);
});

it('trips the tunnel from the bend towards the exit, never from the deck above', () => {
  const first = new TripLight(0, 0), last = new TripLight(3.525, 1);
  for (const light of [first, last]) {
    light.tick(10, new Vector3(-58, 0, -70));
    expect(light.material.color.b).toBeGreaterThan(0.9);
    light.tick(0.2, new Vector3(-58, -6, -70));
  }
  expect(first.material.color.b).toBeLessThan(0.05);
  expect(last.material.color.b).toBeGreaterThan(1);
  last.tick(4, new Vector3(-75, -2.5, -64));
  expect(last.material.color.b).toBeLessThan(0.05);
});

it('shares the loader frame while varying the missing shin and side panels', () => {
  const loads = new StrippedLoaders();
  const counts = loads.children.map(batch => {
    if (!(batch instanceof InstancedMesh)) throw new Error('Expected instanced assembly');
    expect(batch.instanceMatrix.array.every(Number.isFinite)).toBe(true);
    return batch.count;
  });
  expect(counts.sort()).toEqual([3, 4, 4, 6, 6]);
});
