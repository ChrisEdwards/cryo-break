import { expect, it } from 'vitest';
import { Box3, Mesh } from 'three';
import { castingLadle } from '../src/levels/foundry-refit/ladle';

it('keeps the cold ladle between mould and crane with finite surfaces', () => {
  const root = castingLadle();
  const bounds = new Box3().setFromObject(root);
  expect(bounds.min.y).toBeLessThan(0);
  expect(bounds.min.y).toBeGreaterThan(-0.3);
  expect(bounds.max.y).toBeCloseTo(17.2, 0);
  let draws = 0;
  root.traverse(o => {
    if (!(o instanceof Mesh)) return;
    draws++;
    for (const a of Object.values(o.geometry.attributes) as { array: Float32Array }[])
      expect(a.array.every(Number.isFinite)).toBe(true);
    expect(o.material.emissive.getHex()).toBe(0);
  });
  expect(draws).toBeLessThanOrEqual(6);
});

it('turns the seeker independently of its bench at the inspection pivot', async () => {
  const { serviceSatellite } = await import('../src/levels/foundry-refit/satellite');
  const { root, eye } = serviceSatellite();
  expect(eye.position.toArray()).toEqual([0.45, 0.1, 1.55]);
  const pivot = eye.position.clone();
  eye.lookAt(3, 1, 4);
  expect(eye.rotation.y).toBeGreaterThan(0.5);
  expect(eye.position).toEqual(pivot);
  expect(root.rotation.y).toBe(0);
});
