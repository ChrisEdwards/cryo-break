import { expect, it, vi } from 'vitest';
import { BoxGeometry, Camera, Group, Mesh, MeshStandardMaterial, Scene, Vector3 } from 'three';
import { FX } from '../src/game/fx';
import { Physics } from '../src/game/physics';

it('centres scrap on the fragment and retires contact chatter without stopping a slide or tumble', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    const noop = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({
      createRadialGradient: () => ({ addColorStop: noop }), fillRect: noop, beginPath: noop, arc: noop, fill: noop,
    }) }) });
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
