// The crib's roof: a low ribbed vault that springs from the walls and draws in to the gallery's door like a fan.
import type { LevelBuilder } from '../../game/level';
import { crossings } from '../kit/ceiling';
import { Part, hash } from '../kit/paint';
import { stud } from '../kit/panels';
import { box, Faces, plate, rib, tube, type V2, type V3 } from '../kit/shape';
import { foundryLamp } from '../kit/foundry-fittings';
import { crib, issue } from './layout';

const { PI, cos, sin, hypot, atan2 } = Math;
export const SPRING = 4.7, CROWN = 5.93, SOUTH = 1.02, NORTH = 9.2;
/** The vault's two feet at `z`, on the walls' face. */
const feetAt = (z: number): [number, number] => { const [a, c] = crossings(crib, 'x', z).reduce((m, q) => (q[1] - q[0] > m[1] - m[0] ? q : m)); return [a + 0.1, c - 0.1]; };
/** A point `t` of the way over, 0 to 1 by angle, `drop` in from the skin. */
const over = (z: number, t: number, drop = 0): V3 => { const [x0, x1] = feetAt(z), a = PI * (1 - t), w = (x1 - x0) / 2; return [(x0 + x1) / 2 + (w - drop) * cos(a), SPRING + (CROWN - SPRING - drop) * sin(a), z]; };

