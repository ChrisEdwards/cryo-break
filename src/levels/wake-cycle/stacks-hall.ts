// Bays 1 and 3, seen through the pod bay's glass: six terraces of sleepers climbing away into clear dark air, a line of
// cold light under the lip of each, great pearl ribs over them, and the runway the gantry crane works along. Draws only;
// the pods and the cranes are live (stacks.ts), and the secret's walkway has its own colliders (podbay.ts).
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { hash, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, plate, tube, type V2, type V3 } from '../kit/shape';
import { vaultRib } from '../kit/vault';

/** The stacks: ranks of pods rising away from the glazing on each side (hinge-line x and floor y per rank), columns along z. */
export const STACKS = {
  glass: 8.3,
  rankX: [9.8, 13.3, 16.8, 20.3, 23.8, 27.3],
  rankY: [-3.85, -1.75, 0.35, 2.45, 4.55, 6.65],
  cols: Array.from({ length: 11 }, (_, i) => -2 - 2 * i),
  back: 30.2, ceil: 12,
  /** the walkway in front of each rank starts this far in front of its hinge line */
  walk: 2.2,
  /** the secret: hatch and bridge at this z, onto rank 2's walkway (west) */
  bridgeZ: -20,
};
const Z0 = -23.6, Z1 = -0.4, L = Z1 - Z0, ZM = (Z0 + Z1) / 2, COLD = 0xaab8ff;
/** The great ribs: clear of the bay's number in the middle of the back wall. */
const RIBS = [-1.6, -7.2, -16.8, -22.4];
/** Lamps hung from the ribs. */
export const BAY_LAMPS: [number, number, number][] = [[14.5, 9.4, -7.2], [22, 9.4, -16.8]];

