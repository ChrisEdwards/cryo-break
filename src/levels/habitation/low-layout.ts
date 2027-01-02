// From the lift to the commons. Claude's half: docs/level-4/blockout.md.
import type { V3 } from '../../game/level';
import { P, arc, at, bearings, circle, door, rad, sector, type Door, type Outline, type Point } from './polar';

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
/** The freight way on into the cold store, 6 m wide. */
export const TO_COLD: [[Point, Point], [Point, Point]] = [[P(38, 43), P(44, 43)], [P(38, 45), P(44, 45)]];

// ---------------------------------------------------------------- the mess deck: cold store, galley, dining hall, sports hall
// One floor at -4, so that the kitchen and the hall can run in under the commons, whose underside is at +2.4. Between rooms
// stands one wall on a bearing. `drum`: the commons' own wall, which stands in the hall like a tower; inside it the roof is low.
export const MESS = { y: -4, r0: 10, drum: 29.5, r1: 48, under: 2, cold: 45, galley: 77, hall: 112, divider: 172, sports: 237, end: 330 };
export const ROOF = { cold: 7, galley: 5, hall: 15, sports: 10.5 };
/** Something solid on the mess deck. `w` along the ring, `d` outward, `h` high. A table can be run over: robots go round it. */
export interface Solid { r: number; a: number; w: number; d: number; h: number; role: 'cover' | 'drum' | 'main' | 'ice' | 'soil'; y?: number; table?: true }

/** The cold store's floor falls 4 m across its whole width, and the hull draws in with it. */
export const coldFloor = (a: number) => a <= 50 ? 0 : a >= 68 ? MESS.y : MESS.y * (a - 50) / 18;
export const coldHull = (a: number) => a <= 50 ? 53 : a >= 68 ? MESS.r1 : 53 - 5 * (a - 50) / 18;
/** Doors in the walls that stand on a bearing: from r0 to r1. */
export interface Way { a: number; r0: number; r1: number; y: number; h: number }
export const toGalley: Way = { a: MESS.galley, r0: 31, r1: 37, y: -4, h: 4 };
/** The way in to the hall, under the drum, and the long hatch the food went through. */
export const pass: Way = { a: MESS.hall, r0: 17.5, r1: 24.5, y: -4, h: 4.3 };
export const hatch: Way = { a: MESS.hall, r0: 30.2, r1: 46, y: -2.9, h: 2.6 };
/** Where the hall was halved between sittings. It rolls up into a beam. */
export const divider: Way = { a: MESS.divider, r0: 29.9, r1: 46, y: -4, h: 6.6 };
export const toSports: Way = { a: MESS.sports, r0: 38, r1: 45, y: -4, h: 5 };
export const wayEnds = (w: Way): [Point, Point] => [P(w.r0, w.a), P(w.r1, w.a)];

