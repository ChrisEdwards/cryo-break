// The Tower Hall's floor, laid out as a real farm deck: where each finish goes and why, as a zone map the floor shader
// reads (tower-floor.ts). Pure data, so tests can check it without a GPU.
//
// Each texel keeps the two finishes either side of its nearest zone boundary and its signed distance to it, so a
// boundary stays a crisp line at any angle and gets its stainless trim strip exactly on the seam.
import { DECK_LAYER } from '../../render/materials/deck-floor';
import {
  BASIN, BASIN_FLOOR, CHANNEL_FLOOR, CHANNEL_X, EAST_STAIR, HALL, HALL_FLOOR, TOWERS, WEST_STAIR, towerFoot, type Plan,
} from './tower-layout';

/** The map covers the hall, the passage from the nursery and the bay behind the partition. */
export const PLAN_ORIGIN: [number, number] = [50, -156];
export const PLAN_SIZE: [number, number] = [98, 78];
export const PLAN_RES = 4;
/** Floor heights the map applies to. Anything else is a deck plate, stair insert, ramp or edge. */
export const PLAN_LEVELS = [BASIN_FLOOR, CHANNEL_FLOOR, HALL_FLOOR - 2, HALL_FLOOR] as const;
/** Distances are stored over ±BOUNDARY_RANGE metres. */
export const BOUNDARY_RANGE = 0.75, PAINT_RANGE = 0.5;

/** A zone id is a finish, turned to run along z (+6), with hatching painted over it (+12). */
export const zoneId = (layer: number, alongZ = false, hatch = false) => layer + (alongZ ? 6 : 0) + (hatch ? 12 : 0);
const Z = { ...DECK_LAYER };

type SDF = (x: number, z: number) => number;
interface Zone { id: number; sdf: SDF; why: string }

