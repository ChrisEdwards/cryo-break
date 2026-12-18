import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { audio } from '../src/audio';
import { Crawler } from '../src/game/crawler';
import { RobotKit } from '../src/game/enemies';
import type { Game } from '../src/game/game';
import { Physics } from '../src/game/physics';
import { T } from '../src/tuning';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WALL = -0.02 - T.player.radius; // the player stands against it, facing -z

async function latched(corner: boolean) {
  vi.spyOn(audio, 'play').mockImplementation(() => undefined as never);
  const physics = new Physics();
  await physics.init();
  physics.addStaticBox(v(0, -0.25, 0), v(30, 0.25, 30));
  // Level walls are hollow meshes: a robot let go inside one stays there.
  physics.addStaticTrimesh(new THREE.BoxGeometry(20, 6, 0.32).translate(0, 3, WALL - 0.16));
  if (corner) physics.addStaticTrimesh(new THREE.BoxGeometry(0.32, 6, 20).translate(WALL - 0.16, 3, 0));
  const mat = new THREE.MeshStandardMaterial(), pos = v(0, 0, 0);
  const enemyCC = physics.world.createCharacterController(0.03);
  enemyCC.enableAutostep(0.5, 0.2, false);
  enemyCC.enableSnapToGround(0.4);
  const g = {
    physics, scene: new THREE.Scene(), enemyCC, time: { now: 0 }, enemies: [],
    kit: new RobotKit({ robotArmor: mat, robotDark: mat, steel: mat, rubber: mat }),
    player: { pos, vel: v(0, 0, 0), eye: () => pos.clone().setY(1.62), forward: () => v(0, 0, -1), damage: () => {} },
    tokensInUse: () => 0, maxTokens: () => 0, fx: { addTrauma: () => {}, sparkBurst: () => {} },
  } as unknown as Game;
  const robot = new Crawler(g);
  robot.spawn(v(0, 0, 1.5));
  robot.alerted = true;
  robot.mode = 'latched';
  const tick = () => { robot.update(1 / 60); physics.step(); };
  return { physics, robot, tick };
}

describe('Crawler on the visor', () => {
  let physics: Physics;
  afterEach(() => { vi.restoreAllMocks(); physics.world.free(); });

  it.each([['a wall', false], ['a corner', true]])('springs off on the player\'s side of %s', async (_, corner) => {
    const test = await latched(corner), { robot, tick } = test;
    physics = test.physics;
    for (let i = 0; i < 200 && robot.mode === 'latched'; i++) tick();
    expect(robot.mode).not.toBe('latched');
    for (let i = 0; i < 90; i++) {
      tick();
      expect(robot.pos.z).toBeGreaterThan(WALL + robot.radius - 0.02);
      if (corner) expect(robot.pos.x).toBeGreaterThan(WALL + robot.radius - 0.02);
    }
  });
});
