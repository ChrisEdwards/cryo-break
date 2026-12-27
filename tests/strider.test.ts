import { Vector3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Strider } from '../src/game/enemies';
import { LevelBuilder } from '../src/game/level';
import { G_PLAYER, PLAYER_CENTER, RAPIER, Physics, Q_FOOTING, Q_SHOT_ENEMY } from '../src/game/physics';
import { buildLevel1 } from '../src/levels/wake-cycle/build';
import { T } from '../src/tuning';
import { arena, v } from './hydro-arena';

afterEach(() => { vi.restoreAllMocks(); });
async function duel() {
  const a = await arena(), e = a.add(new Strider(a.g), v(0, 0, -14));
  e.alerted = true;
  const ends = () => (e.laser.root.children[0] as unknown as { material: { uniforms: Record<string, { value: Vector3 }> } }).material.uniforms;
  return { ...a, e, from: () => ends().uFrom!.value, until: (phase: string) => a.run(12, () => e.phase === phase) };
}

describe("the Strider's laser", () => {
  // It was fired from the world's origin, no longer than the wall it started in: unseen, and it never hit.
  it('leaves its own lens and reaches you', async () => {
    const { e, from, until, run } = await duel();
    expect(until('paint')).toBe(true); run(0.3);
    expect(e.laser.visible).toBe(true);
    expect(from().distanceTo(e.chest)).toBeLessThan(1.5);
    expect(e.laser.length).toBeGreaterThan(10);
  });
  it.each(['early', 'late', 'cover'])('commits after half a second in view, respecting cover (%s)', async mode => {
    const { g, e, until, run, damage } = await duel();
    Object.assign(g, { camera: { fov: 60, aspect: 16 / 9 } });
    Object.assign(g.player, { yaw: 0, pitch: 0 });
    const body = g.physics.world.createCollider(RAPIER.ColliderDesc.capsule(T.player.halfHeight, T.player.radius)
      .setTranslation(0, PLAYER_CENTER, 0).setCollisionGroups(G_PLAYER));
    g.physics.owners.set(body.handle, g.player);
    e.visibleLock = T.foundry.beamFire;
    expect(until('paint')).toBe(true);
    run(mode === 'early' ? 0.25 : 0.52);
    g.player.yaw = Math.PI;
    if (mode === 'cover') g.physics.addStaticBox(v(0, 2, -5), v(3, 2, 0.2));
    if (mode !== 'early') {
      expect(until('fire')).toBe(true);
      expect(damage).toHaveBeenCalledTimes(mode === 'late' ? 1 : 0);
      if (mode === 'cover') expect(e.laser.length).toBeLessThan(12);
      return;
    }
    run(2);
    expect(e.laser.visible).toBe(false);
    expect(e.token).toBe(false);
    expect(damage).not.toHaveBeenCalled();
    g.player.yaw = 0;
    expect(until('paint')).toBe(true);
    run(1.1);
    expect(damage).not.toHaveBeenCalled();
    expect(until('fire')).toBe(true);
    expect(damage).toHaveBeenCalledOnce();
  });
  it('hits you if you stand there, and misses you if you circle it', async () => {
    const still = await duel();
    still.until('fire'); expect(still.damage).toHaveBeenCalledOnce();
    const { g, damage, run, e } = await duel();
    let fired = 0, was = '';
    run(20, () => {
      const p = g.player.pos, way = p.clone().sub(e.pos).setY(0).normalize();
      g.player.vel.set(-way.z, 0, way.x).multiplyScalar(T.player.speed); p.addScaledVector(g.player.vel, 1 / 60);
      if (e.phase !== was) { was = e.phase; if (was === 'fire') fired++; }
    });
    expect(fired).toBeGreaterThan(2);
    expect(damage).not.toHaveBeenCalled();
  });
  it.each([['frozen', (e: Strider) => e.freeze()], ['called off', (e: Strider) => e.standDown()], ['moved', (e: Strider) => e.warp(v(5, 0, -9))]] as const)('goes out when it is %s', async (_how, stop) => {
    const { e, until } = await duel();
    until('paint'); e.update(1 / 60); stop(e);
    expect(e.laser.visible).toBe(false); expect(e.token).toBe(false); expect(e.phase).not.toBe('paint');
  });
  it('goes out when it dies, and when the shot has burnt out', async () => {
    const a = await duel();
    a.until('fire'); a.run(1.2); expect(a.e.laser.visible).toBe(false);
    a.until('paint'); a.e.destroy(); expect(a.e.laser.root.parent).toBeNull();
  });

  // Cold Storage's gantry had bars you could see through and a collider you couldn't: from its perch it never had a shot.
  it('has a clear shot from its perch over Cold Storage', async () => {
    const physics = new Physics(); await physics.init();
    const b = new LevelBuilder(physics); buildLevel1(b); physics.step();
    const perch = b.data.waves.find((w) => w.id === 'coldA')!.waves.flat().find((s) => s.type === 'strider')!.pos;
    const lens = new Vector3(perch[0] - 0.8, perch[1] - 0.72 + 1.9, perch[2]), clear = [[27, -89], [30, -86], [30, -90], [34, -91]].filter(([x, z]) => physics.los(lens, new Vector3(x, 1.6, z), Q_SHOT_ENEMY));
    expect(clear.length).toBeGreaterThanOrEqual(2);
    expect(physics.ray(new Vector3(44.5, 5.5, -88), new Vector3(-1, 0, 0), 3, Q_FOOTING)?.dist).toBeCloseTo(1.42, 1); // you still can't walk off it
    physics.world.free();
  });
});
