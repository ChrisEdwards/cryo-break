// The Tower Hall's near-crop streaming (render/foliage-hero.ts) and its deck floor plan.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { HERO_REACH, HeroPool, type HeroInstance } from '../src/render/foliage-hero';
import { PLAN_ORIGIN, PLAN_RES, towerFloorPlan } from '../src/levels/hydroponics/tower-floor-plan';
import { HALL } from '../src/levels/hydroponics/tower-layout';
import { DECK_LAYERS } from '../src/render/materials/deck-floor';
import { insidePoly } from '../src/game/level';
import { stationMats } from '../src/levels/hydroponics/tower-walls';

const DT = 1 / 60;
function pool(capacity: number, plants = 12, parts = 10) {
  const source = () => ({ geometry: new THREE.PlaneGeometry(1, 1), material: new THREE.MeshBasicMaterial(), capacity });
  const p = new HeroPool({ blade: source(), stem: source() });
  const refs = [];
  for (let i = 0; i < plants; i++) {
    const root = new THREE.Vector3(i * 3, 0, 0);
    const bounds = new THREE.Box3().setFromCenterAndSize(root, new THREE.Vector3(0.5, 1, 0.5));
    const items: HeroInstance[] = Array.from({ length: parts }, () => ({ kind: 'blade', matrix: new THREE.Matrix4(), color: new THREE.Color(),
      anchor: new THREE.Vector4(root.x, 0, 0, 1), style: new THREE.Vector4(), wind: new THREE.Vector2() }));
    refs.push(p.add(p.chunkOf(root), bounds, items));
  }
  p.seal();
  const fades = () => Array.from({ length: p.chunkCount }, (_, i) => (p.residency.value.image.data as Uint8Array)[i * 4]!);
  return { p, refs, fades, blades: p.meshes[0]! };
}

describe('hero foliage pool', () => {
  it('is simply there after a teleport, and loads only what is in reach', () => {
    const { p, fades } = pool(1000);
    p.update(DT, new THREE.Vector3(0, 0, 0), null);
    fades().forEach((f, i) => expect(f).toBe(i * 3 - 0.25 <= HERO_REACH ? 255 : 0));
  });
  it('dissolves chunks in and out while walking: no chunk ever jumps', () => {
    const { p, fades } = pool(1000), eye = new THREE.Vector3();
    p.update(DT, eye, null);
    let last = fades();
    for (let i = 0; i < 180; i++) {
      eye.x += 11 * DT; // running speed
      p.update(DT, eye, null);
      const now = fades();
      now.forEach((f, k) => expect(Math.abs(f - last[k]!)).toBeLessThan(20));
      last = now;
    }
    expect(last[11]).toBe(255); // arrived at the far end
    expect(last[0]).toBe(0);
  });
  it('never overfills, and gives a full pool to the nearest plants', () => {
    const { p, fades, blades } = pool(20), eye = new THREE.Vector3();
    for (let i = 0; i < 300; i++) { eye.x = Math.min(15, i * 11 * DT); p.update(DT, eye, null); expect(blades.count).toBeLessThanOrEqual(20); }
    expect(fades()[5]).toBe(255);
    expect(fades().filter((f) => f > 0).length).toBe(2);
  });
  it('a cut plant stays cut when its chunk is unloaded and loaded again', () => {
    const { p, refs, blades } = pool(1000);
    p.kill(refs[0]![3]!);
    p.update(DT, new THREE.Vector3(30, 0, 0), null);
    p.update(DT, new THREE.Vector3(0, 0, 0), null);
    const health = Array.from({ length: blades.count }, (_, i) => blades.geometry.getAttribute('plantHealth').getX(i));
    expect(health.filter((h) => h === 0).length).toBe(1);
  });
});

describe('Tower Hall floor plan', () => {
  it('lays all six finishes on the hall deck, none over 60% of it', () => {
    const { index, fields, width, height } = towerFloorPlan(stationMats()), share = new Map<number, number>();
    expect(index.length).toBe(width * height * 4);
    let inside = 0;
    for (let iz = 0; iz < height; iz++) for (let ix = 0; ix < width; ix++) {
      const x = PLAN_ORIGIN[0] + (ix + 0.5) / PLAN_RES, z = PLAN_ORIGIN[1] + (iz + 0.5) / PLAN_RES;
      if (!insidePoly(HALL, x, z)) continue;
      inside++;
      // Each texel stores the two finishes either side of its nearest edge, and which side it is on.
      const o = (iz * width + ix) * 4, layer = index[o + (fields[o]! >= 128 ? 0 : 1)]! % DECK_LAYERS.length;
      share.set(layer, (share.get(layer) ?? 0) + 1);
    }
    const own = DECK_LAYERS.slice(0, DECK_LAYERS.indexOf('grating')); // from grating on they were made for other rooms
    const shares = own.map((_, i) => (share.get(i) ?? 0) / inside);
    const list = own.map((n, i) => `${n} ${(shares[i]! * 100).toFixed(1)}%`).join(', ');
    for (const s of shares) { expect(s, list).toBeGreaterThan(0.005); expect(s, list).toBeLessThan(0.6); }
  });
});
