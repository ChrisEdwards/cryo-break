import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { GARDEN_AIRLOCK, GARDEN_PORTAL, HALL_FLOOR, TENDING_DECK } from './tower-layout';

export const HEART = 'heart';
export const HEART_PASSAGE = 'heart-passage';
export const HEART_SECRET = 'secret_heart-undercroft';
/** Story events, each emitted once. The level keeps them through every checkpoint. */
export const GARDEN_WELCOMED = 'hydroponics:garden-welcomed';
export const GARDEN_INVITED = 'hydroponics:garden-invited';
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

// ---- The dome. High over the way in, low and close over the dock's side, and 24 m up at the main.
export const eaves = (degrees: number) => {
  const t = degrees * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
  return 14 + (s < 0 ? -7.5 * s : -4.5 * s) + (c < 0 ? 2 * c : 0);
};
/** Its padded lining, by place in the drum. */
export const domeY = (r: number, degrees: number) => { const edge = eaves(degrees); return GROUND + edge + (HEART_TOP - GROUND - edge) * (1 - r * r); };
export const domeAt = (r: number, degrees: number, drop = 0): V3 => { const [x, z] = drumAt(r, degrees); return [x, domeY(r, degrees) - drop, z]; };
export const heartRoof = (x: number, z: number) => { const { r, degrees } = inDrum(x, z); return domeY(Math.min(1, r), degrees); };
/** Twelve frames climb the wall and cross the dome to a collar round the main. None stands behind the hatch. */
export const RIBS = [254, 286, 315, 345, 375, 405, 435, 465, 495, 525, 555, 585] as const;
export const COLLAR = { r: 4.4, y: HEART_TOP - 0.45 };
/** Where the collar cuts across the drum's angles. */
export const collarEdge = (degrees: number) => { const t = degrees * Math.PI / 180; return COLLAR.r / Math.hypot(A * Math.cos(t), B * Math.sin(t)); };
/** Grow panels, hung from the dome in banks: brightest over the far side, so that the room glows toward you from the door. */
export interface GrowPanel { at: V3; roof: V3; w: number; h: number; yaw: number; tilt: number; rose: number }
export const GROW_PANELS: GrowPanel[] = ([
  // angle, distance out, how many side by side, how rosy
  [12, 0.55, 2, 0.2], [42, 0.55, 3, 0.1], [72, 0.55, 2, 0], [103, 0.55, 3, 0.15], [136, 0.55, 2, 0.6], [166, 0.55, 2, 1], [198, 0.55, 2, 0.35], [228, 0.54, 2, 0.1],
  [306, 0.58, 2, 0.15], [342, 0.55, 2, 0.5], [26, 0.36, 1, 0.3], [86, 0.4, 2, 0], [150, 0.36, 1, 0.8], [212, 0.34, 1, 0.2], [326, 0.34, 1, 0.3],
] as const).flatMap(([degrees, r, count, rose]) => Array.from({ length: count }, (_, i): GrowPanel => {
  const [cx, cz] = drumAt(r, degrees), out = Math.atan2(cx - HEART_CENTER[0], cz - HEART_CENTER[1]), off = (i - (count - 1) / 2) * 3.5;
  const x = cx + Math.cos(out) * off, z = cz - Math.sin(out) * off, y = heartRoof(x, z);
  return { at: [x, y - 1.7 - 0.25 * ((i + degrees) % 3), z], roof: [x, y, z], w: 3.1, h: 1.7, yaw: out, tilt: 0.3, rose };
}));

