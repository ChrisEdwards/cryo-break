// Where robots can walk from the cold store to the commons. tests/habitation.test.ts drives them along every leg.
import type { V3 } from '../../game/level';
import type { Ground } from './ground';
import { BOWL_RAIL, COLD, COLD_RAIL, coldFloor, coldHull, DAIS, FAR_RAIL, GALLEY, HALL, HALL_RAIL, MESS, PILLARS, SPORTS, SPORTS_RAIL, standFloor, type Solid } from './low-layout';
import { along, at, bearing, on, P, ring } from './polar';

const SOLIDS = [...COLD, ...GALLEY, ...HALL, ...SPORTS], ROOM = 0.95;
/** Is this spot clear of everything that stands on the mess deck, with room for a Porter? */
function free(x: number, z: number) {
  const r = Math.hypot(x, z), a = bearing(x, z);
  for (const s of SOLIDS) {
    const [u, w] = P(s.r, s.a), [ox, oz] = P(1, s.a), dx = x - u, dz = z - w;
    if (Math.abs(dx * ox + dz * oz) < s.d / 2 + ROOM && Math.abs(dx * oz - dz * ox) < s.w / 2 + ROOM) return false;
  }
  for (const p of PILLARS) { const [u, w] = P(28.9, p); if (Math.hypot(x - u, z - w) < 0.55 + ROOM) return false; }
  // The dais' two sheer sides, and its corners.
  const D = DAIS, edge = (v: number, k: number) => Math.abs(v - k), deg = 60 / r;
  if (a > D.up - deg && a < D.b + deg && r > D.in - 0.6 && r < D.r1 + ROOM) {
    const top = a > D.a && a < D.b && r > D.r0 && r < D.r1, ramp = a <= D.a && r > D.r0 + ROOM && r < D.r1 - ROOM, inner = r <= D.r0 && a > D.in0 + deg && a < D.in1 - deg;
    if (!top && !ramp && !inner) return r < D.r0 - ROOM && (a < D.in0 - deg || a > D.in1 + deg);
    if (top && (edge(a, D.b) < deg || edge(r, D.r1) < ROOM || (edge(r, D.r0) < ROOM && !(a > D.in0 + deg && a < D.in1 - deg)))) return false;
  }
  return true;
}
const hallFloor = (r: number, a: number) => {
  const D = DAIS;
  if (a < D.up || a > D.b || r > D.r1 || r < D.in) return MESS.y;
  if (r < D.r0) return a > D.in0 && a < D.in1 ? MESS.y + D.h * (r - D.in) / (D.r0 - D.in) : MESS.y;
  return a < D.a ? MESS.y + D.h * (a - D.up) / (D.a - D.up) : MESS.y + D.h;
};
/** A net of short legs over a floor, leaving out what something solid stands on. `floor` is the height at a place, or null for none. */
function net(radii: number[], stops: number[], floor: (r: number, a: number) => number | null): V3[][] {
  const legs: V3[][] = [];
  const leg = (r: number, a: number, s: number, b: number) => {
    const y = floor(r, a), z = floor(s, b);
    if (y === null || z === null) return;
    const [x0, z0] = P(r, a), [x1, z1] = P(s, b), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, w = z0 + (z1 - z0) * i / n, h = floor(Math.hypot(x, w), bearing(x, w));
      if (!free(x, w) || h === null || Math.abs(h - (y + (z - y) * i / n)) > 0.12) return;
    }
    legs.push([at(r, a, y), at(s, b, z)]);
  };
  radii.forEach((r, i) => stops.forEach((a, j) => {
    // Near the middle the bearings crowd together: every other one will do.
    const wide = r < 20 ? 2 : 1;
    if (j % wide) return;
    if (j + wide < stops.length) leg(r, a, r, stops[j + wide]);
    if (i + 1 < radii.length) { leg(r, a, radii[i + 1], a); if (j + 1 < stops.length) leg(r, a, radii[i + 1], stops[j + 1]); if (j) leg(r, a, radii[i + 1], stops[j - 1]); }
  }));
  return legs;
}
const between = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => +(a + i * step).toFixed(1));
const M = MESS, wall = (r: number, a: number, w: number) => Math.abs(a - w) * r * Math.PI / 180 > ROOM;
export const MESS_ROUTES: V3[][] = [
  [at(40, 41, 0), at(41, 44, 0), at(41, 46.6, 0)],
  ...net([31.6, 34.5, 37.5, 41, 44.5], [46.6, 50, 51.7, 54.7, 57.7, 60.7, 63.7, 66.7, 68, 71.3, 74.3], (r, a) => r < coldHull(a) - 1.2 ? coldFloor(a) : null),
  [at(34.5, 74.3, -4), at(34.5, 77, -4), at(34.5, 79.3, -4)],
  ...net([12, 15.5, 18.5, 21.5, 25, 28, 31, 34.5, 37.5, 41, 44, 46.6], between(79.3, 111, 3.3), (r, a) => wall(r, a, M.galley) && wall(r, a, M.hall) ? M.y : null),
  [at(21.5, 109, -4), at(21.5, 112, -4), at(21.5, 115.3, -4)],
  ...net([12, 19.7, 21.5, 27.3, 30.9, 34.6, 38.1, 41.6, 45.9], [...between(115.3, 235, 2.6), DAIS.up, DAIS.a].sort((a, b) => a - b), (r, a) => wall(r, a, M.hall) && wall(r, a, M.sports) && wall(r, a, M.divider) ? hallFloor(r, a) : null),
  [at(27.3, 201.1, -4), at(DAIS.in, 201.1, -4), at(DAIS.r0, 201.1, -2.5), at(34.6, 201.1, -2.5)],
  ...[34.6, 38.1, 41.6].map((r): V3[] => [at(r, 167.3, -4), at(r, 172, -4), at(r, 177.7, -4)]),
  [at(41.6, 232.3, -4), at(41.6, 237, -4), at(41.6, 240.3, -4)],
  ...net([31.6, 35.5, 38.8, 41.6, 45.5], [...between(240.3, 285, 3.7), 288, 291, 295, 299, 303, 307, 311, 316, 320.3, 323, 327.6], (_r, a) => standFloor(a)),
  [at(31.6, 323, 4), at(29.3, 323, 4), at(25.5, 323, 4)],
];

