// Habitation's shape, from public/level-4-map.html. Geometry, script, robots and tests all read it.
// The station's centre line is x = 0, z = 0. `P(r, bearing)`: bearing 0 is +z, where the lift is, and turns towards +x.
// Heights are metres above the floor where the lift lands (113 m in docs/station.md).
import type { V3 } from '../../game/level';

export type Point = [number, number];
export type Outline = Point[];
const rad = (deg: number) => deg * Math.PI / 180;
export const P = (r: number, a: number): Point => [r * Math.sin(rad(a)), r * Math.cos(rad(a))];
/** Feet on a floor: radius, bearing, height. */
export const at = (r: number, a: number, y: number): V3 => { const [x, z] = P(r, a); return [x, y, z]; };
export const bearing = (x: number, z: number) => (Math.atan2(x, z) * 180 / Math.PI + 360) % 360;
/** Bearings from a to b, no further apart than `step`. `keep` lists doorways as pairs of jambs: a corner each, and nothing between. */
export function bearings(a: number, b: number, keep: number[] = [], step = 5) {
  const stops = [a, ...keep.filter((k) => k > a + 0.01 && k < b - 0.01), b].sort((p, q) => p - q), out = [a];
  for (let i = 1; i < stops.length; i++) {
    const way = keep.some((k, j) => j % 2 === 0 && k === stops[i - 1] && keep[j + 1] === stops[i]);
    const n = way ? 1 : Math.max(1, Math.ceil((stops[i] - stops[i - 1]) / step - 1e-6));
    for (let k = 1; k <= n; k++) out.push(stops[i - 1] + (stops[i] - stops[i - 1]) * k / n);
  }
  return out;
}
export const arc = (r: number, a: number, b: number, keep: number[] = [], step?: number): Outline => bearings(a, b, keep, step).map((t) => P(r, t));
/** A piece of a ring. `inner` and `outer` are bearings that must be corners: a doorway's jambs. */
export const sector = (r0: number, r1: number, a: number, b: number, inner: number[] = [], outer: number[] = []): Outline =>
  [...arc(r0, a, b, inner), ...arc(r1, a, b, outer).reverse()];
export const circle = (r: number, keep: number[] = []): Outline => arc(r, 0, 360, keep).slice(0, -1);

export interface Door { a: number; b: number; y: number; h: number }
/** A doorway across an arc: its jambs' bearings, its sill and its height. */
const door = (a: number, b: number, y: number, h: number): Door => ({ a, b, y, h });
/** The opening's two jambs on a wall of radius r. */
export const jambs = (r: number, d: Door): [Point, Point] => [P(r, d.a), P(r, d.b)];
export const doorMid = (r: number, d: Door, y = d.y): V3 => at(r, (d.a + d.b) / 2, y);

// ---------------------------------------------------------------- the lift and receiving
export const LIFT = { x: 0.75, z: 39.5, shaft: 10, deck: 5.6, roof: 16 };
const onShaft = (deg: number): Point => [LIFT.x + LIFT.shaft * Math.cos(rad(deg)), LIFT.z + LIFT.shaft * Math.sin(rad(deg))];
/** The gate looks a little outboard of +x, the way all three landings do. */
export const GATE: [Point, Point] = [onShaft(-2), onShaft(52)];
export const GATE_HEIGHT = 5;
export const shaft: Outline = [...Array.from({ length: 34 }, (_, i) => onShaft(52 + 306 * i / 34)), GATE[0]];
export const RECEIVING = { r0: 29, r1: 53, a: 16, b: 43, roof: 7, dock: 1.2 };
export const receivingIn: Door = door(17, 24.5, 0, GATE_HEIGHT);
/** The end wall between receiving and the lift: two points on bearing 16. */
export const GATE_WALL: [Point, Point] = [P(40.3, 16), P(49.3, 16)];
export const receiving: Outline = [...arc(29, 16, 43), P(38, 43), P(44, 43), ...arc(53, 16, 43).reverse(), GATE_WALL[1], GATE_WALL[0]];
/** The way on to the dining hall, 6 m wide. */
export const TO_DINING: [[Point, Point], [Point, Point]] = [[P(38, 43), P(44, 43)], [P(38, 45), P(44, 45)]];

// ---------------------------------------------------------------- galley and dining hall
export const DINING = { r0: 30, r1: 53.5, a: 45, b: 122, roof: 9.5, split0: 37.8, split1: 38.5, walk: 47.5 };
export const toCommons = door(115.3, 120.7, 4, 4);
export const dining: Outline = [...arc(30, 45, 122, [toCommons.a, toCommons.b]), ...arc(53.5, 45, 122).reverse(), TO_DINING[1][1], TO_DINING[1][0]];
/** The serving hatches between galley and hall, by bearing. Between them are piers. */
export const HATCHES: [number, number][] = [[54, 62], [64, 72], [74, 82], [84, 92]];
/** Pairs of long tables pushed together, with a lane each side and one down the middle. */
export const TABLES = [58, 68, 78, 88];
export const SERVICE_RAIL: V3[] = bearings(51, 111, [], 4).map((a) => at(43, a, 7.9));

