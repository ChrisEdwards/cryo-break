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
/** G. the arc furnace hall: an ellipse, dome springing at 16 off the walls to a 34 m crown, ring catwalks at +7 and +14 */
export const HALL = { cx: -64, cz: -132, a: 32, b: 28, spring: 16, crown: 34, ring1: 7, ring2: 14 };
export const inHall = (x: number, z: number, pad = 0) => ((x - HALL.cx) / (HALL.a - pad)) ** 2 + ((z - HALL.cz) / (HALL.b - pad)) ** 2 <= 1;
/** a point on the hall's wall `inset` metres in, at angle deg (0 = east, 90 = north, counter-clockwise seen from above) */
export const hallPt = (deg: number, inset = 0): [number, number] => { const t = (deg * Math.PI) / 180; return [HALL.cx + (HALL.a - inset) * Math.cos(t), HALL.cz - (HALL.b - inset) * Math.sin(t)]; };
/** facing into the hall from the wall at angle deg (a yaw for a prop whose front is local +z) */
export const hallInYaw = (deg: number) => { const [x, z] = hallPt(deg); return Math.atan2(HALL.cx - x, HALL.cz - z); };
/** the electric arc furnace at the hall's centre: shell radius, roof height, electrode circle */
export const FURNACE = { x: -64, z: -132, r: 6, top: 7.5, pitch: 1.7, mastX: -76 };
/** the three electrode clamp breakers you release to light the furnace: floor, +7 ring, +14 ring */
const bk = (id: string, deg: number, y: number, inset: number) => { const [x, z] = hallPt(deg, inset); return { id, pos: [x, y, z] as V3, yaw: hallInYaw(deg) }; };
export const BREAKERS: { id: string; pos: V3; yaw: number }[] = [bk('breaker1', 238, 0, 0.45), bk('breaker2', 172, 7, 0.45), bk('breaker3', 70, 14, 0.45)];
/** F. furnace control: a wedge outside the hall's north-east wall at +14, looking in through a glass wall on a chord */
export const CONTROL = { y: 14, deg0: 38, deg1: 62, depth: 7, console: [0, 14, 0] as V3 };
{ const [x0, z0] = hallPt(CONTROL.deg0), [x1, z1] = hallPt(CONTROL.deg1), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, L = Math.hypot(mx - HALL.cx, mz - HALL.cz); CONTROL.console = [mx + ((mx - HALL.cx) / L) * 3.2, 14, mz + ((mz - HALL.cz) / L) * 3.2]; }
/** the charging bay on the south-east: big doors at z0 across x0..x1, the dark bay the Titan waits in behind them */
export const CHARGING = { x0: -50, x1: -38, z0: -104, z1: -90, x: -44, h: 10 };
/** the four coolant mains round the walls at +3.5, each with two rupture flanges (shoot one: it sprays coolant) */
export const MAINS: { deg0: number; deg1: number; ruptures: number[] }[] = [
  { deg0: 92, deg1: 150, ruptures: [108, 136] }, { deg0: 152, deg1: 194, ruptures: [160, 186] },
  { deg0: 214, deg1: 286, ruptures: [232, 270] }, { deg0: 336, deg1: 392, ruptures: [350, 18] },
];
/** the strike: the section of the dome over the hall's east side that tears away (origin: where the hit comes from) */
export const BREACH = { origin: [-30, 40, -132] as V3, poly: [[-52, -146], [-40, -148], [-35, -138], [-35, -126], [-40, -116], [-52, -118], [-56, -132]] as [number, number][] };
/** H. the quench channel (its door off the hall's north wall at x, z) and I. the heavy freight lift */
export const QUENCH = { door: [-56, -160.6] as [number, number], x0: -40, x1: 18 };
/** the freight platform: centre, half extents, deck height (it rides down the shaft at the end) */
export const FREIGHT = { cx: 26.6, cz: -158, hx: 5.65, hz: 5.4, y: 0 };
