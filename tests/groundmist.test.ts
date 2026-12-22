import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { Effect } from 'postprocessing';
import { GroundMist, mistSize } from '../src/render/groundmist';
import type { Post } from '../src/render/post';
import { T } from '../src/tuning';

describe('ground mist', () => {
  it('caps rays independently of display density and keeps the aspect ratio', () => {
    for (const [w, h] of [[1920, 1080], [3840, 2160], [5120, 2160], [1433, 825], [900, 1600]]) {
      const [x, y] = mistSize(w, h);
      expect(x * y).toBeLessThanOrEqual(T.render.mistPixels);
      expect(Math.abs(x / w - y / h)).toBeLessThan(1 / Math.min(w, h));
    }
    expect(mistSize(960, 540)).toEqual([480, 270]);
    expect(mistSize(1, 1)).toEqual([1, 1]);
  });

  it('uses the current camera and scene depth, resizes, and releases the offscreen target', () => {
    let effect!: Effect;
    const pass = { enabled: true };
    const post = { addSceneEffect(e: Effect) { effect = e; return pass; } } as unknown as Post;
    const camera = new THREE.PerspectiveCamera();
    const mist = new GroundMist(post, camera, {
      box: new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1)),
      field: '', ambient: { top: 0xffffff, low: 0x111111 },
    });
    for (let i = 0; i < 3; i++) mist.update(1 / 60, []);
    expect(pass.enabled).toBe(false);
    mist.amount = 1;
    mist.update(1 / 60, []);
    expect(pass.enabled).toBe(true);

    const depth = new THREE.DepthTexture(3840, 2160);
    effect.setDepthTexture(depth);
    effect.setSize(3840, 2160);
    camera.position.set(3, 2, 1);
    camera.updateMatrixWorld();
    let target!: THREE.WebGLRenderTarget;
    const renderer = {
      setRenderTarget(t: THREE.WebGLRenderTarget) { target = t; },
      render(scene: THREE.Scene) {
        const mesh = scene.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
        expect(mesh.material.uniforms.sceneDepth.value).toBe(depth);
        expect(mesh.material.uniforms.eyePos.value).toEqual(camera.position);
      },
    };
    effect.update(renderer as unknown as THREE.WebGLRenderer, new THREE.WebGLRenderTarget());
    expect([target.width, target.height]).toEqual(mistSize(3840, 2160));
    expect(effect.uniforms.get('mistBuffer')!.value).toBe(target.texture);
    effect.setSize(960, 540);
    expect([target.width, target.height]).toEqual([480, 270]);
    const dispose = vi.spyOn(target, 'dispose');
    effect.dispose();
    mist.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });
});
