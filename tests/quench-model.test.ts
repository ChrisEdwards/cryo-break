import { Group, Vector3 } from 'three';
import { quenchGun, quenchSkin } from '../src/render/quench-gun';
import { MeshStandardMaterial } from 'three';
import { T } from '../src/tuning';
import { it, expect } from 'vitest';

it('cycles the pressure sleeve without moving the launch point or changing the lob', () => {
  const steel = new MeshStandardMaterial();
  const gun = quenchGun({ steel, rubber: steel, dark: steel, hull: steel, hazard: steel, cyan: steel });
  const holder = new Group();
  holder.add(gun.group);
  const original = new Vector3(0, 0.015, -0.53).multiplyScalar(0.82).add(new Vector3(0.015, -0.02, 0.03));
  for (const count of [10, 1, 0]) {
    for (let frame = 0; frame <= 40; frame++) {
      gun.cycle(frame / 40, count);
      expect(gun.muzzle.getWorldPosition(new Vector3()).distanceTo(original)).toBeLessThan(1e-7);
    }
  }
  expect(T.quench).toMatchObject({ speed: 28, lift: 2, gravity: 14, every: 0.65 });
  expect(quenchSkin.layout().density).toBeGreaterThan(500);
});
