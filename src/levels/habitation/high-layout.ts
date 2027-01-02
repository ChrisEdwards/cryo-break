// Past the yellow line: behind the walls, the terminal and the tram. Codex's half: docs/level-4/blockout.md.
import type { V3 } from '../../game/level';
import { P, arc, at, bearings, circle, door, type Outline, type Point } from './polar';
import { serviceDoor } from './low-layout';

// ---------------------------------------------------------------- behind the walls
/** The fan chamber runs straight across the curve: metres out from the centre line, and along it. */
export const C = (out: number, along: number): Point => {
  const [x, z] = P(1, 94);
  return [x * out + z * along, z * out - x * along];
};
export const chamberAt = (out: number, along: number, y: number): V3 => {
  const [x, z] = C(out, along);
  return [x, y, z];
};
export const YELLOW_LINE = 32.6;
export const toTerminal = door(220, 234, 28, 4);
const cut = (a: number, r: number, end: number): [Point, Point] => [P(r, a), P(end, a)];
export const fanGate = cut(123, 37, 45),
  cleanGate = cut(171, 40, 47),
  musterGate = cut(218, 33, 40);
export const walls: Outline = [...arc(31, 46, 65, [serviceDoor.a, serviceDoor.b]), ...arc(53, 46, 65).reverse()];
export const fans: Outline = [P(31, 65), C(31, -17), C(31, 17), P(31, 123), ...fanGate, P(53, 123), C(50, 17), C(50, -17), P(53, 65)];
export const filters: Outline = [...arc(31, 123, 171), ...cleanGate, ...arc(51, 123, 171).reverse(), ...[...fanGate].reverse()];
export const laundry: Outline = [...arc(31, 171, 218), ...musterGate, ...arc(51, 171, 218).reverse(), ...[...cleanGate].reverse()];
export const muster: Outline = [...arc(24, 218, 237, [220, 234]), ...arc(51, 218, 237).reverse(), ...[...musterGate].reverse()];
export const pins = [at(43, 150, 19.35), at(39.2, 160.8, 25.35)];
export const laundryRail = [at(34, 179, 31), at(46, 187, 31), at(39, 195, 31)];
// ---------------------------------------------------------------- the terminal and the tram
export const TERMINAL = { r: 24, floor: 28, gallery: 33, board: 37, roof: 42.5, in0: 19.5, ring: 11, tube: 5, skylight: 7.4 };
export const terminal = circle(TERMINAL.r, [toTerminal.a, toTerminal.b]);
export const TRAM = { floor: 37, r: 4.6, top: 150, doors: { a: 336, b: 374 }, lights: 12 };
export const GALLERY_RAIL: V3[] = bearings(0, 360, [], 6).map((a) => at(8.6, a, 42.1));
export const TERMINAL_PADS: [V3, V3][] = [[at(14, 328, 28), at(21.3, 329, 33)]];
