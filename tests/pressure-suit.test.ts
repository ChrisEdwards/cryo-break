import * as THREE from 'three';
import { expect, it } from 'vitest';
import { pressureArm, suitMaterials } from '../src/render/pressure-suit';
import { ClimbHands } from '../src/render/climb-hands';
import { Player } from '../src/game/player';
import type { Game } from '../src/game/game';

it('keeps both gloves finite from open palm through the three grip sizes', () => {
  const fabric = suitMaterials();
  for (const side of [-1, 1]) {
    const arm = pressureArm(side, fabric);
    for (const radius of [0.021, 0.034, 0.051]) for (const bend of [0, 0.5, 1]) {
      arm.curl(bend, radius);
      arm.hand.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        for (const attr of ['position', 'normal']) {
          expect(o.geometry.getAttribute(attr).array.every(Number.isFinite)).toBe(true);
        }
      });
    }
  }
});

it('keeps the sleeve ends behind the camera through a valve turn and retracts both hands', () => {
  const vm = new THREE.PerspectiveCamera(62), world = new THREE.PerspectiveCamera();
  const hands = new ClimbHands(vm), player = new Player({} as Game);
  for (const fov of [40, 100]) for (const pitch of [-1.3, 0, 1.3]) {
    world.fov = fov;
    world.rotation.x = pitch;
    const center = new THREE.Vector3(0, 0, -1).applyQuaternion(world.quaternion);
    for (let i = 0; i <= 16; i++) {
      hands.update(player, world, { kind: 'valve', rotation: world.quaternion, center, progress: i / 16 }, 0.1);
      vm.updateMatrixWorld();
      for (const arm of vm.children) {
        expect(arm.visible).toBe(true);
        const upper = arm.children[2];
        const end = upper.localToWorld(new THREE.Vector3(0, -0.3, 0));
        expect(end.z).toBeGreaterThan(0.1);
      }
    }
  }
  hands.update(player, world, null, 0.5);
  expect(vm.children.every(arm => !arm.visible)).toBe(true);
});
