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

it('keeps the inspection model on its castors, fully surfaced and within the dolly clearance', async () => {
  const { orbital } = await import('../src/levels/foundry-refit/orbital');
  const { orbitalSkin } = await import('../src/levels/foundry-refit/orbital-skin');
  const { station } = await import('../src/levels/foundry-refit/inspection-layout');
  const root = orbital();
  root.position.y = station[1] + 3;
  const bounds = new Box3().setFromObject(root);
  expect(bounds.min.y).toBeCloseTo(0, 2);
  expect(bounds.max.y).toBeCloseTo(2.73, 2);
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(3.6, 1);
  expect(root.children.length).toBeLessThanOrEqual(10);
  expect(orbitalSkin.layout().density).toBeGreaterThan(200);
  for (const mesh of root.children as Mesh[]) {
    for (const a of Object.values(mesh.geometry.attributes)) expect(a.array.every(Number.isFinite)).toBe(true);
  }
});
