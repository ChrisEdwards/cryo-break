import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { GARDEN_AIRLOCK, GARDEN_PORTAL, HALL_FLOOR, TENDING_DECK } from './tower-layout';

export const HEART = 'heart';
export const HEART_PASSAGE = 'heart-passage';
export const HEART_SECRET = 'secret_heart-undercroft';
/** Story events, each emitted once. The level keeps them through every checkpoint. */
export const GARDEN_WELCOMED = 'hydroponics:garden-welcomed';
export const GARDEN_LINE_HEARD = 'hydroponics:garden-line-heard';
export const CONFESSION_DONE = 'hydroponics:confession-done';

/** Heights. The ground is level with the Tower Hall's floor; the way in is level with its deck. */
export const GROUND = HALL_FLOOR;
export const ARRIVAL = TENDING_DECK, WEST_TERRACE = GROUND + 3.4, WAKE_TERRACE = GROUND + 1.7;
export const HEART_TOP = GROUND + 24;

type Point = Outline[number];
export const HEART_CENTER: Point = [100, -56];
const A = 35.2, B = 26.2;
/** A point in the drum: 0 is the middle and 1 the wall. 0° is east, 90° south, 180° west. */
export const drumAt = (r: number, degrees: number): Point => {
  const t = degrees * Math.PI / 180;
  return [HEART_CENTER[0] + A * r * Math.cos(t), HEART_CENTER[1] + B * r * Math.sin(t)];
};
/** The same, backwards. */
export const inDrum = (x: number, z: number) => {
  const u = (x - HEART_CENTER[0]) / A, v = (z - HEART_CENTER[1]) / B;
  return { r: Math.hypot(u, v), degrees: (Math.atan2(v, u) * 180 / Math.PI + 360) % 360 };
};
const arc = (r: number, from: number, to: number, n = Math.ceil(Math.abs(to - from) / 6)) =>
  Array.from({ length: n + 1 }, (_, i) => drumAt(r, from + (to - from) * i / n));

/** The wall runs flat behind the garden hatch, whose raised leaf stands just outside it. */
const FLAT = 3.5;
export const HEART_PLAN: Outline = [...arc(1, -84, 264, 58), [HEART_CENTER[0] - FLAT, HEART_CENTER[1] - B], [HEART_CENTER[0] + FLAT, HEART_CENTER[1] - B]];
export const HATCH_EDGE = HEART_PLAN.length - 2;

// ---- The way in: hatch, airlock, a low corridor east, then a short throat that opens onto the top terrace.
export const CORRIDOR = { x0: GARDEN_PORTAL.x + GARDEN_PORTAL.w / 2, x1: 113.6, north: -79.4, south: -76.4, roof: ARRIVAL + 2.95 };
export const THROAT = { x0: 109.6, x1: 113.6, z: -73.5, roof: ARRIVAL + 3.15 };
/** East of this, nothing of the Tower Hall can be seen back through the hatch. */
export const PASSAGE_FROM = 105.6;
export const AIRLOCK_SOUTH = CORRIDOR.south;