export const COLD: Solid[] = [
  // The freezer: a box within the room, its lit door facing the floor you cross.
  { r: 46, a: 61, w: 8, d: 5, h: 7.4, y: -3.4, role: 'ice' },
  { r: 33, a: 54, w: 2.4, d: 3, h: 2.6, y: -1.2, role: 'drum' }, { r: 42.5, a: 71.5, w: 2.4, d: 2.4, h: 1.1, role: 'cover' }, { r: 32, a: 66.5, w: 2.2, d: 2.2, h: 1.9, y: -4, role: 'drum' },
];
export const GALLEY: Solid[] = [
  // Kettle islands stand across the way, staggered: there is no aisle from end to end.
  { r: 34, a: 86, w: 2.2, d: 9, h: 1.05, role: 'main' }, { r: 41, a: 97, w: 2.2, d: 8, h: 1.05, role: 'main' }, { r: 27, a: 98, w: 2.2, d: 8, h: 1.05, role: 'main' },
  // Ovens and the dish lift go from floor to eye height and more: you can't see past them.
  { r: 44.6, a: 84, w: 5, d: 2.4, h: 2.6, role: 'drum' }, { r: 23, a: 84.5, w: 3, d: 4.4, h: 2.6, role: 'drum' }, { r: 33.5, a: 105.5, w: 2.4, d: 3.4, h: 2.6, role: 'drum' }, { r: 15, a: 97, w: 2.6, d: 3, h: 2.6, role: 'drum' },
];
/** 39 tables of 14, four sittings: 2,184 dinners. Long side outwards, in banks with lanes across. */
const bank = (r: number, ...list: number[]): Solid[] => list.map((a) => ({ r, a, w: 2, d: 4.4, h: 0.84, role: 'cover', table: true }));
export const TABLES: Solid[] = [
  ...bank(34.6, 121, 126.2, 131.4, 145, 150.2, 155.4), ...bank(41.6, 124, 129.2, 134.4, 148, 153.2, 158.4),
  ...bank(24, 138, 146, 154, 162), ...bank(15.5, 142, 156, 166),
  ...bank(34.6, 180, 185.2, 216, 221.2, 226.4), ...bank(41.6, 180, 185.2, 213, 218.2, 223.4), ...bank(40.6, 199.5, 204.5),
  ...bank(24, 180, 188, 210, 218, 226), ...bank(15.5, 186, 216), ...bank(34.6, 230.7),
];
export const SEATS = 14, SITTINGS = 4;
/** The top table: a dais across the far half, a ramp up each of two sides and a drop on the others. */
export const DAIS = { r0: 32, r1: 43, a: 195, b: 207.5, up: 189.5, in: 28.6, in0: 198, in1: 204.5, h: 1.5 };
export const HALL: Solid[] = [
  ...TABLES.map((t) => t.a > DAIS.a && t.a < DAIS.b && t.r > DAIS.r0 && t.r < DAIS.r1 ? { ...t, y: MESS.y + DAIS.h } : t),
  // The window-side return in each sitting cuts off the straight run from the hatch to sports.
  { r: 45.15, a: 143, w: 3, d: 5.4, h: 3.4, role: 'main' },
  { r: 45.15, a: 228, w: 3, d: 5.4, h: 3.4, role: 'main' },
  // Tray returns, taller than you: no shot goes from one end of a half to the other.
  { r: 28.2, a: 120, w: 3, d: 3, h: 2.8, role: 'drum' }, { r: 38.2, a: 139.5, w: 2.4, d: 6, h: 2.8, role: 'drum' }, { r: 19.5, a: 133, w: 2.4, d: 4, h: 2.8, role: 'drum' },
  { r: 30.5, a: 211.5, w: 2.4, d: 4.4, h: 2.8, role: 'drum' }, { r: 19.5, a: 204, w: 3.4, d: 3.4, h: 2.8, role: 'main' },
];
/** What holds the commons up. */
export const PILLARS = [86, 98, 116, 128, 140, 152, 164, 176, 188, 194.6, 210, 220, 231];
/** The sports hall: a court, then a raked stand the full width of the room with the way out at its top. */
export const STAND = { a: 288, b: 316, top: 4 };
export const standFloor = (a: number) => a <= STAND.a ? MESS.y : a >= STAND.b ? STAND.top : MESS.y + (STAND.top - MESS.y) * (a - STAND.a) / (STAND.b - STAND.a);
const seat = (r: number, a: number, d: number): Solid => ({ r, a, w: 0.9, d, h: 1, y: standFloor(a) - 0.3, role: 'soil' });
export const SPORTS: Solid[] = [
  // The climbing wall hides the stand from the door: you have to come round it. Folded seating down one side, boxes and a scorer's table left where they were put away.
  { r: 46, a: 256, w: 11, d: 2.6, h: 2.6, role: 'drum' }, { r: 33.5, a: 249, w: 3.4, d: 1.6, h: 1.2, role: 'cover' }, { r: 36.6, a: 258.5, w: 2, d: 3, h: 1.2, role: 'cover' }, { r: 34, a: 268, w: 4, d: 7, h: 3.4, role: 'drum' }, { r: 43, a: 279, w: 2.6, d: 1.6, h: 1.2, role: 'cover' },
  seat(34, 295, 4), seat(43.5, 297, 5), seat(38, 303, 5), seat(33, 309, 3.4), seat(44.5, 309, 4),
];
/** Service rails: each crosses its room over the tables, well clear of the walls. */
const line = (y: number, ...list: [number, number][]): V3[] => list.map(([r, a]) => at(r, a, y));
export const COLD_RAIL = line(4.6, [36, 49], [36, 54], [36, 59], [37, 64], [38, 69], [39, 73]);
export const HALL_RAIL = line(3.2, [32, 117], [35, 122], [39, 127], [43, 132], [44, 138], [42, 144], [38, 150], [34, 156], [33, 162], [36, 167]);
export const FAR_RAIL = line(3.2, [33, 177], [37, 182], [42, 187], [44, 193], [42, 200], [38, 207], [34, 213], [33, 219], [37, 225], [42, 231]);
export const SPORTS_RAIL = line(8.6, [34, 244], [38, 251], [42, 259], [42, 267], [38, 275], [35, 283], [37, 291]);

