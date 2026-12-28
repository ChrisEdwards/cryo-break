import { Group, Vector3 } from 'three';
import { quenchGun, quenchSkin } from '../src/render/quench-gun';
import { MeshStandardMaterial } from 'three';
import { reloadPose } from '../src/render/quench-pose';
import { T } from '../src/tuning';
import { it, expect } from 'vitest';

it('opens and shuts without moving the launch point or changing the lob', () => {
  const steel = new MeshStandardMaterial();
  const gun = quenchGun({ steel, rubber: steel, dark: steel, hull: steel, hazard: steel, cyan: steel });
  const holder = new Group();
  holder.add(gun.group);
  const original = new Vector3(0, 0.015, -0.53).multiplyScalar(0.82).add(new Vector3(0.015, -0.02, 0.03));
  const { seconds } = T.quench.reload;
  for (const count of [10, 1, 0]) {
    for (const t of [0, seconds]) { // it fires shut, and only shut
      gun.work(reloadPose(seconds / 2).parts, count);
      gun.work(reloadPose(t).parts, count);
      gun.group.updateWorldMatrix(true, true);
      expect(gun.muzzle.getWorldPosition(new Vector3()).distanceTo(original)).toBeLessThan(1e-7);
    }
  }
  expect(T.quench).toMatchObject({ speed: 28, lift: 2, gravity: 14 });
  expect(quenchSkin.layout().density).toBeGreaterThan(500);
});