// ---- Terraces. Each is drawn down to the ground, apart from the arrival terrace, which hangs out over the undercroft.
export interface Incline { low: V3; high: V3; width: number }
export const NORTHWEST_RAMP: Incline = { high: [83.5, ARRIVAL, -73.2], low: [75.8, WEST_TERRACE, -66.6], width: 4.6 };
export const SOUTHWEST_RAMP: Incline = { high: [72.2, WEST_TERRACE, -49.6], low: [78.2, WAKE_TERRACE, -41.4], width: 4.6 };
export const SOUTH_RAMP: Incline = { high: [95.5, WAKE_TERRACE, -36.6], low: [106, GROUND, -36], width: 4.8 };
/** The two corners of a ramp's end: left then right, looking down the slope. */
export const rampEnd = ({ low, high, width }: Incline, end: 'low' | 'high'): [Point, Point] => {
  const dx = low[0] - high[0], dz = low[2] - high[2], run = Math.hypot(dx, dz), at = end === 'low' ? low : high;
  const ox = dz / run * width / 2, oz = -dx / run * width / 2;
  return [[at[0] + ox, at[2] + oz], [at[0] - ox, at[2] - oz]];
};
const [nwTopIn, nwTopOut] = rampEnd(NORTHWEST_RAMP, 'high'), [nwLowIn, nwLowOut] = rampEnd(NORTHWEST_RAMP, 'low');
const [swTopIn, swTopOut] = rampEnd(SOUTHWEST_RAMP, 'high'), [swLowIn, swLowOut] = rampEnd(SOUTHWEST_RAMP, 'low');
const [sTopIn, sTopOut] = rampEnd(SOUTH_RAMP, 'high'), [sLowIn, sLowOut] = rampEnd(SOUTH_RAMP, 'low');

/** The balcony's lip over the pond, east to west. */
export const BALCONY: Outline = [[121.5, -71], [116.2, -68.9], [108, -67.9], [101, -68.9], [94, -70.6]];
/** Solid ground starts west of here; east of it the terrace hangs. */
export const UNDERCROFT = { x0: 90, x1: 115.4, back: -76.2, roof: ARRIVAL - 0.45 };
export const ARRIVAL_HANG: Outline = [
  [121.5, -76.6], ...BALCONY, [UNDERCROFT.x0, -70.35], [UNDERCROFT.x0, CORRIDOR.south], [THROAT.x0 - 0.3, CORRIDOR.south],
  [THROAT.x0 - 0.3, THROAT.z - 0.02], [THROAT.x1 + 0.3, THROAT.z - 0.02], [THROAT.x1 + 0.3, -79.6], drumAt(0.99, 305.5),
];
export const ARRIVAL_SOLID: Outline = [
  [UNDERCROFT.x0, -70.35], [88, -70.2], nwTopIn, nwTopOut, [80.6, -77.3], ...arc(0.985, 238, 262, 4), [97.5, -81.75], [97.5, CORRIDOR.south],
  [UNDERCROFT.x0, CORRIDOR.south],
];
export const WEST_PLAN: Outline = [
  nwLowIn, [79.2, -61.5], [79.6, -57], [78, -53], swTopIn, swTopOut, drumAt(0.985, 160), ...arc(0.985, 166, 214, 8), nwLowOut,
];
/** The sign over the empty beds. */
export const WAKE_SIGN: V3 = [82.95, WAKE_TERRACE + 1.3, -37.1];
export const WAKE_PLAN: Outline = [
  swLowIn, [85, -42.3], [91, -41.6], sTopIn, sTopOut, drumAt(0.985, 97.5), ...arc(0.985, 102, 136, 6), swLowOut,
];
/** Planted banks that fill the gaps between a ramp and the wall. */
export const BANKS: { plan: Outline; top: number }[] = [
  { plan: [nwTopOut, nwLowOut, drumAt(0.985, 215), drumAt(0.985, 222), drumAt(0.985, 230), [80.6, -77.3]], top: ARRIVAL + 0.5 },
  { plan: [swTopOut, swLowOut, drumAt(0.985, 138), drumAt(0.985, 146), drumAt(0.985, 153), drumAt(0.985, 160)], top: WEST_TERRACE + 0.5 },
  { plan: [sTopOut, sLowOut, drumAt(0.985, 79.5), drumAt(0.985, 85), drumAt(0.985, 91), drumAt(0.985, 97.5)], top: WAKE_TERRACE + 0.5 },
];

/** Move a line of points sideways: positive is to the left of its direction on the map, toward the pond for the edges below. */
export function beside(line: Outline, by: number): Outline {
  return line.map(([x, z], i) => {
    const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)];
    const dx = c[0] - a[0], dz = c[1] - a[1], run = Math.hypot(dx, dz);
    return [x + dz / run * by, z - dx / run * by];
  });
}
/** A strip of bed along a line. */
export const strip = (line: Outline, near: number, far: number): Outline => [...beside(line, near), ...beside(line, far).reverse()];

