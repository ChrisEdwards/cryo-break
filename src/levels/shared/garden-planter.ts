// Plants a garden: fills a bed's outline with a named mix, spills vines over an edge or off a rail, stands trees.
// Everything planted through one planter is one garden, and one draw call (render/foliage-living/).
//   const garden = new GardenPlanter(9);
//   garden.bed(outline, top, 'kitchen', { back: ([x, z]) => distance from the front, 0 to 1 });
//   garden.drape(edge, [0.8, 2.4]);            // `edge` runs with the drop on its left
//   garden.tree('fig', [x, y, z], 5.5);
//   garden.build(b, anchor);
import { insidePoly, type LevelBuilder, type V3 } from '../../game/level';
import type { LivingDef, LivingPlanting } from '../../render/foliage-living/living';
import { kindOf, type LivingKind } from '../../render/foliage-living/species';
import { seeded } from '../../render/foliage-living/grower';
import { plantModel, type PlantModel } from '../../render/foliage-living/mesh';
import { studioShut } from '../../render/painters';

export type Outline = [number, number][];
type Mix = [LivingKind, number][];
export interface Tier {
  /** Which part of the bed's depth it grows in: 0 the front edge, 1 the back. */
  from: number; to: number;
  crops: Mix;
  /** Metres between plants, and their scale. */
  spacing: number; scale: [number, number];
  /** Metres of one crop before the next begins. 0 mixes them plant by plant. */
  block?: number;
  /** Times the garden's own tint. */
  tint?: [number, number, number];
}

