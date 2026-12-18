import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { ARCHIVE_PORTAL, LANE_FLOOR } from './jacket-layout';

export const ARCHIVE = 'seed-archive';
export const ARCHIVE_SECRET = 'secret_seed-archive';
export const ARCHIVE_FLOOR = LANE_FLOOR;
export const ARCHIVE_ROOF = ARCHIVE_FLOOR + 7;
/** Rack heights. Every step up is one mantle. */
export const TIERS = [1.5, 3, 4.5].map((h) => ARCHIVE_FLOOR + h);

type Point = Outline[number];
const A: Point = [36, -73], B: Point = [49, -74], C: Point = [54, -67], D: Point = [54, -56];
const E: Point = [48, -49], F: Point = [36, -51], G: Point = [31, -61];
export const ARCHIVE_PLAN: Outline = [A, B, C, D, E, F, G];
export const ARCHIVE_DOOR_EDGE = 2;
export const ARCHIVE_DOOR_ALONG = ARCHIVE_PORTAL.z + 67;

const DEPTH = 2.4;
const inward = ([ax, az]: Point, [bx, bz]: Point): Point => {
  const l = Math.hypot(bx - ax, bz - az);
  return [-(bz - az) / l, (bx - ax) / l];
};
/** The same corner of the outline, moved in until it is `depth` from both walls. */
function inset(i: number, depth: number): Point {
  const n = ARCHIVE_PLAN.length, p = ARCHIVE_PLAN[i];
  const n0 = inward(ARCHIVE_PLAN[(i + n - 1) % n], p), n1 = inward(p, ARCHIVE_PLAN[(i + 1) % n]);
  const k = depth / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
  return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
}
const [qA, qB, , , qE, qF, qG] = ARCHIVE_PLAN.map((_, i) => inset(i, DEPTH));
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// One rack bay is missing at the west corner. On the floor it is an alcove; on top it is a jump.
const GAP = 3.2, westRun = Math.hypot(A[0] - G[0], A[1] - G[1]), west = inward(G, A);
const gapBack = lerp(G, A, GAP / westRun);
const gapFront: Point = [gapBack[0] + west[0] * DEPTH, gapBack[1] + west[1] * DEPTH];

/** Drawer racks in a horseshoe round the walls, open toward the door. */
export const BANKS: { plan: Outline; top: number }[] = [
  { plan: [E, F, qF, qE], top: TIERS[1] },
  { plan: [F, G, qG, qF], top: TIERS[2] },
  { plan: [gapBack, A, qA, gapFront], top: TIERS[2] },
  { plan: [A, B, qB, qA], top: TIERS[2] },
];
/** A run of drawers left open: the only way up. */
const south = inward(E, F);
const stepFoot = [lerp(qE, qF, 0.5), lerp(qE, qF, 0.86)];
export const OPEN_DRAWERS: Outline = [...stepFoot,
  ...stepFoot.map(([x, z]): Point => [x + south[0] * 1.5, z + south[1] * 1.5]).reverse()];

/** The secret: a nook on top of the north racks, behind a raised front. */
const NEST = { from: 0.26, to: 0.72 };
const parapet = (t0: number, t1: number, depth: number): Outline => {
  const [a, b] = [lerp(qA, qB, t0), lerp(qA, qB, t1)], n = inward(A, B);
  return [a, b, [b[0] - n[0] * depth, b[1] - n[1] * depth], [a[0] - n[0] * depth, a[1] - n[1] * depth]];
};
export const NEST_FRONT = parapet(NEST.from, NEST.to, 0.28);
export const NEST_END = parapet(NEST.to, NEST.to + 0.025, DEPTH);
export const NEST_TOP = TIERS[2] + 1.55;
export const NEST_PICKUPS: V3[] = [[42.4, TIERS[2] + 0.3, -72.35], [44.3, TIERS[2] + 0.3, -72.5]];

/** The sorting island, between the door and the racks. */
export const ISLAND: Outline = [[46.4, -64.4], [47.8, -60.6], [46, -57.4], [41.2, -57.6], [39.4, -61], [41.2, -64.8]];

const at = (x: number, z: number, y = ARCHIVE_FLOOR): V3 => [x, y, z];
export const ARCHIVE_CHECKPOINT: V3 = at(51.4, -60);
/** Round the island and back out, from the lane. */
export const ARCHIVE_LOOP: V3[] = [
  at(59.4, -60), at(54.9, -60), at(50.8, -59.5), at(47.4, -55.4), at(41.3, -55.6), at(37.3, -59.6), at(38.3, -65.4),
  at(43, -67.6), at(48.2, -65.8), at(50.8, -61), at(54.9, -60), at(59.4, -60),
];
/** Over the racks: floor, open drawers, south racks, west racks, across the missing bay, north nook. */
export const ARCHIVE_CLIMB = {
  foot: at(40, -55.6), drawers: at(39.9, -54.1, TIERS[0]), south: at(39.2, -51.9, TIERS[1]),
  west: at(33.9, -58.2, TIERS[2]), edge: at(32.5, -61.4, TIERS[2]), landing: at(34.6, -66.9, TIERS[2]),
  turn: at(37.2, -71.7, TIERS[2]), nest: NEST_PICKUPS[0],
};
