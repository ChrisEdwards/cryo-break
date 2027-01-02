import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { JUMP_HEADROOM, LevelBuilder, type V3 } from '../src/game/level';
import { G_ENEMY, Physics, RAPIER } from '../src/game/physics';
import { habitation } from '../src/levels/habitation';
import * as L from '../src/levels/habitation/layout';
import { COMMONS_ROUTES, DINING_ROUTES, TERMINAL_ROUTES, WALLS_ROUTES } from '../src/levels/habitation/navigation';
import { clearFooting, groundNavigation } from '../src/levels/hydroponics/ground-navigation';

const at = (p: V3) => new Vector3(...p);
const rooms = { dining: DINING_ROUTES, commons: COMMONS_ROUTES, walls: WALLS_ROUTES, terminal: TERMINAL_ROUTES };
/** The smallest walker and the biggest: both have to get everywhere. */
const BODIES = { crawler: { radius: 0.34, half: 0, centre: 0.36, speed: 6.8 }, porter: { radius: 0.62, half: 0.42, centre: 1.06, speed: 6 } };

describe('Habitation: robot routes', () => {
  let physics: Physics, controller: RAPIER.KinematicCharacterController, level: LevelBuilder;
  beforeAll(async () => {
    physics = new Physics();
    await physics.init();
    const noop = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: noop, strokeRect: noop, fillText: noop, measureText: () => ({ width: 0 }) }) }) });
    habitation.build(level = new LevelBuilder(physics));
    vi.unstubAllGlobals();
    physics.step();
    controller = physics.world.createCharacterController(0.03); // as Game.enemyCC
    controller.setUp({ x: 0, y: 1, z: 0 });
    controller.enableAutostep(0.5, 0.2, false);
    controller.enableSnapToGround(0.4);
    controller.setMaxSlopeClimbAngle(50 * Math.PI / 180);
  });

  it.each(Object.entries(rooms))('a clear line along every leg: %s', (_, paths) => {
    const blocked = paths.flatMap((path) => path.slice(1).flatMap((b, i) => [[path[i], b], [b, path[i]]] as [V3, V3][]))
      .filter(([a, b]) => !clearFooting(physics, at(a), at(b))).map(([a, b]) => `${a.map((n) => n.toFixed(1))} to ${b.map((n) => n.toFixed(1))}`);
    expect(blocked).toEqual([]);
  });

  const bodies = Object.entries(BODIES).flatMap(([kind, body]) => Object.entries(rooms).map(([room, paths]) => [kind, room, body, paths] as const));
  it.each(bodies)('brings a %s from anywhere to anywhere: %s', (_kind, _room, body, paths) => {
    const shape = physics.world.createCollider((body.half ? RAPIER.ColliderDesc.capsule(body.half, body.radius) : RAPIER.ColliderDesc.ball(body.radius)).setCollisionGroups(G_ENEMY));
    const navigate = groundNavigation(physics, paths), nodes = [...new Map(paths.flat().map((p) => [p.join(), at(p)])).values()];
    let seed = 11;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const stalled: string[] = [];
    for (let i = 0; i < 24; i++) {
      const from = nodes[Math.floor(random() * nodes.length)], to = nodes[Math.floor(random() * nodes.length)];
      const feet = from.clone().setY(from.y + 0.05), vel = new Vector3();
      let way: Vector3 | null = null, t = 0;
      for (; t < 60 * 50 && feet.distanceTo(to) > 1.3; t++) {
        if (t % 12 === 0) way = navigate(feet, to);
        const dir = way ? way.clone().sub(feet).setY(0) : new Vector3();
        vel.lerp(dir.setLength(body.speed * Math.min(1, dir.length() / 0.85)), 8 / 60);
        shape.setTranslation({ x: feet.x, y: feet.y + body.centre, z: feet.z });
        feet.add(physics.stride(controller, shape, new Vector3(vel.x / 60, -0.1, vel.z / 60)).moved);
      }
      if (t >= 60 * 50) stalled.push(`${from.toArray().map((n) => n.toFixed(1))} to ${to.toArray().map((n) => n.toFixed(1))}: stopped at ${feet.toArray().map((n) => n.toFixed(1))}`);
    }
    physics.world.removeCollider(shape, false);
    expect(stalled).toEqual([]);
  });

  it('stands every robot on a floor, or hangs it from a rail', () => {
    for (const { type, pos } of level.data.waves.flatMap((w) => w.waves.flat())) {
      if (type === 'wasp' || type === 'attendant') continue;
      const hit = physics.ray(at(pos).setY(pos[1] + 0.5), new Vector3(0, -1, 0), 3, 0xffff0001);
      expect(hit && Math.abs(hit.dist - 0.5), `${type} at ${pos}`).toBeLessThan(0.1);
    }
  });

  it('leaves room to jump everywhere a route goes', () => {
    const low = Object.values(rooms).flat(2).filter((p) => {
      const r = Math.hypot(p[0], p[2]); if (r > 28.4 && r < 31.1) return false; // in a doorway
      const hit = physics.ray(at(p).setY(p[1] + 0.3), new Vector3(0, 1, 0), JUMP_HEADROOM, 0xffff0001); return hit && hit.dist + 0.3 < JUMP_HEADROOM; });
    expect(low.map((p) => p.map((n) => n.toFixed(1)).join())).toEqual([]);
  });

  it('keeps every room inside the hull', () => {
    // radius by height above the landing: docs/station.md, scripts/station/schematic.py
    const hull: [L.Outline, number][] = [[L.receiving, 56], [L.dining, 56], [L.street, 57], [L.home, 57], [L.walls, 57], [L.terminal, 45]];
    for (const [room, r] of hull) expect(Math.max(...room.map((p) => Math.hypot(...p)))).toBeLessThan(r - 2);
  });
});