/** What grows together. Crops stand in blocks, low at the front and tall at the back, over a floor of creepers. */
export const MIXES = {
  /** Salads and herbs in front of leafy crops, with tomatoes on strings at the back: a bed you walk beside. */
  kitchen: [
    { from: 0, to: 1, crops: [['clover', 2], ['thyme', 3], ['moss', 1]], spacing: 0.5, scale: [0.85, 1.2] },
    { from: 0, to: 0.62, crops: [['lettuce', 3], ['basil', 2.4], ['redleaf', 1.2], ['lavender', 1.4], ['parsley', 1.4], ['mint', 1.4], ['marigold', 1.2]], spacing: 0.33, scale: [1, 1.35], block: 0.95 },
    { from: 0.55, to: 0.85, crops: [['basil', 3], ['chard', 2.2], ['kale', 1.2], ['squash', 1.5], ['lavender', 1]], spacing: 0.4, scale: [0.95, 1.3], block: 1.2 },
    { from: 0.74, to: 1, crops: [['tomato', 5], ['pole', 1], ['wheat', 1.6]], spacing: 0.42, scale: [0.72, 0.95], block: 2.6 },
  ],
  /** Climbers on strings along a wall, broad leaves before them, herbs at the kerb. */
  wall: [
    { from: 0, to: 0.85, crops: [['clover', 3], ['moss', 2], ['thyme', 1]], spacing: 0.75, scale: [0.95, 1.35] },
    { from: 0, to: 0.26, crops: [['lettuce', 3], ['basil', 3], ['mint', 2], ['parsley', 1.5], ['fern', 1.5], ['redleaf', 0.8], ['lavender', 1.2], ['marigold', 1.8]], spacing: 0.42, scale: [1.05, 1.5], block: 1.8 },
    { from: 0.22, to: 0.55, crops: [['squash', 3], ['chard', 2], ['kale', 1.5], ['basil', 2], ['fern', 1.4], ['wheat', 6]], spacing: 0.52, scale: [1.1, 1.5], block: 2.4 },
    { from: 0.5, to: 0.86, crops: [['taro', 2.4], ['banana', 0.9], ['tomato', 4.2], ['pole', 1.2], ['cucumber', 1.6]], spacing: 0.72, scale: [1, 1.35], block: 3.2 },
    // Broad leaves standing clear of the rest, so the bed's outline rises and falls.
    { from: 0.12, to: 0.8, crops: [['taro', 6], ['banana', 2], ['fern', 1.5]], spacing: 1.25, scale: [0.7, 1.8] },
    { from: 0.84, to: 1, crops: [['tomato', 4], ['pole', 1.6], ['cucumber', 1.8]], spacing: 0.5, scale: [1.2, 1.65], block: 3.6 },
  ],
  /** Shade under a deck. */
  shade: [
    { from: 0, to: 1, crops: [['moss', 4], ['clover', 1]], spacing: 0.55, scale: [0.9, 1.4] },
    { from: 0, to: 0.7, crops: [['fern', 4], ['mint', 2]], spacing: 0.5, scale: [0.8, 1.3], block: 1.5 },
    { from: 0.45, to: 1, crops: [['taro', 3], ['fern', 2]], spacing: 0.62, scale: [0.9, 1.35], block: 2.5 },
  ],
  /** A low strip on a lip you look over: full, but under eye height. */
  lip: [
    { from: 0, to: 1, crops: [['thyme', 2], ['clover', 2]], spacing: 0.48, scale: [0.9, 1.25] },
    { from: 0, to: 1, crops: [['basil', 4], ['squash', 3], ['marigold', 2.4], ['mint', 1.6]], spacing: 0.4, scale: [1.15, 1.6], block: 1.5 },
    { from: 0.2, to: 1, crops: [['squash', 3], ['chard', 2], ['basil', 2]], spacing: 1, scale: [0.85, 1.25] },
  ],
  /** A narrow step between terraces: one crop deep, spilling. */
  step: [
    { from: 0, to: 1, crops: [['clover', 2], ['thyme', 2], ['moss', 1]], spacing: 0.6, scale: [0.95, 1.3] },
    { from: 0, to: 0.5, crops: [['lettuce', 3], ['basil', 3], ['mint', 2.4], ['parsley', 2], ['redleaf', 0.8], ['lavender', 1.1], ['marigold', 1.2]], spacing: 0.4, scale: [1.2, 1.65], block: 1.9 },
    { from: 0.36, to: 0.8, crops: [['basil', 3], ['chard', 2.4], ['squash', 3], ['kale', 1.6], ['wheat', 3.4], ['fern', 1.2], ['taro', 0.8]], spacing: 0.5, scale: [1.2, 1.65], block: 2.3 },
    { from: 0.72, to: 1, crops: [['tomato', 4], ['wheat', 5], ['pole', 1], ['cucumber', 1.2]], spacing: 0.46, scale: [0.62, 0.9], block: 2.6 },
    { from: 0.2, to: 0.9, crops: [['taro', 5], ['banana', 1.2], ['fern', 1.4]], spacing: 1.5, scale: [0.5, 1.45] },
  ],
  /** Under a tree. */
  understorey: [
    { from: 0, to: 1, crops: [['moss', 2], ['clover', 3], ['thyme', 1]], spacing: 0.6, scale: [0.95, 1.35] },
    { from: 0, to: 0.55, crops: [['mint', 1.4], ['lavender', 1.6], ['lettuce', 1], ['basil', 2.6], ['marigold', 1.6]], spacing: 0.4, scale: [1.05, 1.45], block: 1.4 },
    { from: 0.3, to: 1, crops: [['taro', 4], ['fern', 2], ['squash', 2]], spacing: 0.7, scale: [0.8, 1.4], block: 1.6 },
  ],
  /** Flowers beside a walk, in drifts of one colour, a step or two from your feet. */
  border: [
    { from: 0, to: 1, crops: [['clover', 2], ['thyme', 3]], spacing: 0.5, scale: [0.85, 1.2] },
    { from: 0, to: 0.6, crops: [['marigold', 4], ['lavender', 2.4], ['thyme', 1], ['basil', 0.8]], spacing: 0.34, scale: [0.95, 1.3], block: 1.5 },
    { from: 0.45, to: 1, crops: [['lavender', 4], ['marigold', 2.4], ['squash', 1.6], ['mint', 0.6]], spacing: 0.4, scale: [1.15, 1.55], block: 1.7 },
  ],
  /** A trough high overhead: seen from below and from far off, so only outline and colour count. */
  gallery: [
    { from: 0, to: 0.4, crops: [['basil', 3], ['lettuce', 2], ['mint', 2], ['fern', 2], ['marigold', 1.6], ['squash', 3], ['chard', 2]], spacing: 0.46, scale: [1.7, 2.3], block: 1.8 },
    { from: 0.4, to: 1, crops: [['tomato', 3], ['chard', 2], ['taro', 2], ['pole', 1.6], ['kale', 1]], spacing: 0.62, scale: [1.2, 1.65], block: 2.6 },
  ],
  /** Ground cover only. */
  carpet: [
    { from: 0, to: 1, crops: [['clover', 3], ['moss', 2], ['thyme', 2]], spacing: 0.55, scale: [0.9, 1.4] },
    // Something with a shape of its own here and there, or it reads as confetti.
    { from: 0, to: 1, crops: [['mint', 2], ['fern', 2.4], ['squash', 2], ['parsley', 1.4], ['chard', 1], ['marigold', 0.8]], spacing: 1.05, scale: [0.8, 1.2], block: 1.8 },
  ],
} satisfies Record<string, Tier[]>;
export type MixName = keyof typeof MIXES;

