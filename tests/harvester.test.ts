import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { RobotKit } from '../src/game/enemies';
import type { Game } from '../src/game/game';
import { Harvester } from '../src/game/harvester';
import { swingBody } from '../src/game/harvester-swing';
import { gripCourse, gripPath } from '../src/game/harvester-grips';
import { Physics } from '../src/game/physics';
import { BASIN_FLOOR, BASIN_ICE, towerFoot } from '../src/levels/hydroponics/tower-layout';
import { towerClimbs, towerGrips, towerIceClimbs, towerPatrol } from '../src/levels/hydroponics/tower-rails';
import { T } from '../src/tuning';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DT = 1 / 60;
const graph = gripCourse([[0, 8, 0], [1.4, 8, 0], [2.8, 8, 0]], [[0, 1], [1, 2]]);

describe('Harvester grips', () => {
  it('finds a continuous route around a blocked grip and stops at a disconnected span', () => {
    const course = gripCourse([[0, 0, 0], [1, 0, 0], [1, 0, 1], [2, 0, 0]], [[0, 1], [1, 3], [0, 2], [2, 3]]);
    expect(gripPath(course, 0, 3, (_, b) => b !== 1)).toEqual([0, 2, 3]);
    expect(gripPath(course, 0, 3, (_, b) => b !== 3)).toEqual([]);
  });

  it('can link both rail heights with every Tower Hall climb within handhold spacing', () => {
    for (const climb of [...towerClimbs, ...towerIceClimbs]) {
      expect(gripPath(towerGrips, towerPatrol[0], climb, () => true).length).toBeGreaterThan(1);
    }
    for (const [a, b] of towerGrips.links) {
      expect(new THREE.Vector3(...towerGrips.grips[a]).distanceTo(new THREE.Vector3(...towerGrips.grips[b])))
        .toBeLessThanOrEqual(T.harvester.gripSpacing + 1e-6);
    }
  });

  it('lets the Harvester mount the tower frames from the dry and iced basin floors', () => {
    const reach = T.harvester.hang + T.harvester.center;
    for (const [i, mount] of towerClimbs.entries()) {
      const [x, y, z] = towerGrips.grips[mount];
      const [ix, iy, iz] = towerGrips.grips[towerIceClimbs[i]];
      expect([ix, iz]).toEqual([x, z]);
      expect(y - reach).toBeCloseTo(towerFoot(i));
      expect(iy - reach).toBeCloseTo(towerFoot(i) === BASIN_FLOOR ? BASIN_ICE : towerFoot(i));
    }
  });

  it('passes beneath the grip pair and carries forward velocity through the bottom of the swing', () => {
    const a = v(0, 8, 0), b = v(1.4, 8, 0);
    const start = swingBody(a, b, 0), mid = swingBody(a, b, 0.5), end = swingBody(a, b, 1);
    expect(mid.y).toBeLessThan(start.y);
    expect(end.y).toBeCloseTo(start.y);
    expect(mid.x).toBeCloseTo(0.7);
    expect(swingBody(a, b, 0.51).x - mid.x).toBeGreaterThan(0.014);
  });
});

