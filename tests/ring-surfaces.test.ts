// A level loads only the surfaces its paints ask for: every paint found on what it draws must have asked.
import { expect, it, vi } from 'vitest';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { buildLevel1 } from '../src/levels/wake-cycle/build';
import { cook } from '../src/render/later';
import { ringSurfaces } from '../src/render/materials/ring';
import { LEVEL_FILES } from '../src/levels/files';
import { RING_LAYERS } from '../src/render/materials/ring-layers';
import { RING_PAINTS, RING_PAINT_NAMES } from '../src/render/materials/ring-paints';

it('Level 1 asks for the surfaces it wears, and not for all of them', async () => {
  const method = () => {}; vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
  const p = new Physics(); await p.init(); const b = new LevelBuilder(p); buildLevel1(b);
  const asked = ringSurfaces(), worn = new Set<string>();
  for (const [mat, list] of b.geometry()) if (/ring/i.test(mat) && !/^decal|lens|ice$/.test(mat)) for (const g of list) {
    const c = cook(g).getAttribute('color').array as Uint8Array;
    for (let i = 0; i < c.length; i += 4) worn.add(RING_PAINTS[RING_PAINT_NAMES[c[i]!]!].layer);
  }
  expect(worn.size).toBeGreaterThan(2);
  for (const layer of worn) expect(asked).toContain(layer);
  expect(asked.length).toBeLessThan(RING_LAYERS.length);
  // and the loading screen counts them (src/levels/files.ts)
  for (const layer of asked) expect(LEVEL_FILES['wake-cycle']).toContain(`textures/ring/${layer}.color.avif`);
});
