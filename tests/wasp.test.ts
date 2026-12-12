import { expect, it } from 'vitest';
import * as THREE from 'three';
import { RobotKit, Wasp } from '../src/game/enemies';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_SHOT_PLAYER, Q_WORLD } from '../src/game/physics';
import { buildLevel1 } from '../src/levels/wake-cycle/build';

it('sweeps the Wasp’s rotor envelope along the Med-Deck wall and keeps the combat hitbox centered', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    buildLevel1(new LevelBuilder(physics));
    const mat = new THREE.MeshStandardMaterial();
    const game = {
      physics, scene: new THREE.Scene(), flightCC: physics.world.createCharacterController(0.045),
      kit: new RobotKit({ robotArmor: mat, robotDark: mat, steel: mat, rubber: mat }),
    };
    const wasp = new Wasp(game as never);
    wasp.spawn(new THREE.Vector3(-15, 3.6, -85.2));
    physics.step();

    const west = new THREE.Vector3(-1, 0, 0);
    const wall = physics.ray(wasp.pos, west, 8, Q_WORLD);
    expect(wall).not.toBeNull();
    for (let i = 0; i < 45; i++) { wasp.move(west.clone().multiplyScalar(0.2)); physics.step(); }
    expect(wasp.pos.x - wall!.point.x).toBeGreaterThan(1);
    expect(wasp.pos.x - wall!.point.x).toBeLessThan(1.1);

    const startZ = wasp.pos.z;
    for (let i = 0; i < 40; i++) {
      wasp.move(new THREE.Vector3(-0.14, 0, -0.15));
      physics.step();
      const gap = physics.ray(wasp.pos, west, 2, Q_WORLD)?.dist ?? Infinity;
      expect(gap).toBeGreaterThan(0.98);
    }
    expect(wasp.pos.z).toBeLessThan(startZ - 4);

    const south = new THREE.Vector3(0, 0, 1);
    const shot = wasp.pos.clone().addScaledVector(south, -2);
    expect(physics.ray(shot, south, 3, Q_SHOT_PLAYER)?.collider.handle).toBe(wasp.collider.handle);
    shot.y += 0.7;
    expect(physics.ray(shot, south, 3, Q_SHOT_PLAYER)).toBeNull();
  } finally {
    physics.world.free();
  }
});
