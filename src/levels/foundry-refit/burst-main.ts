// The brine main that split along the pipe gallery's wall. The water that came out of it is the wall of ice under it, and
// the crew who came to clamp it left the clamp on the deck.
import { Matrix4, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { quads, type Quad } from '../shared/blockout-round';
import { fringe, glaze, puddle, rime, skirt } from '../kit/ice';
import { collidersOnly, hash, Part, pick } from '../kit/paint';
import { Pipe, pipe, support, valve, wallGland } from '../kit/pipes';
import { ball, box, Faces, plate, rod, turn, type V2, type Vert } from '../kit/shape';
import { tunnel } from './layout';

const { PI, sin, cos, hypot, abs, min, max } = Math;
/** The gallery's deck. The ramp climbs from rib 29, the pipes don't. */
const DECK = -6;
/** A place on a wall of the gallery: `i` counts ribs and may fall between two, `off` is metres out of the tile. */
function spot(side: 0 | 1, i: number, off: number, y: number): V3 {
  const k = min(tunnel.length - 2, Math.floor(i)), f = i - k, rib = (n: number): [number, number] => { const r = tunnel[n]!, [u, v] = side ? [r.right, r.left] : [r.left, r.right], l = hypot(v[0] - u[0], v[1] - u[1]); return [u[0] + ((v[0] - u[0]) * off) / l, u[1] + ((v[1] - u[1]) * off) / l]; };
  const a = rib(k), c = rib(k + 1);
  return [a[0] + (c[0] - a[0]) * f, DECK + y, a[1] + (c[1] - a[1]) * f];
}
const inward = (side: 0 | 1, i: number): V3 => { const a = spot(side, i, 0, 0), c = spot(side, i, 1, 0); return [c[0] - a[0], 0, c[2] - a[2]]; };
/** Where a pipe passes nearest to a place. */
const beside = (line: Pipe, [x, , z]: V3) => { let best = 0, near = Infinity; for (let s = 0; s <= line.length; s += 0.02) { const q = line.station(s).at, d = hypot(q[0] - x, q[2] - z); if (d < near) { near = d; best = s; } } return best; };

/** A run's corners: out of the wall at `from`, along past every rib, into the wall at `to`. */
export function galleryRun(side: 0 | 1, off: number, y: number, from: number, to: number): V3[] {
  const ribs = Array.from({ length: Math.floor(to) - Math.ceil(from) + 1 }, (_, k) => Math.ceil(from) + k).filter((i) => i - from > 0.2 && to - i > 0.2);
  return [spot(side, from, -0.06, y), spot(side, from, off, y), ...ribs.map((i) => spot(side, i, off, y)), spot(side, to, off, y), spot(side, to, -0.06, y)];
}
export function glands(p: Part, side: 0 | 1, y: number, r: number, from: number, to: number) { for (const i of [from, to]) wallGland(p, spot(side, i, 0, y), inward(side, i), r); }

/** A guard you never see along both walls: without it the player's eye goes inside the pipes. It tapers in, so nobody snags on its ends. */
function guard(b: LevelBuilder) {
  const faces: Quad[] = [], reach = [[23.05, 0], [23.9, 0.3], [25, 0.3], [26, 0.3], [27, 0.3], [28, 0.3], [29.35, 0.3], [30, 0]] as const;
  for (const side of [0, 1] as const) for (let k = 1; k < reach.length; k++) {
    const [u, v] = [reach[k - 1]!, reach[k]!], at = ([i, off]: readonly [number, number], y: number) => spot(side, i, off, y);
    const face: Quad = [at(u, 4), at(v, 4), at(v, -0.1), at(u, -0.1)];
    faces.push(side ? [face[1], face[0], face[3], face[2]] as Quad : face);
  }
  collidersOnly(b, () => blockMesh(b, 'cover', quads(faces)));
}

/** The length that burst: a pipe along x, its front torn open along the seam and the lips pushed out by what came through. */
function burst(q: Part, r: number, L: number) {
  const outer = new Faces(), inner = new Faces(), rim = new Faces(), n = 30, m = 34;
  // Half the slit's width in radians, ragged, and not the same above and below.
  const open = (u: number, s: number) => 0.86 * max(0, sin(PI * min(1, max(0, (u - 0.07) / 0.86)))) ** 0.8 * (0.82 + 0.34 * hash(Math.round(u * n), s, 3)) + 0.012;
  const at = (i: number, k: number, back: number): Vert => {
    const u = i / n, lo = open(u, 1) + 0.16, hi = 2 * PI - open(u, 2) + 0.16, a = lo + ((hi - lo) * k) / m, lip = min(a - lo, hi - a), w = open(u, 1);
    const R = r - back + 0.075 * min(1, w * 1.3) * Math.exp(-((lip / 0.34) ** 2)) + 0.02 * w * Math.exp(-((lip / 0.9) ** 2));
    // Angle 0 faces the tunnel, a little downward, and grows over the top.
    const t = a - 0.34, sign = back ? -1 : 1, dull = back ? 0.25 : 1 - 0.35 * Math.exp(-((lip / 0.2) ** 2));
    return { p: [(u - 0.5) * L, R * sin(t), R * cos(t)], n: [0, sign * sin(t), sign * cos(t)], uv: [u * L, a * r], shade: dull, wear: back ? 0 : 0.5 + 0.5 * Math.exp(-((lip / 0.25) ** 2)) };
  };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) {
      outer.quad(at(i, k, 0), at(i + 1, k, 0), at(i + 1, k + 1, 0), at(i, k + 1, 0));
      inner.quad(at(i, k + 1, 0.011), at(i + 1, k + 1, 0.011), at(i + 1, k, 0.011), at(i, k, 0.011));
    }
    for (const [k, turned] of [[0, 1], [m, 0]] as const) {
      const [a, c, d, e] = [at(i, k, 0), at(i + 1, k, 0), at(i + 1, k, 0.011), at(i, k, 0.011)].map((v) => v.p as V3), uv: [V2, V2, V2, V2] = [[0, 0], [0.03, 0], [0.03, 0.01], [0, 0.01]];
      if (turned) rim.flat(e!, d!, c!, a!, uv, 1.2, 1); else rim.flat(a!, c!, d!, e!, uv, 1.2, 1);
    }
  }
  q.add('steelDark', outer.build(), { frost: 0.34 }); q.add('black', inner.build()); q.add('cutSteel', rim.build());
}