/** Segments as a flat [ax, az, bx, bz, …] list: these distances run millions of times, so nothing here allocates. */
const flat = (edges: readonly (readonly number[])[]) => new Float64Array(edges.flat());
function lineDist(e: Float64Array, px: number, pz: number) {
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
const path = (points: Plan) => flat(points.slice(1).map((q, i) => [...points[i]!, ...q]));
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
function polySdf(poly: Plan): SDF {
  const edges = ring(poly);
  const xs = poly.map(([x]) => x), zs = poly.map(([, z]) => z);
  const x0 = Math.min(...xs) - BOUNDARY_RANGE, x1 = Math.max(...xs) + BOUNDARY_RANGE;
  const z0 = Math.min(...zs) - BOUNDARY_RANGE, z1 = Math.max(...zs) + BOUNDARY_RANGE;
  return (x, z) => x < x0 || x > x1 || z < z0 || z > z1 ? -BOUNDARY_RANGE
    : signedRing(edges, x, z);
}
const rect = (x0: number, z0: number, x1: number, z1: number): Plan => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Remembers the last point asked about: the painter asks a dozen zones about the same outline at every texel. */
function remember<T>(f: (x: number, z: number) => T) {
  let lx = NaN, lz = NaN, last: T;
  return (x: number, z: number): T => {
    if (x !== lx || z !== lz) { last = f(x, z); lx = x; lz = z; }
    return last;
  };
}
/** An outline's signed distance, positive inside. */
const outline = (poly: Plan) => { const edges = ring(poly); return remember((x, z) => signedRing(edges, x, z)); };

/** Edges of `poly` sorted into those running along x and along z, for planks and trench plates that follow them. */
function edgeGroups(poly: Plan, skip: (i: number) => boolean = () => false) {
  const x: number[][] = [], z: number[][] = [];
  poly.forEach(([ax, az], i) => {
    if (skip(i)) return;
    const [bx, bz] = poly[(i + 1) % poly.length]!;
    (Math.abs(bx - ax) >= Math.abs(bz - az) ? x : z).push([ax, az, bx, bz]);
  });
  const ex = flat(x), ez = flat(z);
  return { x: remember((px, pz) => lineDist(ex, px, pz)), z: remember((px, pz) => lineDist(ez, px, pz)) };
}

/** A band `from`–`to` metres from an outline, split into mitred runs along x and along z.
 * Outside (+1) is away from the polygon's interior, inside (-1) toward it. */
function band(poly: Plan, from: number, to: number, layer: number, side: 1 | -1, why: string,
  opts: { hatch?: boolean; skip?: (i: number) => boolean } = {}): Zone[] {
  const groups = edgeGroups(poly, opts.skip);
  const edge = poly === HALL ? hallEdge : poly === BASIN ? basinEdge : outline(poly);
  const depth: SDF = (x, z) => {
    const d = -side * edge(x, z);
    return d <= 0 ? -from - 0.01 : Math.min(d - from, to - d);
  };
  // The mitre between the runs lies where the nearest x-edge and z-edge are equally far: (dz - dx) / 2 is the
  // distance to it across a right-angled corner and a close estimate across the basin's chamfers.
  const mitre = (x: number, z: number) => (groups.z(x, z) - groups.x(x, z)) * 0.62;
  return [
    { id: zoneId(layer, false, opts.hatch), sdf: (x, z) => { const d = depth(x, z); return d < -BOUNDARY_RANGE ? d : Math.min(d, mitre(x, z)); }, why },
    { id: zoneId(layer, true, opts.hatch), sdf: (x, z) => { const d = depth(x, z); return d < -BOUNDARY_RANGE ? d : Math.min(d, -mitre(x, z)); }, why },
  ];
}

const capsule = (points: Plan, half: number): SDF => { const line = path(points); return (x, z) => half - lineDist(line, x, z); };

/** The flush landing plate in front of each stair's first tread, as the deck builds it. */
export function stairApron([a, end]: readonly [readonly number[], readonly number[]]): Plan {
  const [x, , z] = a as [number, number, number], dx = end[0]! - x, dz = end[2]! - z, run = Math.hypot(dx, dz);
  return ([[-2.08, 0], [-2.08, -2.65], [-1.75, -2.98], [1.75, -2.98], [2.08, -2.65], [2.08, 0]] as Plan)
    .map(([side, along]) => [x + (dz * side + dx * along) / run, z + (-dx * side + dz * along) / run]);
}

const CHANNEL: Plan = rect(CHANNEL_X[0], -123, CHANNEL_X[3], -119);
const SECRET_BAY: Plan = rect(127.4, -128, 130.6, -123);
const hallEdge = outline(HALL), basinEdge = outline(BASIN), channelEdge = outline(CHANNEL);
/** The basin's north edge is the channel mouth, not a floor edge. */
const basinFloorEdge = (i: number) => i === 0;

/** Where people stood to work, in front of the wall stations: anti-fatigue mats. */
export interface Mat { center: [number, number]; yaw: number; size: [number, number] }

export function towerZones(mats: Mat[]): Zone[] {
  const matPlan = ({ center: [cx, cz], yaw, size: [w, d] }: Mat): Plan => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Plan)
    .map(([u, v]) => [cx + Math.cos(yaw) * u * w / 2 + Math.sin(yaw) * v * d / 2, cz - Math.sin(yaw) * u * w / 2 + Math.cos(yaw) * v * d / 2]);
  // Built once here: the zones below are asked about every texel.
  const channel = polySdf(CHANNEL), secretBay = polySdf(SECRET_BAY), centreDrain = polySdf(rect(76, -121.26, 131, -120.74));
  return [
    // Lowest first. The hall's open floor is MT4 composite: the default.
    { id: zoneId(Z.epoxy), sdf: polySdf(rect(72.4, -129.7, 131.2, -123.5)), why: 'Wet row: the first rank of towers dripped here all day, so it is coated to the aisle' },
    { id: zoneId(Z.epoxy), sdf: polySdf(rect(125.2, -117.2, 138.6, -95.2)), why: 'Crate-wash bay off the east aisle: harvest crates were hosed down and stacked' },
    { id: zoneId(Z.drain, true), sdf: polySdf(rect(133.6, -115.6, 133.96, -96.8)), why: 'The wash bay falls to its own drain' },
    ...[63.8, 67.8, 71.8].map((x) => ({ id: zoneId(Z.rubber), sdf: polySdf(rect(x, -96.2, x + 2.6, -90.4)), why: 'Potting floor by the entry: a rubber lane along each row of benches' })),
    ...band(HALL, 0, 2.3, Z.epoxy, -1, 'Washdown apron under the deck: seamless, so hoses can clean it into the trench'),
    ...band(HALL, 2.3, 2.62, Z.drain, -1, 'Trench drain the apron falls to, its plates laid along the wall'),
    ...mats.map((m) => ({ id: zoneId(Z.rubber), sdf: polySdf(matPlan(m)), why: 'Anti-fatigue mat where someone stood at a wall station' })),
    { id: zoneId(Z.plank), sdf: polySdf(rect(60, -101.1, 86.4, -97.7)), why: 'Entry aisle: the route in, planked for carts' },
    { id: zoneId(Z.plank), sdf: polySdf(rect(70.5, -132.4, 132.5, -129.7)), why: 'North harvest aisle behind the first row' },
    { id: zoneId(Z.plank, true), sdf: polySdf(rect(76.4, -118.4, 79.1, -92.2)), why: 'West aisle: cart run from the entry to the stair' },
    { id: zoneId(Z.plank, true), sdf: polySdf(rect(120.6, -118.4, 123.3, -92.2)), why: 'East aisle to the east stair' },
    ...band(BASIN, 0, 2.6, Z.plank, 1, 'Ring aisle round the sump, planks mitred at its corners', { skip: basinFloorEdge }),
    ...band(BASIN, 0.45, 1.06, Z.plank, 1, 'Keep-clear band at the sump edge', { hatch: true, skip: basinFloorEdge }),
    { id: zoneId(Z.tread), sdf: (x, z) => {
      const rim = Math.max(basinEdge(x, z), channelEdge(x, z));
      return rim < 0 ? 0.45 + rim : -0.46;
    }, why: 'Tread-plate nosing along every drop' },
    ...[WEST_STAIR, EAST_STAIR].map((stair) => ({ id: zoneId(Z.tread), sdf: polySdf(stairApron(stair)), why: 'Stair landing plate' })),
    // Below the hall floor: the channel and the sump, each in its own coating.
    { id: zoneId(Z.epoxy), sdf: (x, z) => Math.max(channel(x, z), secretBay(x, z)), why: 'Return channel: coated, it ran with water' },
    { id: zoneId(Z.drain), sdf: (x, z) => Math.min(centreDrain(x, z), channel(x, z)), why: 'Channel centre drain' },
    { id: zoneId(Z.epoxy), sdf: polySdf(BASIN), why: 'Sump floor: coated, with its own drains' },
    { id: zoneId(Z.plank, true), sdf: capsule([[52.7, -87.22], [57.45, -87.22], [57.45, -99.4], [60.2, -99.4]], 0.95), why: 'Passage runner' },
  ];
}

