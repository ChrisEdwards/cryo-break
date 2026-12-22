import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Foliage } from '../src/render/foliage';

describe('foliage', () => {
  const scene = new THREE.Scene(), snap = vi.fn();
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  let foliage: Foliage;
  const mesh = (plant: string, batch: string) =>
    scene.getObjectByName(plant)!.getObjectByName(batch) as THREE.InstancedMesh;
  const intact = (m: THREE.InstancedMesh) => Array.from(m.geometry.getAttribute('plantHealth').array).filter(Boolean).length;
  beforeAll(() => {
    foliage = new Foliage(scene, [
      { species: 'lettuce', pos: [0, 0, 0], size: [0, 0], layout: [1, 1], seed: 3, wind: [0, 0] },
      { species: 'citrus', pos: [3, 0, 0], size: [0, 0], layout: [1, 1], seed: 9, frozen: true, wind: [0, 0] },
    ], () => {}, () => 0, snap);
  });

  it('uses the compact canopy for shadows while keeping its stems visible', () => {
    const crops = new THREE.Scene();
    new Foliage(crops, [{ pos: [0, 0, 0], compact: true, frozen: true, plantings: [
      { species: 'hanging-bean', height: 3, yaw: 0, pos: [0, 3, 0], seed: 3 },
    ] }], () => {}, () => 0, snap);
    const stem = crops.getObjectByName('stem') as THREE.InstancedMesh;
    expect(stem.count).toBeGreaterThan(0);
    expect(stem.receiveShadow).toBe(true);
    expect(stem.castShadow).toBe(false);
    expect(crops.getObjectByName('blade')!.castShadow).toBe(true);
    expect(mesh('Frozen citrus', 'stem').castShadow).toBe(true);
  });

  it('parts and releases nearby live leaves while frozen plants stay rigid', () => {
    const view = v(0, 1.5, 3), live = mesh('Living lettuce', 'blade'), frozen = mesh('Frozen citrus', 'blade');
    const body = { pos: v(0.3, 0, 0), centerY: 0.5, halfH: 0.44, radius: 0.33 };
    foliage.update(0.1, view, [body, { ...body, pos: v(3.3, 0, 0) }]);
    expect(live.geometry.getAttribute('plantBend').getX(0)).toBeLessThan(-0.1);
    expect(frozen.geometry.getAttribute('plantBend').getX(0)).toBe(0);
    foliage.update(1, view, []);
    expect(Math.abs(live.geometry.getAttribute('plantBend').getX(0))).toBeLessThan(0.01);
  });

  it('keeps the main silhouette when the fine foliage is distant', () => {
    foliage.update(0.016, v(0, 2, 35), []);
    expect(mesh('Living lettuce', 'blade detail').visible).toBe(false);
    expect(mesh('Living lettuce', 'blade').visible).toBe(true);
    foliage.update(0.016, v(0, 2, 0), []);
    expect(mesh('Living lettuce', 'blade detail').visible).toBe(true);
  });

  it('shreds along the exposed part of a shot and drops the crown of a severed frozen trunk', () => {
    const live = mesh('Living lettuce', 'blade'), frozen = mesh('Frozen citrus', 'blade');
    const blades = intact(live);
    expect(foliage.shred(v(-1, 0.14, 0), v(-0.58, 0.14, 0), 0.05)).toBe(0);
    expect(foliage.shred(v(-1, 0.14, 0), v(-0.22, 0.14, 0), 0.05)).toBeGreaterThan(0);
    expect(intact(live)).toBeLessThan(blades);
    expect(intact(live)).toBeGreaterThan(0);
    expect(intact(frozen)).toBe(frozen.count);
    expect(foliage.shred(v(2.6, 0.14, 0), v(3.2, 0.14, 0), 0.05)).toBe(1);
    expect(intact(frozen)).toBe(0);
    expect(snap).toHaveBeenCalledTimes(1);
    foliage.update(0.016, v(0, 2, 0), []);
    const debris = scene.getObjectByName('Foliage debris') as THREE.InstancedMesh;
    expect(debris.count).toBeGreaterThan(0);
    foliage.update(2, v(0, 2, 0), []);
    expect(debris.count).toBe(0);
  });
});