/** The same panels, as the room's reflections see them. */
const seen = ([x, y, z]: V3, w: number, tall: number) => { const dir: V3 = [x - HEART_CENTER[0], y - GROUND - 2, z - HEART_CENTER[1]]; return { dir, size: w / Math.hypot(...dir), tall }; };
export const GARDEN_SKY = [
  ...GROW_PANELS.map(({ at, w }) => seen(at, w, 0.5)),
  // The strip lamps under the eaves, which draw the gold lines on the pond.
  ...RIBS.flatMap((from, i) => i ? [7.5, 17.5, 27.5].map((d) => { const [x, z] = drumAt(0.97, from + d); return seen([x, domeY(1, from + d) - 1.35, z], 1.6, 0.34); }) : []),
];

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
export interface Shelf { plan: Outline; top: number; line: Outline; near: number; far: number; foot: number }
const shelf = (line: Outline, near: number, far: number, top: number, foot: number): Shelf =>
  ({ plan: strip(line, near, far), line, near, far, top: GROUND + top, foot: GROUND + foot });
export const SHELVES: Shelf[] = [
  shelf(northwestEdge, 0, 2, 3.3, 1.7), shelf(northwestEdge, 2, 3.8, 1.7, 0),
  shelf(westEdge, 0, 1.7, 2.2, 1.05), shelf(westEdge, 1.7, 3.3, 1.05, 0),
  shelf(southwestEdge, 0, 2.2, 1.3, 0), shelf(southEdge, 0, 1.6, 0.85, 0),
];

/** An outline drawn in from its own edge. */
export function inset(plan: Outline, by: number): Outline {
  const side = Math.sign(plan.reduce((sum, [x, z], i) => { const [nx, nz] = plan[(i + 1) % plan.length]; return sum + x * nz - nx * z; }, 0));
  return plan.map(([x, z], i) => {
    const [ax, az] = plan[(i + plan.length - 1) % plan.length], [cx, cz] = plan[(i + 1) % plan.length];
    const p = Math.hypot(x - ax, z - az) || 1, q = Math.hypot(cx - x, cz - z) || 1;
    const nx = -(z - az) / p - (cz - z) / q, nz = (x - ax) / p + (cx - x) / q, n = Math.max(1, (nx * nx + nz * nz) / 2);
    return [x + nx * side * by / n, z + nz * side * by / n];
  });
}

// ---- What is planted, and where. heart.ts builds the kerbs; garden.ts plants them.
export const arcBed = (r0: number, r1: number, from: number, to: number): Outline => {
  const n = Math.ceil(Math.abs(to - from) / 5), line = (r: number) => Array.from({ length: n + 1 }, (_, i) => drumAt(r, from + (to - from) * i / n));
  return [...line(r0), ...line(r1).reverse()];
};
const oval = (x: number, z: number, rx: number, rz: number): Outline =>
  Array.from({ length: 16 }, (_, i) => [x + rx * Math.cos(i * Math.PI / 8), z + rz * Math.sin(i * Math.PI / 8)]);
export const WALL = 0.985;
/** Beds against the drum's wall: how far in they start, the arc they fill, the floor they stand on. */
export const WALL_BEDS = [
  { r: 0.87, from: 241, to: 261, floor: ARRIVAL }, { r: 0.86, from: 168, to: 212, floor: WEST_TERRACE }, { r: 0.86, from: 334, to: 378, floor: GROUND },
  { r: 0.89, from: 22, to: 54, floor: GROUND }, { r: 0.89, from: 56, to: 78, floor: GROUND },
];
export const KERB = 0.5;
/** Two of them climb the wall in steps, so that what grows there stands up as a field from across the pond: the step's edge, and its
 * height over the bed. */