const RIM_EDGES = edgeGroups(BASIN, basinFloorEdge);
/** The aisles' edge lines, as [ax, az, bx, bz] runs. */
const AISLE_LINES = new Float64Array([
  60.4, -100.85, 86.2, -100.85, 60.4, -97.95, 86.2, -97.95, 70.8, -132.15, 132.2, -132.15, 70.8, -129.95, 132.2, -129.95,
  76.65, -118.2, 76.65, -92.4, 78.85, -118.2, 78.85, -92.4, 120.85, -118.2, 120.85, -92.4, 123.05, -118.2, 123.05, -92.4,
]);
/** Painted lines: the keep-clear edge round the sump and the aisles' edges. */
function paintDistance(x: number, z: number) {
  let d = Infinity;
  if (basinEdge(x, z) < 0 && basinEdge(x, z) > -4) {
    const out = Math.min(RIM_EDGES.x(x, z), RIM_EDGES.z(x, z));
    if (out < 3) d = Math.abs(out - 1.12) - 0.04;
  }
  d = Math.min(d, lineDist(AISLE_LINES, x, z) - 0.045);
  return d;
}

interface Route { points: Plan; width: number; weight: number }
/** Where feet and carts went for eleven years before the freeze: polished paths. */
const TRAFFIC: Route[] = [
  { points: [[52.7, -87.2], [57.4, -87.2], [57.4, -99.4], [86, -99.4]], width: 0.9, weight: 1 },
  { points: [[84.6, -92.6], [84.6, -118], [90, -128.5], [120, -130.9], [121.9, -118], [121.9, -92.6], [84.6, -92.6]], width: 1.1, weight: 0.85 },
  { points: [[77.8, -92.5], [77.8, -116.1], [76, -113.5]], width: 0.8, weight: 0.7 },
  { points: [[121.9, -116.2], [128.5, -116.2], [131, -113.5]], width: 0.8, weight: 0.8 },
  { points: [[71, -131], [132, -131]], width: 0.9, weight: 0.75 },
  { points: [[67, -121], [140, -121]], width: 1.0, weight: 0.45 },
  { points: [[88.75, -97], [100, -106], [111.25, -117]], width: 1.2, weight: 0.4 },
];

