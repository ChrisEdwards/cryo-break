// Foot routes for the upper deck. Keep the two sides of the cassette separate
// until the bridge is down. The running player can then link the two graphs.
import type { V3 } from '../../game/level';
import type { Ground } from './ground';
import { chamberAt, GALLERY_RAIL, laundryRail } from './high-layout';
import { along, at, bearing, on, ring } from './polar';

const intake: V3[][] = [
  [
    at(25, 48.65, 20),
    at(29, 48.65, 20),
    at(36, 49, 20),
    at(37, 54.9, 20),
    at(37, 62.1, 18),
    at(37, 66.3, 18),
    chamberAt(39, -13, 18),
    chamberAt(39, 13, 18),
    at(41, 121, 18),
  ],
  [at(36, 49, 20), at(40, 47.5, 20), at(48, 47.5, 20), at(48, 54.9, 20), at(48, 62.1, 18), chamberAt(47, -12, 18)],
  [chamberAt(39, -13, 18), chamberAt(47, -12, 18), chamberAt(47, 0, 18), chamberAt(39, 0, 18)],
  [chamberAt(39, 0, 18), chamberAt(34, 0, 18), chamberAt(34, 12, 18), chamberAt(39, 13, 18)],
];
const filters: V3[][] = [
  [at(41, 121, 18), at(41, 128, 18), at(34.5, 128, 18), ...along(34.5, 129.2, 150.8, 18.055, 23.945, 4), at(34.5, 159, 24), at(43, 159, 24)],
  [at(41, 128, 18), ...along(48, 131, 146, 18), at(43, 147, 18)],
  [at(41, 128, 18), ...along(39.7, 132, 146, 18), at(43, 147, 18)],
];
const laundry: V3[][] = [
  [
    at(43, 159, 24),
    at(43, 168, 24),
    at(43, 175, 24),
    at(41, 182, 24),
    at(40, 195, 24),
    ...along(40, 196, 208, 24, 28),
    at(36.5, 213, 28),
    at(36.5, 227, 28),
    at(26, 227, 28),
  ],
  [at(43, 175, 24), at(48.5, 180, 24), at(48.5, 195, 24), at(40, 195, 24)],
  [at(43, 175, 24), at(33, 176, 24), at(33, 193, 24), at(40, 195, 24)],
];

const terminal: V3[][] = [
  ring(12, 28),
  ring(16.3, 28),
  ...[30, 130, 180, 240, 290, 350].map((a): V3[] => [on(12, a, 28), on(16.3, a, 28)]),
  [at(26, 227, 28), at(21, 227, 28), on(16.3, 230, 28)],
  [on(16.3, 240, 28), at(21.45, 244, 28), ...along(21.45, 250.3, 309.7, 28.025, 32.975), ...along(21.45, 315, 370, 33, 33, 5)],
  [at(21.45, 360, 33), at(19.55, 359, 33), at(11.05, 359, 37), on(8.2, 0, 37)],
  ring(8.2, 37),
];
const highSector =
  (a: number, b: number): Ground['holds'] =>
  (p) => {
    const t = bearing(p.x, p.z);
    return p.y > 17 && Math.hypot(p.x, p.z) >= 29.5 && t >= a && t < b;
  };
export const HIGH_GROUNDS: Ground[] = [
  { id: 'terminal', routes: terminal, rails: [GALLERY_RAIL], holds: (p) => p.y > 26.5 && Math.hypot(p.x, p.z) < 26 },
  { id: 'walls', routes: intake, holds: highSector(46, 123) },
  { id: 'filters', routes: filters, holds: highSector(123, 162) },
  { id: 'laundry', routes: laundry, rails: [laundryRail], holds: highSector(162, 237) },
];
