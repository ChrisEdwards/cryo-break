import { expect, it } from 'vitest';
import { MeshStandardMaterial, Scene, Vector3 } from 'three';
import type { Game } from '../src/game/game';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { FREIGHT } from '../src/levels/foundry-refit/layout';
import { build } from '../src/levels/habitation/build';
import { LIFT } from '../src/levels/habitation/layout';
import { rideIn } from '../src/levels/habitation/ride';
import { lone } from './lone-player';

for (const fps of [25, 60, 144]) for (const skip of [false, true]) {
  it(`lands once at ${fps} fps ${skip ? 'on skip' : 'under braking'} and releases the deck`, async () => {
    const physics = new Physics();
    await physics.init();
    try {
      const b = new LevelBuilder(physics);
      build(b);
      const { body } = lone(physics);
      const events: string[] = [], scene = new Scene(), material = new MeshStandardMaterial();
      let fade = 0;
      const ride = rideIn({
        physics, scene, player: {}, mats: new Proxy({}, { get: () => material }), tagZone() {},
        hud: { fade(v: number) { fade = v; } }, guide: { offerSkip() {} }, input: { down: () => false },
        emit(id: string) { events.push(id); },
      } as unknown as Game);
      const { x, z } = LIFT, centre = new Vector3(x, 0.04, z);
      const distance = () => Math.hypot(body.pos.x-x, body.pos.z-z);
      const yaw = -115*Math.PI/180;
      expect(fade).toBe(1);
      for (const a of [0, 0.65, -0.65, Math.PI]) {
        body.place(centre);
        for (let i = 0; i < 60; i++) body.frame(yaw+a, ['KeyW'], i === 12 ? ['Space'] : []);
        expect(distance()).toBeLessThan(LIFT.deck);
      }
      const duration = 28 / FREIGHT.speed + 0.5;
      for (let i = 0; i < (skip ? 2*fps : Math.floor(duration*fps)); i++) ride.update(1/fps);
      expect(fade).toBe(0);
      expect(events).toEqual([]);
      if (skip) ride.skip(); else ride.update(1/fps);
      expect(ride.done).toBe(true);
      ride.update(1); ride.skip(); ride.skip();
      expect(events).toEqual(['arrived']);
      body.place(centre);
      for (let i = 0; i < 60; i++) body.frame(yaw, ['KeyW']);
      expect(distance()).toBeGreaterThan(9);
      expect(body.pos.y).toBeCloseTo(0, 1);
      for (let i = 0; i <= 100; i++) {
        const f = i/10;
        const hit = physics.ray(new Vector3(x - f*Math.sin(yaw), 0.6, z - f*Math.cos(yaw)), new Vector3(0,-1,0), 0.65, Q_WORLD);
        expect(hit).not.toBeNull();
      }
      ride.dispose();
    } finally { physics.world.free(); }
  });
}