const VINES: Mix = [['bean-vine', 2.4], ['tomato-vine', 3.2], ['pea-vine', 1.4], ['cucumber-vine', 2.4], ['heart-vine', 1.8]];

export interface BedOptions {
  /** How far back in the bed a point is, 0 to 1. By default the middle is the back. */
  back?: (x: number, z: number) => number;
  /** Times the mix's usual spacing and scale. */
  spacing?: number; scale?: number;
  /** Leave out any plant whose foot is here. */
  clear?: (x: number, z: number) => boolean;
  /** Metres to keep a plant's foot inside the outline. */
  inset?: number;
}

/** Somewhere people walk: its outline, and its floor's height at a point. */
export interface Way { plan: Outline; floor: (x: number, z: number) => number; /** How far above its floor stays clear, if not `HEADROOM`. */ high?: number }
/** Leaves are kept out of a way from its floor to over a tall man's head. */
const HEADROOM = 2.2;

const boxes = new WeakMap<Way, readonly [number, number, number, number]>();
const boxOf = (way: Way) => {
  let box = boxes.get(way);
  if (!box) { const xs = way.plan.map(([x]) => x), zs = way.plan.map(([, z]) => z); boxes.set(way, box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]); }
  return box;
};
const thinned = new WeakMap<PlantModel, Float32Array>();
/** A plant's leaves as few points as will do: one for each 3 cm of space they pass through. */
function pointsOf(model: PlantModel, height: number) {
  let out = thinned.get(model);
  if (!out) {
    const p = model.levels[0]!.getAttribute('position'), seen = new Set<string>(), list: number[] = [], cell = Math.max(0.02, height * 0.03);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = `${Math.round(x / cell)} ${Math.round(y / cell)} ${Math.round(z / cell)}`;
      if (!seen.has(key)) { seen.add(key); list.push(x, y, z); }
    }
    thinned.set(model, out = new Float32Array(list));
  }
  return out;
}
/** Which of its grown specimens a planting is (living.ts draws the same one). */
export const specimen = ({ kind, seed }: LivingPlanting) => plantModel(kind, Math.floor(seeded(seed)() * (kindOf(kind).variants ?? 3)));
/** Whether any of these points of a plant, stood where it is planted, is inside a way. */
export function inTheWay(planting: LivingPlanting, points: ArrayLike<number>, ways: readonly Way[]): boolean {
  const { pos: [px, py, pz], yaw, tilt = 0, scale } = planting;
  const { sphere } = specimen(planting), r = (sphere.center.length() + sphere.radius) * scale;
  const near = ways.filter((way) => { const [x0, x1, z0, z1] = boxOf(way); return px > x0 - r && px < x1 + r && pz > z0 - r && pz < z1 + r; });
  if (!near.length) return false;
  const c = Math.cos(yaw), s = Math.sin(yaw), tc = Math.cos(tilt), ts = Math.sin(tilt);
  for (let i = 0; i < points.length; i += 3) {
    const lx = (points[i]! * tc + points[i + 1]! * ts) * scale, y = py + (points[i + 1]! * tc - points[i]! * ts) * scale, lz = points[i + 2]! * scale;
    const x = px + lx * c + lz * s, z = pz - lx * s + lz * c;
    for (const way of near) { const [x0, x1, z0, z1] = boxOf(way); if (x > x0 && x < x1 && z > z0 && z < z1 && insidePoly(way.plan, x, z)) { const up = y - way.floor(x, z); if (up > 0.03 && up < (way.high ?? HEADROOM)) return true; } }
  }
  return false;
}

