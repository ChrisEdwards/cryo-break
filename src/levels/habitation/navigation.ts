// Where Habitation's robots can walk. tests/habitation.test.ts checks every leg and drives a crawler along them.
import type { V3 } from '../../game/level';
import { along, at, chamberAt } from './layout';

/** Floors are laid in 5° pieces. A node on a seam, or half-way between two, makes the ray under it miss: stand just off. */
const on = (r: number, a: number, y: number): V3 => at(r, a + 1.3, y);
const ring = (r: number, y: number): V3[] => Array.from({ length: 37 }, (_, i) => on(r, i * 10 % 360, y));

const entry = at(42.5, 46.6, 0), exit = at(36, 118.3, 4);
export const DINING_ROUTES: V3[][] = [
  [entry, at(42.9, 47.6, 0), ...along(42.9, 52.4, 100, 1), ...along(42.9, 100, 115, 1, 4).slice(1), exit],
  [entry, ...along(36.3, 48, 96, 0), ...along(36.3, 96, 115, 0, 4).slice(1), exit],
  [entry, ...along(50.3, 48, 62, 0, 4.5), ...along(50.3, 62, 112, 4.5).slice(1), at(50.3, 115, 4), exit],
];

export const COMMONS_ROUTES: V3[][] = [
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

export const WALLS_ROUTES: V3[][] = [
  [on(24.6, 50, 20), at(28.6, 48.65, 20), at(33, 48.65, 20), at(37, 58, 20), at(37, 65, 18), chamberAt(35.2, -14, 18), chamberAt(35.2, 14, 18), at(37, 121, 18), ...along(37, 121, 160, 18, 28).slice(1), at(35, 165.5, 28), at(27, 165.5, 28), at(22.5, 165.5, 28)],
  [at(33, 48.65, 20), at(45, 57, 20), at(45, 66, 20), chamberAt(41.3, -14, 20), chamberAt(41.3, 14, 20), at(45, 121, 20), at(45, 128.8, 20), ...along(45, 128.8, 160, 20, 28).slice(1), at(35, 165.5, 28)],
];

export const TERMINAL_ROUTES: V3[][] = [
  ring(12, 28), ring(16.3, 28),
  ...[30, 130, 180, 240, 290, 350].map((a): V3[] => [on(12, a, 28), on(16.3, a, 28)]),
  [at(27, 165.5, 28), at(22.5, 165.5, 28), on(16.3, 170, 28), at(19.8, 172, 28), ...along(19.8, 175, 232, 28, 33), at(20.6, 240, 33), at(20.6, 246, 33), ...along(20.6, 254, 416, 33)],
  [at(20.6, 254, 33), at(15.3, 255, 33), at(15.3, 262, 33), ...along(15.3, 262, 345, 33, 37).slice(1), at(14, 354, 37), on(8.2, 350, 37)],
  ring(8.2, 37),
];
