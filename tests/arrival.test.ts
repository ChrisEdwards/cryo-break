// Arriving in a level from the one before, as a player does: the materials are the session's, so a level could find the
// last one's under its own names. Level 2 once lost every printed label that way, and wore the atrium's skin on its floors.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { LEVELS } from '../src/levels';
import { DECAL } from '../src/render/materials/ring-extras';

// The kit's skins are drawn on a graphics card. What matters here is whose they are.
vi.mock('../src/render/materials/ring', async (real) => ({ ...await real<object>(), ringMaterial: () => new THREE.MeshStandardMaterial() }));

/** Just enough page to print on: it notes the words. */
const printed = new WeakMap<object, string[]>();
function page() {
  const canvas = { width: 0, height: 0, getContext: () => c }, words: string[] = [];
  printed.set(canvas, words);
  const c: object = new Proxy({}, {
    get: (_, k) => k === 'fillText' ? (text: string) => { words.push(text); } : k === 'measureText' ? () => ({ width: 1 })
      : /^create.*Gradient$|^createPattern$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {},
    set: () => true,
  });
  return canvas;
}
type Mats = Record<string, THREE.Material>;
const session = () => new Proxy({} as Mats, { get: (o, k: string) => o[k], has: (o, k) => k in o });
type Resolver = { derived: Map<string, { base: string }>; materialOf(mat: string, materials: Mats): THREE.Material };

async function arrive(def: (typeof LEVELS)[number], mats: Mats) {
  const physics = new Physics(); await physics.init();
  const b = new LevelBuilder(physics); b.level = def.id; def.build(b);
  const own = b as unknown as Resolver;
  for (const name of b.materialNames()) if (!own.derived.has(name)) mats[name] ??= new THREE.MeshStandardMaterial();
  for (const name of own.derived.keys()) own.materialOf(name, mats);
  physics.world.free();
  const map = own.derived.has(DECAL) ? (mats[DECAL] as THREE.MeshStandardMaterial).map : null;
  return { derived: [...own.derived.keys()], words: map ? printed.get(map.image as object)! : [], map };
}

describe('arriving from the level before', () => {
  beforeAll(() => { vi.stubGlobal('document', { createElement: page }); });
  afterAll(() => { vi.unstubAllGlobals(); });
  for (const [i, def] of LEVELS.entries()) if (i) it(`${def.name} has its own labels and skins, the same as when it is loaded by itself`, async () => {
    const alone = await arrive(def, session()), mats = session(), before = await arrive(LEVELS[i - 1]!, mats), after = await arrive(def, mats);
    expect(after.words).toEqual(alone.words);
    if (before.map && after.map) expect(after.map).not.toBe(before.map);
    for (const name of after.derived) expect(mats[name]!.userData.level, name).toBe(def.id);
    if (def.id === 'hydroponics') { expect(before.words.length).toBeGreaterThan(20); expect(after.words).toContain('IRRIGATION MAIN 3'); expect(before.words).not.toContain('IRRIGATION MAIN 3'); }
  }, 120_000);
});
