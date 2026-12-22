import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { JACKET_ENTRY } from './coil-layout';
import { HALL, HALL_FLOOR, TENDING_DECK } from './tower-layout';

export const JACKET_LANE = 'jacket-lane';
export const JACKET_HALL_DOOR = 'tower-jacket-door';
export const LANE_FLOOR = TENDING_DECK;
export const LANE_ROOF = LANE_FLOOR + 4.9;
/** The Tower Hall's doorway onto the lane: the centre of its threshold, on the tending deck. */
export const LANE_HALL_ENTRY: V3 = [67, LANE_FLOOR, -90.7];
export const LANE_HALL_PORTAL = { w: 3.5, h: 3.05 };

type Point = Outline[number];
const COIL_FACE = JACKET_ENTRY[2] - 0.16;

/** A point on an ellipse around the garden drum. 180° is due west; the angle grows toward the Tower Hall. */
const around = (a: number, b: number, degrees: number): Point => {
  const t = degrees * Math.PI / 180;
  return [100 + a * Math.cos(t), -56 + b * Math.sin(t)];
};
const arc = (inset: number, ...degrees: number[]) => degrees.map((d) => around(37 + inset, 28 + inset, d));
const feet = ([x, z]: Point): V3 => [x, LANE_FLOOR, z];

// The lane leaves the hall through the pocket beside the drum, between the corner column and the next hull frame.
const corner = HALL[HALL.length - 1], drumEnd = HALL[HALL.length - 2];
const hullRun = Math.hypot(drumEnd[0] - corner[0], drumEnd[1] - corner[1]);
const hullAlong: Point = [(drumEnd[0] - corner[0]) / hullRun, (drumEnd[1] - corner[1]) / hullRun];
/** A point on that bulkhead: metres from the corner, and metres outside the hall. */
const onHull = (s: number, outside = 0): Point => [
  corner[0] + hullAlong[0] * s - hullAlong[1] * outside, corner[1] + hullAlong[1] * s + hullAlong[0] * outside,
];
const OPENING = { from: 1.8, to: 6.4 }, HULL_THICKNESS = 0.56;
export const HULL_OPENING = {
  at: onHull((OPENING.from + OPENING.to) / 2) as [number, number],
  w: OPENING.to - OPENING.from, h: LANE_HALL_PORTAL.h, y0: LANE_FLOOR - HALL_FLOOR,
};

const hullWest = onHull(0.9, HULL_THICKNESS), hullEast = onHull(8.2, HULL_THICKNESS);
const bayStart: Point = [55.9, -55.5], bayEnd: Point = [55.9, -64];
/** Against the garden drum, from the Coil Vault to the hall. */
const drumSide = (inset: number) => arc(inset, 144, 150, 158, 166, 174, 182, 190, 198, 206, 214, 221);
export const LANE_PLAN: Outline = [
  [64.3, COIL_FACE], ...arc(6, 150, 157, 164, 171), bayStart, bayEnd, ...arc(6, 199, 205, 211, 217), hullWest,
  hullEast, ...drumSide(0).reverse(), [72.3, -38], [72.3, COIL_FACE],
];
export const LANE_EDGES = {
  archive: LANE_PLAN.indexOf(bayStart), hall: LANE_PLAN.indexOf(hullWest),
  drum: LANE_PLAN.indexOf(hullEast), coil: LANE_PLAN.length - 1,
};
/** The archive's way in, as the zones' `sees` name it. */
export const ARCHIVE_MOUTH = 'archive-mouth';
/** Where the openings sit along their walls. */
export const ARCHIVE_PORTAL = { z: -60, w: 4.4, h: 3.2, along: -55.5 + 60 };
export const HALL_PORTAL_ALONG = (OPENING.from + OPENING.to) / 2 - 0.9;

/** The enclosed gantry that carries the deck from the hall door to the bulkhead. The last three points cross the hull. */
export const GANTRY: Outline = [
  [69.1, -90.15], [71.4, -88.6], [73.2, -84.6], onHull(OPENING.to), onHull(OPENING.to, HULL_THICKNESS),
  onHull(OPENING.from, HULL_THICKNESS), onHull(OPENING.from), [69.45, -84.9], [64.95, -90.15],
];
/** Edges that carry a wall: the rest are the hull opening and the door. */
export const GANTRY_WALLS = [0, 1, 2, 6, 7];
export const GANTRY_ROOF = LANE_FLOOR + 3.5;

/** The drain line, low against the drum: out of the Coil Vault and into the hall's bulkhead. */
export const DRAIN_LINE: V3[] = [[71.45, COIL_FACE] as Point, [71.45, -38.2] as Point, ...drumSide(0.6), onHull(7.5, 0.4)]
  .map(([x, z]) => [x, LANE_FLOOR + 0.74, z]);
export const DRAIN_KERB: Outline = [
  [72.3, COIL_FACE], [72.3, -38], ...drumSide(0), hullEast,
  onHull(6.75, HULL_THICKNESS), ...drumSide(1.15).reverse(), [70.65, -38.2], [70.65, COIL_FACE],
];
/** Ring frames across the ceiling, by angle around the drum. */
export const RING_FRAMES = [151, 166, 201, 212];

/** Run the lane from the hall to the Coil Vault, clear of the drain line. */
export const LANE_ROUTE: V3[] = [
  LANE_HALL_ENTRY, feet([68.5, -88.1]), feet([71, -84.8]), feet([71, -81.4]), feet([69.5, -77.6]),
  ...arc(3.5, 212, 204, 196, 188, 180, 172, 164, 156).map(feet), feet([66.2, -38.6]), JACKET_ENTRY,
];
export const LANE_HALL_CHECKPOINT: V3 = feet([69.8, -78.6]);
export const LANE_ARCHIVE_CHECKPOINT: V3 = feet([59.4, -60]);
export const LANE_COIL_CHECKPOINT: V3 = feet([65, -40.4]);
export const DECK_WEST_CHECKPOINT: V3 = feet([65.3, -95.2]);
export const DECK_EAST_CHECKPOINT: V3 = feet([139.9, -112]);

/** Points every `spacing` metres along a polyline, starting at its first. */
export function alongPath(path: V3[], spacing: number): V3[] {
  const out: V3[] = [];
  let carry = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], run = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (; carry < run; carry += spacing) {
      const t = carry / run;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
    carry -= run;
  }
  return out;
}
