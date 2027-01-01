// How an elbow is cast, laid out left to right on one table as the pattern shop shows it to a new hand (pictures RL12-v2, FM45): the
// wooden half pattern with its dowels, the iron box opened on the hollow it left in the sand, and the casting that came out. All three
// are one shape in one size. The elbow lies in x and y with its bend about the origin; the joint is z 0.
import type { Matrix4 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { hash, Part, pick, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { ball, box, Faces, plate, rod, tube, turn, type G, type V2, type V3 } from '../kit/shape';
import { bar, lay, rag, run } from './shop-kit';

const { PI, cos, sin, hypot } = Math, Q = PI / 2;
/** Bend, pipe, flange, straight run to the flange, flange thickness, runner length. */
const R = 0.3, r = 0.115, RF = 0.185, S = 0.1, T = 0.052, RUN = 0.15;
const ccw = (p: V2[]) => (p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y; }, 0) < 0 ? [...p].reverse() : p);
const arc = (rad: number, a: number, c: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((c - a) * i) / n; return [rad * cos(t), rad * sin(t)]; });
const spine: V2[] = [[-S, R], ...arc(R, Q, 0, 14), [R, -S]];
/** The elbow where the joint cuts it; `runner` adds the channel the iron came in by. */
function outline(runner: boolean, flip = 1): V2[] {
  const d = 0.034 / (R + r), o = R + r, k = PI / 4, out = o + RUN, dir: V2 = [cos(k), sin(k)], n: V2 = [-dir[1], dir[0]];
  const p: V2[] = [[-S - T, R - RF], [-S, R - RF], [-S, R - r], ...arc(R - r, Q, 0, 10), [R - r, -S], [R - RF, -S], [R - RF, -S - T], [R + RF, -S - T], [R + RF, -S], [R + r, -S], ...arc(o, 0, runner ? k - d : k, 6),
    ...(runner ? [...Array.from({ length: 7 }, (_, i): V2 => { const t = -Q + (i / 6) * PI, e = 0.05; return [dir[0] * (out + e * cos(t)) + n[0] * e * sin(t), dir[1] * (out + e * cos(t)) + n[1] * e * sin(t)]; })] : []), ...arc(o, runner ? k + d : k, Q, 6), [-S, R + r], [-S, R + RF], [-S - T, R + RF]];
  return ccw(p.map(([x, y]): V2 => [x, y * flip]));
}
/** Everything behind the joint: half round pipe, half flanges, the runner. Seen from outside as wood, or from inside as the hollow in the sand. */
function half(inside: boolean, flip = 1, shade = (_deep: number) => 1): G {
  const f = new Faces(), sign = inside ? -1 : 1, N = 14;
  const face = (c: V3[], n: V3[]) => {
    const p = c.map(([x, y, z]): V3 => [x, y * flip, z]), m = n.map(([x, y, z]): V3 => [x * sign, y * flip * sign, z * sign]), v = p.map((q, i) => ({ p: q, n: m[i]!, uv: [q[0] + q[2], q[1] + q[2] * 0.6] as V2, shade: shade(-q[2]) }));
    const [a, b, d] = [p[0]!, p[1]!, p[2]!], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], k = [e[1]! * g[2]! - e[2]! * g[1]!, e[2]! * g[0]! - e[0]! * g[2]!, e[0]! * g[1]! - e[1]! * g[0]!], s = m.reduce((t, q) => t + q[0] * k[0]! + q[1] * k[1]! + q[2] * k[2]!, 0);
    if (s > 0) f.quad(v[0]!, v[1]!, v[2]!, v[3]!); else f.quad(v[3]!, v[2]!, v[1]!, v[0]!);
  };
  const sweep = (path: V2[], rad: number) => {
    const dir = path.map((_, i): V2 => { const a = path[Math.max(0, i - 1)]!, c = path[Math.min(path.length - 1, i + 1)]!, l = hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; });
    const at = (i: number, j: number): [V3, V3] => { const t = (j / N) * PI, [dx, dy] = dir[i]!, [x, y] = path[i]!, n: V3 = [-dy * cos(t), dx * cos(t), -sin(t)]; return [[x + rad * n[0], y + rad * n[1], rad * n[2]], n]; };
    for (let i = 1; i < path.length; i++) for (let j = 0; j < N; j++) { const q = [at(i - 1, j), at(i, j), at(i, j + 1), at(i - 1, j + 1)]; face(q.map((v) => v[0]), q.map((v) => v[1])); }
  };
  /** A half ring facing along `d`, from `lo` to `hi`. */
  const cap = ([x, y]: V2, [dx, dy]: V2, lo: number, hi: number) => { for (let j = 0; j < N; j++) { const at = (q: number, k: number): V3 => { const t = (k / N) * PI; return [x - dy * cos(t) * q, y + dx * cos(t) * q, -sin(t) * q]; }, n: V3 = [dx, dy, 0]; face([at(lo, j), at(hi, j), at(hi, j + 1), at(lo, j + 1)], [n, n, n, n]); } };
  sweep(spine, r);
  for (const [a, c, d] of [[[-S - T, R], [-S, R], [-1, 0]], [[R, -S - T], [R, -S], [0, -1]]] as [V2, V2, V2][]) { sweep([a, c], RF); cap(a, d, 0.0001, RF); cap(c, [-d[0], -d[1]], r, RF); }
  if (inside) { const k = Math.SQRT1_2, a = R + r - 0.03, c = R + r + RUN; sweep([[a * k, a * k], [c * k, c * k]], 0.034); for (let j = 0; j < 10; j++) { const t0 = (j / 10) * 2 * PI, t1 = ((j + 1) / 10) * 2 * PI, q = (t: number, z: number): V3 => [c * k + 0.05 * cos(t), c * k + 0.05 * sin(t), z], n = (t: number): V3 => [cos(t), sin(t), 0]; face([q(t0, 0), q(t1, 0), q(t1, -0.07), q(t0, -0.07)], [n(t0), n(t1), n(t1), n(t0)]); } }
  return f.build();
}
/** Half a moulding box, its joint at z 0 and open to +z: ribbed iron, lugs, trunnions, and the sand. */
function flask(flip: number, seed: number) {
  const q = new Part(), W = 0.96, H = 0.86, D = 0.24, t = 0.034, x = 0.165, y = 0.165 * flip, m: Paint = 'castDark', o = { wear: 0.6 }, rib: Paint = 'rustChip';
  for (const s of [-1, 1]) {
    bar(q, m, x, y + s * (H / 2 - t / 2), -D / 2, W, t, D, 0.9, 0.005, o); bar(q, m, x + s * (W / 2 - t / 2), y, -D / 2, t, H - 2 * t, D, 0.85, 0.005, o);
    for (const z of [-0.02, -D + 0.02]) { bar(q, rib, x, y + s * (H / 2 + 0.014), z, W + 0.06, 0.03, 0.04, 0.4, 0.006, o); bar(q, rib, x + s * (W / 2 + 0.014), y, z, 0.03, H, 0.04, 0.4, 0.006, o); }
    for (let i = 0; i < 6; i++) bar(q, m, x - W / 2 + 0.08 + (i * (W - 0.16)) / 5, y + s * (H / 2 + 0.01), -D / 2, 0.024, 0.026, D - 0.06, 0.95, 0.004, o); for (let i = 0; i < 5; i++) bar(q, m, x + s * (W / 2 + 0.01), y - H / 2 + 0.1 + (i * (H - 0.2)) / 4, -D / 2, 0.026, 0.024, D - 0.06, 0.95, 0.004, o);
    // Lugs with their pin holes at the joint, a trunnion to lift and turn it by.
    for (const e of [-1, 1]) q.add(m, plate([[0, -0.05], [0.07, -0.05], ...arc(0.05, -Q, Q, 8).map(([u, v]): V2 => [0.07 + u, v]), [0, 0.05]], 0.034, { back: true, c: 0.005, holes: [arc(0.019, 0, 2 * PI, 12).slice(0, 12).map(([u, v]): V2 => [0.072 + u, v])] }).rotateZ(s > 0 ? 0 : PI).translate(x + s * (W / 2), y + e * (H / 2 - 0.13), -0.002), { shade: 0.9, ...o });
    q.add('castSteel', turn([[0, 0], [0.062, 0], [0.062, 0.016], [0.034, 0.02], [0.034, 0.1], [0.044, 0.104], [0.044, 0.12], [0, 0.12]], 18).rotateZ(-s * Q).translate(x + s * (W / 2), y, -D / 2), { shade: 0.6, wear: 1.4 });
  }
  bar(q, m, x, y, -D + 0.01, W - 0.02, H - 0.02, 0.014, 0.45, 0.002);
  for (const [dx, k] of [[-0.3, 1], [0.05, 2], [0.32, 4]] as const) q.decal({ kind: 'rust', w: 0.3, h: 0.22, seed: k % 3, strength: 0.9 }, x + dx, y - (H / 2 + 0.002), -D / 2, 0, Q);
  const u = W / 2 - t, v = H / 2 - t, edge: V2[] = [];
  for (const [a, c] of [[[-u, -v], [u, -v]], [[u, -v], [u, v]], [[u, v], [-u, v]], [[-u, v], [-u, -v]]] as [V2, V2][]) for (let i = 0; i < 12; i++) { const k = i / 12, in_ = 0.004 + 0.016 * hash(seed, i, a[0], a[1]); edge.push([x + (a[0] + (c[0] - a[0]) * k) * (1 - in_ / u), y + (a[1] + (c[1] - a[1]) * k) * (1 - in_ / v)]); }
  q.add('mouldSand', plate(ccw(edge), 0.003, { back: true, c: 0, holes: [outline(true, flip)] }), { shade: 1, wear: 0 }); q.add('mouldSand', half(true, flip, (deep) => 0.95 - 2.6 * deep), { shade: 1, wear: 0 });
  // The edges crumbled where the pattern was drawn and the box was knocked.
  for (let i = 0; i < 46; i++) { const k = hash(seed, i, 5), s = i % 4, a = i % 2 ? 1 : -1, px = s < 2 ? x + a * (u - 0.02 * hash(i, 1)) : x + (k * 2 - 1) * u, py = s < 2 ? y + (k * 2 - 1) * v : y + a * (v - 0.02 * hash(i, 2)); q.add('mouldSand', ball(pick(0.006, 0.014, seed, i), 6, 4).scale(1.2, 1, 0.7).translate(px, py, 0.002), { shade: pick(0.8, 1.3, i), wear: 0 }); }
  return q;
}
/** The elbow in grey iron: joint line round its back, drilled flanges, the runner sawn off short. */
function elbow() {
  const q = new Part(), m: Paint = 'castSteel', o = { shade: 0.4, wear: 1 };
  q.add(m, tube(spine.map(([x, y]): V3 => [x, y, 0]), r, 26), o);
  const holes = [arc(r - 0.03, 0, 2 * PI, 24).slice(0, 24), ...Array.from({ length: 8 }, (_, i): V2[] => { const a = (i + 0.5) * PI / 4; return arc(0.0125, 0, 2 * PI, 8).slice(0, 8).map(([u, v]): V2 => [u + 0.152 * cos(a), v + 0.152 * sin(a)]); })], ring = () => plate(arc(RF, 0, 2 * PI, 40).slice(0, 40), T, { back: true, c: 0.006, holes });
  q.add(m, ring().rotateY(-Q).translate(-S - T, R, 0), { shade: 0.55, wear: 1.6 }); q.add(m, ring().rotateX(Q).translate(R, -S - T, 0), { shade: 0.55, wear: 1.6 });
  q.add('black', turn([[0, 0], [r - 0.029, 0]], 24).rotateZ(Q).translate(-S - T + 0.045, R, 0), { shade: 0.6, wear: 0 });
  for (const [x, y, rz] of [[-S + 0.004, R, Q], [R, -S + 0.004, 0]] as const) q.add(m, turn([[r + 0.026, 0], [r + 0.008, 0.01], [r - 0.002, 0.03]], 26, { soft: true }).rotateZ(rz === 0 ? 0 : -Q).translate(x, y, 0), o);
  const k = Math.SQRT1_2, a = R + r - 0.02; q.add(m, turn([[0.06, 0], [0.042, 0.03], [0.036, 0.09], [0, 0.09]], 18).rotateZ(-PI / 4).translate(a * k, a * k, 0), o); q.add('cutSteel', turn([[0, 0.0905], [0.035, 0.0905]].reverse() as unknown as V2[], 18).rotateZ(-PI / 4).translate(a * k, a * k, 0), { shade: 0.8 });
  for (const rad of [R + r, R - r]) q.add(m, tube([...(rad > R ? [[-S, R + r, 0] as V3] : [[-S, R - r, 0] as V3]), ...arc(rad, Q, 0, 14).map(([x, y]): V3 => [x, y, 0]), [rad > R ? R + r : R - r, -S, 0]], 0.0035, 5), { shade: 0.6, wear: 1.5 });
  return q;
}

