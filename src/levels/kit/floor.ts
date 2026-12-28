// A room's floor in the layered deck material: say which finish goes where and why, and the seams, trim, lines,
// stencils, wear and stains are drawn for you in one draw. Geometry only: keep the blockout's colliders.
import * as THREE from 'three';
import { DECK_LAYER, type DeckLayer } from '../../render/materials/deck-floor';
import { deckMaterial } from '../../render/materials/deck-material';
import { reflectLamps } from '../../render/materials/lamp-glints';
import { glintsOver } from './glints';
import { BOUNDARY_RANGE, capsule, flat, lineDist, outline as inside, paintPlan, polySdf, rect, zoneId, type Stencil, type Zone } from '../shared/floor-plan';
import { slabGeometry, type Outline } from '../shared/blockout';
import type { LevelBuilder } from '../../game/level';

export type Shape =
  | { rect: [x0: number, z0: number, x1: number, z1: number] }
  | { poly: Outline }
  | { disc: [x: number, z: number, r: number] }
  /** A strip this wide along a line. */
  | { path: Outline; width: number }
  /** A band inside an outline (`of`, or the room's own), from..to metres from its edge. Negative is outside. */
  | { band: [from: number, to: number]; of?: Outline };
export interface FloorZone {
  finish: DeckLayer;
  shape: Shape;
  /** Turn planks, slots and bars to run along z. */
  alongZ?: boolean;
  /** Keep-clear hatching. */
  hatch?: boolean;
  /** Why it is there. A finish without a reason doesn't belong. */
  why: string;
}
export interface FloorOptions {
  /** Material name: one per room. */
  name: string;
  outline: Outline;
  /** Up to four heights the plan applies to. */
  levels: number[];
  base: DeckLayer;
  baseAlongZ?: boolean;
  zones?: FloorZone[];
  stencils?: Stencil[];
  /** Painted lines, each a polyline 9 cm wide. */
  lines?: Outline[];
  /** Where people walked: polished. */
  traffic?: { path: Outline; width?: number; weight?: number }[];
  /** Mineral crust (+) or grime (-) at a place, on top of grime along the walls. */
  stain?: (x: number, z: number, noise: number) => number;
  /** Drain rings round posts: x, z, floor height, outer radius. */
  rings?: [number, number, number, number][];
  /** 0..1: clear ice or water left on it in patches. Lamps then lie in the floor as long reflections. */
  film?: number;
  /** Off the plan, level faces above this are plate and those below it `under`: rubber, unless you say. */
  upper?: number;
  under?: DeckLayer;
  /** Instead of `film`: water over the whole deck that also mirrors every lantern, strip and panel above it, not only real lamps
   * (`reflectLamps`). `split`: a slab at this height parts two storeys. */
  wet?: { film?: number; rough?: number; split?: number; sky?: number; level?: { value: number }; even?: number; reach?: number; wall?: number };
  /** Finishes in your own colours, kept clean (`CRYO_FLOOR`). */
  colors?: Partial<Record<DeckLayer, number>>;
  /** how much the pale flecks in coloured resin show, 0..1 (1) */
  flecks?: number;
  /** Your own last word on the material: the room's bounced light, a pattern laid over a finish. */
  finish?: (m: THREE.MeshStandardMaterial) => void;
  /** Rime on ramps and landings off the plan, 0..1, where `stain` can't reach. */
  rime?: number;
}

function sdf(shape: Shape, room: Outline): Zone['sdf'] {
  if ('rect' in shape) return polySdf(rect(...shape.rect));
  if ('poly' in shape) return polySdf(shape.poly);
  if ('disc' in shape) { const [x, z, r] = shape.disc; return (px, pz) => r - Math.hypot(px - x, pz - z); }
  if ('path' in shape) return capsule(shape.path, shape.width / 2);
  const edge = inside(shape.of ?? room), [from, to] = shape.band;
  return (x, z) => { const d = edge(x, z); return Math.min(d - from, to - d); };
}

/** The cryo deck's dark floors: blue-grey resin with pale flecks, and near-black rubber. */
export const CRYO_FLOOR: FloorOptions['colors'] = { epoxy: 0x3a3f4c, rubber: 0x2b2f3a };
/** Register the room's floor material. Returns its name for `deck`, ramps and landings. */
export function floorPlan(b: LevelBuilder, o: FloorOptions) {
  b.derive(o.name, 'steel', () => {
    const xs = o.outline.map(([x]) => x), zs = o.outline.map(([, z]) => z), pad = BOUNDARY_RANGE + 0.25;
    const origin: [number, number] = [Math.min(...xs) - pad, Math.min(...zs) - pad];
    // The map has a point every 25 cm. A line running between two rows of them would never be drawn, so it moves onto one.
    const snap = ([x, z]: readonly [number, number]): [number, number] => [origin[0] + (Math.floor((x - origin[0]) * 4) + 0.5) / 4, origin[1] + (Math.floor((z - origin[1]) * 4) + 0.5) / 4];
    const edge = inside(o.outline), lines = o.lines?.map((l) => l.map(snap)).map((l) => flat(l.slice(1).map((q, i) => [...l[i]!, ...q]))) ?? [];
    const plan = paintPlan({
      origin, size: [Math.max(...xs) + pad - origin[0], Math.max(...zs) + pad - origin[1]],
      base: zoneId(DECK_LAYER[o.base], o.baseAlongZ),
      zones: (o.zones ?? []).map((z) => ({ id: zoneId(DECK_LAYER[z.finish], z.alongZ, z.hatch), sdf: sdf(z.shape, o.outline), why: z.why })),
      abut: true, stencils: o.stencils,
      routes: (o.traffic ?? []).map((t) => ({ points: t.path, width: t.width ?? 0.9, weight: t.weight ?? 0.8 })),
      paint: lines.length ? (x, z) => Math.min(...lines.map((l) => lineDist(l, x, z))) - 0.045 : undefined,
      stain: (x, z, n) => {
        const wall = edge(x, z), dirt = wall > 0 ? -0.55 * Math.max(0, 1 - wall / 0.9) * (0.6 + n * 0.6) : 0;
        return Math.max(-1, Math.min(1, dirt + (o.stain?.(x, z, n) ?? 0)));
      },
    });
    const mat = deckMaterial({ name: o.name, plan, levels: o.levels, upper: o.upper, under: o.under, rime: o.rime, rings: o.rings, film: o.film, colors: o.colors, flecks: o.flecks });
    o.finish?.(mat);
    if (!o.wet) return mat;
    const lamps = glintsOver(b, [origin[0] + pad, origin[1] + pad, Math.max(...xs), Math.max(...zs)], [Math.min(...o.levels), Math.max(...o.levels)]);
    return reflectLamps(mat, lamps, { wet: o.wet.film, rough: o.wet.rough, split: o.wet.split, sky: o.wet.sky, level: o.wet.level, even: o.wet.even, wall: o.wet.wall, reach: o.wet.reach, mask: 'deckAO * 1.4 - 0.4' });
  });
  return o.name;
}

/** Any walkable geometry in a floor material: slabs, ramps, landings. */
export const deckGeo = (b: LevelBuilder, name: string, g: THREE.BufferGeometry) => b.geo(name, g);
/** A slab whose top is at y. */
export const deck = (b: LevelBuilder, name: string, outline: Outline, y: number, depth = 0.3, holes: Outline[] = []) =>
  deckGeo(b, name, slabGeometry(outline, y, depth, holes));
