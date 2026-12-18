import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { COIL_ENTRY, GALLERY_FLOOR } from './gallery-layout';
import { HALL_FLOOR, TENDING_DECK } from './tower-layout';

export const COIL_VAULT = 'coil-vault';
export const COIL_FIGHT_CLEAR = 'hydroponics:coil-fight-clear';
export const JACKET_SILL = 'coil-jacket-sill';
export const JACKET_OPEN = 'hydroponics:jacket-open';

export const COIL_PIT = GALLERY_FLOOR - 4;
export const COIL_TOP = TENDING_DECK;
export const COIL_ROOF = COIL_PIT + 24;
export const VALVE_LANDING = HALL_FLOOR + 2;
export const COIL_LOW_CHECKPOINT: V3 = [78.5, GALLERY_FLOOR, -17];
export const COIL_HIGH_CHECKPOINT: V3 = [67.5, COIL_TOP, -33.45];
export const JACKET_ENTRY: V3 = [67.5, COIL_TOP, -35];
export const DRAIN_WHEEL: V3 = [70.55, VALVE_LANDING + 1.35, -19.93];
export const DRAIN_APPROACH: V3 = [70.25, VALVE_LANDING, -21.7];
export const DROP_COOLANT: V3 = [66.6, VALVE_LANDING, -18.9];

export const COIL_PLAN: Outline = [
  [74, -35], [82, -24], [82, -20], [82, -14], [82, -6], [78.8, 4], [65, 8],
  [51, 6], [44, -4], [42, -17], [47, -29], [53, -35],
];

export const LOW_WALK: Outline = [[73.5, -20], [82, -20], [82, -6], [79.28, 2.5], [73.5, 2.5]];
export const WEST_TURN: Outline = [[44.7, -3], [55.5, -3], [55.5, 5.2], [51, 5.2], [48.55, 2.5]];
export const MIDDLE_WALK: Outline = [[43.25, -20], [45.0, -24.2], [72.7, -24.2], [72.7, -20]];
export const HIGH_WALK: Outline = [[63.8, -35], [72.5, -35], [72.5, -32.2], [63.8, -32.2]];

type Flight = { low: V3; high: V3; width: number };
export const SOUTH_FLIGHT: Flight = { low: [73.5, GALLERY_FLOOR, 0], high: [55.5, HALL_FLOOR, 0], width: 5 };
export const WEST_FLIGHT: Flight = { low: [51, HALL_FLOOR, -3], high: [51, VALVE_LANDING, -20], width: 6 };
export const HIGH_FLIGHT: Flight = { low: [67.5, VALVE_LANDING, -24.2], high: [67.5, COIL_TOP, -32.2], width: 5.2 };
export const EAST_RECOVERY: Flight = { low: [61.5, COIL_PIT, -16.3], high: [73.5, GALLERY_FLOOR, -16.3], width: 4.5 };
export const SOUTH_RECOVERY: Flight = { low: [70.5, COIL_PIT, 3.85], high: [55.5, HALL_FLOOR, 3.85], width: 2.7 };

const upperTurn: V3 = [66.7, VALVE_LANDING, -21.65];
export const COIL_CLIMB: V3[] = [
  COIL_LOW_CHECKPOINT, [76.75, GALLERY_FLOOR, -11.8], [76.5, GALLERY_FLOOR, -1.0],
  SOUTH_FLIGHT.low, SOUTH_FLIGHT.high, [51, HALL_FLOOR, -0.3],
  WEST_FLIGHT.low, WEST_FLIGHT.high, [51.6, VALVE_LANDING, -21.85],
  [57.7, VALVE_LANDING, -21.6], [64, VALVE_LANDING, -21.2],
  upperTurn, HIGH_FLIGHT.low, HIGH_FLIGHT.high, COIL_HIGH_CHECKPOINT,
];

const eastToe: V3 = [59, COIL_PIT, -16.3], southToe: V3 = [72, COIL_PIT, 3.85];
const pitTurn: V3 = [59, COIL_PIT, -6.5], southFork: V3 = [71.8, COIL_PIT, -0.9];
export const PIT_EXITS = [
  { approach: eastToe, ramp: EAST_RECOVERY },
  { approach: southToe, ramp: SOUTH_RECOVERY },
];
export const PIT_ROUTES: V3[][] = [
  [eastToe, pitTurn, [67.9, COIL_PIT, -3.4], southFork, southToe],
  [eastToe, [59, COIL_PIT, -20.75], [64.5, COIL_PIT, -21.8], [74, COIL_PIT, -22],
    [78, COIL_PIT, -11], [77, COIL_PIT, -3.25], southFork],
  // The narrow strip under the outer wall also leads around the solid foot of the south ramp.
  [[55.4, COIL_PIT, 5.76], [62, COIL_PIT, 6.15], [68.7, COIL_PIT, 5.95], [71.2, COIL_PIT, 5.45], southToe],
  [[46.2, COIL_PIT, -17.8], [49.5, COIL_PIT, -8], pitTurn],
];

function flightNodes({ low, high }: Flight): V3[] {
  const [x, y, z] = low;
  return [low, ...[0.16, 0.5, 0.84].map((t): V3 => [
    x + (high[0] - x) * t, y + (high[1] - y) * t, z + (high[2] - z) * t,
  ]), high];
}

export const COIL_ROUTES: V3[][] = [
  COIL_CLIMB,
  // Give the crawlers supported targets just beyond each seam as they change ramps.
  ...[SOUTH_FLIGHT, WEST_FLIGHT, HIGH_FLIGHT].map(flightNodes),
  [upperTurn, DRAIN_APPROACH],
  [COIL_ENTRY, COIL_LOW_CHECKPOINT, [76.75, GALLERY_FLOOR, -11.8]],
  [COIL_LOW_CHECKPOINT, [75.4, GALLERY_FLOOR, -16.3], EAST_RECOVERY.high, EAST_RECOVERY.low, eastToe],
  [southToe, SOUTH_RECOVERY.low, SOUTH_RECOVERY.high, [53, HALL_FLOOR, 3.85], [53, HALL_FLOOR, 0], SOUTH_FLIGHT.high],
  ...PIT_ROUTES,
];

// Each crawler hangs underneath a rack. Coolant from the landing reaches the one over the open sump.
export const RACKS: { plan: Outline; bottom: number; hanger: [number, number] }[] = [
  { plan: [[73, -8], [77.7, -8], [77.7, -3.2], [75.8, -2.2], [73, -3.9]], bottom: GALLERY_FLOOR + 6.2, hanger: [75.6, -6.5] },
  { plan: [[62.6, -19.55], [66.3, -19.55], [68.5, -16.2], [66.2, -13.7], [62.6, -15.7]],
    bottom: VALVE_LANDING + 2.7, hanger: [64, -19.25] },
  { plan: [[47.8, -16], [53.8, -16], [55.3, -12.2], [51.7, -10.6], [47.8, -12.8]],
    bottom: VALVE_LANDING + 6.0, hanger: [51.5, -13.3] },
];
export const PIT_HANGER = 1;
