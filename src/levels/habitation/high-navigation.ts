// Where robots can walk past the yellow line.
import type { V3 } from '../../game/level';
import type { Ground } from './ground';
import { chamberAt, GALLERY_RAIL } from './high-layout';
import { along, at, on, ring } from './polar';

const WALLS_ROUTES: V3[][] = [
  [on(24.6, 50, 20), at(28.6, 48.65, 20), at(33, 48.65, 20), at(37, 58, 20), at(37, 65, 18), chamberAt(35.2, -14, 18), chamberAt(35.2, 14, 18), at(37, 121, 18), ...along(37, 121, 160, 18, 28).slice(1), at(35, 165.5, 28), at(27, 165.5, 28), at(22.5, 165.5, 28)],
  [at(33, 48.65, 20), at(45, 57, 20), at(45, 66, 20), chamberAt(41.3, -14, 20), chamberAt(41.3, 14, 20), at(45, 121, 20), at(45, 128.8, 20), ...along(45, 128.8, 160, 20, 28).slice(1), at(35, 165.5, 28)],
];

const TERMINAL_ROUTES: V3[][] = [
  ring(12, 28), ring(16.3, 28),
  ...[30, 130, 180, 240, 290, 350].map((a): V3[] => [on(12, a, 28), on(16.3, a, 28)]),
  [at(27, 165.5, 28), at(22.5, 165.5, 28), on(16.3, 170, 28), at(19.8, 172, 28), ...along(19.8, 175, 232, 28, 33), at(20.6, 240, 33), at(20.6, 246, 33), ...along(20.6, 254, 416, 33)],
  [at(20.6, 254, 33), at(15.3, 255, 33), at(15.3, 262, 33), ...along(15.3, 262, 345, 33, 37).slice(1), at(14, 354, 37), on(8.2, 350, 37)],
  ring(8.2, 37),
];

export const HIGH_GROUNDS: Ground[] = [
  { id: 'terminal', routes: TERMINAL_ROUTES, rails: [GALLERY_RAIL], holds: (p) => p.y > 26.5 && Math.hypot(p.x, p.z) < 26 },
  { id: 'walls', routes: WALLS_ROUTES, holds: (p) => p.y > 16 && Math.hypot(p.x, p.z) >= 29.5 },
];