/** Half of a repair sleeve: a cast shell with two ribs, an ear down each side and its rubber still in it. */
function halfSleeve(r: number, L: number, studs: boolean) {
  const q = new Part(), arc = (R: number, back = false) => Array.from({ length: 15 }, (_, k): V2 => { const a = (PI * (back ? 14 - k : k)) / 14; return [cos(a) * R, sin(a) * R]; });
  const t = r + 0.032;
  q.add('castGrey', plate([...arc(t), ...arc(r, true)], L, { back: true, c: 0.004 }).translate(0, 0, L / 2), { shade: 0.85, wear: 1.4 });
  q.add('rubber', plate([...arc(r), ...arc(r - 0.012, true)], L * 0.84, { back: true, c: 0 }).translate(0, 0, L * 0.42));
  for (const z of [-0.36, 0, 0.36]) q.add('castGrey', plate([...arc(t + 0.022), ...arc(t - 0.004, true)], 0.03, { back: true, c: 0.004 }).translate(0, 0, z * L + 0.015), { shade: 0.95, wear: 1.5 });
  for (const s of [-1, 1]) {
    q.add('castGrey', box(0.085, 0.034, L, 0.006).translate(s * (t + 0.034), 0.017, 0), { shade: 0.85, wear: 1.5 });
    for (const z of [-0.33, 0, 0.33]) {
      if (studs) q.add('stainless', rod(0.011, 0.19, 10).translate(s * (t + 0.04), -0.0, z * L));
      q.add('cutSteel', rod(0.021, 0.02, 6).rotateY(z * 9).translate(s * (t + 0.04), 0.034 + (studs ? 0.02 * hash(z, s) : 0), z * L));
    }
  }
  return q;
}

