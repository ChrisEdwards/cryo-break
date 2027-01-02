// From the lift to the commons. Claude's half: docs/level-4/blockout.md.
import type { V3 } from '../../game/level';
import { P, arc, at, bearings, circle, door, rad, type Door, type Outline, type Point } from './polar';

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
  [at(17, 65, 4), at(24.5, 73, 12)], [at(17, 330, 4), at(24.5, 340, 12)],
];
/** A rail round the underside of the upper terrace, for the Attendants: it crosses over the running track. */
export const TRACK_RAIL: V3[] = bearings(255, 585, [], 6).map((a) => at(24.8, a, 18.8));
