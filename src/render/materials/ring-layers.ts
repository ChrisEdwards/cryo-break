// The photographed (or painted) surfaces the frozen ring is made of: one image pair per layer, baked by
// `node scripts/textures.ts`, loaded into one texture array by ring.ts. Layer order is the array's order.
// `tile` is how many metres one repeat covers. No imports: the bake script reads this file too.
export const RING_LAYER_SIZE = 1024;
export const RING_LAYERS = [
  { name: 'enamel', tile: 1.6 },   // sprayed enamel: water marks, hairline scratches (MT2)
  { name: 'brushed', tile: 2 },    // anodised plate, grain along u (MT9)
  { name: 'tank', tile: 2 },       // stainless that held water: tide lines, runs, droplets (MT10)
  { name: 'cast', tile: 1 },       // sand casting under thick paint
  { name: 'plastic', tile: 1 },    // moulded pipe: fine grain, scuffs, mineral blush
  { name: 'rubber', tile: 0.5 },   // matt rubber with dust in it
  { name: 'jacket', tile: 1 },     // woven glass-cloth lagging, lashed round pipes (v runs round)
  { name: 'quilt', tile: 4 },      // four by four cells of foil insulation, hems on the borders (MT1)
  { name: 'frost', tile: 1.5 },    // thick hoarfrost (MT6): also what the material frosts over with
  { name: 'coilIce', tile: 2 },    // eleven years of ice on a cooling coil (MT11)
  { name: 'basinIce', tile: 3 },   // deep bottle-green lake ice (MT5)
  { name: 'clad', tile: 2.4 },     // two standing-seam insulated panels
  { name: 'galv', tile: 1 },       // spangled galvanised sheet: trays and ducts
  { name: 'steel', tile: 2 },      // structural steel, painted dark and rubbed
  { name: 'perf', tile: 0.5 },     // perforated acoustic sheet
  { name: 'lining', tile: 2 },     // coated pipe lining with tide lines (MT7)
  { name: 'soil', tile: 1.8 },     // potting mix with bark, perlite and moss (MT12)
  { name: 'paver', tile: 2.4 },    // ribbed pavers with moss in the joints (MT8)
  { name: 'ceramic', tile: 1.74 },
  { name: 'kilnEnamel', tile: 1.37 },
  { name: 'graphite', tile: 1.14 },
  { name: 'oxide', tile: 2.6 },
  { name: 'treadSteel', tile: 1.48 },
  { name: 'patternWood', tile: 1.8 },
] as const;
export type RingLayer = typeof RING_LAYERS[number]['name'];
