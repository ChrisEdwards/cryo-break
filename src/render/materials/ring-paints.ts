// Every finish the frozen ring's kit can wear. A paint is a surface layer (ring-layers.ts) tinted to an average colour,
// with its own metalness, gloss and relief. Vertices name their paint, so parts in different paints share one draw.
import { RING_LAYERS, type RingLayer } from './ring-layers';

export interface RingPaint {
  layer: RingLayer;
  /** What the surface averages out to under white light, sRGB. */
  tint: number;
  metal: number;
  /** Added to the photographed roughness. */
  rough?: number;
  relief?: number;
  /** What shows on a rubbed edge: bare metal under paint, or the same stuff polished. */
  /** `slots` is polished plate with rows of square holes 5 cm apart, cut in the shader so they stay crisp at your feet. */
  /** `stitch` is padding quilted in diamonds 26 cm across, also worked out in the shader. The shape's uv decides where they fall.
   * `braid` is woven sleeving in 12 mm strands, for hoses: make the tube 42 mm in radius, or a multiple, and the weave meets itself. */
  /** `blocks` is ceramic in 1.2 m blocks, their joints drawn in the shader so they hold together across a hall. Lay the uv so a block ends on a multiple of 1.2. */
  /** `chipped` is a working machine's paint: knocked through to rust-red primer and then steel, along every edge and in nicks across the flats. */
  wear?: 'bare' | 'polish' | 'chalk' | 'slots' | 'stitch' | 'braid' | 'chipped' | 'blocks';
  /** Kept dry and wiped down for eleven years: no damp has run down it, and its tone hardly drifts. */
  clean?: boolean;
  /** Walked on: the room's own hoarfrost never settles on it. */
  trodden?: boolean;
  /** Metres per repeat, if not the layer's own. */
  tile?: number;
}
const p = <K extends string>(t: Record<K, RingPaint>) => t;
export const RING_PAINTS = p({
  // enamel: production lots of the same green, and the colours that mean something
  sage: { layer: 'enamel', tint: 0x84937e, metal: 0.12 },
  sageLight: { layer: 'enamel', tint: 0x97a48f, metal: 0.12 },
  sageDark: { layer: 'enamel', tint: 0x687866, metal: 0.12, rough: 0.05 },
  sageGrey: { layer: 'enamel', tint: 0x7d8a80, metal: 0.12, rough: 0.04 },
  // the same enamel where it is coldest and never sees a grow lamp: the green has nearly gone out of it
  coldSage: { layer: 'enamel', tint: 0x65706b, metal: 0.16, rough: -0.02 },
  coldSageLight: { layer: 'enamel', tint: 0x7a857e, metal: 0.16, rough: -0.02 },
  coldSageDeep: { layer: 'enamel', tint: 0x4b5653, metal: 0.16 },
  white: { layer: 'enamel', tint: 0xc3c6bf, metal: 0.04, rough: 0.08, wear: 'chalk' },
  whiteCool: { layer: 'enamel', tint: 0xa9b1b1, metal: 0.06, rough: 0.05, wear: 'chalk' },
  charcoal: { layer: 'enamel', tint: 0x33383a, metal: 0.2, rough: 0.08 },
  teal: { layer: 'enamel', tint: 0x1f5c58, metal: 0.1 },
  tealGrey: { layer: 'enamel', tint: 0x4c706d, metal: 0.12, rough: 0.03 },
  tealPale: { layer: 'enamel', tint: 0x6b8c88, metal: 0.12, rough: 0.03 },
  red: { layer: 'enamel', tint: 0x9a2620, metal: 0.1, rough: -0.04 },
  amber: { layer: 'enamel', tint: 0xc78a2c, metal: 0.1 },
  // The Seed Archive's own green, darker and older than the farm's: a cabinet maker's colour.
  vaultGreen: { layer: 'enamel', tint: 0x3d5644, metal: 0.1, rough: -0.03, wear: 'chalk' },
  vaultDark: { layer: 'enamel', tint: 0x2c3c32, metal: 0.1, wear: 'chalk' },
  cream: { layer: 'enamel', tint: 0xb9ad95, metal: 0.06, rough: 0.05, wear: 'chalk' },
  // metals. Metalness stays below mirror: the ring is dark, and a mirror of a dark room is black.
  aluminium: { layer: 'brushed', tint: 0xadb2b2, metal: 0.45, rough: 0.06, wear: 'polish' },
  aluminiumDark: { layer: 'brushed', tint: 0x74797b, metal: 0.5, rough: 0.08, wear: 'polish' },
  stainless: { layer: 'brushed', tint: 0xa6aaac, metal: 0.72, rough: -0.06, wear: 'polish' },
  tank: { layer: 'tank', tint: 0x9ba19f, metal: 0.55, wear: 'polish' },
  tankDark: { layer: 'tank', tint: 0x4d5655, metal: 0.5, rough: 0.06, wear: 'polish' },
  copper: { layer: 'brushed', tint: 0x9a5f40, metal: 0.62, rough: 0.04, wear: 'polish' },
  verdigris: { layer: 'cast', tint: 0x5c8372, metal: 0.15, rough: 0.12, relief: 0.6, tile: 0.5, wear: 'chalk' },
  galv: { layer: 'galv', tint: 0x868d90, metal: 0.5, wear: 'polish' },
  galvDark: { layer: 'galv', tint: 0x565d61, metal: 0.45, rough: 0.05, wear: 'polish' },
  steel: { layer: 'steel', tint: 0x6d7375, metal: 0.4 },
  steelDark: { layer: 'steel', tint: 0x3d4346, metal: 0.32, rough: 0.04 },
  black: { layer: 'steel', tint: 0x111415, metal: 0.02, rough: 0.25, relief: 0.25, wear: 'chalk' },
  // castings
  castSage: { layer: 'cast', tint: 0x63786a, metal: 0.12, relief: 0.42, tile: 0.7 },
  castTeal: { layer: 'cast', tint: 0x23605a, metal: 0.12, relief: 0.42, tile: 0.7 },
  castGrey: { layer: 'cast', tint: 0x83898a, metal: 0.35, relief: 0.42, tile: 0.7 },
  castDark: { layer: 'cast', tint: 0x43494b, metal: 0.3, relief: 0.42, tile: 0.7 },
  castWhite: { layer: 'cast', tint: 0xb2b6b1, metal: 0.05, relief: 0.42, tile: 0.7, wear: 'chalk' },
  // machined and painted castings you stand next to: a finer, flatter skin than the raw ones
  castSteel: { layer: 'cast', tint: 0x8f9596, metal: 0.55, rough: -0.1, relief: 0.32, tile: 0.42, wear: 'polish' },
  castPale: { layer: 'cast', tint: 0xa9aea8, metal: 0.12, rough: -0.05, relief: 0.3, tile: 0.55 },
  yellow: { layer: 'enamel', tint: 0xb98d2c, metal: 0.05, rough: 0.02, wear: 'bare' },
  castGreen: { layer: 'cast', tint: 0x5b7262, metal: 0.14, rough: -0.08, relief: 0.3, tile: 0.55 },
  // pipe, seals, lagging
  pvcWhite: { layer: 'plastic', tint: 0xc4c7c1, metal: 0, wear: 'chalk' },
  pvcTeal: { layer: 'plastic', tint: 0x1d625d, metal: 0, wear: 'chalk' },
  pvcGrey: { layer: 'plastic', tint: 0x767d7e, metal: 0, wear: 'chalk' },
  rubber: { layer: 'rubber', tint: 0x1b1d1f, metal: 0, wear: 'chalk' },
  rubberGrey: { layer: 'rubber', tint: 0x3c4142, metal: 0, wear: 'chalk' },
  jacket: { layer: 'jacket', tint: 0xb4b2a6, metal: 0, wear: 'chalk' },
  jacketGrey: { layer: 'jacket', tint: 0x7e8584, metal: 0, wear: 'chalk' },
  quilt: { layer: 'quilt', tint: 0xdde2e4, metal: 0.42, rough: 0.06, wear: 'polish' },
  // the drum's belly in the Brine Gallery: heavy foil, seen at arm's length, dark until a light slides along it
  quiltBelly: { layer: 'quilt', tint: 0xb4babe, metal: 0.78, rough: 0.03, relief: 0.5, wear: 'polish' },
  quiltDark: { layer: 'quilt', tint: 0xa4abae, metal: 0.45, rough: 0.1, wear: 'polish' },
  // sheet
  clad: { layer: 'clad', tint: 0xa9b2b2, metal: 0.35, wear: 'polish' },
  cladSage: { layer: 'clad', tint: 0x72856f, metal: 0.12 },
  perf: { layer: 'perf', tint: 0x7f8687, metal: 0.4, wear: 'polish' },
  perfSage: { layer: 'perf', tint: 0x66795f, metal: 0.12 },
  // the Heart: warm fabric over the insulation, sheet you walk on, and what things grow in
  pad: { layer: 'plastic', tint: 0x746c66, metal: 0, rough: 0.12, wear: 'chalk' },
  padDark: { layer: 'plastic', tint: 0x68605a, metal: 0, rough: 0.12, wear: 'chalk' },
  warmGrey: { layer: 'enamel', tint: 0x9d948a, metal: 0.08, rough: 0.06, wear: 'chalk' },
  warmGreyDark: { layer: 'enamel', tint: 0x7f776e, metal: 0.08, rough: 0.08, wear: 'chalk' },
  deckPerf: { layer: 'brushed', tint: 0x676058, metal: 0.28, rough: 0.02, wear: 'slots' },
  deckFrame: { layer: 'brushed', tint: 0x7f7a75, metal: 0.42, rough: 0.02, wear: 'polish' },
  deckPale: { layer: 'brushed', tint: 0xb9a79c, metal: 0.3, rough: 0.02, wear: 'slots' },
  kerbStone: { layer: 'enamel', tint: 0xbda89c, metal: 0.04, rough: 0.08, wear: 'chalk' },
  deckWet: { layer: 'brushed', tint: 0x48433f, metal: 0.2, rough: -0.06, wear: 'slots' },
  deckWetFrame: { layer: 'brushed', tint: 0x4a433d, metal: 0.1, rough: 0.02, wear: 'polish' },
  railYellow: { layer: 'enamel', tint: 0xe8dc00, metal: 0.05, rough: -0.02 },
  pipeBlue: { layer: 'plastic', tint: 0x2b5f94, metal: 0, wear: 'chalk' },
  pipeRed: { layer: 'plastic', tint: 0xa8402c, metal: 0, wear: 'chalk' },
  pipeYellow: { layer: 'plastic', tint: 0xcf9a2a, metal: 0, wear: 'chalk' },
  warmStone: { layer: 'cast', tint: 0x7a6650, metal: 0, relief: 0.5, tile: 0.9, wear: 'chalk' },
  // SPARK's dock
  olive: { layer: 'enamel', tint: 0x4d5a36, metal: 0.08 },
  brass: { layer: 'brushed', tint: 0xb0873e, metal: 0.7, rough: -0.02, wear: 'polish' },
  leather: { layer: 'rubber', tint: 0x6b4527, metal: 0, rough: -0.05, wear: 'polish' },
  leatherDark: { layer: 'rubber', tint: 0x35231a, metal: 0, wear: 'polish' },
  hoseGreen: { layer: 'plastic', tint: 0x1d4a2c, metal: 0, rough: -0.1, wear: 'chalk' },
  enamelWare: { layer: 'enamel', tint: 0xcdc6b4, metal: 0.02, rough: -0.18, relief: 0.4, wear: 'chalk' },
  rustChip: { layer: 'cast', tint: 0x4a2a1a, metal: 0.1, tile: 0.1, wear: 'chalk' },
  lanyard: { layer: 'jacket', tint: 0x7c3034, metal: 0, tile: 0.12, wear: 'chalk' },
  leafGreen: { layer: 'plastic', tint: 0x5f8f2c, metal: 0, wear: 'chalk' },
  leafStem: { layer: 'plastic', tint: 0x86a552, metal: 0, wear: 'chalk' },
  tomato: { layer: 'plastic', tint: 0xa01804, metal: 0, rough: -0.2, wear: 'chalk' },
  terracotta: { layer: 'cast', tint: 0x9a5534, metal: 0, relief: 0.4, wear: 'chalk' },
  soil: { layer: 'soil', tint: 0x40352a, metal: 0, relief: 1.4, wear: 'chalk' },
  paver: { layer: 'paver', tint: 0x73756a, metal: 0, wear: 'chalk' },
  pondBed: { layer: 'lining', tint: 0x2e4a40, metal: 0, rough: 0.2, wear: 'chalk' },
  lining: { layer: 'lining', tint: 0x5a7872, metal: 0.15, wear: 'chalk' },
  // the header tank's wall: the same coating in longer lengths, bleached by hard water
  tankLining: { layer: 'lining', tint: 0x6a7773, metal: 0.12, tile: 3.4, relief: 0.35, wear: 'chalk' },
  // the irrigation main: deep blue-green outside, wet lining inside
  tealMain: { layer: 'enamel', tint: 0x2c5a56, metal: 0.12, rough: -0.03 },
  boreLining: { layer: 'lining', tint: 0x4a6b73, metal: 0.16, tile: 2.6, relief: 0.4, wear: 'chalk' },
  // the slosh baffles: sheet with real holes, cut by the wet ring material (ring-wet.ts)
  holed: { layer: 'brushed', tint: 0xc9cfcf, metal: 0.3, rough: 0.04, wear: 'polish' },
  // handrails: rolled, pickled, polished by gloves. The brushed sheet's grain reads as timber on a bar this thin
  railSteel: { layer: 'steel', tint: 0xa9b0b2, metal: 0.62, rough: -0.14, relief: 0.3, wear: 'polish' },
  pvcBlue: { layer: 'plastic', tint: 0x2f5a7c, metal: 0, wear: 'chalk' },
  // dosing tube and cable jackets, coloured by what they carry
  tubeGreen: { layer: 'plastic', tint: 0x3f9a63, metal: 0, rough: -0.1, wear: 'chalk' },
  tubeAmber: { layer: 'plastic', tint: 0xc98f2c, metal: 0, rough: -0.1, wear: 'chalk' },
  tubeOrange: { layer: 'plastic', tint: 0xb4592a, metal: 0, wear: 'chalk' },
  // ice you can stand next to; clear ice and icicles are ice.ts
  frost: { layer: 'frost', tint: 0xdfe8ec, metal: 0, wear: 'chalk' },
  coilIce: { layer: 'coilIce', tint: 0xc3d6da, metal: 0, wear: 'chalk' },
  basinIce: { layer: 'basinIce', tint: 0x1f5a49, metal: 0, wear: 'chalk' },
  // The cryo deck: a clinic, not a farm. Enamel kept clean, and nothing green in it.
  pearl: { layer: 'enamel', tint: 0xd6d3d0, metal: 0.03, rough: -0.1, relief: 0.25, wear: 'chalk', clean: true },
  pearlWarm: { layer: 'enamel', tint: 0xd9d3cb, metal: 0.03, rough: -0.07, relief: 0.25, wear: 'chalk', clean: true },
  pearlCool: { layer: 'enamel', tint: 0xcccccf, metal: 0.03, rough: -0.08, relief: 0.25, wear: 'chalk', clean: true },
  ink: { layer: 'plastic', tint: 0x232a45, metal: 0, rough: 0.05, relief: 0.5, wear: 'chalk', clean: true },
  inkPad: { layer: 'plastic', tint: 0x1f2640, metal: 0, rough: 0.02, relief: 0.25, tile: 0.9, wear: 'stitch', clean: true },
  plum: { layer: 'enamel', tint: 0x51435a, metal: 0.03, rough: -0.02, relief: 0.25, wear: 'chalk', clean: true },
  plumPad: { layer: 'rubber', tint: 0x51435a, metal: 0, rough: -0.12, relief: 0.6, wear: 'chalk', clean: true },
  chalk: { layer: 'enamel', tint: 0x8fa3ba, metal: 0.03, rough: -0.04, relief: 0.25, wear: 'chalk', clean: true },
  // Pressed sheets and pillows, and the curtains round a bed.
  linen: { layer: 'jacket', tint: 0xd4d7e0, metal: 0, relief: 0.4, tile: 0.5, wear: 'chalk', clean: true },
  curtain: { layer: 'jacket', tint: 0x6286b0, metal: 0, relief: 0.35, tile: 0.4, wear: 'chalk', clean: true },
  // Only for coolant lines a finger or two thick, and their joints.
  gold: { layer: 'brushed', tint: 0xcfa559, metal: 0.62, rough: 0.04, relief: 0.5, wear: 'polish', clean: true },
  goldDull: { layer: 'cast', tint: 0xa47c3f, metal: 0.6, rough: -0.08, relief: 0.3, tile: 0.42, wear: 'polish', clean: true },
  // Braided sleeving over a coolant hose.
  hoseBraid: { layer: 'plastic', tint: 0x35557e, metal: 0.08, rough: -0.05, relief: 0.2, wear: 'braid', clean: true },
  // The Heart's dome: insulation quilt, tan where the warm lamps find it.
  quiltTan: { layer: 'plastic', tint: 0x746858, metal: 0, rough: 0.12, wear: 'chalk' },
  quiltTanDark: { layer: 'plastic', tint: 0x5c5246, metal: 0, rough: 0.12, wear: 'chalk' },
  // The Thaw Corridor: vinyl for hands and backs, and the aluminised cloth of its bellows.
  creamPad: { layer: 'rubber', tint: 0xc4ae93, metal: 0, rough: -0.16, relief: 0.35, wear: 'chalk', clean: true },
  pleat: { layer: 'brushed', tint: 0xc2c0c4, metal: 0.55, rough: -0.08, relief: 0.35, tile: 1.3, wear: 'polish', clean: true },
  // Foundry. Scorch and traffic are local to the work, never in the repeating tile.
  boneCeramic: { layer: 'ceramic', tint: 0xcdc5b9, metal: 0, wear: 'chalk' },
  scorchedCeramic: { layer: 'ceramic', tint: 0xc4b4a1, metal: 0, rough: 0.09, wear: 'chalk' },
  hallCeramic: { layer: 'ceramic', tint: 0xcdc5b9, metal: 0, wear: 'blocks' },
  hallScorched: { layer: 'ceramic', tint: 0xc4b4a1, metal: 0, rough: 0.09, wear: 'blocks' },
  hullBlack: { layer: 'steel', tint: 0x2c2d30, metal: 0.22, rough: 0.06, relief: 0.22, wear: 'chipped' },
  foundryOrange: { layer: 'kilnEnamel', tint: 0xb0651f, metal: 0.08, rough: 0.1, relief: 0.6, wear: 'chipped' },
  foundryBlue: { layer: 'steel', tint: 0x1f3458, metal: 0.1, rough: 0.12, relief: 0.25, wear: 'chipped' },
  foundryAmber: { layer: 'kilnEnamel', tint: 0xc59527, metal: 0.08, rough: 0.12, relief: 0.6, wear: 'chipped' },
  sootBlack: { layer: 'graphite', tint: 0x333339, metal: 0.17, wear: 'polish' },
  cutSteel: { layer: 'brushed', tint: 0xd3d4d2, metal: 0.69, rough: -0.08, wear: 'polish' },
  foundryDeck: { layer: 'treadSteel', tint: 0x535863, metal: 0.48, wear: 'polish' },
  // pinholed ceiling board, the colour thirty years of smoke left it
  fibreTile: { layer: 'perf', tint: 0x8c8982, metal: 0, rough: 0.3, relief: 0.35, wear: 'chalk', trodden: true },
  // the Tool Crib's ramp: black chequered plate, scuffed too often for frost to settle
  /** Chequer for a long level lane: at a shallow angle more metal mirrors the environment's teal. */
  lanePlate: { layer: 'treadSteel', tint: 0x4c4843, metal: 0.08, rough: 0.2, relief: 1.7, wear: 'polish', trodden: true },
  rampPlate: { layer: 'treadSteel', tint: 0x383634, metal: 0.45, rough: -0.02, relief: 1.7, wear: 'polish', trodden: true },
  wornPath: { layer: 'treadSteel', tint: 0x858890, metal: 0.58, rough: -0.18, wear: 'polish' },
  frozenMetal: { layer: 'oxide', tint: 0x7b7f88, metal: 0.42, rough: 0.16, relief: 0.55, wear: 'polish' },
  patternTimber: { layer: 'patternWood', tint: 0xb06f34, metal: 0, wear: 'chalk' },
  setOil: { layer: 'steel', tint: 0x0b0a09, metal: 0.02, rough: -0.12, relief: 0.2, wear: 'chalk', trodden: true }, // rime never showed on it: old oil, still dark
  packStraw: { layer: 'jacket', tint: 0x8a744c, metal: 0, rough: 0.1, wear: 'chalk', trodden: true }, // wood wool in crates
  benchTimber: { layer: 'patternWood', tint: 0x5f3d24, metal: 0, rough: 0.04, wear: 'chalk', trodden: true }, // a bench top dark with oil and hands
  paleTimber: { layer: 'patternWood', tint: 0xd8b47c, metal: 0, rough: 0.06, wear: 'chalk', trodden: true }, // fresh from the plane
  mouldSand: { layer: 'cast', tint: 0x0f0e0d, metal: 0, rough: 0.25, relief: 0.9, tile: 0.35, wear: 'chalk', trodden: true }, // black with coal dust, packed
  storeTimber: { layer: 'patternWood', tint: 0x7d6a50, metal: 0, rough: 0.1, wear: 'chalk' }, // bearers and broom handles: old, grey, handled
  // a tool board's punched sheet. Lay its uv at 2 to the metre: 17 mm holes on a 26 mm pitch
  pegSteel: { layer: 'steel', tint: 0x35363a, metal: 0.16, rough: 0.12, relief: 0.15, wear: 'slots' },
  runwaySteel: { layer: 'steel', clean: true, tint: 0x65686a, metal: 0.52, rough: -0.11, relief: 0.07, wear: 'polish', tile: 0.46 },
  dispatchSteel: { layer: 'steel', clean: true, tint: 0x414648, metal: 0.46, rough: 0.05, relief: 0.09, wear: 'polish', tile: 0.38 },
  visorSmoke: { layer: 'plastic', tint: 0x151914, metal: 0.4, rough: -0.21, relief: 0.05, clean: true },
  lockerBlue: { layer: 'enamel', tint: 0x8497ab, metal: 0, rough: 0.32, relief: 0.04, clean: true, wear:'chalk' },
  dispatchLino: { layer: 'rubber', clean:true, tint: 0x393b39, metal: 0.02, rough: 0.17, relief: 0.08, wear: 'polish', tile: 0.42 },
  dispatchHide: { layer: 'rubber', clean: true, tint: 0x372f28, wear:'chalk', metal: 0, rough: 0.16, relief: 0.16, tile: 0.32 },
  dispatchSage: { layer: 'enamel', tint: 0x536264, metal: 0.17, rough: 0.14, relief: 0.39, wear: 'chipped' },
  dispatchTop: { layer: 'steel', clean: true, tint: 0x303539, metal: 0.26, rough: 0.31, relief: 0.38, tile: 0.52, wear: 'chipped' },
  fireOxide: { layer: 'enamel', tint: 0x72291e, metal: 0.14, rough: 0.15, relief: 0.47, wear: 'chipped' },
  dispatchCream: { layer: 'enamel', tint: 0x94897a, metal: 0.11, rough: 0.09, relief: 0.19, wear: 'chipped' },
  craneOrange: { layer: 'enamel', tint: 0x91551e, metal: 0.13, rough: 0.13, relief: 0.3, wear: 'chipped' },
});
export type RingPaintName = keyof typeof RING_PAINTS;
export const RING_PAINT_NAMES = Object.keys(RING_PAINTS) as RingPaintName[];
export const paintIndex = Object.fromEntries(RING_PAINT_NAMES.map((n, i) => [n, i])) as Record<RingPaintName, number>;
export const paintTile = (n: RingPaintName) => RING_PAINTS[n].tile ?? RING_LAYERS.find((l) => l.name === RING_PAINTS[n].layer)!.tile;