/** Where water and frozen runoff left mineral crust (+) or grime collected (-). */
function stainAt(x: number, z: number, noise: number) {
  let s = 0;
  const wall = hallEdge(x, z), rim = Math.abs(basinEdge(x, z));
  if (wall > 0) s -= 0.55 * Math.max(0, 1 - wall / 0.9) * (0.6 + noise * 0.6);
  if (basinEdge(x, z) < 0) s += 0.5 * Math.max(0, 1 - rim / 1.4) * noise;
  else s += 0.45 * (0.5 + 0.5 * Math.sin(rim * 5.2 + noise * 2)) * Math.max(0, 1 - rim / 6) + 0.1;
  if (channelEdge(x, z) > 0) s += 0.35 * (0.5 + 0.5 * Math.sin(z * 9 + noise * 3)) + 0.1;
  return Math.max(-1, Math.min(1, s));
}

const smoothNoise = (x: number, z: number) => {
  const h = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w);
  return (h(i, j) * (1 - su) + h(i + 1, j) * su) * (1 - sw) + (h(i, j + 1) * (1 - su) + h(i + 1, j + 1) * su) * sw;
};

/** One painted stencil: world centre and size, which way its top faces, and the text. */
export interface Stencil { at: [number, number]; size: [number, number]; up: [number, number]; text: string }

export function towerStencils(): Stencil[] {
  const out: Stencil[] = [];
  TOWERS.forEach(([x, z], i) => {
    const basin = towerFoot(i) === BASIN_FLOOR;
    // Read from the aisle or basin centre beside the tower, so its top points at the tower.
    const toward: [number, number] = basin ? [100 - x, -106 - z] : z < -120 ? [0, 1] : x < 100 ? [-1, 0] : [1, 0];
    const l = Math.hypot(...toward), dx = toward[0] / l, dz = toward[1] / l;
    const sign = basin || z >= -120 ? 1 : -1;
    out.push({ at: [x + sign * dx * 3.3, z + sign * dz * 3.3], size: [1.2, 0.5], up: [-sign * dx, -sign * dz], text: `T-${String(i + 1).padStart(2, '0')}` });
  });
  out.push({ at: [64.6, -99.4], size: [4.2, 0.62], up: [1, 0], text: 'DECK 3 · TOWER HALL' });
  for (const [x, z, ux, uz] of [[100, -92.75, 0, -1], [85.2, -107, 1, 0], [114.8, -107, -1, 0]]) {
    out.push({ at: [x!, z!], size: [3.1, 0.42], up: [ux!, uz!], text: 'KEEP CLEAR · SUMP' });
  }
  for (const [a, end] of [WEST_STAIR, EAST_STAIR]) {
    const dx = end[0] - a[0], dz = end[2] - a[2], l = Math.hypot(dx, dz);
    out.push({ at: [a[0] - dx / l * 1.75, a[2] - dz / l * 1.75], size: [1.9, 0.48], up: [dx / l, dz / l], text: '▲ DECK +5' });
  }
  out.push({ at: [79.5, -121], size: [2.9, 0.5], up: [1, 0], text: 'RETURN CHANNEL' });
  out.push({ at: [126, -121], size: [2.9, 0.5], up: [-1, 0], text: 'RETURN CHANNEL' });
  out.push({ at: [100, -99.6], size: [2.2, 0.6], up: [0, -1], text: 'SUMP 04' });
  return out;
}

