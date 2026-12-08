// Where everything in the Foundry is. Shared by the geometry (build), the set pieces (script) and the tests, so the
// furnace, the breakers and the breach can never drift apart. x east, z south (north = -z), main floor y = 0.
import type { V3 } from '../../game/level';

/** the Spire Lift car, parked at the hoist house landing (gate faces west) */
export const CAR = { x: 0, y: 8, z: 0, yaw: -Math.PI / 2 };
/** A. the hoist house: a mezzanine at +8 over the casting floor */
export const HOIST = { y: 8, poly: [[-16, -5], [-13, -8], [3, -8], [6, -5], [6, 5], [3, 8], [-13, 8], [-16, 5]] as [number, number][] };
/** B. the ingot gallery: an arc of radius R about C, from angle A0 (west end) to A1 (east end), floor 1.5 east of x = STEP */
export const GALLERY = { cx: -43, cz: -50.6, R: 72.6, W: 12, A0: -30, A1: 26, STEP: -41 };
export const arcPt = (r: number, deg: number): [number, number] => { const a = (deg * Math.PI) / 180; return [GALLERY.cx + r * Math.sin(a), GALLERY.cz + r * Math.cos(a)]; };
/** C. the casting floor */
export const CAST = { x0: -83, x1: -17, z0: -56, z1: 4, roof: 22 };
/** D. the repair line nave and E. the tool crib */
export const REPAIR = { x0: -100, x1: -86, z0: -104, z1: -14, crown: 26 };
export const CRIB = { x0: -100, x1: -84, z0: -10, z1: 4 };
/** G. the arc furnace hall: an ellipse, dome crown 34 m, ring catwalks at +7 and +14 */
export const HALL = { cx: -64, cz: -132, a: 32, b: 28, crown: 34, ring1: 7, ring2: 14 };
export const inHall = (x: number, z: number, pad = 0) => ((x - HALL.cx) / (HALL.a - pad)) ** 2 + ((z - HALL.cz) / (HALL.b - pad)) ** 2 <= 1;
/** the electric arc furnace at the hall's centre */
export const FURNACE = { x: -64, z: -132, r: 6, top: 7.5 };
/** the three electrode clamp breakers you release to light the furnace: floor, +7 ring, +14 ring */
export const BREAKERS: { id: string; pos: V3; yaw: number }[] = [
  { id: 'breaker1', pos: [-78.5, 0, -119.6], yaw: 0.85 },
  { id: 'breaker2', pos: [-91.2, 7, -137.5], yaw: Math.PI / 2 - 0.1 },
  { id: 'breaker3', pos: [-52.0, 14, -158.5], yaw: Math.PI - 0.35 },
];
/** F. furnace control: a wedge high on the hall's north-east wall */
export const CONTROL = { y: 14, console: [-43.5, 14, -156.5] as V3 };
/** where the Titan breaks in: the charging bay doors on the hall's south-east wall */
export const CHARGING = { x: -44, z: -110.2, yaw: -0.89, w: 9, h: 9 };
/** the strike: the section of the dome over the hall's east side that tears away */
export const BREACH = { origin: [-44, 30, -130] as V3, poly: [[-52, -146], [-38, -146], [-34, -132], [-38, -118], [-52, -118], [-56, -132]] as [number, number][] };
/** H. the quench channel and I. the heavy freight lift */
export const QUENCH = { z0: -166, z1: -156, x0: -36, x1: 18 };
/** the freight platform: centre, half extents, deck height (it rides down the shaft at the end) */
export const FREIGHT = { cx: 26.6, cz: -158, hx: 5.65, hz: 5.4, y: 0 };
