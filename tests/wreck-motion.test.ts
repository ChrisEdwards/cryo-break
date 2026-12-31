import { expect, it, vi } from 'vitest';
import { BoxGeometry, Camera, Group, Mesh, MeshStandardMaterial, Scene, Vector3 } from 'three';
import { FX } from '../src/game/fx';
import { Physics } from '../src/game/physics';

const stubCanvas = () => {
  const noop = () => {};
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({
    createRadialGradient: () => ({ addColorStop: noop }), fillRect: noop, beginPath: noop, arc: noop, fill: noop,
  }) }) });
};

// Bulwark Prime's death holds the world for 0.8 s: its pieces were taken for settled scrap and stayed standing where it died.
it('a wreck held by a hitstop still flies apart when time moves again', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    stubCanvas();
    const fx = new FX(new Scene(), physics), camera = new Camera();
    const root = new Group(), mat = new MeshStandardMaterial();
    for (const x of [-1, 0, 1]) root.add(new Mesh(new BoxGeometry(0.4, 0.4, 0.4).translate(x, 2, 0), mat));
    fx.breakApart(root, new Vector3(0, 1.5, 0.6), 8);
    const start = fx.debris.map((d) => d.mesh.position.clone());
    for (let i = 0; i < 60; i++) fx.update(1 / 60, camera, true);
    expect(fx.debris.map((d) => d.body)).not.toContain(null);
    for (let i = 0; i < 20; i++) { physics.step(); fx.update(1 / 60, camera); }
    for (const [i, d] of fx.debris.entries()) expect(d.mesh.position.distanceTo(start[i]!)).toBeGreaterThan(0.4); // the throw is random: 0.9 m at its weakest, and 0 when the pieces are stuck
    fx.dispose();
  } finally {
    vi.unstubAllGlobals();
    physics.world.free();
  }
});

it('centres scrap on the fragment and retires contact chatter without stopping a slide or tumble', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    stubCanvas();
    const fx = new FX(new Scene(), physics), camera = new Camera();
    const root = new Group(), mat = new MeshStandardMaterial();
    root.scale.setScalar(2);
    root.rotation.y = Math.PI / 2;
    for (const x of [1, 2, 3]) root.add(new Mesh(new BoxGeometry(0.2, 0.3, 0.4).translate(x, 0, 0), mat));
    fx.breakApart(root, new Vector3(), 6);
    const [rock, slide, tumble] = fx.debris;
    expect(rock.mesh.position.z).toBeCloseTo(-2);
    const q = rock.mesh.quaternion.clone();
    // Replay deterministic alternating corrections, continuous travel and rotation.
    for (let i = 0; i < 30; i++) {
      rock.body?.setTranslation({ x: 0, y: 0.3 + (i % 2) * 0.005, z: -2 }, true);
      rock.body?.setRotation(q.clone().setFromAxisAngle(new Vector3(1, 0, 0), (i % 2) * 0.2), true);
      slide.body!.setTranslation({ x: i * 0.01, y: 0.3, z: -4 }, true);
      tumble.body!.setRotation(q.clone().setFromAxisAngle(new Vector3(0, 1, 0), i * 0.04 + Math.PI / 2), true);
      fx.update(1 / 60, camera);
    }
    expect(rock.body).toBeNull();
    expect(rock.mesh.position.y).toBeCloseTo(0.3, 1);
    expect(slide.body).not.toBeNull();
    expect(tumble.body).not.toBeNull();
    fx.dispose();
  } finally {
    vi.unstubAllGlobals();
    physics.world.free();
  }
});

// Bulwark Prime's last burst put 330 shards in the air at once. The physics carries 260 pieces, and it dropped the rest
// where they were: a cloud of ice hung over his wreck for ten seconds.
it('a burst too big for the physics still comes down, every piece of it, and lies on the floor', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    stubCanvas();
    const fx = new FX(new Scene(), physics), camera = new Camera();
    physics.addStaticBox(new Vector3(0, -0.5, 0), new Vector3(60, 0.5, 60)); physics.step();
    for (const n of [110, 30, 70, 120]) fx.shards(new Vector3(0, 3, 0), n, fx.iceMat, 0.2, 15, 1.5);
    expect(fx.debris).toHaveLength(330);
    expect(fx.debris.filter((d) => d.body).length).toBeLessThanOrEqual(260);
    const loose = fx.debris.filter((d) => !d.body), from = loose.map((d) => d.mesh.position.clone());
    for (let i = 0; i < 6; i++) { physics.step(); fx.update(1 / 60, camera); }
    for (const [i, d] of loose.entries()) expect(d.mesh.position.distanceTo(from[i]!)).toBeGreaterThan(0.05);
    for (let i = 0; i < 234; i++) { physics.step(); fx.update(1 / 60, camera); }
    for (const d of loose) { expect(d.mesh.position.y).toBeGreaterThan(0); expect(d.mesh.position.y).toBeLessThan(0.3); expect(d.fall).toBeUndefined(); }
    fx.dispose();
  } finally {
    vi.unstubAllGlobals();
    physics.world.free();
  }
});
