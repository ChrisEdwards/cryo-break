import { afterEach, expect, it, vi } from 'vitest';
import { MeshStandardMaterial, Scene, Vector3 } from 'three';
import { audio } from '../src/audio';
import { RobotKit, Strider, Wasp } from '../src/game/enemies';
import type { Game } from '../src/game/game';
import { Crawler } from '../src/game/crawler';
import { Physics } from '../src/game/physics';

const mat = new MeshStandardMaterial();
const kit = new RobotKit({ robotArmor: mat, robotDark: mat, steel: mat, rubber: mat });
afterEach(() => { vi.restoreAllMocks(); });

it('keeps alternating Crawler tripods on the deck through transfer and crouch', () => {
  const e = new Crawler({ kit } as Game);
  for (let i = 0; i < 100; i++) {
    e.gait(1 / 60, i < 60 ? 6.8 : 0, i < 60 ? 0 : 1);
    const heights = e.rig.legs.map(l => l.knee.localToWorld(new Vector3(l.side * 0.15, -0.57, 0)).y);
    expect(Math.min(...heights)).toBeGreaterThan(-0.001);
    expect(heights.filter(h => h < 0.001).length).toBeGreaterThanOrEqual(3);
    if (i === 38) expect(Math.abs(heights[0] - heights[3])).toBeGreaterThan(0.05);
  }
});

it('banks a Wasp into sideways thrust and reverses the bank under braking', () => {
  const e = new Wasp({ kit } as Game);
  e.vel.x = 4;
  for (let i = 0; i < 40; i++) e.stride(1 / 60);
  expect(e.root.rotation.z).toBeLessThan(-0.09);
  for (let i = 0; i < 12; i++) { e.vel.x -= 1/3; e.stride(1 / 60); }
  expect(e.root.rotation.z).toBeGreaterThan(0.2);
  expect(e.rotors[0].rotation.y * e.rotors[1].rotation.y).toBeLessThan(0);
  for (let i = 0; i < 50; i++) e.stride(1 / 60);
  expect(e.root.rotation.z).toBeCloseTo(0, 4);
});

it('keeps Strider pin tips on the real floor and upper links on their tilted sockets', async () => {
  vi.spyOn(audio, 'play').mockImplementation(() => undefined as never);
  const physics = new Physics();
  await physics.init();
  try {
    physics.addStaticBox(new Vector3(0, -0.25, 0), new Vector3(30, 0.25, 30));
    physics.step();
    const e = new Strider({ kit, physics, scene: new Scene() } as Game);
    e.spawn(new Vector3(0, 0, 0));
    e.pos.y = -0.72;
    for (let i = 0; i < 160; i++) {
      e.pos.z -= 2.4/60; e.yaw += 1/60;
      e.ik(1/60);
      let planted = 0;
      for (const l of e.legs) {
        const toe = l.lower.localToWorld(new Vector3(0, l.lower.userData.len, 0));
        const socket = e.hull.localToWorld(new Vector3(Math.sin(l.angle)*0.45, -0.2, Math.cos(l.angle)*0.45));
        expect(toe.distanceTo(l.foot)).toBeLessThan(0.001);
        expect(socket.distanceTo(l.upper.getWorldPosition(new Vector3()))).toBeLessThan(0.001);
        if (Math.abs(toe.y) < 0.001) planted++;
      }
      expect(planted).toBeGreaterThanOrEqual(2);
    }
  } finally { physics.world.free(); }
});