describe('Harvester in physics', () => {
  let physics: Physics, robot: Harvester, player: { pos: THREE.Vector3; eye(): THREE.Vector3; damage: ReturnType<typeof vi.fn> };
  let cryoBreak: ReturnType<typeof vi.fn>;
  const tick = (n: number) => {
    for (let i = 0; i < n && !robot.dead; i++) { robot.update(DT); physics.step(); }
  };

  beforeEach(async () => {
    physics = new Physics();
    await physics.init();
    physics.addStaticBox(v(0, -0.25, 0), v(30, 0.25, 30));
    const scene = new THREE.Scene();
    const mat = new THREE.MeshStandardMaterial();
    player = { pos: v(0, 0, 0), eye: () => player.pos.clone().add(v(0, 1.62, 0)), damage: vi.fn() };
    cryoBreak = vi.fn((e: Harvester) => e.destroy());
    const game = {
      physics, scene, enemyCC: physics.world.createCharacterController(0.03),
      kit: new RobotKit({ robotArmor: mat, robotDark: mat, steel: mat, rubber: mat }),
      player, cryoBreak, tokensInUse: () => 0, maxTokens: () => 2,
      stats: { cryo: 0 }, def: {}, onFrozen: () => {}, fx: { frostCloud: () => {} }, say: () => {},
    } as unknown as Game;
    robot = new Harvester(game);
    robot.spawn(v(0, 5.12, 0));
    robot.hold = true;
    robot.setup({ graph, climbs: [], patrol: [0, 2], groundTarget: (_, to) => to, playerTarget: () => player.pos }, 0);
    physics.step();
  });
  afterEach(() => { physics.world.free(); });

  it('swings hand over hand: one front hand always holds, and a hand that holds never slides', () => {
    const grips = () => { robot.root.updateMatrixWorld(true); return robot.root.children.filter((o) => o.name.startsWith('harvester-grip-')).slice(0, 2).map((h) => h.getWorldPosition(v(0, 0, 0))); };
    let last = grips(), swaps = 0, holder = -1, fastest = 0, when = 0;
    for (let i = 0; i < 60 * 6; i++) {
      tick(1);
      const now = grips(), moved = now.map((p, h) => p.distanceTo(last[h]));
      const still = moved.findIndex((m, h) => m < 1e-4 && Math.hypot(now[h].y - 8, now[h].z) < 1e-4);
      expect(still, `frame ${i}: no front hand is holding the beam`).toBeGreaterThanOrEqual(0);
      if (moved.filter((m) => m < 1e-4).length === 1 && still !== holder) { holder = still; swaps++; }
      if (Math.max(...moved) > fastest) { fastest = Math.max(...moved); when = i; }
      last = now;
    }
    expect(swaps).toBeGreaterThan(4);
    expect(fastest, `m in frame ${when}`).toBeLessThan(0.6);
  });

  it.each([0, 24, 40])('falls with its swing velocity and earns a single Cryo-Break if frozen after %i frames', (frames) => {
    tick(frames);
    const before = robot.pos.clone(), speed = robot.vel.x;
    robot.applyFrost(T.combat.frostThreshold);
    tick(8);
    expect(robot.pos.y).toBeLessThan(before.y);
    if (speed > 0.1) expect(robot.pos.x).toBeGreaterThan(before.x);
    expect(cryoBreak).not.toHaveBeenCalled();
    tick(150);
    expect(robot.dead).toBe(true);
    expect(cryoBreak).toHaveBeenCalledTimes(1);
    expect(robot.pos.y).toBeLessThan(0.1);
  });

  it('warns before it releases and shatters when frozen during the fall', () => {
    robot.alert();
    robot.cooldown = 0;
    tick(1);
    expect(robot.mode).toBe('warning');
    tick(8);
    expect(robot.g.scene.getObjectByName('harvester drop shadow')?.visible).toBe(true);
    expect(robot.pos.y).toBeGreaterThan(4.9);
    tick(30);
    expect(robot.mode).toBe('fall');
    robot.applyFrost(T.combat.frostThreshold);
    tick(150);
    expect(cryoBreak).toHaveBeenCalledTimes(1);
  });

  it('freezes on the ground without shattering from a resting contact', () => {
    robot.warp(v(0, 0.05, 0));
    robot.applyFrost(T.combat.frostThreshold);
    tick(60);
    expect(robot.dead).toBe(false);
    expect(cryoBreak).not.toHaveBeenCalled();
  });

  it('winds up before lunging, then hits a stationary player only once', () => {
    robot.warp(v(0, 0.06, 0));
    player.pos.set(0, 0, -4);
    robot.alert();
    robot.cooldown = 0;
    tick(14);
    expect(robot.mode).toBe('windup');
    expect(player.damage).not.toHaveBeenCalled();
    tick(43);
    expect(player.damage).toHaveBeenCalledTimes(1);
  });
});
