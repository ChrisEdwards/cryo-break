import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LevelBuilder, type V3 } from '../src/game/level';
import { G_ENEMY, Physics, RAPIER } from '../src/game/physics';
import { hydroponics } from '../src/levels/hydroponics';
import { COIL_ROUTES } from '../src/levels/hydroponics/coil-layout';
import { GALLERY_ROUTES } from '../src/levels/hydroponics/gallery-layout';
import { clearFooting, groundNavigation } from '../src/levels/hydroponics/ground-navigation';
import { NURSERY_ROUTES } from '../src/levels/hydroponics/nursery-layout';
import { PUMP_ROUTES } from '../src/levels/hydroponics/pump-script';
import { TANK_ROUTES } from '../src/levels/hydroponics/riser-layout';
import { towerPaths } from '../src/levels/hydroponics/tower-navigation';

const at = (p: V3) => new Vector3(...p);
const rooms: Record<string, V3[][]> = {
  Nursery: NURSERY_ROUTES, 'Pump Hall': PUMP_ROUTES, 'Tower Hall, first visit': towerPaths(false), 'Brine Gallery': GALLERY_ROUTES, 'Coil Vault': COIL_ROUTES, 'Water tank': TANK_ROUTES,
};
const CRAWLER = { radius: 0.34, centerY: 0.36, speed: 6.8 };

describe('robot routes', () => {
  let physics: Physics, controller: RAPIER.KinematicCharacterController, body: RAPIER.Collider;
  beforeAll(async () => {
    physics = new Physics();
    await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    hydroponics.build(new LevelBuilder(physics));
    vi.unstubAllGlobals();
    physics.addStaticBox(new Vector3(500, -0.5, 0), new Vector3(20, 0.5, 20)); // a plain floor, away from the level
    physics.step();
    controller = physics.world.createCharacterController(0.03); // as Game.enemyCC
    controller.setUp({ x: 0, y: 1, z: 0 });
    controller.enableAutostep(0.5, 0.2, false);
    controller.enableSnapToGround(0.4);
    controller.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    body = physics.world.createCollider(RAPIER.ColliderDesc.ball(CRAWLER.radius).setCollisionGroups(G_ENEMY));
  });

  function step(feet: Vector3, vel: Vector3) {
    body.setTranslation({ x: feet.x, y: feet.y + CRAWLER.centerY, z: feet.z });
    const { moved, run } = physics.stride(controller, body, new Vector3(vel.x / 60, -0.1, vel.z / 60));
    feet.add(moved);
    return run;
  }

  /** Drives a crawler's body the way its own skitter does, weave and all. Returns where it stopped, or null on arrival. */
  function chase(navigate: ReturnType<typeof groundNavigation>, from: Vector3, to: Vector3, phase: number) {
    const feet = from.clone().setY(from.y + 0.05), vel = new Vector3();
    let way: Vector3 | null = null;
    for (let i = 0; i < 60 * 40; i++) {
      if (feet.distanceTo(to) < 1.2) return null;
      if (i % 9 === 0) way = navigate(feet, to);
      const dir = way ? way.clone().sub(feet).setY(0) : new Vector3();
      const pace = way === to ? 1 : Math.min(1, dir.length() / 0.85);
      dir.normalize().add(new Vector3(-dir.z, 0, dir.x).multiplyScalar(Math.sin(i / 60 * 3.2 + phase) * 0.13));
      vel.lerp(dir.normalize().multiplyScalar(CRAWLER.speed * pace), 8 / 60);
      step(feet, vel);
    }
    return `${feet.toArray().map((n) => n.toFixed(1))} heading for ${way?.toArray().map((n) => n.toFixed(1))}`;
  }

  it.each(Object.entries(rooms))('gives a clear line along every leg: %s', (_, paths) => {
    const blocked: string[] = [];
    for (const path of paths) for (let i = 1; i < path.length; i++) {
      for (const [a, b] of [[path[i - 1], path[i]], [path[i], path[i - 1]]]) {
        if (!clearFooting(physics, at(a), at(b))) blocked.push(`${a} to ${b}`);
      }
    }
    expect(blocked).toEqual([]);
  });

  it.each(Object.entries(rooms))('brings a crawler from anywhere beside the routes to anywhere on them: %s', (_, paths) => {
    const navigate = groundNavigation(physics, paths), nodes = [...new Map(paths.flat().map((p) => [p.join(), at(p)])).values()];
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const stalled: string[] = [];
    for (let i = 0; i < 150; i++) {
      // Off the line, where the weave and the swarm push it.
      const start = nodes[i % nodes.length], beside = start.clone().add(new Vector3(random() - 0.5, 0, random() - 0.5));
      const to = nodes[Math.floor(random() * nodes.length)];
      const stop = chase(navigate, clearFooting(physics, start, beside) ? beside : start, to, random() * 6);
      if (stop) stalled.push(`${beside.toArray().map((n) => n.toFixed(1))} to ${to.toArray()}: stopped at ${stop}`);
    }
    expect(stalled).toEqual([]);
  });

  it('accepts the crease between a ramp and its floor, whichever face the ray reports there', () => {
    // Level for x < 0, then up one in three. A ray at x = 0 can come back with the ramp's end face.
    const crease = { los: () => true, ray: ({ x, y }: Vector3) => ({ dist: y - Math.max(0, x) / 3, normal: { y: Math.abs(x) < 0.01 ? 0.32 : 0.95 } }) };
    const level = new Vector3(-3, 0, 0), foot = new Vector3(), high = new Vector3(3, 1, 0);
    for (const from of [level, high]) expect(clearFooting(crease as unknown as Physics, from, foot)).toBe(true);
    const wall = { ...crease, ray: ({ y }: Vector3) => ({ dist: y, normal: { y: 0.32 } }) };
    expect(clearFooting(wall as unknown as Physics, level, foot)).toBe(false);
  });

  it('keeps a robot on its way up a ramp whose top it cannot see', () => {
    // Robots used to aim for the top within 0.85 m of the foot, and back at the foot from any further up.
    const flat = { los: () => true, ray: ({ x, y, z }: Vector3) => ({ dist: y, point: new Vector3(x, 0, z), normal: { y: 1 } }) };
    const lip = { ...flat, los: (a: Vector3, b: Vector3) => (a.x < 8.5) === (b.x < 8.5) };
    const navigate = groundNavigation(lip as unknown as Physics, [[[-4, 0, 0], [0, 0, 0], [9, 0, 0], [9, 0, 12]]]);
    for (let x = -0.8; x < 8.4; x += 0.2) for (const z of [-0.5, 0, 0.5]) {
      const ahead = navigate(new Vector3(x, 0, z), new Vector3(9, 0, 10))!.x - x;
      // Beside the line it may step back on to it first, but never retreats.
      expect(ahead, `at ${x.toFixed(1)}, ${z}`).toBeGreaterThan(z ? -1e-6 : 0.1);
    }
  });

  it('never loses its stride on open floor', () => {
    // Rapier drops the sideways part of some steps that also press down, and the next identical step drops it again.
    for (let i = 0; i < 200; i++) {
      const angle = i * 2.4, feet = new Vector3(500 + (i * 7.31) % 20 - 10, 0.05, (i * 3.77) % 20 - 10);
      for (let j = 0; j < 4; j++) step(feet, new Vector3());
      const vel = new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(CRAWLER.speed);
      for (let j = 0; j < 15; j++) expect(step(feet, vel), `heading ${angle}`).toBeGreaterThan(CRAWLER.speed / 60 * 0.9);
    }
  });
});
