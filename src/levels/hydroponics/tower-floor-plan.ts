// The Tower Hall's floor, laid out as a real farm deck: where each finish goes and why, as a zone map the floor shader
// reads (tower-floor.ts). Pure data, so tests can check it without a GPU.
//
// Each texel keeps the two finishes either side of its nearest zone boundary and its signed distance to it, so a
// boundary stays a crisp line at any angle and gets its stainless trim strip exactly on the seam.
import { DECK_LAYER } from '../../render/materials/deck-floor';
import {
  BOUNDARY_RANGE, capsule, edgeGroups, flat, lineDist, outline, paintPlan, path, polySdf, rect, zoneId, type FloorPlan, type Route, type SDF, type Stencil, type Zone,
} from '../shared/floor-plan';
import {
  BASIN, BASIN_FLOOR, CHANNEL_FLOOR, CHANNEL_X, EAST_STAIR, HALL, HALL_FLOOR, TOWERS, WEST_STAIR, towerFoot, type Plan,
} from './tower-layout';

/** The map covers the hall, the passage from the nursery and the bay behind the partition. */
export const PLAN_ORIGIN: [number, number] = [50, -156];
export const PLAN_SIZE: [number, number] = [98, 78];
export const PLAN_RES = 4;
/** Floor heights the map applies to. Anything else is a deck plate, stair insert, ramp or edge. */
export const PLAN_LEVELS = [BASIN_FLOOR, CHANNEL_FLOOR, HALL_FLOOR - 2, HALL_FLOOR] as const;
/** Signed distance to the mitre between the runs along x (+) and along z (-): the bisector of the nearest corner where
 * one meets the other. Comparing the distances to the two edges won't do: past a corner both are the distance to the
 * corner itself, so the whole wedge would count as seam. */
function mitreOf(poly: Plan, skip: (i: number) => boolean = () => false): SDF {
  const n = poly.length, corners: [vx: number, vz: number, bx: number, bz: number][] = [];
  const alongX = (i: number) => { const [ax, az] = poly[i]!, [cx, cz] = poly[(i + 1) % n]!; return Math.abs(cx - ax) >= Math.abs(cz - az); };
  for (let i = 0; i < n; i++) {
    const before = (i + n - 1) % n;
    if (skip(i) || skip(before) || alongX(i) === alongX(before)) continue;
    const [vx, vz] = poly[i]!, unit = ([px, pz]: Plan[number]) => { const L = Math.hypot(px - vx, pz - vz); return [(px - vx) / L, (pz - vz) / L] as const; };
    const a = unit(poly[before]!), c = unit(poly[(i + 1) % n]!), L = Math.hypot(a[0] + c[0], a[1] + c[1]), bx = (a[0] + c[0]) / L, bz = (a[1] + c[1]) / L;
    const run = alongX(i) ? c : a, turn = Math.sign(run[0] * bz - run[1] * bx);
    corners.push([vx, vz, bx * turn, bz * turn]);
  }
  return (x, z) => {
    let near = Infinity, out = BOUNDARY_RANGE;
    for (const [vx, vz, bx, bz] of corners) { const dx = x - vx, dz = z - vz, d = dx * dx + dz * dz; if (d < near) { near = d; out = dx * bz - dz * bx; } }
    return out;
  };
}

/** A band `from`–`to` metres from an outline, split into mitred runs along x and along z.
 * Outside (+1) is away from the polygon's interior, inside (-1) toward it. */
function band(poly: Plan, from: number, to: number, layer: number, side: 1 | -1, why: string,
  opts: { hatch?: boolean; whole?: boolean; skip?: (i: number) => boolean } = {}): Zone[] {
  const edge = poly === HALL ? hallEdge : poly === BASIN ? basinEdge : outline(poly);
  const depth: SDF = (x, z) => {
    const d = -side * edge(x, z);
    return Math.min(d - from, to - d); // a true distance on both sides: a constant here is a seam everywhere
  };
  if (opts.whole) return [{ id: zoneId(layer, false, opts.hatch), sdf: depth, why }];
  const mitre = mitreOf(poly, opts.skip);
  return [
    { id: zoneId(layer, false, opts.hatch), sdf: (x, z) => { const d = depth(x, z); return d < -BOUNDARY_RANGE ? d : Math.min(d, mitre(x, z)); }, why },
    { id: zoneId(layer, true, opts.hatch), sdf: (x, z) => { const d = depth(x, z); return d < -BOUNDARY_RANGE ? d : Math.min(d, -mitre(x, z)); }, why },
  ];
}

/** The flush landing plate in front of each stair's first tread, as the deck builds it. */
export function stairApron([a, end]: readonly [readonly number[], readonly number[]]): Plan {
  const [x, , z] = a as [number, number, number], dx = end[0]! - x, dz = end[2]! - z, run = Math.hypot(dx, dz);
  return ([[-2.08, 0], [-2.08, -2.65], [-1.75, -2.98], [1.75, -2.98], [2.08, -2.65], [2.08, 0]] as Plan)
    .map(([side, along]) => [x + (dz * side + dx * along) / run, z + (-dx * side + dz * along) / run]);
}

const Z = { ...DECK_LAYER };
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
    // Lowest first. The hall's open floor is tread plate: the default.
    { id: zoneId(Z.composite), sdf: polySdf(rect(125.2, -117.2, 138.6, -95.2)), why: 'Crate-wash bay off the east aisle: harvest crates were hosed down and stacked' },
    { id: zoneId(Z.drain, true), sdf: polySdf(rect(133.6, -115.6, 133.96, -96.8)), why: 'The wash bay falls to its own drain' },
    ...[63.8, 67.8, 71.8].map((x) => ({ id: zoneId(Z.rubber), sdf: polySdf(rect(x, -96.2, x + 2.6, -90.4)), why: 'Potting floor by the entry: a rubber lane along each row of benches' })),
    // The drain runs under the whole apron: a zone's map knows what it lies on, not what it touches, and two that only
    // touch get a staircase for an edge.
    ...band(HALL, 0, 2.86, Z.drain, -1, 'Trench drain the apron falls to', { whole: true }),
    ...band(HALL, 0, 2.3, Z.epoxy, -1, 'Washdown apron under the deck: seamless, so hoses can clean it into the trench', { whole: true }),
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

/** Where feet and carts went for eleven years before the freeze: polished paths. */
const TRAFFIC: Route[] = [
  { points: [[52.7, -87.2], [57.4, -87.2], [57.4, -99.4], [60, -99.4]], width: 0.34, weight: 0.42 },
  { points: [[60, -99.4], [86, -99.4]], width: 0.9, weight: 1 },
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

/** The hall's whole map. */
export const towerFloorPlan = (mats: Mat[]): FloorPlan => paintPlan({
  origin: PLAN_ORIGIN, size: PLAN_SIZE, res: PLAN_RES, base: zoneId(Z.tread), zones: towerZones(mats), stencils: towerStencils(),
  routes: TRAFFIC, paint: paintDistance, stain: stainAt,
});
