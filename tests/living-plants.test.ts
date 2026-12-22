import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GardenPlanter, MIXES } from '../src/levels/shared/garden-planter';
import { LIVING_CAP, LivingPlants, type LivingPlanting } from '../src/render/foliage-living/living';
import { plantModel } from '../src/render/foliage-living/mesh';
import { KINDS, LIVING_KINDS } from '../src/render/foliage-living/species';

const triangles = (g: THREE.BufferGeometry) => g.index!.count / 3;
const forward = new THREE.Vector3(0, 0, -1);
const garden = (plants: LivingPlanting[]) => new LivingPlants({ pos: [0, 0, 0], garden: plants });
const basil = (x: number, z: number): LivingPlanting => ({ kind: 'basil', pos: [x, 0, z], yaw: 0, scale: 1, seed: 3 });

describe('living plants', () => {
  it('grows every kind at four levels, each within its budget and simpler than the last', () => {
    for (const kind of LIVING_KINDS) {
      const { levels } = plantModel(kind, 0), counts = levels.map(triangles);
      for (let i = 1; i < 4; i++) {
        expect(counts[i], `${kind} level ${i}`).toBeLessThanOrEqual(Math.max(counts[i - 1]!, KINDS[kind].budget[i]!));
        expect(counts[i], `${kind} level ${i} budget`).toBeLessThanOrEqual(KINDS[kind].budget[i]! * 1.35);
      }
      for (const g of levels) expect([...g.getAttribute('position').array].every(Number.isFinite), kind).toBe(true);
    }
  }, 60_000);

  it('hangs vines below their edge and stands everything else on its bed', () => {
    for (const kind of LIVING_KINDS) {
      const g = plantModel(kind, 0).levels[0]!;
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!, hangs = 'hangs' in KINDS[kind];
      if (hangs) expect(-min.y, kind).toBeGreaterThan(max.y * 2);
      else expect(max.y, kind).toBeGreaterThan(0);
    }
  });

  it('draws a plant in more detail as it comes nearer, dissolving between the two', () => {
    const plants = garden([basil(0, 0)]), plant = plants.plants[0]!;
    plants.update(0.1, new THREE.Vector3(0, 1, 40), [], forward);
    expect(plant.level).toBe(3);
    // Walked, not teleported: the old level stays on as a ghost until the new one is solid.
    for (let z = 40; z > 2; z -= 2) plants.update(1 / 60, new THREE.Vector3(0, 1, z), [], forward);
    expect(plant.level).toBeLessThan(3);
    expect(plant.ghost).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < 90; i++) plants.update(1 / 60, new THREE.Vector3(0, 1, 2), [], forward);
    expect(plant.level).toBe(0);
    expect(plant.ghost).toBe(-1);
  });

  it('holds a crowded view under its triangle cap', () => {
    const planter = new GardenPlanter(4);
    planter.bed([[-9, -18], [9, -18], [9, 0], [-9, 0]], 0, 'kitchen', { scale: 1.3, spacing: 0.7 });
    const plants = garden(planter.plants);
    plants.update(0.1, new THREE.Vector3(0, 1.6, 0), [], forward);
    expect(plants.triangles).toBeLessThanOrEqual(LIVING_CAP);
  });

  it('cuts the leaves a shot passes through once, and keeps them cut', () => {
    const plants = garden([basil(0, 0), basil(5, 0)]), from = new THREE.Vector3(-1, 0.25, 0), to = new THREE.Vector3(1, 0.25, 0);
    let pieces = 0;
    const shoot = () => plants.shred(from, to, 0.05, () => { pieces++; });
    const first = shoot();
    expect(first).toBeGreaterThan(0);
    expect(pieces).toBe(first);
    let last = first;
    for (let i = 0; i < 12; i++) last = shoot();
    expect(last).toBeLessThan(first);
    expect(plants.plants[1]!.wounds).toBe(0);
  });
});

describe('the garden planter', () => {
  it('fills an outline and leaves the clearing empty', () => {
    for (const mix of Object.keys(MIXES) as (keyof typeof MIXES)[]) {
      const planter = new GardenPlanter(1);
      planter.bed([[0, 0], [6, 0], [6, 4], [0, 4]], 2, mix, { clear: (x) => x > 4 });
      expect(planter.plants.length, mix).toBeGreaterThan(25);
      for (const { pos: [x, y, z] } of planter.plants) expect(x > 0 && x <= 4 && z > 0 && z < 4 && y === 2, `${mix} ${x} ${z}`).toBe(true);
    }
  });

  it('hangs vines on the left of the line, no longer than asked', () => {
    const planter = new GardenPlanter(2);
    planter.drape([[0, 5, 0], [8, 5, 0]], [1, 2]);
    expect(planter.plants.length).toBeGreaterThan(12);
    for (const { kind, yaw, scale } of planter.plants) {
      const out = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      expect(out.z).toBeLessThan(-0.8);
      expect(KINDS[kind].height * scale).toBeLessThanOrEqual(2.3);
    }
  });
});