/** `at` is the table's place: x along the wall, y from the deck, z out of it. Takes 2.7 m of wall and stands 1.25 out. */
export function splitMould(b: LevelBuilder, at: Matrix4, red: string) {
  const q = new Part(), W = 2.72, D = 1.14, H = 0.66, z0 = 0.66, top = H + 0.006;
  bar(q, 'steelDark', 0, H - 0.02, z0, W, 0.04, D, 0.75, 0.006, { wear: 1.6 }); for (const s of [-1, 1]) { bar(q, 'hullBlack', 0, H - 0.05, z0 + s * (D / 2 - 0.02), W, 0.11, 0.05, 1.1); bar(q, 'hullBlack', s * (W / 2 - 0.02), H - 0.05, z0, 0.05, 0.11, D - 0.1, 1.1); }
  for (const x of [-W / 2 + 0.1, 0.05, W / 2 - 0.1]) for (const s of [-1, 1]) { const z = z0 + s * (D / 2 - 0.1); bar(q, 'hullBlack', x, 0.3, z, 0.13, 0.6, 0.13, 1.1, 0.008); bar(q, 'castDark', x, 0.014, z, 0.24, 0.028, 0.22, 1); for (const y of [0.16, 0.52]) q.add('steel', hexBolt(0.02).translate(x, y, z + 0.066), { shade: 0.8 }); }
  for (const s of [-1, 1]) { bar(q, 'hullBlack', 0, 0.16, z0 + s * (D / 2 - 0.1), W - 0.3, 0.07, 0.05, 1); for (const e of [-1, 1]) q.add('hullBlack', box(0.05, 0.62, 0.03, 0.004).rotateZ(e * 1.02).translate(e * 0.62, 0.36, z0 + s * (D / 2 - 0.1)), { shade: 1.05, wear: 0.5 }); }
  // The pattern: red lacquer under, pale laminated joint up, tipped to the room on a wedge.
  const px = -1.06, tip = -Q + 0.3, p = new Part();
  for (let k = 0; k < 7; k++) { const f = new Faces(), a = -r + (2 * r * k) / 7, c = a + (2 * r) / 7 - 0.0015, line = (o: number): V2[] => [[-S, R + o], ...arc(R + o, Q, 0, 14), [R + o, -S]], lo = line(a), hi = line(c); for (let i = 1; i < lo.length; i++) { const v = ([x, y]: V2): V3 => [x, y, 0.0015]; f.flat(v(lo[i - 1]!), v(lo[i]!), v(hi[i]!), v(hi[i - 1]!), [[0, i * 0.05 - 0.05], [0, i * 0.05], [0.03, i * 0.05], [0.03, i * 0.05 - 0.05]]); } p.add('paleTimber', f.build(), { shade: pick(0.62, 0.84, k, 3), slide: [k * 0.31, 0], wear: 0 }); }
  for (const [x, y, w, h] of [[-S - T / 2, R, T, RF * 2], [R, -S - T / 2, RF * 2, T]] as const) p.add('paleTimber', box(w - 0.002, h - 0.002, 0.003, 0).translate(x, y, 0), { shade: 0.62, wear: 0 });
  for (const [x, y] of [[-0.04, R], [R, -0.04]] as const) { p.add('brass', turn([[0, -0.01], [0.021, -0.01], [0.021, 0.075], [0.016, 0.085], [0, 0.085]], 16).rotateX(Q).translate(x, y, 0), { shade: 0.95 }); p.add('black', turn([[0.021, 0], [0.027, 0]], 16).rotateX(Q).translate(x, y, 0.0022), { shade: 0.8, wear: 0 }); }
  p.decal({ kind: 'stencil', text: 'E-200', size: 0.05, color: 0x2a1408, worn: 0.1 }, 0.2, 0.24, 0.004, 0, 0);
  const lacquer = half(false), put = (o: G) => o.rotateX(tip).rotateY(0.14).translate(px - 0.18, top + 0.21, 0.78); b.geo(red, put(lacquer).applyMatrix4(at), { castShadow: false, ownRoom: true });
  const pm = at.clone().identity().makeRotationX(tip).premultiply(at.clone().identity().makeRotationY(0.14)).setPosition(px - 0.18, top + 0.21, 0.78); q.mergeAt(p, pm);
  q.add('storeTimber', plate([[0, 0], [0.3, 0], [0.3, 0.13], [0, 0.02]], 0.4, { back: true, c: 0.004 }).rotateY(Q).translate(px + 0.2, top, 0.86), { shade: 0.8 });
  // The box, opened like a book on its back edge and propped.
  const mx = -0.12, lie = new Part(), up = new Part(); lie.merge(flask(-1, 1)); up.merge(flask(1, 2));
  q.merge(lie, mx - 0.165, top + 0.242, 0.63, 0, -Q); q.merge(up, mx - 0.165, top + 0.525, 0.345, 0, -0.2);
  for (const s of [-1, 1]) { const x = mx + s * 0.555; q.add('steelDark', box(0.045, 0.62, 0.016, 0.003).rotateX(-0.62).translate(x, top + 0.49, 0.46), { shade: 1.1 }); for (const [y, z] of [[0.245, 0.64], [0.735, 0.285]] as const) q.add('steel', hexBolt(0.022).rotateY(s * Q).translate(x + s * 0.01, top + y, z), { shade: 0.85 }); }
  // The casting, stood on its flange across two timbers.
  const cx = 0.98; for (const s of [-1, 1]) bar(q, 'storeTimber', cx + 0.087, top + 0.035, 0.869 + s * 0.11, 0.46, 0.07, 0.09, 0.75, 0.004); q.merge(elbow(), cx - 0.2, top + 0.07 + S + T, 0.78, -0.3);
  // Sand knocked loose, a trowel, a brush, a rammer, and what each thing is called.
  for (let i = 0; i < 90; i++) { const a = hash(i, 1) * 2 * PI, d = 0.48 + 0.26 * hash(i, 2) ** 2, x = mx + d * 1.15 * cos(a), z = 0.72 + d * 0.92 * sin(a); if (z < 1.2 && z > 0.12) q.add('mouldSand', ball(pick(0.005, 0.016, i, 3), 6, 4).scale(1.3, 0.7, 1).translate(x, top + 0.004, z), { shade: pick(0.8, 1.25, i), wear: 0 }); }
  for (const [x, z, a, c, k] of [[mx - 0.57, 0.95, 0.1, 0.13, 1], [mx + 0.58, 0.9, 0.11, 0.16, 2], [mx + 0.52, 0.4, 0.1, 0.1, 3]] as const) q.add('mouldSand', turn([[1, 0], [0.7, 0.012], [0.3, 0.028], [0, 0.032]], 14, { soft: true, flute: (t) => 1 + 0.16 * sin(t * 3 + k) + 0.09 * sin(t * 5 + 2 * k) }).scale(a, 1, c).translate(x, top, z), { wear: 0 });
  q.add('cutSteel', plate([[0, 0], [0.05, 0.035], [0.17, 0.03], [0.2, 0], [0.17, -0.03], [0.05, -0.035]], 0.004, { back: true, c: 0.001 }).rotateX(-Q).rotateY(2.7).translate(0.64, top + 0.02, 1.08), { shade: 0.85 }); q.add('steel', tube([[0.64, top + 0.02, 1.08], [0.67, top + 0.045, 1.09], [0.7, top + 0.04, 1.1]], 0.006, 6)); q.add('patternTimber', rod(0.015, 0.12, 10).rotateZ(-Q).rotateY(-0.3).translate(0.7, top + 0.04, 1.1), { shade: 0.7 });
  q.add('patternTimber', box(0.22, 0.03, 0.06, 0.006).rotateY(0.2).translate(1.05, top + 0.055, 1.12), { shade: 0.65 }); for (let i = 0; i < 18; i++) q.add('black', box(0.018, 0.045, 0.044, 0).rotateY(0.2).translate(1.05 - 0.096 * cos(0.2) + i * 0.0113 * cos(0.2), top + 0.022, 1.12 + (0.096 - i * 0.0113) * sin(0.2)), { shade: pick(0.9, 1.6, i), shadow: false }); rag(q, 1.24, top, 0.42, 0.1, 4);
  for (const [x, title] of [[px, 'PATTERN'], [mx, 'MOULD'], [cx, 'CASTING']] as const) { q.decal({ kind: 'plate', title, w: 0.3, h: 0.075 }, x, H - 0.05, z0 + D / 2 + 0.0065); for (const s of [-1, 1]) q.add('steel', hexBolt(0.007).translate(x + s * 0.17, H - 0.05, z0 + D / 2 + 0.005), { shade: 0.9 }); }
  lay(q, 'mallet', -0.72, top, 1.1, 0.3, 1.2);
  // A well-glass lamp on an arm, over the joint.
  const lx = mx - 0.1, ly = 2.34, lz = 0.78; bar(q, 'castDark', lx, ly + 0.2, 0.03, 0.14, 0.26, 0.05, 1); q.add('castDark', tube([[lx, ly + 0.26, 0.04], [lx, ly + 0.28, 0.3], [lx, ly + 0.27, lz - 0.06], [lx, ly + 0.22, lz], [lx, ly + 0.1, lz]], 0.019, 9), { shadow: false }); q.add('castDark', tube([[lx, ly + 0.1, 0.05], [lx, ly + 0.26, 0.42]], 0.012, 7), { shadow: false });
  q.add('castDark', turn([[0.075, 0], [0.085, 0.02], [0.08, 0.06], [0.04, 0.11], [0, 0.12]], 22).translate(lx, ly, lz), { shadow: false }); q.lens(turn([[0, -0.19], [0.04, -0.18], [0.058, -0.14], [0.058, 0], [0, 0]], 18, { soft: true }).translate(lx, ly, lz), 0xffe2b8, 3.2);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; q.add('steelDark', tube([[lx + 0.078 * cos(a), ly + 0.01, lz + 0.078 * sin(a)], [lx + 0.078 * cos(a), ly - 0.15, lz + 0.078 * sin(a)], [lx + 0.03 * cos(a), ly - 0.215, lz + 0.03 * sin(a)], [lx, ly - 0.22, lz]], 0.005, 5), { shadow: false }); } for (const y of [-0.05, -0.13]) q.add('steelDark', tube(Array.from({ length: 17 }, (_, i): V3 => [lx + 0.08 * cos(i * PI / 8), ly + y, lz + 0.08 * sin(i * PI / 8)]), 0.005, 5), { shadow: false });
  run(q, 'galvDark', [[lx, ly + 0.33, 0.04], [lx, ly + 1.7, 0.04]], 0.014, [[lx, ly + 0.8, 0.04], [lx, ly + 1.4, 0.04]]); q.lamp(lx + 0.05, ly - 0.35, lz + 0.35, 0xffdcb0, 9, 5); q.wash(0xffd6a4, 0.28, 3.2, 2.8, lx, 1.6, 0.03);
  q.place(b, at);
}