export const toCommons = door(318, 328, 4, 4);
export const cold: Outline = [...arc(30, MESS.cold, MESS.galley), ...bearings(MESS.cold, MESS.galley, [50, 68]).map((a) => P(coldHull(a), a)).reverse(), TO_COLD[1][1], TO_COLD[1][0]];
export const galley = sector(MESS.r0, MESS.r1, MESS.galley, MESS.hall);
export const hall = sector(MESS.r0, MESS.r1, MESS.hall, MESS.sports);
export const sports = sector(30, MESS.r1, MESS.sports, MESS.end, [toCommons.a, toCommons.b]);

// ---------------------------------------------------------------- the commons
export const COMMONS = { r: 28.6, core: 5, sunk: 14.5, pit: 11.5, plaza: 4, low: 2.8, landing: 12, upper: 20, roof: 25.6, ramp0: 16.8, ramp1: 21, terrace: 23 };
export const arch = door(241.5, 248, 12, 4.2);
export const serviceDoor = door(46.3, 51, 20, 3.4);
export const commons = circle(COMMONS.r, [toCommons.a, toCommons.b, arch.a, arch.b, serviceDoor.a, serviceDoor.b]);
export const RAMP_A = { a: 150, b: 235, y0: 4, y1: 12 };
/** Between the ramps, in front of your street's shutter. Against the wall it runs on past both of them. */
export const LANDING = { a: 235, b: 250, wide0: 224, wide1: 263 };
export const RAMP_B = { a: 250, b: 335, y0: 12, y1: 20 };
export const APRON = { a: 335, b: 351, end: 421 };
/** The bridge runs out to the core along this bearing. */
export const BRIDGE = { bearing: 30, half: 3, r0: 6.3, r1: 23.4 };
const bridgeAt = (r: number, side: number): Point => { const [x, z] = P(r, BRIDGE.bearing), t = rad(BRIDGE.bearing); return [x + Math.cos(t) * side, z - Math.sin(t) * side]; };
export const bridge: Outline = [bridgeAt(BRIDGE.r0, -BRIDGE.half), bridgeAt(BRIDGE.r1, -BRIDGE.half), bridgeAt(BRIDGE.r1, BRIDGE.half), bridgeAt(BRIDGE.r0, BRIDGE.half)];
/** Where the upper terrace's rail opens for the bridge. */
export const BRIDGE_GAP = { a: 22.4, b: 37.6 };
/** From the plaza to the roof, clear of the ramps: something for a Porter to run into. */
export const COLUMNS = [14, 50, 80, 110, 132, 170, 200, 275, 300];
export const PADS: [V3, V3][] = [[at(26.9, 197, 4), at(25, 229, 12)]];
/** A rail all the way round over the bowl, hung from the roof inside the ramps. */
export const BOWL_RAIL: V3[] = bearings(0, 360, [], 8).map((a) => at(14, a, 10.8));
