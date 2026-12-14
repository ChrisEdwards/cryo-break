import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { WaterEffects, type WaterEffectsDef } from '../src/render/water';

const mesh = (root: THREE.Object3D, name: string) => root.getObjectByName(name) as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

describe('water effects', () => {
  it('puts an inlet on the rotated fill plane and plays its drip on the same impact phase', () => {
    const scene = new THREE.Scene(), onDrip = vi.fn();
    const defs: WaterEffectsDef = {
      tanks: [{
        id: 'cistern', pos: [10, 1, 8], depth: 0.54, yaw: Math.PI / 2,
        outline: [[-1, -1.5], [1, -1.5], [1, 1.5], [-1, 1.5]],
      }],
      flows: [{ kind: 'drip', from: [10.5, 2.2, 7.6], to: [10.5, 1, 7.6], period: 2, phase: 0.6, tank: 'cistern' }],
      panes: [],
    };
    const effects = new WaterEffects(scene, defs, () => {}, onDrip);
    const surface = mesh(scene, 'Water'), drop = mesh(scene, 'drip');
    const inlet = surface.material.uniforms.uInlets.value[0] as THREE.Vector4;
    expect(inlet.x).toBeCloseTo(0.4);
    expect(inlet.y).toBeCloseTo(0.5);
    expect(inlet.z).toBe(2);
    expect(inlet.w).toBe(0.6);
    expect(drop.material.uniforms.uTime).toBe(surface.material.uniforms.uTime);

    const eye = new THREE.Vector3(11, 1.5, 8);
    effects.update(1.39, eye);
    expect(onDrip).not.toHaveBeenCalled();
    effects.update(0.02, eye);
    expect(onDrip).toHaveBeenCalledWith(new THREE.Vector3(10.5, 1, 7.6));
    drop.layers.set(7);
    effects.update(2, eye);
    expect(onDrip).toHaveBeenCalledTimes(1);
    drop.layers.set(0);
    effects.update(2, eye.set(30, 0, 8));
    expect(onDrip).toHaveBeenCalledTimes(1);
  });

  it('builds a depth-writing ice fill and lets condensation grow to its authored coverage', () => {
    const scene = new THREE.Scene();
    const effects = new WaterEffects(scene, {
      tanks: [{ id: 'frozen', pos: [0, 1, 0], depth: 0.7, frozen: true, outline: [[-1, -1], [1, -1], [0, 1]] }],
      flows: [],
      panes: [{ pos: [0, 1.4, 2], size: [1.2, 1.6], yaw: Math.PI / 2, amount: 0.8, growSeconds: 2 }],
    }, () => {}, vi.fn());
    const ice = mesh(scene, 'Ice');
    const glass = mesh(scene, 'Condensation');
    expect(ice.material.depthWrite).toBe(true);
    expect(scene.getObjectByName('Caustic liner')).toBeUndefined();
    expect(glass.material.depthWrite).toBe(false);
    expect(glass.material.uniforms.uCoverage.value).toBe(0);
    effects.update(1, new THREE.Vector3());
    expect(glass.material.uniforms.uCoverage.value).toBeCloseTo(0.4);
    effects.update(5, new THREE.Vector3());
    expect(glass.material.uniforms.uCoverage.value).toBe(0.8);
  });
});
