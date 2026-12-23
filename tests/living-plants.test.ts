import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GardenPlanter, MIXES } from '../src/levels/shared/garden-planter';
import { PlantCards } from '../src/render/foliage-living/cards';
import { LIVING_CAP, LivingPlants, type LivingPlanting } from '../src/render/foliage-living/living';
import { plantModel } from '../src/render/foliage-living/mesh';
import { KINDS, LIVING_KINDS } from '../src/render/foliage-living/species';

const triangles = (g: THREE.BufferGeometry) => g.index!.count / 3;
const forward = new THREE.Vector3(0, 0, -1);
const garden = (plants: LivingPlanting[]) => new LivingPlants({ pos: [0, 0, 0], garden: plants });
const basil = (x: number, z: number): LivingPlanting => ({ kind: 'basil', pos: [x, 0, z], yaw: 0, scale: 1, seed: 3 });

describe('living plants', () => {
  it('grows every kind at its levels, each within its budget and simpler than the last', () => {
    for (const kind of LIVING_KINDS) {
      const { levels } = plantModel(kind, 0), counts = levels.map(triangles);
      for (let i = 1; i < counts.length; i++) {
        expect(counts[i], `${kind} level ${i}`).toBeLessThanOrEqual(Math.max(counts[i - 1]!, KINDS[kind].budget[i]!));
        expect(counts[i], `${kind} level ${i} budget`).toBeLessThanOrEqual(KINDS[kind].budget[i]! * 1.35);
      }
      for (const g of levels) expect([...g.getAttribute('position').array].every(Number.isFinite), kind).toBe(true);
    }
  }, 60_000);

  it('draws the furthest level of all but the trees as a card, and packs their views without overlap', () => {
    const kinds = LIVING_KINDS.filter((k) => plantModel(k, 0).levels.length === 3);
    expect(LIVING_KINDS.filter((k) => !kinds.includes(k)).sort()).toEqual(['citrus', 'fig']);
    const cards = new PlantCards(kinds.map((k) => ({ model: plantModel(k, 0), hangs: 'hangs' in KINDS[k] })));
    expect(cards.bytes).toBeLessThanOrEqual(16 * 1024 * 1024);
    expect(cards.tiles.length).toBe(kinds.length);
    const blocks = cards.tiles.map((t) => [t.x, t.y, t.wide, t.high] as const);
    blocks.forEach(([x, y, w, h], i) => {
      expect(x + w <= cards.size.x && y + h <= cards.size.y, kinds[i]).toBe(true);
      for (const [a, b, c, d] of blocks.slice(i + 1)) expect(x + w <= a || a + c <= x || y + h <= b || b + d <= y, kinds[i]).toBe(true);
    });
  });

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

  it('draws far plants with one instanced quad, and never a plant twice or not at all', () => {
    const plants = garden(Array.from({ length: 60 }, (_, i) => basil((i % 10) * 0.6, -Math.floor(i / 10) * 5))), { batch, far } = plants, eye = new THREE.Vector3(3, 1, 40);
    const solid = () => {
      const card = new Set([...(far.geometry.getAttribute('farAt').array as Float32Array)].filter((_, i) => i % 3 === 0).slice(0, far.geometry.instanceCount));
      expect(card.size).toBe(far.geometry.instanceCount);
      for (const p of plants.plants) { expect(card.has(p.id), `card ${p.id}`).toBe(p.level === 3); expect(batch.getVisibleAt(p.id)).toBe(p.level < 3); }
      return card.size;
    };
    plants.update(0.1, eye, [], forward);
    expect(solid()).toBe(60);
    // In among them and out again, dissolving all the way.
    for (; eye.z > -12; eye.z -= 0.2) { plants.update(1 / 60, eye, [], forward); if (Math.round(eye.z * 5) % 10 === 0) solid(); }
    for (let i = 0; i < 60; i++) plants.update(1 / 60, eye, [], forward);
    expect(solid()).toBeLessThan(45);
    for (; eye.z < 40; eye.z += 0.2) plants.update(1 / 60, eye, [], forward);
    for (let i = 0; i < 60; i++) plants.update(1 / 60, eye, [], forward);
    expect(solid()).toBe(60);
    plants.dispose();
  });

  it('covers the living garden with the very plants it draws, before anything else, and leaves frozen crops alone', () => {
    const plants = garden([basil(0, 0), basil(1, 0)]), hall = new LivingPlants({ pos: [0, 0, 0], garden: [basil(0, 0)], frozen: 0.5 });
    expect(plants.covers.map((c) => c.geometry)).toEqual([plants.batch.geometry, plants.far.geometry]);
    for (const [i, of] of [plants.batch, plants.far].entries()) {
      const cover = plants.covers[i]!, m = cover.material as THREE.Material;
      expect(plants.root.children).toContain(cover);
      expect(cover.renderOrder).toBeLessThan(of.renderOrder); expect(m.colorWrite).toBe(false); expect(m.polygonOffset).toBe(true);
      of.visible = false; expect(cover.visible).toBe(false);
    }
    expect(hall.covers).toEqual([]);
    hall.dispose(); plants.dispose();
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

describe('a frozen garden', () => {
  const frozen = (plants: LivingPlanting[], cap?: number) => new LivingPlants({ pos: [0, 0, 0], garden: plants, frozen: 0.5, cap });

  it('draws its far plants from the living garden\u2019s cards, and leaves them to it', () => {
    const heart = garden([basil(0, 0), { ...basil(1, 0), kind: 'kale' }]), hall = frozen([basil(3, 0)]);
    expect(hall.cards).toBe(heart.cards);
    let freed = 0;
    heart.cards.color.addEventListener('dispose', () => { freed++; });
    hall.dispose(); expect(freed).toBe(0);
    heart.dispose(); expect(freed).toBe(1);
  });

  it('makes its own cards for a kind nobody else grows', () => {
    const heart = garden([basil(0, 0)]), hall = frozen([{ ...basil(3, 0), kind: 'fern' }]);
    expect(hall.cards).not.toBe(heart.cards);
    hall.dispose(); heart.dispose();
  });

  it('snaps off a fistful at a time, once for each shot, in the colour of ice', () => {
    const live = garden([basil(0, 0)]), hall = frozen([basil(0, 0)]), from = new THREE.Vector3(-1, 0.25, 0), to = new THREE.Vector3(1, 0.25, 0);
    let snaps = 0; const tints: (readonly number[])[] = [];
    hall.snap = () => { snaps++; };
    const cut = hall.shred(from, to, 0.05, (_at, tint) => { tints.push(tint); });
    expect(cut).toBeGreaterThanOrEqual(live.shred(from, to, 0.05, () => {}));
    expect(snaps).toBe(1);
    // Foliage.shred lays its leaf green over the tint: together they come out pale and blue.
    const [r, g, b] = [tints[0]![0]! * 0.16, tints[0]![1]! * 0.36, tints[0]![2]! * 0.05];
    expect(Math.min(r, g, b)).toBeGreaterThan(0.4); expect(b).toBeGreaterThan(r);
    hall.dispose(); live.dispose();
  });

  it('draws its levels in under a lower cap', () => {
    const planter = new GardenPlanter(4);
    planter.bed([[-10, -10], [10, -10], [10, 10], [-10, 10]], 0, 'kitchen');
    const settle = (cap?: number) => { const hall = frozen(planter.plants, cap); hall.update(0.1, new THREE.Vector3(0, 1.6, 0), [], forward); const n = hall.triangles; hall.dispose(); return n; };
    expect(settle(90_000)).toBeLessThan(settle() * 0.8);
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
