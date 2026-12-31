// The upper lane's floor: chequer plate laid in lots, gratings along the open edge, numbered bays for the patterns, and ramps with
// cleats either side of the path that feet and trolleys have polished.
import type { LevelBuilder, V3 } from '../../game/level';
import { hash, Part, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { handwheel } from '../kit/pipes';
import { ball, box, Faces, rod, tube, turn, type V2 } from '../kit/shape';
import { feet, repair, store, widthAt, type Rib } from './layout';

const { PI, cos, sin, hypot, atan2, round, max } = Math;
const point = (r: Rib, t: number, h: number): V3 => [r.left[0] + (r.right[0] - r.left[0]) * t, r.y + h, r.left[1] + (r.right[1] - r.left[1]) * t];
const mix = (a: V3, c: V3, g: number): V3 => [a[0] + (c[0] - a[0]) * g, a[1] + (c[1] - a[1]) * g, a[2] + (c[2] - a[2]) * g];
const LIFT = 0.014, wide = (r: Rib) => hypot(r.right[0] - r.left[0], r.right[1] - r.left[1]);

export function laneDeck(b: LevelBuilder, stations: number[]) {
  const p = new Part();
  let run = 0;
  for (let i = 1; i < store.length; i++) {
    const a = store[i - 1]!, r = store[i]!, w = (wide(a) + wide(r)) / 2, long = hypot(r.left[0] - a.left[0], r.left[1] - a.left[1]), ramp = Math.abs(r.y - a.y) > 0.01;
    // Across: an edge strip or grating, then two plates, or on a ramp the cleated strips and the trodden middle.
    const edge = 0.95 / w, cuts = ramp ? [0.12 / w, 0.3, 0.68, 1 - 0.18 / w] : [0.12 / w, edge, 0.56, 1 - 0.18 / w];
    for (let j = 1; j < cuts.length; j++) {
      const [t0, t1] = [cuts[j - 1]!, cuts[j]!], grate = !ramp && j === 1 && i % 3 !== 0, lot = hash(i, j, 3), g0 = 0.004 / long * 2, g1 = 1 - g0, s = 0.006 / w;
      const at = (g: number, t: number) => mix(point(a, t, LIFT), point(r, t, LIFT), g), f = new Faces(), uv = (g: number, t: number): V2 => [t * w + lot * 7, run + g * long];
      f.flat(at(g0, t0 + s), at(g1, t0 + s), at(g1, t1 - s), at(g0, t1 - s), [uv(g0, t0), uv(g1, t0), uv(g1, t1), uv(g0, t1)]);
      const m: Paint = grate ? 'black' : ramp ? 'rampPlate' : 'lanePlate';
      p.add(m, f.build(), { shade: grate ? 0.5 : ramp && j === 2 ? 1.15 : round((0.46 + 0.22 * lot) * 20) / 20, wear: ramp && j === 2 ? 1.6 : 0.8 });
      if (grate) for (let k = 0, n = round(long / 0.075); k < n; k++) { const u = at((k + 0.5) / n, t0 + s), v = at((k + 0.5) / n, t1 - s), l = hypot(v[0] - u[0], v[2] - u[2]); p.add('steelDark', box(l, 0.012, 0.022, 0).rotateY(-atan2(v[2] - u[2], v[0] - u[0])).translate((u[0] + v[0]) / 2, u[1] + 0.007, (u[2] + v[2]) / 2), { shade: 0.7, wear: 0.8 }); }
      if (grate) for (const t of [t0 + s * 2, (t0 + t1) / 2, t1 - s * 2]) p.add('railSteel', tube([at(g0, t), at(g1, t)], 0.012, 5), { shade: 0.5 });
      // Hold-down bolts at each plate's corners.
      if (!grate && !ramp) for (const g of [0.09 / long, 1 - 0.09 / long]) for (const t of [t0 + 0.09 / w, t1 - 0.09 / w]) p.add('steelDark', hexBolt(0.016, 0.006).rotateX(-PI / 2).translate(...at(g, t)), { shade: 0.9 });
    }
    if (ramp) for (let k = 0, n = max(1, round(long / 0.42)); k < n; k++) for (const [t0, t1] of [[0.2 / w, 0.27], [0.71, 1 - 0.32 / w]] as const) {
      // Flat bar on two blocks, welded: its ends stay sharp where nobody treads.
      const u = mix(point(a, t0, LIFT), point(r, t0, LIFT), (k + 0.5) / n), v = mix(point(a, t1, LIFT), point(r, t1, LIFT), (k + 0.5) / n), l = hypot(v[0] - u[0], v[2] - u[2]);
      p.add('railSteel', box(l, 0.03, 0.06, 0.009).rotateZ(atan2(v[1] - u[1], l)).rotateY(-atan2(v[2] - u[2], v[0] - u[0])).translate((u[0] + v[0]) / 2, (u[1] + v[1]) / 2 + 0.008, (u[2] + v[2]) / 2), { shade: 0.45 + 0.2 * hash(i, k), wear: 1.8 });
    }
    run += long;
  }
  // Each pattern's bay is lined out and numbered for the man on the hoist.
  for (const [i, a] of stations.entries()) {
    const q = new Part(), t = (a * PI) / 180, line = (x: number, z: number, w: number, d: number, k: number) => { if (hash(i, k, 41) > 0.12) q.add('foundryAmber', box(w, 0.006, d, 0.002).translate(x, LIFT + 0.007, z), { shade: 0.62, wear: 2 }); };
    for (let k = 0; k < 8; k++) line(-1.42, -1.58 + k * 0.45, 0.08, 0.41, k);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) line(-1.18 + k * 0.45, s * 1.82, 0.41, 0.08, 10 + k + s);
    q.decal({ kind: 'stencil', text: `0${i + 1}`, size: 0.44, color: 0xcfc6b0, worn: 0.45 }, -1.86, LIFT + 0.002, -1.2, PI, -PI / 2);
    p.merge(q, ...feet(repair(a, 58 + widthAt(a) - 1.6), 3), -t);
  }
  // A drain across the landing, so what drips off a loader stops before the slope.
  const g = 160.35;
  for (let k = 0; k < 7; k++) { const u = repair(g, 51.7 + k), v = repair(g, 52.66 + k), at = (q: V2 | readonly number[], y: number): V3 => [q[0]!, y, q[1]!]; const mid: V2 = [(u[0]! + v[0]!) / 2, (u[1]! + v[1]!) / 2], yaw = -(g * PI) / 180; p.add('black', box(0.94, 0.008, 0.26, 0).rotateY(yaw).translate(...at(mid, 0.01)), { shade: 0.4 }); for (let i = 0; i < 12; i++) p.add('steelDark', box(0.024, 0.012, 0.26, 0).translate(-0.44 + i * 0.08, 0, 0).rotateY(yaw).translate(...at(mid, 0.016)), { shade: 0.7, wear: 0.8 }); for (const s of [-1, 1]) p.add('railSteel', box(0.96, 0.014, 0.03, 0.003).translate(0, 0, s * 0.145).rotateY(yaw).translate(...at(mid, 0.012)), { shade: 0.6 }); }
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

/** A valve in a wall main: body, bonnet, wheel to the room, and a tag on a wire. Faces +z with the pipe along x. */
export function mainValve(r: number, paint: Paint, wheel: Paint, title: string) {
  const q = new Part(), R = r * 1.55;
  q.add(paint, ball(R, 18, 12).scale(1.15, 1, 1), { shade: 0.8, wear: 1.3 });
  for (const s of [-1, 1]) { q.add('castDark', turn([[0, 0], [r * 1.9, 0], [r * 1.9, 0.03], [r * 1.1, 0.034], [0, 0.034]], 20).rotateZ(-s * PI / 2).translate(s * R * 1.2, 0, 0), { shade: 1 }); for (let k = 0; k < 6; k++) q.add('steel', hexBolt(0.011).rotateY(s * PI / 2).translate(s * (R * 1.2 + 0.034), r * 1.55 * sin((k * PI) / 3), r * 1.55 * cos((k * PI) / 3)), { shade: 0.7 }); }
  q.add('castDark', turn([[r * 0.9, 0], [r * 0.9, R], [r * 1.25, R], [r * 1.25, R + 0.03], [r * 0.6, R + 0.035], [r * 0.4, R + 0.1], [0, R + 0.1]], 16).rotateX(PI / 2), { shade: 0.9 });
  q.add('steel', rod(0.014, R + 0.24, 8).rotateX(PI / 2), { shade: 0.7 }); q.merge(handwheel(max(0.13, r * 1.7), wheel, 0.02), 0, 0, R + 0.22);
  q.add('steel', tube([[R * 1.05, -r * 0.6, R * 0.5], [R * 1.2, -r - 0.08, R * 0.7]], 0.002, 4)); q.decal({ kind: 'tag', title, w: 0.1 }, R * 1.2, -r - 0.18, R * 0.7);
  return q;
}

/** A hose reel on the wall: two spoked cheeks, nine turns of red hose, its tail hung up with a brass nozzle. Faces +z. */
export function hoseReel() {
  const q = new Part(), bar = (m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, shade = 1) => q.add(m, box(w, h, d, 0.006).translate(x, y, z), { shade, wear: 1.3 });
  bar('steelDark', 0, 0, 0.02, 0.34, 1.0, 0.03); for (const y of [-0.4, 0.4]) q.add('steel', hexBolt(0.018).translate(0, y, 0.035), { shade: 0.7 });
  q.add('castDark', rod(0.05, 0.36, 14).rotateX(PI / 2).translate(0, 0, 0.02), { shade: 0.9 });
  for (const z of [0.1, 0.33]) { q.add('steelDark', tube(Array.from({ length: 29 }, (_, k): V3 => [0.4 * cos((k * PI) / 14), 0.4 * sin((k * PI) / 14), z]), 0.016, 7), { shade: 1.1, wear: 1.5 }); for (let k = 0; k < 5; k++) q.add('steelDark', box(0.05, 0.4, 0.01, 0.002).translate(0, 0.2, 0).rotateZ((k * PI * 2) / 5).translate(0, 0, z), { shade: 1 }); }
  for (let k = 0; k < 7; k++) for (const [R, o] of [[0.31, 0], [0.352, 0.014]] as const) if (o === 0 || k < 6) q.add('red', tube(Array.from({ length: 33 }, (_, j): V3 => [R * cos((j * PI) / 16), R * sin((j * PI) / 16), 0.125 + k * 0.03 + o]), 0.0215, 8), { shade: 0.42 + 0.08 * hash(k, R), wear: 0.8 });
  q.add('red', tube([[-0.352, 0, 0.2], [-0.37, -0.25, 0.24], [-0.36, -0.6, 0.24], [-0.3, -0.86, 0.2], [-0.22, -0.7, 0.16], [-0.2, -0.52, 0.1]], 0.0215, 9), { shade: 0.48 });
  q.add('brass', turn([[0, 0], [0.026, 0], [0.026, 0.05], [0.018, 0.06], [0.014, 0.2], [0.02, 0.21], [0.02, 0.23], [0, 0.23]], 14).translate(-0.2, -0.53, 0.1), { shade: 0.75 });
  bar('steelDark', -0.2, -0.45, 0.05, 0.05, 0.05, 0.08); q.add('castDark', tube([[0, -0.02, 0.05], [0.18, -0.1, 0.05], [0.22, -0.4, 0.05], [0.22, -1.0, 0.05], [0.22, -1.05, 0.0]], 0.024, 9), { shade: 0.9 });
  return q;
}
