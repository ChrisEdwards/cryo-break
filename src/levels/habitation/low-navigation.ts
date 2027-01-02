// Where robots can walk from the dining hall to the commons. tests/habitation.test.ts drives them along every leg.
import type { V3 } from '../../game/level';
import type { Ground } from './ground';
import { SERVICE_RAIL, TRACK_RAIL } from './low-layout';
import { along, at, on, ring } from './polar';

const entry = at(42.5, 46.6, 0), exit = at(36, 118.3, 4);
const DINING_ROUTES: V3[][] = [
  [entry, at(42.9, 47.6, 0), ...along(42.9, 52.4, 100, 1), ...along(42.9, 100, 115, 1, 4).slice(1), exit],
  [entry, ...along(36.3, 48, 96, 0), ...along(36.3, 96, 115, 0, 4).slice(1), exit],
  [entry, ...along(50.3, 48, 62, 0, 4.5), ...along(50.3, 62, 112, 4.5).slice(1), at(50.3, 115, 4), exit],
];

const COMMONS_ROUTES: V3[][] = [
  ring(23.5, 4), ring(15.6, 4), ring(8.5, 2.8),
  ...[0, 60, 120, 140, 300].map((a): V3[] => [on(23.5, a, 4), on(15.6, a, 4)]),
  ...[10, 60, 120, 200, 260, 310].map((a): V3[] => [on(15.6, a, 4), on(14.6, a, 4), on(11.4, a, 2.8), on(8.5, a, 2.8)]),
  [on(23.5, 140, 4), at(18.9, 147, 4), ...along(18.9, 150, 235, 4, 12), at(18.9, 242, 12), on(23, 240, 12)],
  [on(15.6, 140, 4), at(18.9, 147, 4)],
  ring(23, 12),
  [at(18.9, 242, 12), ...along(18.9, 250, 335, 12, 20), at(19.4, 342, 20), on(24.6, 340, 20)],
  ring(24.6, 20),
  [on(24.6, 30, 20), at(9, 31.3, 20)],
  [on(24.6, 50, 20), at(28.6, 48.65, 20), at(33, 48.65, 20)],
];

export const LOW_GROUNDS: Ground[] = [
  { id: 'commons', routes: COMMONS_ROUTES, rails: [TRACK_RAIL], holds: (p) => Math.hypot(p.x, p.z) < 29.5 },
  { id: 'dining', routes: DINING_ROUTES, rails: [SERVICE_RAIL], holds: (p) => p.y < 16 },
];