export const WALL_STEPS = [
  { from: 168, to: 212, floor: WEST_TERRACE + KERB, steps: [[0.898, 0.75], [0.94, 1.5]] }, { from: 22, to: 54, floor: GROUND + KERB, steps: [[0.916, 0.7], [0.948, 1.4]] },
].flatMap(({ from, to, floor, steps }) => steps.map(([r, up], i) => ({ r: r!, out: steps[i + 1]?.[0] ?? WALL, from, to, foot: floor + (steps[i - 1]?.[1] ?? 0), top: floor + up! })));
/** The planted gallery hung under the dome's foot: the ring of green, wheat and pipework round the main. */
export const GALLERY = { r: 0.72, wide: 1.55, y: GROUND + 13.4, from: 334, to: 592 };
/** Beds standing free: two the path winds past, the island on the west terrace, the undercroft's, and the one along the way in. */
export const ISLANDS: { plan: Outline; floor: number; mix: 'understorey' | 'shade' | 'kitchen' }[] = [
  { plan: oval(120.6, -57.2, 2.2, 3.4), floor: GROUND, mix: 'understorey' }, { plan: oval(109.4, -32.9, 3.4, 1.3), floor: GROUND, mix: 'understorey' },
  { plan: oval(70.9, -58.6, 1.9, 2.8), floor: WEST_TERRACE, mix: 'understorey' },
  { plan: [[91, UNDERCROFT.back], [114.8, UNDERCROFT.back], [114.8, -75.1], [91, -75.1]], floor: GROUND, mix: 'shade' },
  { plan: [[97.6, -75.78], [108.4, -75.78], [108.4, -74.7], [97.6, -74.7]], floor: ARRIVAL, mix: 'kitchen' },
];
/** Empty beds, for the first harvest after everyone wakes. */
export const WAKE_BEDS: Outline[] = [81.6, 84.5, 87.4, 90.3].map((x) => {
  const wall = HEART_CENTER[1] + B * Math.sqrt(1 - ((x - HEART_CENTER[0]) / A) ** 2) - 1.3;
  return [[x - 0.75, -37.2], [x + 0.75, -37.2], [x + 0.75, wall], [x - 0.75, wall]];
});
/** Troughs on the balcony's lip, either side of the view from the door. Each line runs with the drop on its left. */
export const TROUGHS: { line: Outline; far: number }[] = [
  { line: [[106.2, -68.18], [104.2, -68.43], [101, -68.9], [94, -70.6]], far: -1.15 }, { line: [[120.9, -70.76], [116.2, -68.9], [114.4, -68.68]], far: -1.05 },
  // The near leaves on the left as the garden opens, clear of the line to the dock.
  { line: [[112.4, -68.45], [111.5, -68.34]], far: -0.95 },
];
const tree = (r: number, degrees: number, y: number): V3 => { const [x, z] = drumAt(r, degrees); return [x, y, z]; };
/** Trees, by height to the top of the crown. */
export const TREES: { kind: 'fig' | 'citrus' | 'banana'; at: V3; height: number }[] = [
  { kind: 'fig', at: [120, ARRIVAL + 0.35, -70.95], height: 3.6 },
  { kind: 'fig', at: [70.4, WEST_TERRACE + 0.4, -58.6], height: 6.4 }, { kind: 'citrus', at: [78.4, ARRIVAL + 0.4, -75.2], height: 4.8 },
  { kind: 'citrus', at: [72.2, WEST_TERRACE + 0.4, -43.2], height: 5 }, { kind: 'citrus', at: [101.8, WAKE_TERRACE + 0.4, -32], height: 4.6 },
  { kind: 'fig', at: [111.4, GROUND + 0.4, -32.6], height: 5.6 }, { kind: 'fig', at: [131.4, GROUND + 0.4, -49.4], height: 6.8 },
  { kind: 'citrus', at: [130.4, GROUND + 0.4, -63], height: 6 }, { kind: 'citrus', at: [121.2, GROUND + 0.4, -57.6], height: 5.4 },
  { kind: 'citrus', at: [91, ARRIVAL + 0.4, -79.4], height: 5 }, { kind: 'fig', at: [125, GROUND + 0.4, -36.6], height: 5.6 },
  { kind: 'citrus', at: [84.5, WAKE_TERRACE + 0.2, -32.6], height: 4.4 },
  // In the wall beds, between the big ones.
  { kind: 'citrus', at: tree(0.92, 179, WEST_TERRACE + 1.1), height: 3.8 }, { kind: 'banana', at: tree(0.92, 204, WEST_TERRACE + 1.1), height: 3.4 },
  { kind: 'banana', at: tree(0.92, 351, GROUND + 0.4), height: 3.9 }, { kind: 'citrus', at: tree(0.92, 0, GROUND + 0.4), height: 4.4 },
  { kind: 'citrus', at: tree(0.932, 28, GROUND + 1.1), height: 3.8 }, { kind: 'banana', at: tree(0.94, 60, GROUND + 0.4), height: 3.5 },
  // Dwarfs on the cascades, rooted a step below the terrace behind them.
  { kind: 'citrus', at: [87.6, GROUND + 3.2, -69.2], height: 3.1 }, { kind: 'citrus', at: [80, GROUND + 2.1, -61.8], height: 2.9 }, { kind: 'fig', at: [88.4, GROUND + 0.8, -42.9], height: 3 },
];
/** Rails that vines hang from. */
export const RAILS: { line: [V3, V3]; drop: [number, number] }[] = [
  // Along the west terrace: the main comes and goes behind it.
  { line: [[78.4, GROUND + 9.4, -66.2], [80.2, GROUND + 9.4, -59.2]], drop: [2.2, 5] },
  { line: [[79.4, GROUND + 9.4, -54.2], [76.4, GROUND + 9.4, -49.4]], drop: [1.4, 4.4] },
  // Across the south, behind the pond.
  { line: [[85, GROUND + 10.8, -39.2], [98, GROUND + 10.8, -35.4]], drop: [1.5, 4.6] },
  { line: [[103, GROUND + 10.2, -35.2], [115.5, GROUND + 10.2, -37.4]], drop: [1, 4] },
  // Over the balcony, either side of the main as you come out of the door.
  { line: [[121.6, ARRIVAL + 5, -67.4], [110.6, ARRIVAL + 5, -66]], drop: [1.4, 3.3] },
  { line: [[103.4, ARRIVAL + 5, -66.2], [92, ARRIVAL + 5, -68.4]], drop: [0.8, 3.1] },
  // Close by on the left as the garden opens, above the line to the dock.
  { line: [[114.6, ARRIVAL + 3.8, -69.7], [110.9, ARRIVAL + 3.8, -68.4]], drop: [1.1, 2.5] },
  // High over the water, either side of the main.
  { line: [[107, GROUND + 11.6, -61], [109, GROUND + 11.6, -54.4]], drop: [2.4, 5.6] },
  { line: [[97, GROUND + 11.6, -65], [92.6, GROUND + 11.6, -60.2]], drop: [2.4, 5.4] },
  // Beside the foot of the main, framing the view up it.
  { line: [[99.4, GROUND + 9.6, -68.6], [95.4, GROUND + 9.6, -66.8]], drop: [1.6, 4.4] },
  // Over SPARK's dock, to one side of the main.
  { line: [[116, GROUND + 5.7, -48.7], [118, GROUND + 5.7, -50.3]], drop: [0.9, 2.4] },
  { line: [[123.8, ARRIVAL + 6.4, -66.4], [127.4, ARRIVAL + 6.4, -58.2]], drop: [2.4, 6.4] },
];
/** The top of the block over the way in. */
export const BLOCK_TOP = ARRIVAL + 4.5;
/** Wires round the wall that vines hang from: the arc, the height, the shortest and longest drop. */
export const WIRES: { from: number; to: number; y: number; drop: [number, number]; /** Off the wall: a hoop hung from the dome, this far out. */ r?: number }[] = [
  { from: 222, to: 262, y: ARRIVAL + 5.6, drop: [1.2, 3.6] }, { from: 162, to: 219, y: WEST_TERRACE + 6, drop: [1.2, 3.8] },
  { from: 136, to: 160, y: WEST_TERRACE + 5.2, drop: [1.2, 3.4] }, { from: 98, to: 134, y: WAKE_TERRACE + 4.8, drop: [1, 3] },
  { from: 62, to: 97, y: GROUND + 5.6, drop: [1.2, 3.4] }, { from: 18, to: 60, y: GROUND + 5.2, drop: [1.2, 3.4] },
  { from: 322, to: 378, y: GROUND + 6.6, drop: [1.2, 4.2] },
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

/** The way up starts on its north side, facing the way in (riser-layout.ts). */
export const MAIN = { x: HEART_CENTER[0], z: HEART_CENTER[1], r: 2 };
export const MAIN_DECK = GROUND + 0.05;
export const MAIN_FOOT: V3 = [MAIN.x, MAIN_DECK, -61.2];
export const MAIN_LANDING: Outline = [[96.6, -63.2], [104, -63.2], [105, -60.2], [105, -54], [103, -51.8], [97, -51.8], [95, -54], [95, -60.6]];
/** Its far end is the landing's own edge. */
export const CAUSEWAY: Outline = [[115.2, -64.6], [113.9, -67.5], [104, -63.2], [105, -60.2]];

// ---- SPARK's dock, at the water's edge on the far side. The bench stands between the player and the pond.
export const CRADLE: V3 = [118.7, GROUND + 1.36, -47.2];
/** Where the player stands for the confession: SPARK in the middle, the main over his shoulder, the lamp above him. */
export const DOCK_MARK: V3 = [120.05, GROUND, -45.59];
const reach = Math.hypot(CRADLE[0] - DOCK_MARK[0], CRADLE[2] - DOCK_MARK[2]);
const look: Point = [(CRADLE[0] - DOCK_MARK[0]) / reach, (CRADLE[2] - DOCK_MARK[2]) / reach];
/** A point at the dock, seen from the mark: metres right of the cradle, and metres beyond it. */
export const dockAt = (right: number, beyond: number): Point => [CRADLE[0] - look[1] * right + look[0] * beyond, CRADLE[2] + look[0] * right + look[1] * beyond];
/** Its two ends stand square across the walk, which runs up to them: this far either side of the cradle, between these lines. */
export const DOCK_GATE = { out: 4, near: -1.6, far: -5.2 };
export const DOCK_DECK: Outline = [
  dockAt(-3.1, -0.3), dockAt(3.4, -0.3), dockAt(DOCK_GATE.out, DOCK_GATE.near), dockAt(DOCK_GATE.out, DOCK_GATE.far), dockAt(2.4, -6.4), dockAt(-2.4, -6.4),
  dockAt(-DOCK_GATE.out, DOCK_GATE.far), dockAt(-DOCK_GATE.out, DOCK_GATE.near),
];
/** What he grows: two trays beside the bench, this far along it. */
export const DOCK_TRAYS = [-1.92, -2.86];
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
export const WALK_LENGTH = WALK_DOWN.slice(1).reduce((sum, [x, , z], i) => sum + Math.hypot(x - WALK_DOWN[i]![0], z - WALK_DOWN[i]![2]), 0);
/** How far along the walk down someone is, in metres from its top, or undefined for anyone more than `reach` metres to its side. */
export function walked([x, y, z]: V3, reach = 8): number | undefined {
  let best: number | undefined, nearest = reach, before = 0;
  for (let i = 1; i < WALK_DOWN.length; i++) {
    const [ax, ay, az] = WALK_DOWN[i - 1]!, [bx, by, bz] = WALK_DOWN[i]!, dx = bx - ax, dz = bz - az, run = Math.hypot(dx, dz);
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (run * run))), off = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (off < nearest && Math.abs(y - ay - (by - ay) * k) < 1.6) { nearest = off; best = before + run * k; }
    before += run;
  }
  return best;
}
/** How far the player still has to go to the dock: along the terraces while on their walk, straight across once down on the ground.
 *  Anywhere else it is Infinity, which counts as no nearer. */