const northwestEdge: Outline = [[93.2, -70.45], [88, -70.2], nwTopIn, nwLowIn];
const westEdge: Outline = [nwLowIn, [79.2, -61.5], [79.6, -57], [78, -53], swTopIn];
const southwestEdge: Outline = [swTopIn, swLowIn];
const southEdge: Outline = [swLowIn, [85, -42.3], [91, -41.6], sTopIn];
/** Planted steps between the terraces and the water. Each is a jump down, and a mantle back up. */
export const SHELVES: { plan: Outline; top: number }[] = [
  { plan: strip(northwestEdge, 0, 2.0), top: GROUND + 3.3 },
  { plan: strip(northwestEdge, 2.0, 3.8), top: GROUND + 1.7 },
  { plan: strip(westEdge, 0, 1.7), top: GROUND + 2.2 },
  { plan: strip(westEdge, 1.7, 3.3), top: GROUND + 1.05 },
  { plan: strip(southwestEdge, 0, 2.2), top: GROUND + 1.3 },
  { plan: strip(southEdge, 0, 1.6), top: GROUND + 0.85 },
];

// ---- The pond, its shore, and the irrigation main standing in it.
const swell = (degrees: number, at: number, width: number) => {
  const d = ((degrees - at + 540) % 360) - 180;
  return Math.exp(-((d / width) ** 2));
};
/** The shoreline, by angle. It reaches out to SPARK's dock. */
const shore = (degrees: number) => 0.415 + 0.17 * swell(degrees, 33, 25) + 0.035 * swell(degrees, 120, 30) - 0.03 * swell(degrees, 265, 35);
export const pondOutline = (inset = 0): Outline => Array.from({ length: 48 }, (_, i) => drumAt(shore(i * 7.5) - inset, i * 7.5));
export const POND = { depth: 0.8, slope: 0.06, water: 0.13 };

/** Unit 7 climbs this. Rungs on the north face, facing the way in. */
export const MAIN = { x: HEART_CENTER[0], z: HEART_CENTER[1], r: 2 };
export const MAIN_DECK = GROUND + 0.05;
/** The foot of the rung plane, and the way the climber's back faces. */
export const MAIN_RUNGS: V3 = [MAIN.x, MAIN_DECK, MAIN.z - MAIN.r - 0.28];
export const MAIN_RUNGS_YAW = Math.PI;
export const MAIN_RUNGS_TOP = GROUND + 20;
export const MAIN_FOOT: V3 = [MAIN.x, MAIN_DECK, -61.2];
export const MAIN_LANDING: Outline = [[96.6, -63.2], [104.2, -63.2], [105, -60.6], [105, -54], [103, -51.8], [97, -51.8], [95, -54], [95, -60.6]];
export const CAUSEWAY: Outline = [[115.2, -64.6], [113.9, -67.5], [103.3, -63.1], [104.9, -60.1]];

// ---- SPARK's dock, at the water's edge on the far side. The bench stands between the player and the pond.
export const CRADLE: V3 = [118.7, GROUND + 1.36, -47.2];
/** Where the player stands for the confession: SPARK in the middle, the main over his shoulder, the lamp above him. */
export const DOCK_MARK: V3 = [120.05, GROUND, -45.59];
const reach = Math.hypot(CRADLE[0] - DOCK_MARK[0], CRADLE[2] - DOCK_MARK[2]);
const look: Point = [(CRADLE[0] - DOCK_MARK[0]) / reach, (CRADLE[2] - DOCK_MARK[2]) / reach];
/** A point at the dock, seen from the mark: metres right of the cradle, and metres beyond it. */
export const dockAt = (right: number, beyond: number): Point => [CRADLE[0] - look[1] * right + look[0] * beyond, CRADLE[2] + look[0] * right + look[1] * beyond];
export const DOCK_DECK: Outline = [dockAt(-3.1, -0.3), dockAt(3.4, -0.3), dockAt(4, -3.4), dockAt(2, -6.2), dockAt(-2.6, -5.6), dockAt(-4, -3)];
export const DOCK_LAMP: V3 = [dockAt(0.28, 0.05)[0], GROUND + 2.2, dockAt(0.28, 0.05)[1]];

