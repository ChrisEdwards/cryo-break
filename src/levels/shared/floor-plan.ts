// A floor laid out as a zone map: which finish goes where and why, its painted lines, stencils, wear and stains. Pure
// data that the deck material reads (render/materials/deck-material.ts), so tests can check it without a GPU.
//
// Each texel keeps the two finishes either side of its nearest zone boundary and its signed distance to it, so a
// boundary stays a crisp line at any angle and gets its stainless trim strip exactly on the seam.
import { chore } from '../../render/painters';
import { DECK_LAYERS, type DeckLayer } from '../../render/materials/deck-floor';

type Plan = [number, number][];
const LAYERS = DECK_LAYERS.length;
/** Distances are stored over ±BOUNDARY_RANGE metres. */
export const BOUNDARY_RANGE = 0.75, PAINT_RANGE = 0.5;

/** A zone id is a finish, turned to run along z (+ one set), with hatching painted over it (+ two). */
export const zoneId = (layer: number, alongZ = false, hatch = false) => layer + (alongZ ? LAYERS : 0) + (hatch ? 2 * LAYERS : 0);

export type SDF = (x: number, z: number) => number;
export interface Zone { id: number; sdf: SDF; why: string }

/** Segments as a flat [ax, az, bx, bz, …] list: these distances run millions of times, so nothing here allocates. */
export const flat = (edges: readonly (readonly number[])[]) => new Float64Array(edges.flat());
export function lineDist(e: Float64Array, px: number, pz: number) {
  let best = Infinity;
  for (let k = 0; k < e.length; k += 4) {
    const ax = e[k]!, az = e[k + 1]!, dx = e[k + 2]! - ax, dz = e[k + 3]! - az, l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + dx * t - px, ez = az + dz * t - pz, d = ex * ex + ez * ez;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
export const path = (points: Plan) => flat(points.slice(1).map((q, i) => [...points[i]!, ...q]));
const ring = (poly: Plan) => flat(poly.map((q, i) => [...q, ...poly[(i + 1) % poly.length]!]));
/** Signed distance to a closed outline, positive inside. */
function signedRing(e: Float64Array, px: number, pz: number) {
  let inside = false;
  for (let k = 0; k < e.length; k += 4) {
    const ax = e[k]!, az = e[k + 1]!, bx = e[k + 2]!, bz = e[k + 3]!;
    if ((az > pz) !== (bz > pz) && px < (bx - ax) * (pz - az) / (bz - az) + ax) inside = !inside;
  }
  return inside ? lineDist(e, px, pz) : -lineDist(e, px, pz);
}
/** Signed distance to a polygon, exact near it; far outside its bounds only "far" matters, and that costs nothing. */
export function polySdf(poly: Plan): SDF {
  const edges = ring(poly);
  const xs = poly.map(([x]) => x), zs = poly.map(([, z]) => z);
  const x0 = Math.min(...xs) - BOUNDARY_RANGE, x1 = Math.max(...xs) + BOUNDARY_RANGE;
  const z0 = Math.min(...zs) - BOUNDARY_RANGE, z1 = Math.max(...zs) + BOUNDARY_RANGE;
  return (x, z) => x < x0 || x > x1 || z < z0 || z > z1 ? -BOUNDARY_RANGE
    : signedRing(edges, x, z);
}
export const rect = (x0: number, z0: number, x1: number, z1: number): Plan => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Remembers the last point asked about: the painter asks a dozen zones about the same outline at every texel. */
export function remember<T>(f: (x: number, z: number) => T) {
  let lx = NaN, lz = NaN, last: T;
  return (x: number, z: number): T => {
    if (x !== lx || z !== lz) { last = f(x, z); lx = x; lz = z; }
    return last;
  };
}
/** An outline's signed distance, positive inside. */
export const outline = (poly: Plan) => { const edges = ring(poly); return remember((x, z) => signedRing(edges, x, z)); };

/** Edges of `poly` sorted into those running along x and along z, for planks and trench plates that follow them. */
export function edgeGroups(poly: Plan, skip: (i: number) => boolean = () => false) {
  const x: number[][] = [], z: number[][] = [];
  poly.forEach(([ax, az], i) => {
    if (skip(i)) return;
    const [bx, bz] = poly[(i + 1) % poly.length]!;
    (Math.abs(bx - ax) >= Math.abs(bz - az) ? x : z).push([ax, az, bx, bz]);
  });
  const ex = flat(x), ez = flat(z);
  return { x: remember((px, pz) => lineDist(ex, px, pz)), z: remember((px, pz) => lineDist(ez, px, pz)) };
}

export const capsule = (points: Plan, half: number): SDF => { const line = path(points); return (x, z) => half - lineDist(line, x, z); };

export interface Route { points: Plan; width: number; weight: number }
const smoothNoise = (x: number, z: number) => {
  const h = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w);
  return (h(i, j) * (1 - su) + h(i + 1, j) * su) * (1 - sw) + (h(i, j + 1) * (1 - su) + h(i + 1, j + 1) * su) * sw;
};

/** One painted stencil: world centre and size, which way its top faces, and the text. */
export interface Stencil { at: [number, number]; size: [number, number]; up: [number, number]; text: string }

export interface FloorPlan {
  /** RGBA per texel: finish inside, finish outside, flags, stencil id (1-based). Read unfiltered. */
  index: Uint8Array;
  /** RGBA per texel, filtered: boundary distance, paint distance, wear, stain. */
  fields: Uint8Array;
  width: number; height: number;
  /** World x, z of the map's corner, and texels per metre. */
  origin: [number, number]; res: number;
  finishes: Set<DeckLayer>;
  stencils: Stencil[];
}


export interface PlanSource {
  origin: [number, number]; size: [number, number]; res?: number;
  base: number;
  /** Lowest first. */
  zones: Zone[]; stencils?: Stencil[]; routes?: Route[];
  /** Metres to the nearest painted line, negative inside it. */
  paint?: (x: number, z: number) => number;
  /** Zones that share an edge without overlapping: look for what lies across it, not only for what lies beneath. */
  abut?: boolean;
  /** -1 grime … 1 mineral crust. */
  stain?: (x: number, z: number, noise: number) => number;
}
/** Paint a whole map. 120k texels take about a fifth of a second, so while a level loads that waits for a quiet moment:
 * the maps are filled before the first frame. */
export function paintPlan(o: PlanSource): FloorPlan {
  const { zones, base, stencils = [] } = o, res = o.res ?? 4;
  const width = Math.ceil(o.size[0] * res), height = Math.ceil(o.size[1] * res);
  const index = new Uint8Array(width * height * 4), fields = new Uint8Array(width * height * 4);
  chore(() => {
  const sdfs = new Float32Array(zones.length);
  const routes = (o.routes ?? []).map((r) => ({ ...r, line: path(r.points) }));
  const byte = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = o.origin[0] + (i + 0.5) / res, z = o.origin[1] + (j + 0.5) / res;
    let top = -1;
    for (let k = 0; k < zones.length; k++) { sdfs[k] = zones[k]!.sdf(x, z); if (sdfs[k]! > 0) top = k; }
    const own = top < 0 ? base : zones[top]!.id;
    let other = own, distance = BOUNDARY_RANGE;
    if (top >= 0) {
      // Out across this zone's own edge, onto whatever lies under it.
      let below = base;
      for (let k = top - 1; k >= 0; k--) if (sdfs[k]! > 0) { below = zones[k]!.id; break; }
      if (o.abut) for (let k = 0; k < zones.length; k++) if (k !== top && Math.abs(sdfs[k]! + sdfs[top]!) < 0.03) below = zones[k]!.id;
      if (below !== own && sdfs[top]! < distance) { distance = sdfs[top]!; other = below; }
    }
    for (let k = top + 1; k < zones.length; k++) {
      // In across the edge of a zone laid over this one.
      if (zones[k]!.id !== own && -sdfs[k]! < distance) { distance = -sdfs[k]!; other = zones[k]!.id; }
    }
    const first = Math.min(own, other), second = Math.max(own, other);
    const signed = own === first ? distance : -distance;
    const at = (i + j * width) * 4;
    index[at] = first; index[at + 1] = second; index[at + 2] = 0;
    const stencil = stencils.findIndex(({ at: [cx, cz], size: [w, d], up: [ux, uz] }) => {
      if (Math.abs(x - cx) + Math.abs(z - cz) > w + d + 1) return false;
      const lx = (x - cx) * -uz + (z - cz) * ux, lz = (x - cx) * ux + (z - cz) * uz;
      return Math.abs(lx) < w / 2 + 0.3 && Math.abs(lz) < d / 2 + 0.3;
    });
    index[at + 3] = stencil + 1;
    const n = smoothNoise(x * 0.7, z * 0.7) * 0.6 + smoothNoise(x * 2.3 + 17, z * 2.3) * 0.4;
    let wear = 0;
    for (const { line, width: w, weight } of routes) {
      const d = lineDist(line, x, z) / w;
      if (d < 3) wear = Math.max(wear, weight * Math.exp(-d * d));
    }
    fields[at] = byte(0.5 + signed / (2 * BOUNDARY_RANGE));
    fields[at + 1] = byte(0.5 - (o.paint?.(x, z) ?? Infinity) / PAINT_RANGE);
    fields[at + 2] = byte(wear * (0.55 + n * 0.55));
    fields[at + 3] = byte(0.5 + (o.stain?.(x, z, n) ?? 0) * 0.5);
  }
  });
  const finishes = new Set([base, ...zones.map((z) => z.id)].map((id) => DECK_LAYERS[id % LAYERS]!));
  return { index, fields, width, height, stencils, origin: o.origin, res, finishes };
}