export function toDock([x, y, z]: V3): number {
  let best = y < GROUND + 0.6 ? Math.hypot(x - DOCK_MARK[0], z - DOCK_MARK[2]) : Infinity, after = 0;
  for (let i = WALK_DOWN.length - 1; i > 0; i--) {
    const [ax, ay, az] = WALK_DOWN[i - 1]!, [bx, by, bz] = WALK_DOWN[i]!, dx = bx - ax, dz = bz - az, run = Math.hypot(dx, dz);
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (run * run)));
    const off = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (off < 4 && Math.abs(y - ay - (by - ay) * k) < 1.6) best = Math.min(best, off + after + run * (1 - k));
    after += run;
  }
  return best;
}
export const DOCK_TO_MAIN: V3[] = [
  DOCK_MARK, at(123.4, GROUND, -46.4), at(126, GROUND, -53.5), at(124, GROUND, -61), at(118.4, GROUND, -66.2), at(114.4, GROUND, -66), at(104.6, MAIN_DECK, -62),
  MAIN_FOOT,
];
/** A cross-section the walk has to meet exactly, left then right as you go down: a ramp's end, the dock's edge, the causeway's. */
type Seam = [Point, Point];
/** Where a ramp's own panels begin, just inside its edge strips. */
const rampSeam = (ramp: Incline, end: 'low' | 'high'): Seam => rampEnd({ ...ramp, width: ramp.width - 0.1 }, end);
/** The balcony's deck is a grid of squares. The walk west of it carries on three of its rows. */
export const DECK_GRID = { x: 121.4, z: -76.5, cell: 1.5 };
export const DECK_WEST: Seam = [[DECK_GRID.x - 20 * DECK_GRID.cell, DECK_GRID.z + 4 * DECK_GRID.cell], [DECK_GRID.x - 20 * DECK_GRID.cell, DECK_GRID.z + DECK_GRID.cell]];
const { out: gate, near, far } = DOCK_GATE;
/** The paved way, drawn on each level it crosses, seam to seam. Every turn of it shows more of what is ahead.
 *  The first is the balcony's, which is decked from side to side instead. */