export function stacksHall(b: LevelBuilder, s: 1 | -1) {
  const S = STACKS, p = new Part();
  S.rankX.forEach((rx, k) => {
    const y = S.rankY[k]!, front = k ? rx - S.walk : S.glass, back = k < 5 ? S.rankX[k + 1]! - S.walk : S.back, w = back - front;
    // The terrace: a dark deck with a pale lip, the light under it, and a panelled riser up to the next.
    p.add('charcoal', box(w, 0.2, L, 0, { open: ['-y', '-x', '+x', '-z', '+z'] }).translate(s * (front + back) / 2, y - 0.1, ZM), { slide: [k * 1.3, 0] });
    if (k) {
      p.add('pearlCool', box(0.14, 0.24, L, 0.02).translate(s * (front - 0.02), y - 0.11, ZM), { shade: 0.85 });
      p.lens(box(0.03, 0.035, L - 0.4, 0.004).translate(s * (front - 0.06), y - 0.262, ZM), COLD, 2.3);
      p.wash(COLD, 0.26, L, 1.5, s * (front - 0.03 + 0.2), y - 0.95, ZM, -s * Math.PI / 2);
      if (!(s < 0 && k === 2)) rail(p, s * (front + 0.06), y);
    }
    if (k === 5) return;
    const up = S.rankY[k + 1]!, n = 9, step = L / n;
    p.add('black', box(0.02, up - y, L, 0, { open: ['+y', '-y', '+z', '-z', s > 0 ? '+x' : '-x'] }).translate(s * (back + 0.03), (up + y) / 2, ZM), {});
    for (let i = 0; i < n; i++) p.add(hash(i, k, s) < 0.3 ? 'plum' : 'ink', box(0.05, up - y - 0.34, step - 0.03, 0.01, { open: [s > 0 ? '+x' : '-x', '-y'] }).translate(s * (back - 0.01), (up + y) / 2 - 0.12, Z0 + (i + 0.5) * step), { slide: [i, k * 1.7] });
  });
  // The far walls and the roof: dark plate in courses, a little out of step.
  const wall = (w: number, h: number, at: V3, yaw: number, pitch: number) => {
    const n = Math.round(w / pitch), m = Math.round(h / 2.6), q = new Part();
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) q.add('ink', plate([[(i / n - 0.5) * w + 0.015, j / m * h + 0.015], [((i + 1) / n - 0.5) * w - 0.015, j / m * h + 0.015], [((i + 1) / n - 0.5) * w - 0.015, (j + 1) / m * h - 0.015], [(i / n - 0.5) * w + 0.015, (j + 1) / m * h - 0.015]], 0.03, { c: 0.01 }), { slide: [i * 1.3, j * 0.7], shade: 0.94 + 0.12 * hash(j, i) });
    q.add('black', box(w, h, 0.02, 0, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(0, h / 2, -0.04), {});
    p.merge(q, ...at, yaw);
  };
  const W = S.back - S.glass, floor = S.rankY[0]!;
  wall(L, S.ceil - floor, [s * S.back, floor, ZM], -s * Math.PI / 2, 2.9);
  for (const [z, yaw] of [[Z0, 0], [Z1, Math.PI]] as const) wall(W, S.ceil - floor, [s * (S.glass + W / 2), floor, z], yaw, 2.7);
  p.add('ink', box(W, 0.1, L, 0, { open: ['+y', '-x', '+x', '-z', '+z'] }).translate(s * (S.glass + W / 2), S.ceil + 0.05, ZM), {});
  // Ribs up the back wall, over the whole bay, and into the head of the glazing.
  const line: V2[] = [[0, S.rankY[5]! - 0.1], [0, 7.4], ...Array.from({ length: 9 }, (_, i): V2 => { const a = Math.PI / 2 * (i + 1) / 9; return [6.4 * (1 - Math.cos(a)), 7.4 + 4.35 * Math.sin(a)]; }), [W - 0.4, 11.75]];
  for (const z of RIBS) vaultRib(line, { width: 0.6, depth: 0.5, cast: true, socket: null, splices: [2.2, 9.6, 15, 20.4] }).place(b, [s * S.back, 0, z], -s * Math.PI / 2);
  // The crane's runways, on brackets off the ribs; it hangs between them (stacks.ts).
  for (const [rx, side] of [[S.glass + 0.4, -1], [S.back - 0.6, 1]] as const) {
    p.add('steelDark', box(0.36, 0.05, L, 0.006).translate(s * rx, S.ceil - 0.9, ZM), {}).add('steelDark', box(0.05, 0.32, L, 0.004).translate(s * rx, S.ceil - 1.08, ZM), {}).add('steelDark', box(0.3, 0.05, L, 0.006).translate(s * rx, S.ceil - 1.26, ZM), {});
    p.add('stainless', box(0.08, 0.05, L, 0.006).translate(s * rx, S.ceil - 0.86, ZM), { slide: true });
    for (const z of RIBS) p.add('pearlCool', box(0.5, 0.3, 0.5, 0.04).translate(s * (rx + side * 0.05), S.ceil - 0.7, z), {});
  }
  // White mains climb the end wall and cross the back over the last rank, clear of the bay's number.
  for (const [i, r] of [0.16, 0.13, 0.13].entries()) {
    const x = 9.6 + i * 0.5, z = Z0 + 0.34;
    coolantMain(p, [[s * x, floor, z], [s * x, 10.9 - i * 0.42, z], [s * (S.back - 0.4), 10.9 - i * 0.42, z]], r, { every: 2.6, far: true, brackets: [4, 9, 16, 24, 31], wall: { toward: [0, 0, -1], reach: 0.3 } });
  }
  goldLine(p, [[s * 11.3, floor, Z0 + 0.2], [s * 11.3, 9.5, Z0 + 0.2], [s * (S.back - 0.4), 9.5, Z0 + 0.2]], 0.05, { every: 3, far: true });
  for (const [x, y, z] of BAY_LAMPS) {
    p.add('steelDark', tube([[s * x, S.ceil - 0.4, z], [s * x, y + 0.3, z]], 0.03, 8, { swap: true }), { fine: 0.03 }).add('pearl', box(0.5, 0.2, 0.9, 0.06).translate(s * x, y + 0.22, z), {});
    p.lens(box(0.36, 0.03, 0.74, 0.006).translate(s * x, y + 0.11, z), 0xdfe6ff, 1.3);
  }
  p.place(b, [0, 0, 0]);
}

