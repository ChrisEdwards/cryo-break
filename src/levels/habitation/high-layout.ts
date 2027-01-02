// Past the yellow line: behind the walls, the terminal and the tram. Codex's half: docs/level-4/blockout.md.
import type { V3 } from '../../game/level';
import { P, arc, at, bearing, bearings, circle, door, type Outline, type Point } from './polar';
import { serviceDoor } from './low-layout';

// ---------------------------------------------------------------- behind the walls
/** The fan chamber runs straight across the curve: metres out from the centre line, and along it. */
export const C = (out: number, along: number): Point => { const [x, z] = P(1, 94); return [x * out + z * along, z * out - x * along]; };
export const chamberAt = (out: number, along: number, y: number): V3 => { const [x, z] = C(out, along); return [x, y, z]; };
export const WALLS = { r0: 31, split: 43, r1: 47, a: 46, b: 171, low: 18, walk: 20, top: 28, roof0: 26.5, roof1: 34, climb: [121, 160] as const };
export const toTerminal = door(162, 169, 28, 4);
const [c0, c1] = [bearing(...C(31, -17)), bearing(...C(31, 17))], [o0, o1] = [bearing(...C(43, -17)), bearing(...C(43, 17))];
export const walls: Outline = [...arc(31, 46, c0, [serviceDoor.a, serviceDoor.b]), C(31, -17), C(31, 17), ...arc(31, c1, 171, [toTerminal.a, toTerminal.b]), ...arc(47, o1, 171).reverse(), C(43, 17), C(43, -17), ...arc(47, 46, o0).reverse()];
/** The yellow line: crossing it ends the truce. It lies just inside the service door. */
export const YELLOW_LINE = 32.6;
/** Height of the climb after the chamber. */
export const climb = (a: number) => a <= 121 ? 18 : a >= 160 ? 28 : 18 + 10 * (a - 121) / 39;

// ---------------------------------------------------------------- the terminal and the tram
export const TERMINAL = { r: 24, floor: 28, gallery: 33, board: 37, roof: 42.5, in0: 17.5, in1: 22.2, land0: 13, ring: 11, tube: 5, skylight: 7.4 };
export const terminal = circle(TERMINAL.r, [toTerminal.a, toTerminal.b]);
export const TRAM = { floor: 37, r: 4.6, top: 150, doors: { a: 336, b: 374 }, lights: 12 };
export const GALLERY_RAIL: V3[] = bearings(0, 360, [], 6).map((a) => at(8.6, a, 42.1));
export const TERMINAL_PADS: [V3, V3][] = [[at(13.5, 45, 28), at(20.7, 42, 33)]];