export const PATHS: { line: Outline; y: number; width: number; from?: Seam; to?: Seam }[] = [
  { y: ARRIVAL, width: 3.6, line: [[111.6, -73.6], [110.4, -72.1], [106, -71.7], [99, -72.9], [91.4, -72.75]] },
  { y: ARRIVAL, width: 4.5, line: [[91.4, -72.75], [87.4, -73.1], [83.5, -73.2]], from: DECK_WEST, to: rampSeam(NORTHWEST_RAMP, 'high') },
  { y: WEST_TERRACE, width: 3.6, line: [[75.8, -66.6], [74.9, -64.2], [75.2, -60.4], [75.4, -57], [74.3, -53.9], [72.6, -51.6], [72.2, -49.6]],
    from: rampSeam(NORTHWEST_RAMP, 'low'), to: rampSeam(SOUTHWEST_RAMP, 'high') },
  { y: WAKE_TERRACE, width: 3.6, line: [[78.2, -41.4], [80.4, -39.8], [84, -39.4], [88, -39.4], [92, -38], [95.5, -36.6]],
    from: rampSeam(SOUTHWEST_RAMP, 'low'), to: rampSeam(SOUTH_RAMP, 'high') },
  { y: GROUND, width: 3.8, line: [[106, -36], [111, -36.8], [114.8, -38.9], dockAt(-gate, (near + far) / 2)], from: rampSeam(SOUTH_RAMP, 'low'), to: [dockAt(-gate, near), dockAt(-gate, far)] },
  { y: GROUND, width: 3.4, line: [dockAt(gate, (near + far) / 2), [125.7, -50.8], [125.8, -56], [123.6, -61.8], [119.2, -65.5], [114.55, -66.05]],
    from: [dockAt(gate, near), dockAt(gate, far)], to: [CAUSEWAY[0]!, CAUSEWAY[1]!] },
];
export const AIRLOCK_ZONE = GARDEN_AIRLOCK.zone;