// ---- The hidden room under the lookout, behind a curtain of vines.
export const NOOK = { x0: 115.4, x1: 121.5, front: -70.9, back: -76.2, door: [116.7, 119.3] as const };
export const NOOK_PRIZE: V3 = [119.6, GROUND + 0.3, -74.4];

// ---- Checkpoints and the walk.
const at = (x: number, y: number, z: number): V3 => [x, y, z];
export const HEART_ARRIVAL: V3 = at(111, ARRIVAL, -72.4);
export const HEART_ARRIVAL_YAW = Math.PI - 0.35;
/** Short of the dock, so a restart walks into the confession again. */
export const DOCK_APPROACH: V3 = at(111.6, GROUND, -37.6);
export const WAY_IN: V3[] = [at(100, ARRIVAL, -87), at(100, GARDEN_PORTAL.sill, -83.6), at(100, ARRIVAL, -80.6), at(100.6, ARRIVAL, -78),
  at(111.4, ARRIVAL, -77.9), at(111.6, ARRIVAL, -73.6)];
export const WALK_DOWN: V3[] = [
  at(111.6, ARRIVAL, -73.6), at(107.4, ARRIVAL, -72.2), at(99, ARRIVAL, -73.1), at(88.4, ARRIVAL, -74), NORTHWEST_RAMP.high, NORTHWEST_RAMP.low,
  at(75.7, WEST_TERRACE, -61.5), at(75.6, WEST_TERRACE, -56.5), at(74.6, WEST_TERRACE, -53), SOUTHWEST_RAMP.high, SOUTHWEST_RAMP.low,
  at(84.4, WAKE_TERRACE, -39.5), at(91, WAKE_TERRACE, -38.6), SOUTH_RAMP.high, SOUTH_RAMP.low, at(113.6, GROUND, -38.4), DOCK_MARK,
];
export const DOCK_TO_MAIN: V3[] = [
  DOCK_MARK, at(123.4, GROUND, -46.4), at(126, GROUND, -53.5), at(124, GROUND, -61), at(118.4, GROUND, -66.2), at(114.4, GROUND, -66), at(104.6, MAIN_DECK, -62),
  MAIN_FOOT,
];
/** The paved way, drawn on each level it crosses. Every turn of it shows more of what is ahead. */
export const PATHS: { line: Outline; y: number; width: number }[] = [
  { y: ARRIVAL, width: 3.6, line: [[111.6, -73.6], [110.4, -72.1], [106, -71.7], [99, -72.9], [90, -73.6], [83.6, -73.2]] },
  { y: WEST_TERRACE, width: 3.6, line: [[75.8, -66.6], [75.4, -62.4], [75.6, -56.5], [74.4, -52.4], [72.2, -49.6]] },
  { y: WAKE_TERRACE, width: 3.6, line: [[78.2, -41.4], [80.6, -39.8], [87, -39.4], [95.5, -36.6]] },
  { y: GROUND, width: 3.8, line: [[106, -36], [111.6, -36.9], [116.2, -39.4], [119.4, -42.6]] },
  { y: GROUND, width: 3.4, line: [[122.6, -46.4], [125.4, -50.6], [125.8, -56], [123.6, -61.8], [119, -65.4], [113.8, -66.2]] },
];
export const AIRLOCK_ZONE = GARDEN_AIRLOCK.zone;