// ---------------------------------------------------------------- the commons
export const COMMONS = { r: 28.6, core: 5, sunk: 14.5, pit: 11.5, plaza: 4, low: 2.8, track: 12, upper: 20, roof: 25.6, ramp0: 16.8, ramp1: 21, terrace: 23 };
export const arch = door(241.5, 248, 12, 4.2);
export const serviceDoor = door(46.3, 51, 20, 3.4);
export const commons = circle(COMMONS.r, [toCommons.a, toCommons.b, arch.a, arch.b, serviceDoor.a, serviceDoor.b]);
export const RAMP_A = { a: 150, b: 235, y0: 4, y1: 12 };
export const LANDING = { a: 235, b: 250 };
export const RAMP_B = { a: 250, b: 335, y0: 12, y1: 20 };
export const APRON = { a: 335, b: 351 };
/** The bridge runs out to the core along this bearing. */
export const BRIDGE = { bearing: 30, half: 3, r0: 6.3, r1: 23.4 };
const bridgeAt = (r: number, side: number): Point => { const [x, z] = P(r, BRIDGE.bearing), t = rad(BRIDGE.bearing); return [x + Math.cos(t) * side, z - Math.sin(t) * side]; };
export const bridge: Outline = [bridgeAt(BRIDGE.r0, -BRIDGE.half), bridgeAt(BRIDGE.r1, -BRIDGE.half), bridgeAt(BRIDGE.r1, BRIDGE.half), bridgeAt(BRIDGE.r0, BRIDGE.half)];
/** Where the upper terrace's rail opens for the bridge. */
export const BRIDGE_GAP = { a: 22.4, b: 37.6 };
export const COLUMNS = Array.from({ length: 12 }, (_, i) => 10 + i * 30);
export const PADS: [V3, V3][] = [
  [at(17, 65, 4), at(24.5, 73, 12)], [at(17, 330, 4), at(24.5, 340, 12)], [at(13.5, 45, 28), at(20.7, 42, 33)],
];
/** A rail round the underside of the upper terrace, for the Attendants: it crosses over the running track. */
export const TRACK_RAIL: V3[] = bearings(255, 585, [], 6).map((a) => at(24.8, a, 18.8));

// ---------------------------------------------------------------- your street, and home
export const STREET = { r0: 36.5, r1: 41.5, a: 241, b: 332, y: 12, roof: 17 };
export const homeDoor = door(315, 318.5, 12, 2.9);
/** Open homes and a play corner on the way: dead ends you can look into. */
export const ALCOVES = [{ d: door(262, 267, 12, 3), deep: 4.6, name: 'laundry' }, { d: door(283, 289, 12, 3), deep: 4.2, name: 'play' }];
export const street: Outline = [...arc(36.5, 241, 332, [arch.a, arch.b]), ...arc(41.5, 241, 332, [homeDoor.a, homeDoor.b, ...ALCOVES.flatMap(({ d }) => [d.a, d.b])]).reverse()];
export const HOME = { r0: 42.6, r1: 53.5, a: 313.5, b: 320, y: 12, roof: 15.4 };
export const home = sector(HOME.r0, HOME.r1, HOME.a, HOME.b, [homeDoor.a, homeDoor.b]);

// ---------------------------------------------------------------- behind the walls
/** The fan chamber runs straight across the curve: metres out from the centre line, and along it. */
export const C = (out: number, along: number): Point => { const [x, z] = P(1, 94); return [x * out + z * along, z * out - x * along]; };
export const chamberAt = (out: number, along: number, y: number): V3 => { const [x, z] = C(out, along); return [x, y, z]; };
export const WALLS = { r0: 31, split: 43, r1: 47, a: 46, b: 171, low: 18, walk: 20, top: 28, roof0: 26.5, roof1: 34, climb: [121, 160] as const };
export const toTerminal = door(162, 169, 28, 4);
const [c0, c1] = [bearing(...C(31, -17)), bearing(...C(31, 17))], [o0, o1] = [bearing(...C(43, -17)), bearing(...C(43, 17))];
export const walls: Outline = [...arc(31, 46, c0, [serviceDoor.a, serviceDoor.b]), C(31, -17), C(31, 17), ...arc(31, c1, 171, [toTerminal.a, toTerminal.b]), ...arc(47, o1, 171).reverse(), C(43, 17), C(43, -17), ...arc(47, 46, o0).reverse()];
/** The yellow line: crossing it ends the truce. It lies just inside the service door. */
export const YELLOW_LINE = 32.6;
/** Height of the climb after the chamber. */
export const climb = (a: number) => a <= 121 ? 18 : a >= 160 ? 28 : 18 + 10 * (a - 121) / 39;

// ---------------------------------------------------------------- the terminal and the tram
export const TERMINAL = { r: 24, floor: 28, gallery: 33, board: 37, roof: 42.5, in0: 17.5, in1: 22.2, land0: 13, ring: 11, tube: 5, skylight: 7.4 };
export const terminal = circle(TERMINAL.r, [toTerminal.a, toTerminal.b]);
export const TRAM = { floor: 37, r: 4.6, top: 150, doors: { a: 336, b: 374 }, lights: 12 };
export const GALLERY_RAIL: V3[] = bearings(0, 360, [], 6).map((a) => at(8.6, a, 42.1));

// ---------------------------------------------------------------- routes: feet, for the walks and the robots
const along = (r: number, a: number, b: number, y0: number, y1 = y0, step = 6) => {
  const list = bearings(Math.min(a, b), Math.max(a, b), [], step);
  if (b < a) list.reverse();
  return list.map((t) => at(r, t, y0 + (y1 - y0) * (t - a) / (b - a)));
};
export { along };