export class GardenPlanter {
  readonly plants: LivingPlanting[] = [];
  private trees = new Set<LivingPlanting>();
  private random: () => number;
  /** `warm` tints every leaf: above 1 in red and below 1 in blue is foliage under golden light. */
  constructor(seed: number, private warm: readonly [number, number, number] = [1, 1, 1]) { this.random = seeded(seed); }

  between(lo: number, hi: number) { return lo + (hi - lo) * this.random(); }
  private pick(mix: Mix, roll = this.random()) {
    let left = roll * mix.reduce((sum, [, w]) => sum + w, 0);
    for (const [kind, w] of mix) if ((left -= w) <= 0) return kind;
    return mix[0]![0];
  }

  /** One plant. The same call always grows the same plant. */
  add(kind: LivingKind, pos: V3, { scale = 1, yaw = this.between(0, Math.PI * 2), tint, ripe = [1, 1, 1], tilt = kindOf(kind).hangs ? 0 : this.between(0, 0.09) }: Partial<Omit<LivingPlanting, 'kind' | 'pos'>> & { /** Times the garden's own tint. */ ripe?: [number, number, number] } = {}) {
    // Neighbours differ a little in colour: a warmer one here, a deeper one there.
    const v = this.between(0.88, 1.1), w = this.between(-0.05, 0.08);
    this.plants.push({ kind, pos, yaw, scale, tilt, seed: Math.floor(this.random() * 2 ** 31), tint: tint ?? [v * (1 + w) * this.warm[0] * ripe[0], v * this.warm[1] * ripe[1], v * (1 - w) * this.warm[2] * ripe[2]] });
  }