/** A thin yellow rail along a terrace, on dark posts. Never nearer than four metres. */
function rail(p: Part, x: number, y: number) {
  const n = 9;
  for (let i = 0; i <= n; i++) p.add('steelDark', box(0.05, 1.02, 0.05, 0).translate(x, y + 0.51, Z0 + 0.3 + (L - 0.6) * i / n), {});
  for (const [h, r] of [[1.04, 0.03], [0.56, 0.02]] as const) p.add('yellow', tube([[x, y + h, Z0 + 0.3], [x, y + h, Z1 - 0.3]], r, 6, { swap: true }), { fine: r });
  // A second line of light, let into the underside of the handrail: the ranks in front hide the one below the lip.
  p.lens(box(0.035, 0.022, L - 0.6, 0.003).translate(x, y + 0.995, ZM), COLD, 1.7);
}

/** The secret's side of the west bay, close enough to touch: a rail with a kick plate. */
export function walkRail(a: V2, c: V2, y: number): Part {
  const p = new Part(), len = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(len / 1.5)), at = (t: number): V2 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), [mx, mz] = at(0.5);
  for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); p.add('pearlCool', box(0.05, 1.06, 0.05, 0.01).rotateY(yaw).translate(x, y + 0.53, z), {}).add('plum', box(0.12, 0.03, 0.12, 0.006).rotateY(yaw).translate(x, y + 0.015, z), {}).add('stainless', hexBolt(0.01).rotateX(-Math.PI / 2).translate(x, y + 0.03, z + 0.045), {}); }
  for (const [h, r] of [[1.08, 0.03], [0.56, 0.02]] as const) p.add('yellow', tube([[a[0], y + h, a[1]], [c[0], y + h, c[1]]], r, 10, { swap: true, caps: true }), { fine: r });
  p.add('steelDark', box(len, 0.1, 0.012, 0.003).rotateY(yaw).translate(mx, y + 0.08, mz), {});
  return p;
}
/** Bar grating on edge beams from corner to corner, bars running along x or z. */
export function walkGrate(x0: number, z0: number, x1: number, z1: number, y: number, along: 'x' | 'z'): Part {
  const p = new Part(), lx = x1 - x0, lz = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, alongX = along === 'x', across = alongX ? lz : lx, length = alongX ? lx : lz;
  const bar = (w: number, h: number, d: number, off: number, on: number, dy: number, paint: 'aluminiumDark' | 'steelDark', crossing: boolean) => { const g = box(crossing === alongX ? d : w, h, crossing === alongX ? w : d, 0, { open: ['-y'] }); p.add(paint, g.translate(alongX ? mx + on : mx + off, y + dy, alongX ? mz + off : mz + on), { shadow: false }); };
  for (let i = 0; i <= Math.floor(across / 0.05); i++) bar(0.006, 0.035, length, -across / 2 + i * 0.05, 0, -0.0175, 'aluminiumDark', false);
  for (let i = 0; i <= Math.floor(length / 0.12); i++) bar(0.008, 0.008, across, 0, -length / 2 + i * 0.12, -0.006, 'aluminiumDark', true);
  for (const s of [-1, 1]) bar(0.07, 0.16, length, s * (across / 2 + 0.03), 0, -0.07, 'steelDark', false);
  for (let i = 0; i <= Math.ceil(length / 1.6); i++) bar(0.06, 0.1, across, 0, -length / 2 + length * i / Math.ceil(length / 1.6), -0.09, 'steelDark', true);
  return p;
}
