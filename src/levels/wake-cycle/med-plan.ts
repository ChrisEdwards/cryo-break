// Med-Deck's shape: two rooms either side of one thick partition, a barrel roof over the ward and a dome over the table.
import { JUMP_HEADROOM } from '../../game/level';
import type { V2, V3 } from '../kit/shape';
import type { Opening } from '../kit/run';
import type { Outline } from '../shared/blockout';

/** The partition's middle, and its two doorways: patients go through one, staff through the other. */
export const WALL = -33, TRANSFER = -81, SCRUB = -88.2, DOORS = [[TRANSFER, 4.6], [SCRUB, 3.5]] as const, DOOR_H = 3.65;
/** The theatre's back wall. It stands 5.3 m clear of the stair's foot to the partition: room to swing on to it at a run. */
export const BACK = -49;
/** The gallery's deck and the line of its front. */
export const DECK_Y = 2.4, EDGE = BACK + 5.88, FIRST = -86.2, LAST = -76.1;
export const RAMP = { x: BACK + 1.54, width: 2.62, foot: -72.40, head: -87.7 } as const;
/** The lamp over the stair's foot, in the flat roof between two battens. */
export const STAIR_LAMP = [-37.1, -72.05] as const;
/** The middle of the operating table, and of the dome and the light over it. */
export const TABLE = [-39, -81] as const;

export const HULL: Outline = [[BACK, -91.75], [BACK + 1.25, -93], [-22.35, -93], [-21, -91.65], [-21, -70.35], [-22.35, -69], [BACK + 1.25, -69], [BACK, -70.25]];
export const WARD: Outline = [[-32.7, -93], [-22.35, -93], [-21, -91.65], [-21, -70.35], [-22.35, -69], [-32.7, -69]];
export const THEATRE: Outline = [[BACK, -91.75], [BACK + 1.25, -93], [-33.3, -93], [-33.3, -69], [BACK + 1.25, -69], [BACK, -70.25]];
/** The grate to the hidden passage, and the atrium's door. */
export const HATCH = [-27, 2.2, 2.3] as const, WAY_IN = [-81, 3, 3.5] as const;
const through = (edge: number, from: number, s: 1 | -1): Opening[] => DOORS.map(([z, width]) => ({ edge, along: (z - from) * s, width: width + 0.42, bottom: 0, top: DOOR_H + 0.21 }));
export const WARD_DOORS: Opening[] = [{ edge: 0, along: HATCH[0] + 32.7, width: HATCH[1], bottom: 0, top: HATCH[2] }, { edge: 2, along: WAY_IN[0] + 91.65, width: WAY_IN[1], bottom: 0, top: WAY_IN[2] }, ...through(5, -69, -1)];
export const THEATRE_DOORS: Opening[] = through(2, -93, 1);

/** The wards' walls end here, in the cornice that carries its roof. */
export const CORNICE = [3.98, 4.3] as const;
const HALF = 5.85, MID = -26.85, ROUND = 2.5, RISE = 0.82;
/** The ward's roof across the room, t from 0 at the partition to 1 at the atrium's wall: a barrel with full shoulders. */
export function barrel(t: number, off = 0): { p: V2; n: V2 } {
  const a = Math.PI * (1 - t), c = Math.cos(a), s = Math.sin(a), X = Math.sign(c) * Math.abs(c) ** (2 / ROUND), Y = Math.max(0, s) ** (2 / ROUND);
  const nx = -Math.sign(X) * Math.abs(X) ** (ROUND - 1) / HALF, ny = -(Y ** (ROUND - 1)) / RISE, l = Math.hypot(nx, ny), n: V2 = [nx / l, ny / l];
  return { p: [MID + X * HALF + n[0] * off, CORNICE[1] + Y * RISE + n[1] * off], n };
}
export const barrelAt = (x: number) => CORNICE[1] + RISE * Math.max(0, 1 - Math.abs((x - MID) / HALF) ** ROUND) ** (1 / ROUND);

/** The theatre's flat roof, high enough for a running jump over the gallery's guard, and level all round the dome. */
export const FLAT = DECK_Y + JUMP_HEADROOM + 0.25;
/** The dome: an ellipse on plan that coves up to a round window. */
export const WINDOW = 2.5, CROWN = 7.92, REACH = [5.7, 8.4] as const;
const rim = (a: number) => 1 / Math.hypot(Math.cos(a) / REACH[0], Math.sin(a) / REACH[1]);
/** A point on the dome: angle, and s from 0 at the window to 1 at the ellipse. */
export function domeAt(a: number, s: number, off = 0): V3 {
  const at = (q: number): V3 => { const r = WINDOW + (rim(a) - WINDOW) * q; return [TABLE[0] + Math.cos(a) * r, FLAT + (CROWN - FLAT) * Math.sqrt(Math.max(0, 1 - q * q)), TABLE[1] + Math.sin(a) * r]; };
  const p = at(s); if (!off) return p;
  const n = domeNormal(a, s); return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off];
}
export function domeNormal(a: number, s: number): V3 {
  const run = rim(a) - WINDOW, slope = (CROWN - FLAT) * s / Math.sqrt(Math.max(1e-4, 1 - s * s)) / run, l = Math.hypot(1, slope);
  return [-Math.cos(a) * slope / l, -1 / l, -Math.sin(a) * slope / l];
}
const dome = (x: number, z: number) => { const dx = x - TABLE[0], dz = z - TABLE[1], a = Math.atan2(dz, dx), q = (Math.hypot(dx, dz) - WINDOW) / (rim(a) - WINDOW); return q >= 1 ? 0 : FLAT + (CROWN - FLAT) * Math.sqrt(1 - Math.max(0, q) ** 2); };
export const theatreRoof = (x: number, z: number) => Math.max(FLAT, dome(x, z));

/** What stops a wasp or a shot. The roofs drawn lie just under it. */
export function ceiling(x: number, z: number) {
  if (x < WALL) return theatreRoof(x, z) + 0.04;
  return 4.56 + 0.60 * Math.min(1, (x - WALL) * 0.50, (-21 - x) * 0.64);
}