export function cribVault(b: LevelBuilder) {
  const p = new Part(), N = 22, skin = new Faces(), step = 0.41, rows = Math.round((NORTH - SOUTH) / step), at = (k: number) => SOUTH + ((NORTH - SOUTH) * k) / rows;
  // Skin: dark plate, each sheet its own tone, soot gathering toward the crown.
  for (let k = 0; k < rows; k++) for (let i = 0; i < N; i++) {
    const [z0, z1, t0, t1] = [at(k), at(k + 1), i / N, (i + 1) / N], lot = 0.8 + 0.3 * hash(Math.floor(k / 3), Math.floor(i / 4)), soot = (t: number) => lot * (1 - 0.35 * sin(PI * t));
    skin.flat(over(z0, t0), over(z0, t1), over(z1, t1), over(z1, t0), [[t0 * 14, z0], [t1 * 14, z0], [t1 * 14, z1], [t0 * 14, z1]], [soot(t0), soot(t1), soot(t1), soot(t0)]);
  }
  p.add('steelDark', skin.build(), { wear: 0, shade: 0.24 });
  // Ribs every third sheet: web, flange, splice plates and rivets, each standing on a shoe on the wall beam.
  for (let k = 0; k <= rows; k += 3) {
    const z = Math.min(NORTH - 0.09, Math.max(SOUTH + 0.09, at(k))), line = Array.from({ length: 33 }, (_, i): V2 => { const [x, y] = over(z, i / 32, 0.02); return [x, y]; }), q = new Part();
    const sweep = (w: number, lo: number, hi: number, shade: number) => q.add('steelDark', rib(line, [[-w, lo], [w, lo], [w, hi], [-w, hi]]).rotateY(PI / 2), { shade, wear: 0.6 });
    sweep(0.026, -0.17, 0.0, 0.9); sweep(0.095, -0.2, -0.165, 2.1);
    for (const t of [0.2, 0.5, 0.8]) {
      const [x, y] = over(z, t, 0.225), [u, v] = over(z, t + 0.01, 0.225), a = atan2(v - y, u - x);
      q.add('steelDark', box(0.4, 0.016, 0.21, 0.003).rotateZ(a).translate(x, y, 0), { shade: 1.9, wear: 0.8 });
      for (const dx of [-0.15, -0.05, 0.05, 0.15]) for (const dz of [-0.07, 0.07]) q.add('steel', stud(0.014).rotateX(PI / 2).translate(dx, -0.008, dz).rotateZ(a).translate(x, y, 0), { shade: 0.8 });
    }
    for (const t of [0, 1]) { const [x] = over(z, t); q.add('steelDark', box(0.34, 0.3, 0.26, 0.012).translate(x + (t ? -0.13 : 0.13), SPRING - 0.06, 0), { wear: 0.9 }); }
    // Under each foot a flat post runs down the wall behind the boards, and parts the ceramic into bays.
    for (const t of [0, 1]) { const [x] = over(z, t), foot = z > 6.9 ? 2 : 0; q.add('hullBlack', box(0.09, SPRING - foot, 0.26, 0.008).translate(x + (t ? -0.1 : 0.1), (SPRING + foot) / 2, 0), { shade: 1.1, wear: 0.7 }); for (const y of [2.9, 3.7, 4.4]) q.add('steel', stud(0.015).rotateY(t ? -PI / 2 : PI / 2).translate(x + (t ? -0.145 : 0.145), y, 0), { shade: 0.8 }); }
    p.merge(q, 0, 0, z);
  }
  // Purlins and services run the other way, from end to end.
  const run = (t: number, drop: number): V3[] => Array.from({ length: rows / 2 + 1 }, (_, k) => over(at(k * 2), t, drop));
  for (const t of [0.3, 0.7]) for (const [i, a] of run(t, 0.07).entries()) { const c = run(t, 0.07)[i + 1]; if (c) p.add('hullBlack', box(0.16, 0.12, hypot(c[0] - a[0], c[2] - a[2]) + 0.02, 0.006).rotateY(atan2(c[0] - a[0], c[2] - a[2])).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), { shade: 1.2, wear: 0.6 }); }
  for (const [t, r, paint, shade] of [[0.865, 0.052, 'steelDark', 1.2], [0.895, 0.034, 'copper', 0.6], [0.918, 0.026, 'steelDark', 1], [0.1, 0.03, 'steelDark', 1.1], [0.125, 0.022, 'foundryBlue', 1.3], [0.145, 0.022, 'black', 1.6]] as const) p.add(paint, tube(run(t, 0.255), r, 9), { shade, wear: 0 });
  // Either end is closed by a plate cut to the curve; the south one says where the ramp goes.
  const face = (z: number, y: number) => { const pts = Array.from({ length: 29 }, (_, i): V2 => { const [x, h] = over(z, i / 28, -0.03); return [x, h]; }); return y < SPRING + 0.1 ? pts : [[pts[0][0] - 0.2, 6], [pts[0][0] - 0.2, SPRING], ...pts, [pts[28][0] + 0.2, SPRING], [pts[28][0] + 0.2, 6]] as V2[]; };
  p.add('hullBlack', plate(face(SOUTH, 0), 0.05, { back: true, c: 0 }).translate(0, 0, SOUTH + 0.01), { shade: 1.05, wear: 0.4 });
  p.add('hullBlack', plate(face(NORTH, 6), 0.05, { back: true, c: 0 }).translate(0, 0, NORTH + 0.02), { wear: 0.4 });
  const [x0, x1] = feetAt(SOUTH), mid = -70.4;
  p.add('hullBlack', box(x1 - x0 + 0.2, 0.26, 0.22, 0.012).translate((x0 + x1) / 2, SPRING + 0.02, SOUTH + 0.1), { shade: 1.2, wear: 0.9 });
  p.add('foundryOrange', box(x1 - x0 + 0.2, 0.05, 0.02, 0.004).translate((x0 + x1) / 2, SPRING - 0.07, SOUTH + 0.215), { shade: 0.85 });
  p.decal({ kind: 'stencil', text: 'CASTING FLOOR', size: 0.34, color: 0xd9cfb6, worn: 0.45 }, mid, SPRING + 0.52, SOUTH + 0.014);
  for (const s of [-1, 1]) p.merge(foundryLamp(), mid + s * 1.72, SPRING + 0.52, SOUTH + 0.012);
  p.lamp(mid, SPRING + 0.1, SOUTH + 1.5, 0xffc893, 7, 5);
  // South of the plate the roof is low and flat over the landing. North of it a short level bay meets the door.
  const [a, c] = issue, low = [[x0 - 0.05, SOUTH], [x1 + 0.05, SOUTH], [a[0] + 0.2, a[1]], [c[0], c[1]]] as V2[];
  p.add('hullBlack', plate(low.map(([x, z]): V2 => [x, z]), 0.05, { back: true, c: 0 }).rotateX(PI / 2).translate(0, SPRING - 0.1, 0), { shade: 0.95, wear: 0 });
  for (const t of [0.3, 0.62]) { const [u, v]: V2[] = [[x0 + t * (c[0] - x0), SOUTH + t * (c[1] - SOUTH)], [x1 + t * (a[0] - x1), SOUTH + t * (a[1] - SOUTH)]]; p.add('hullBlack', box(hypot(v[0] - u[0], v[1] - u[1]), 0.15, 0.14, 0.008).rotateY(-atan2(v[1] - u[1], v[0] - u[0])).translate((u[0] + v[0]) / 2, SPRING - 0.17, (u[1] + v[1]) / 2), { shade: 1.2, wear: 0.7 }); }
  p.place(b, [0, 0, 0], 0, { shadow: false });
}