export interface FloorPlan {
  /** RGBA per texel: finish inside, finish outside, flags, stencil id (1-based). Read unfiltered. */
  index: Uint8Array;
  /** RGBA per texel, filtered: boundary distance, paint distance, wear, stain. */
  fields: Uint8Array;
  width: number; height: number;
  stencils: Stencil[];
}

/** Paint the whole map. About 120k texels, in about a fifth of a second. */
export function towerFloorPlan(mats: Mat[]): FloorPlan {
  const zones = towerZones(mats), stencils = towerStencils();
  const width = PLAN_SIZE[0] * PLAN_RES, height = PLAN_SIZE[1] * PLAN_RES;
  const index = new Uint8Array(width * height * 4), fields = new Uint8Array(width * height * 4);
  const base = zoneId(Z.composite), sdfs = new Float32Array(zones.length);
  const routes = TRAFFIC.map((r) => ({ ...r, line: path(r.points) }));
  const byte = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = PLAN_ORIGIN[0] + (i + 0.5) / PLAN_RES, z = PLAN_ORIGIN[1] + (j + 0.5) / PLAN_RES;
    let top = -1;
    for (let k = 0; k < zones.length; k++) { sdfs[k] = zones[k]!.sdf(x, z); if (sdfs[k]! > 0) top = k; }
    const own = top < 0 ? base : zones[top]!.id;
    let other = own, distance = BOUNDARY_RANGE;
    if (top >= 0) {
      // Out across this zone's own edge, onto whatever lies under it.
      let below = base;
      for (let k = top - 1; k >= 0; k--) if (sdfs[k]! > 0) { below = zones[k]!.id; break; }
      if (below !== own && sdfs[top]! < distance) { distance = sdfs[top]!; other = below; }
    }
    for (let k = top + 1; k < zones.length; k++) {
      // In across the edge of a zone laid over this one.
      if (zones[k]!.id !== own && -sdfs[k]! < distance) { distance = -sdfs[k]!; other = zones[k]!.id; }
    }
    const first = Math.min(own, other), second = Math.max(own, other);
    const signed = own === first ? distance : -distance;
    const o = (i + j * width) * 4;
    index[o] = first; index[o + 1] = second; index[o + 2] = 0;
    const stencil = stencils.findIndex(({ at: [cx, cz], size: [w, d], up: [ux, uz] }) => {
      if (Math.abs(x - cx) + Math.abs(z - cz) > w + d + 1) return false;
      const lx = (x - cx) * -uz + (z - cz) * ux, lz = (x - cx) * ux + (z - cz) * uz;
      return Math.abs(lx) < w / 2 + 0.3 && Math.abs(lz) < d / 2 + 0.3;
    });
    index[o + 3] = stencil + 1;
    const n = smoothNoise(x * 0.7, z * 0.7) * 0.6 + smoothNoise(x * 2.3 + 17, z * 2.3) * 0.4;
    let wear = 0;
    for (const { line, width: w, weight } of routes) {
      const d = lineDist(line, x, z) / w;
      if (d < 3) wear = Math.max(wear, weight * Math.exp(-d * d));
    }
    fields[o] = byte(0.5 + signed / (2 * BOUNDARY_RANGE));
    fields[o + 1] = byte(0.5 - paintDistance(x, z) / PAINT_RANGE);
    fields[o + 2] = byte(wear * (0.55 + n * 0.55));
    fields[o + 3] = byte(0.5 + stainAt(x, z, n) * 0.5);
  }
  return { index, fields, width, height, stencils };
}