/** An open-jawed spanner flat on the deck, its jaws toward +x. */
function spanner(q: Part, x: number, z: number, ry: number) {
  const tool = new Part(), jaw = (c: number, R: number, way: 1 | -1): V2[] => { const g = R * 0.5, out: V2[] = []; for (let k = 0; k <= 12; k++) { const a = 0.52 + ((2 * PI - 1.04) * k) / 12; out.push([c + way * cos(a) * R, way * sin(a) * R]); } out.push([c + way * R * 0.05, -way * g], [c + way * R * 0.05, way * g]); return out; };
  for (const [c, R, way] of [[0.2, 0.052, 1], [-0.2, 0.044, -1]] as const) tool.add('cutSteel', plate(jaw(c, R, way), 0.016, { back: true, c: 0.003 }), { wear: 1.3, shade: 0.8 });
  tool.add('cutSteel', box(0.34, 0.03, 0.012, 0.004).translate(0, 0, -0.008), { wear: 1.3, shade: 0.8 });
  q.merge(tool, x, 0.018, z, ry, -PI / 2);
}

export function burstMain(b: LevelBuilder, p: Part) {
  guard(b);
  const R = 0.125, r = 0.05, off = 0.44, low = 0.37, top = 1.64, under = 1.25;
  // Panel 27, where it went: its own frame, x along the wall, z into the tunnel.
  const a = spot(0, 26, off, top), c = spot(0, 27, off, top), dir = new Vector3(c[0] - a[0], 0, c[2] - a[2]), long = dir.length(); dir.normalize();
  const out = new Vector3(...inward(0, 26.5)), up = new Vector3(0, 1, 0), flip = new Vector3().crossVectors(up, out).dot(dir) < 0 ? -1 : 1, X = dir.clone().multiplyScalar(flip), Z = new Vector3().crossVectors(X, up);
  const L = 0.96, along = (s: number): V3 => [a[0] + dir.x * s, a[1], a[2] + dir.z * s], hole = long * 0.5, frame = (at: V3) => new Matrix4().makeBasis(X, up, Z).setPosition(...at);

  const first = galleryRun(0, off, top, 23.5, 26.4), last = galleryRun(0, off, top, 26.6, 29.4);
  const before = [...first.slice(0, -2), along(hole - L / 2)], after = [along(hole + L / 2), ...last.slice(2)];
  const one = new Pipe(before, R), two = new Pipe(after, R);
  // Sections bolt together between the ribs; the burst length has a joint at each end of its own panel's neighbours.
  const main = { paint: 'steelDark', joint: 'castGrey', frost: 0.12 } as const;
  const A = pipe(p, before, R, { ...main, at: [beside(one, spot(0, 25.5, off, top))] }), B = pipe(p, after, R, { ...main, at: [beside(two, spot(0, 27.5, off, top)), beside(two, spot(0, 28.6, off, top))] });
  const thin = pipe(p, galleryRun(0, low, under, 23.66, 29.24), r, { paint: 'steelDark', joint: 'castGrey', frost: 0.15, at: [beside(new Pipe(galleryRun(0, low, under, 23.66, 29.24), r), spot(0, 25.3, low, under)), beside(new Pipe(galleryRun(0, low, under, 23.66, 29.24), r), spot(0, 28.4, low, under))] });
  glands(p, 0, top, R, 23.5, 29.4); glands(p, 0, under, r, 23.66, 29.24);
  for (let i = 24; i <= 29; i++) {
    const back = inward(0, i).map((v) => -v) as V3, line = i < 27 ? A : B;
    support(p, line.station(beside(line, spot(0, i, off, top))), R, { kind: 'wall', reach: off - 0.24, toward: back, paint: 'castGrey', frost: 0.15 });
    support(p, thin.station(beside(thin, spot(0, i, low, under))), r, { kind: 'wall', reach: low - 0.24, toward: back, paint: 'castGrey', frost: 0.15 });
  }
  // Shut, too late: the valve that fed it.
  valve(p, A.station(beside(A, spot(0, 24.5, off, top))), R, { paint: 'castDark', wheel: 'red', size: 0.17, frost: 0.1 });

  const torn = new Part(); burst(torn, R, L);
  // It froze as it came: a plug in the mouth, then a fat roll over the lower lip that the fall hangs from.
  torn.ice(ball(1, 20, 12).scale(0.33, 0.06, 0.09).translate(0.01, -0.052, 0.04), 0.7);
  for (let k = 0; k < 9; k++) { const x = (k - 4) * 0.082, w = cos((k - 4) * 0.33); torn.ice(ball(1, 12, 8).scale(pick(0.07, 0.1, k, 1), 0.05 + 0.05 * w, 0.045 + 0.06 * w).rotateZ(pick(-0.3, 0.3, k, 2)).translate(x, -0.085 - 0.02 * w, 0.06 + 0.07 * w), pick(0.75, 0.95, k, 3)); }
  p.mergeAt(torn, frame(along(hole)));

  // Ice. Each piece hangs from the pipe it came out of: a thick fall out of the mouth, less to either side.
  const foot = (i: number): Matrix4 => { const at = spot(0, i, 0, 0), s = spot(0, Math.ceil(i), 0, 0), t = spot(0, Math.ceil(i) - 1, 0, 0), x = new Vector3(s[0] - t[0], 0, s[2] - t[2]).normalize().multiplyScalar(flip); return new Matrix4().makeBasis(x, up, new Vector3().crossVectors(x, up)).setPosition(...at); };
  for (const [i, seed] of [[25.5, 11], [26.5, 5]] as const) {
    const q = new Part(), mouth = i > 26, w = long;
    glaze(q, w * 0.95, mouth ? 1.5 : 1.25, 0, 1.58, 0.05, seed, { thick: 1 });
    if (mouth) { glaze(q, 1.06, 1.35, 0, 1.6, off + 0.06, 8, { thick: 1 }); glaze(q, 0.7, 1.2, 0.1, 1.55, off + 0.13, 3, { thick: 1 }); }
    else glaze(q, 0.7, 0.74, -flip * -0.3, 1.54, off - 0.02, 9, { thick: 0.9 });
    fringe(q, [-w / 2, top - R, off], [w / 2, top - R, off], { max: mouth ? 0.62 : 0.5, cover: mouth ? 0.95 : 0.75, seed }); fringe(q, [-w / 2, under - r, low], [w / 2, under - r, low], { max: mouth ? 0.7 : 0.42, cover: mouth ? 0.9 : 0.7, seed: seed + 1 });
    skirt(q, -w / 2, w / 2, 0, 0.05, { height: 0.46, reach: 0.56, seed });
    for (let k = 0; k < 4; k++) { const h = 0.14 + 0.4 * hash(seed, k); q.ice(turn([[0.08 + h * 0.12, 0], [0.05 + h * 0.07, h * 0.5], [0.03, h * 0.88], [0, h]], 9, { soft: true }).translate(pick(-0.6, 0.6, seed, k), 0, pick(0.3, 0.56, seed, k, 2)), 0.95); }
    p.mergeAt(q, foot(i));
  }
  const m = spot(0, 26.2, 0.96, 0.012); puddle(p, 1.35, 0.85, ...m, 7);
  // Hoar along both pipes, thick at the break and gone two ribs away.
  for (let k = 0; k < 10; k++) {
    const i = 24 + k * 0.5, far = abs(i + 0.25 - 26.5); if (far > 2.4) continue;
    const fat = 1 - far / 2.9;
    if (far > 0.3) rime(p, spot(0, i, off + 0.02, top + R * 0.86), spot(0, i + 0.5, off + 0.02, top + R * 0.86), { r: 0.052 * fat, seed: 30 + k, cover: 0.45 + 0.5 * fat, needles: 9 });
    rime(p, spot(0, i, low, under + r * 0.8), spot(0, i + 0.5, low, under + r * 0.8), { r: 0.034 * fat, seed: 50 + k, cover: 0.4 + 0.5 * fat, needles: 7 });
  }
  // The crew got as far as undoing the clamp.
  const left = new Part();
  left.merge(halfSleeve(R + 0.014, 0.4, true), 0.12, 0.062, 0.78, 0.5);
  left.merge(halfSleeve(R + 0.014, 0.4, false), -0.34, 0.186, 0.66, -0.35, 0, PI + 0.16);
  spanner(left, 0.2, 1.16, 0.4);
  p.mergeAt(left, foot(24.5));
}