  bed(outline: Outline, y: number, mix: MixName | Tier[], { back, spacing = 1, scale = 1, clear, inset = 0.12 }: BedOptions = {}) {
    if (studioShut()) return; // a worker building the level for its steel: nobody will see these
    const tiers: Tier[] = typeof mix === 'string' ? MIXES[mix] : mix;
    const xs = outline.map(([x]) => x), zs = outline.map(([, z]) => z), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const edge = (x: number, z: number) => { let best = Infinity, a = outline[outline.length - 1]!; for (const c of outline) { best = Math.min(best, toSegment(x, z, a, c)); a = c; } return best; };
    let deepest = 0.01;
    for (let i = 0; i < 200; i++) { const x = this.between(x0, x1), z = this.between(z0, z1); if (insidePoly(outline, x, z)) deepest = Math.max(deepest, edge(x, z)); }
    for (const tier of tiers) {
      const step = tier.spacing * spacing, taken: Outline = [], roll = this.random();
      // Blocks: the crop belongs to the nearest of a scatter of centres.
      const centres = tier.block ? Array.from({ length: Math.max(1, Math.ceil((x1 - x0 + tier.block) * (z1 - z0 + tier.block) / (tier.block * tier.block))) },
        (_, i) => ({ x: this.between(x0, x1), z: this.between(z0, z1), kind: this.pick(tier.crops, (roll + i * 0.618) % 1) })) : null;
      // Darts: throw until the tier is as full as its spacing allows. Unlike rows, it fills a strip half a metre deep.
      const throws = Math.ceil((x1 - x0) * (z1 - z0) / (step * step) * 14), apart = (step * 0.8) ** 2;
      for (let i = 0; i < throws; i++) {
        const x = this.between(x0, x1), z = this.between(z0, z1), wobble = this.between(-0.03, 0.03);
        if (!insidePoly(outline, x, z)) continue;
        const e = edge(x, z);
        if (e < Math.min(inset, deepest * 0.5) || clear?.(x, z)) continue;
        const d = back ? back(x, z) : e / deepest;
        if (d < tier.from + (tier.from && wobble) || d > tier.to + (tier.to < 1 ? wobble : 0.01) || taken.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < apart)) continue;
        taken.push([x, z]);
        const kind = centres ? centres.reduce((a, c) => ((c.x - x) ** 2 + (c.z - z) ** 2 < (a.x - x) ** 2 + (a.z - z) ** 2 ? c : a)).kind : this.pick(tier.crops);
        this.add(kind, [x, y, z], { scale: this.between(...tier.scale) * scale, ripe: tier.tint });
      }
    }
  }

  /**
   * Vines over an edge. The line runs along the edge with the drop on its left, seen from above. Long and short gather
   * into swags, so the hem rises and falls and shows what is behind it.
   */
  drape(line: V3[], drop: [number, number], { crops = VINES, every = 0.34, block = 2.2, bare = 0, strands = false }: { crops?: Mix; every?: number; block?: number; bare?: number; /** Separate strands of small leaves: a long one is several plants end to end. A plant scaled up to reach has leaves like plates, and closes into a sheet. */ strands?: boolean } = {}) {
    const wave = this.between(0, 6), start = this.random();
    let along = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay, az] = line[i - 1]!, [bx, by, bz] = line[i]!, run = Math.hypot(bx - ax, bz - az), left = Math.atan2(bx - ax, bz - az);
      for (let s = this.between(0.2, 0.8) * every; s < run; s += every * this.between(0.75, 1.25)) {
        const t = s / run, at = along + s, swag = 0.5 + 0.5 * Math.sin(at * 1.15 + wave) * Math.cos(at * 0.37 + wave * 2);
        if (this.random() < bare * (1.4 - swag)) continue;
        const kind = this.pick(crops, (start + Math.floor((at + this.between(-0.3, 0.3)) / block) * 0.618) % 1), length = drop[0] + (drop[1] - drop[0]) * Math.min(1, swag * 0.4 + this.random() ** 1.4 * 0.75);
        const at3: V3 = [ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t], tall = kindOf(kind).height, yaw = left + this.between(-0.3, 0.3);
        if (!strands) { this.add(kind, at3, { scale: Math.min(1.7, Math.max(0.35, length / tall)), yaw }); continue; }
        for (let left = length, y = ay + (by - ay) * t; left > 0.3;) {
          const scale = Math.min(this.between(0.9, 1.08), Math.max(0.4, left / tall)), over = y === at3[1] ? 0 : 0.08;
          this.add(kind, [at3[0] + Math.sin(yaw) * over, y, at3[2] + Math.cos(yaw) * over], { scale, yaw });
          const reach = tall * scale * 0.8; y -= reach; left -= tall * scale > left - 0.2 ? left : reach;
        }
      }
      along += run;
    }
  }
  /** Vines off a rail in the open: they hang on both sides of it. */
  rail(a: V3, b: V3, drop: [number, number], options: Parameters<GardenPlanter['drape']>[2] = {}) {
    const every = (options.every ?? 0.34) * 1.7;
    this.drape([a, b], drop, { ...options, every }); this.drape([b, a], drop, { ...options, every });
  }

  /** `height` in metres, to the top of the crown. */
  tree(kind: 'fig' | 'citrus' | 'banana', pos: V3, height: number) { this.add(kind, pos, { scale: height / kindOf(kind).height, tilt: 0 }); this.trees.add(this.plants.at(-1)!); }

  /** Keep leaves out of these ways. What reaches into one is grown smaller, so that planting still comes right up to the edge,
   * or left out. Trees stay as they are: place those by hand. */
  keepClear(ways: readonly Way[]) {
    if (studioShut()) return;
    const kept = this.plants.filter((p) => {
      if (this.trees.has(p)) return true;
      const model = specimen(p), points = pointsOf(model, model.height), full = p.scale;
      for (const k of [1, 0.78, 0.6]) { p.scale = full * k; if (!inTheWay(p, points, ways)) return true; }
      return false;
    });
    this.plants.splice(0, this.plants.length, ...kept);
  }

  build(b: LevelBuilder, anchor: V3, { wind, bounce }: Pick<LivingDef, 'wind' | 'bounce'> = {}) { b.foliage({ pos: anchor, garden: this.plants, wind, bounce }); }
}

function toSegment(x: number, z: number, a: readonly [number, number], b: readonly [number, number]) {
  const ax = a[0], az = a[1], dx = b[0] - ax, dz = b[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