const COMMONS_ROUTES: V3[][] = [
  [at(31.6, 323, 4), at(29.3, 323, 4), at(25.5, 323, 4), on(23.9, 320, 4)],
  ring(23.9, 4), ring(15.6, 4), ring(8.5, 2.8),
  ...[0, 60, 120, 140, 340].map((a): V3[] => [on(23.9, a, 4), on(15.6, a, 4)]),
  ...[10, 60, 120, 200, 260, 310].map((a): V3[] => [on(15.6, a, 4), on(14.6, a, 4), on(11.4, a, 2.8), on(8.5, a, 2.8)]),
  [on(23.9, 140, 4), at(18.9, 147, 4), ...along(18.9, 150, 235, 4, 12), at(18.9, 242, 12), at(24.5, 242, 12)],
  [on(15.6, 140, 4), at(18.9, 147, 4)],
  [at(24.5, 226, 12), at(24.5, 234, 12), at(24.5, 242, 12), at(24.5, 251, 12), at(24.5, 261, 12)],
  [at(18.9, 242, 12), ...along(18.9, 250, 335, 12, 20), at(19.4, 342, 20), on(25.3, 345, 20), ...[355, 365, 375, 385, 395, 405].map((a) => on(25.3, a, 20)), at(25.5, 417, 20)],
  [on(25.3, 390, 20), at(9, 31.3, 20)],
  [on(25.3, 405, 20), at(28.6, 48.65, 20), at(33, 48.65, 20)],
];

export const LOW_GROUNDS: Ground[] = [
  { id: 'commons', routes: COMMONS_ROUTES, rails: [BOWL_RAIL], holds: (p) => p.y > 2.3 && Math.hypot(p.x, p.z) < 29.4 },
  { id: 'mess', routes: MESS_ROUTES, rails: [COLD_RAIL, HALL_RAIL, FAR_RAIL, SPORTS_RAIL], holds: (p) => p.y < 11 },
];
