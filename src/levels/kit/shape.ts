// Shapes for the ring kit. Each comes in metres with uv in metres, and with a byte colour that says where it is shaded
// and which edges get rubbed (render/materials/ring.ts). Corners are one chamfer whose normals belong to the faces
// beside it ("weighted normals"): 44 triangles catch light like a rounded casting.
import * as THREE from 'three';
import { DRY, SHADE } from '../../render/materials/ring';
import { Tiered, thin, thinLoop, tiered } from '../../render/tiers';
import { cook, later, reachOf, still, unmade } from '../../render/later';

/** What the coarse version of a shape may leave out, in metres. It is drawn from about 8 m (render/tiers.ts). */
const COARSE = 0.007;
/** Sides a circle needs for its flats to stay within `tol` of it. */
const sides = (r: number, tol: number, least = 5) => Math.max(least, Math.ceil(Math.PI / Math.acos(1 - Math.min(0.9, tol / Math.max(r, 1e-4)))));
/** Asked for, but no more than show at arm's length. */
const enough = (seg: number, r: number) => seg <= 6 ? seg : Math.min(seg, sides(r, 0.0006, 6));

export type G = THREE.BufferGeometry;
export type V2 = readonly [number, number];
export type V3 = [number, number, number];
type P = readonly number[];

/** One corner of a face: position, normal, uv in metres, shade (1 neutral), rubbed (0..1). */
export interface Vert { p: P; n: P; uv: P; shade?: number; wear?: number }

const cross = (a: P, b: P): V3 => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const sub = (a: P, b: P): V3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
export const unit = (a: P): V3 => { const l = Math.hypot(a[0]!, a[1]!, a[2]!) || 1; return [a[0]! / l, a[1]! / l, a[2]! / l]; };

/** Collects triangles, then hands over one geometry. */
export class Faces {
  private pos: number[] = []; private nor: number[] = []; private uvs: number[] = []; private col: number[] = [];
  tri(a: Vert, b: Vert, c: Vert) {
    for (const v of [a, b, c]) {
      this.pos.push(v.p[0]!, v.p[1]!, v.p[2]!); this.nor.push(v.n[0]!, v.n[1]!, v.n[2]!); this.uvs.push(v.uv[0]!, v.uv[1]!);
      this.col.push(0, Math.min(255, Math.max(0, Math.round((v.shade ?? 1) * SHADE))), Math.round((v.wear ?? 0) * 255), DRY);
    }
  }
  /** Counter-clockwise seen from the front. */
  quad(a: Vert, b: Vert, c: Vert, d: Vert) { this.tri(a, b, c); this.tri(a, c, d); }
  /** A flat quad: its normal from its corners. */
  flat(a: P, b: P, c: P, d: P, uv: [P, P, P, P], shade: number | [number, number, number, number] = 1, wear = 0) {
    const n = unit(cross(sub(b, a), sub(c, a))), s = typeof shade === 'number' ? [shade, shade, shade, shade] : shade;
    this.quad({ p: a, n, uv: uv[0], shade: s[0], wear }, { p: b, n, uv: uv[1], shade: s[1], wear }, { p: c, n, uv: uv[2], shade: s[2], wear }, { p: d, n, uv: uv[3], shade: s[3], wear });
  }
  get empty() { return !this.pos.length; }
  build(): G {
    const g = new Tiered();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.col), 4, true));
    return g;
  }
}

export type Side = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';
/** A box with rounded-looking edges, centred. `open` faces (against a wall) are left out with their chamfers.
 * `border` darkens the outer few centimetres of the front (+z) face, where dirt gathers beside a frame. */
export function box(w: number, h: number, d: number, c = 0.01, o: BoxOptions = {}): G {
  c = Math.min(c, w * 0.4, h * 0.4, d * 0.4);
  // The farthest corner from one on the face across `a`, whose corners lie `c` in from its edges.
  const from = (a: number, b: number, e: number) => Math.max(Math.hypot(a, b - 2 * c, e - 2 * c), Math.hypot(a - c, b - c, e - 2 * c), Math.hypot(a - c, b - 2 * c, e - c));
  return later(() => tiered(cut(w, h, d, c, o), Math.max(c, COARSE), () => cut(w, h, d, 0, o)), (closely) => {
    if (closely) { const far = cornersReach(w, h, d, c, o); return [far - 1e-5, far + 1e-5]; }
    const all = [from(w, h, d), from(h, w, d), from(d, w, h)], out = o.open?.length ?? 0;
    // (beside a face left out, its neighbours run right to the edge; with three gone, all that's sure is one face, corner to corner)
    if (out) return [(out > 2 ? Math.min(Math.hypot(w, h), Math.hypot(h, d), Math.hypot(w, d)) - 3 * c : Math.hypot(w, h, d) - 4 * c) - 1e-5, Math.hypot(w, h, d) + 1e-5];
    return [Math.min(...all) - 1e-5, Math.max(...all) + 1e-5];
  });
}
/** How far a box's farthest corner lies from the first one `cut` makes, from its corners alone. */
function cornersReach(w: number, h: number, d: number, c: number, o: BoxOptions) {
  const half = [w / 2, h / 2, d / 2], open = [0, 1, 2].map((a) => [-1, 1].map((s) => !!o.open?.includes(`${s > 0 ? '+' : '-'}${'xyz'[a]}` as Side)));
  let first: number[] | null = null, far = 0;
  for (let axis = 0; axis < 3; axis++) for (const s of [0, 1]) {
    if (open[axis]![s]) continue;
    const u = (axis + 1) % 3, v = (axis + 2) % 3, bare = axis === 2 && s && o.border;
    const at = (su: number, sv: number) => { const p = [0, 0, 0]; p[axis] = (s * 2 - 1) * half[axis]!; for (const [e, t] of [[u, su], [v, sv]] as const) p[e] = (t * 2 - 1) * (half[e]! - (open[e]![t] && !bare ? 0 : c)); return p; };
    first ??= s ? at(0, 0) : at(0, 1);
    for (const su of [0, 1]) for (const sv of [0, 1]) { const p = at(su, sv); far = Math.max(far, Math.hypot(p[0]! - first[0]!, p[1]! - first[1]!, p[2]! - first[2]!)); }
  }
  return far;
}
interface BoxOptions { open?: Side[]; border?: number; wear?: number }
function cut(w: number, h: number, d: number, c: number, o: BoxOptions): G {
  const f = new Faces(), half = [w / 2, h / 2, d / 2] as const, open = new Set(o.open), wear = o.wear ?? 1;
  const uvOf = (axis: number, p: P): P => axis === 0 ? [p[2]!, p[1]!] : axis === 1 ? [p[0]!, p[2]!] : [p[0]!, p[1]!];
  const name = (axis: number, s: number) => `${s > 0 ? '+' : '-'}${'xyz'[axis]}` as Side;
  const point = (axis: number, s: number, u: number, su: number, v: number, sv: number): V3 => {
    const p: V3 = [0, 0, 0]; p[axis] = s * half[axis]!;
    p[u] = su * (half[u]! - (open.has(name(u, su)) ? 0 : c)); p[v] = sv * (half[v]! - (open.has(name(v, sv)) ? 0 : c));
    return p;
  };
  const normal = (axis: number, s: number): V3 => { const n: V3 = [0, 0, 0]; n[axis] = s; return n; };
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    if (open.has(name(axis, s))) continue;
    const u = (axis + 1) % 3, v = (axis + 2) % 3, n = normal(axis, s);
    const corner = (su: number, sv: number): Vert => { const p = point(axis, s, u, su, v, sv); return { p, n, uv: uvOf(axis, p) }; };
    const q = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    if (axis === 2 && s === 1 && o.border) {
      // Nine-slice: neutral in the middle, darker toward the frame.
      const t = Math.min(0.09, w * 0.24, h * 0.24), X = half[0] - c, Y = half[1] - c, xs = [-X, -X + t, X - t, X], ys = [-Y, -Y + t, Y - t, Y];
      const at = (i: number, j: number): Vert => {
        const p: V3 = [xs[i]!, ys[j]!, half[2]], rim = (i % 3 === 0 ? 1 : 0) + (j % 3 === 0 ? 1 : 0);
        return { p, n, uv: [p[0], p[1]], shade: 1 - o.border! * (rim ? (j === 0 ? 1.25 : j === 3 && i % 3 ? 0.55 : 0.85) : 0) };
      };
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    } else if (s > 0) f.quad(q[0]!, q[1]!, q[2]!, q[3]!); else f.quad(q[3]!, q[2]!, q[1]!, q[0]!);
  }
  if (!c) return f.build();
  // Edge chamfers, their normals borrowed from the two faces they join.
  for (let a = 0; a < 3; a++) for (const sa of [-1, 1]) {
    const e = (a + 1) % 3, r = (a + 2) % 3;
    for (const se of [-1, 1]) {
      if (open.has(name(a, sa)) || open.has(name(e, se))) continue;
      const na = normal(a, sa), ne = normal(e, se);
      const v = (onA: boolean, t: number): Vert => {
        const p = onA ? point(a, sa, e, se, r, t) : point(e, se, r, t, a, sa);
        return { p, n: onA ? na : ne, uv: uvOf(a, p), wear, shade: 1.02 };
      };
      const q = [v(true, -1), v(false, -1), v(false, 1), v(true, 1)];
      if (sa * se > 0) f.quad(q[0]!, q[1]!, q[2]!, q[3]!); else f.quad(q[3]!, q[2]!, q[1]!, q[0]!);
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    if (open.has(name(0, sx)) || open.has(name(1, sy)) || open.has(name(2, sz))) continue;
    const px = point(0, sx, 1, sy, 2, sz), py = point(1, sy, 2, sz, 0, sx), pz = point(2, sz, 0, sx, 1, sy);
    const t = [{ p: px, n: [sx, 0, 0], uv: [px[0], px[1]], wear }, { p: py, n: [0, sy, 0], uv: [py[0], py[1]], wear }, { p: pz, n: [0, 0, sz], uv: [pz[0], pz[1]], wear }];
    if (sx * sy * sz > 0) f.tri(t[0]!, t[1]!, t[2]!); else f.tri(t[0]!, t[2]!, t[1]!);
  }
  return f.build();
}

/** The least and the most two points of an outline can lie apart. */
const span = (pts: readonly P[]): [number, number] => { let m = 0; for (const p of pts) m = Math.max(m, Math.hypot(...p.map((v, i) => v - pts[0]![i]!))); return [m, m * 2]; };
/** A straight run of a cross-section [x, y], swept along z from 0 to `length`. Sharp corners get a small chamfer that
 * wears. An open section shows its right-hand side as you walk it. */
export function extrude(outline: V2[], length: number, o: ExtrudeOptions = {}): G {
  return later(() => tiered(sweep(outline, length, o, false), COARSE, o.shade ? undefined : () => sweep((o.closed ?? true) ? thinLoop(outline, COARSE * 0.7) : thin(outline, COARSE * 0.7), length, o, true)),
    () => { const s = span(outline); return [length, Math.hypot(length, s[1])]; });
}
interface ExtrudeOptions { closed?: boolean; bevel?: number; caps?: boolean; shade?: number[] }
function sweep(outline: V2[], length: number, o: ExtrudeOptions, coarse: boolean): G {
  const closed = o.closed ?? true, area = outline.reduce((s, [x, y], i) => { const [a, b] = outline[(i + 1) % outline.length]!; return s + x * b - a * y; }, 0);
  const section = closed && area < 0 ? [...outline].reverse() : outline;
  const f = new Faces(), bevel = o.bevel ?? 0.006, n = section.length;
  interface Edge { a: V2; b: V2; na: P; nb: P; wear: number; s: number }
  const edges: Edge[] = [], count = closed ? n : n - 1;
  const dir = (i: number): V2 => { const a = section[i]!, b = section[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const outward = (d: V2): P => [d[1], -d[0], 0];
  const gentle = (i: number) => { const a = dir((i - 1 + n) % n), b = dir(i), turn = a[0] * b[1] - a[1] * b[0]; return Math.abs(turn) < 0.35 && a[0] * b[0] + a[1] * b[1] > 0; };
  const trim = (i: number) => {
    if (coarse || (!closed && (i === 0 || i === n - 1)) || gentle(i)) return 0;
    const len = (j: number) => { const p = section[j % n]!, q = section[(j + 1) % n]!; return Math.hypot(q[0] - p[0], q[1] - p[1]); };
    return Math.min(bevel, len((i - 1 + n) % n) * 0.4, len(i) * 0.4);
  };
  const smoothAt = (i: number) => (closed || (i > 0 && i < n - 1)) && (coarse ? gentle(i % n) : trim(i) === 0);
  const blend = (i: number): P => { const a = outward(dir((i - 1 + n) % n)), b = outward(dir(i % n)); return unit([a[0]! + b[0]!, a[1]! + b[1]!, 0]); };
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % n, d = dir(i), ta = trim(i), tb = trim(j), a = section[i]!, b = section[j]!, normal = outward(d), s = o.shade?.[i] ?? 1;
    const A: V2 = [a[0] + d[0] * ta, a[1] + d[1] * ta], B: V2 = [b[0] - d[0] * tb, b[1] - d[1] * tb];
    edges.push({ a: A, b: B, na: smoothAt(i) ? blend(i) : normal, nb: smoothAt(j) ? blend(j) : normal, wear: 0, s });
    if (tb > 0 && (closed || j !== 0)) {
      const e = dir(j), C: V2 = [b[0] + e[0] * tb, b[1] + e[1] * tb], convex = d[0] * e[1] - d[1] * e[0] > 0;
      edges.push({ a: B, b: C, na: normal, nb: outward(e), wear: convex ? 1 : 0, s: convex ? s : s * 0.75 });
    }
  }
  let along = 0;
  for (const e of edges) {
    const w = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
    const v = (p: V2, z: number, n: P, t: number): Vert => ({ p: [p[0], p[1], z], n, uv: [z, t], shade: e.s, wear: e.wear });
    f.quad(v(e.a, length, e.na, along), v(e.a, 0, e.na, along), v(e.b, 0, e.nb, along + w), v(e.b, length, e.nb, along + w));
    along += w;
  }
  if (closed && o.caps !== false) {
    const pts = section.map(([x, y]) => new THREE.Vector2(x, y)), tris = THREE.ShapeUtils.triangulateShape(pts, []);
    for (const [z, s] of [[0, -1], [length, 1]] as const) for (const t of tris) {
      const q = t.map((i): Vert => ({ p: [pts[i]!.x, pts[i]!.y, z], n: [0, 0, s], uv: [pts[i]!.x, pts[i]!.y] }));
      const ccw = (pts[t[1]!]!.x - pts[t[0]!]!.x) * (pts[t[2]!]!.y - pts[t[0]!]!.y) - (pts[t[1]!]!.y - pts[t[0]!]!.y) * (pts[t[2]!]!.x - pts[t[0]!]!.x) > 0;
      if (ccw === s > 0) f.tri(q[0]!, q[1]!, q[2]!); else f.tri(q[0]!, q[2]!, q[1]!);
    }
  }
  return f.build();
}

type Extrude = ExtrudeOptions;
/** A section [z out, y up] run along +x, from x = 0. */
export const barX = (section: V2[], length: number, o?: Extrude) => extrude(section, length, o).rotateY(-Math.PI / 2).translate(length, 0, 0);
/** A section [x, z out] stood up along +y, from y = 0. */
export const barY = (section: V2[], height: number, o?: Extrude) => extrude(section, height, o).rotateX(Math.PI / 2).translate(0, height, 0);

/** Sweep a section [x across, d out] along a path [z, y] that lies in the plane x = 0, `d` reaching to the path's left.
 * For ring frames that climb a wall, round a corner and cross a ceiling. */
export function rib(path: V2[], section: V2[], o: RibOptions = {}): G { return later(() => ribOf(path, section, o), () => { const [lo, hi] = span(path), w = span(section)[1] * 2.5; return [lo - w, hi + w]; }); }
interface RibOptions { caps?: boolean; closed?: boolean }
function ribOf(path: V2[], section: V2[], o: RibOptions): G {
  const f = new Faces(), n = path.length, closed = !!o.closed, m = section.length;
  const dir = (i: number): V2 => { const a = path[(i + n) % n]!, b = path[(i + 1 + n) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const nodes = path.map((p, i) => {
    const d0 = closed || i > 0 ? dir(i - 1) : dir(0), d1 = closed || i < n - 1 ? dir(i) : dir(n - 2), left = (d: V2): V2 => [-d[1], d[0]];
    const a = left(d0), b = left(d1), k = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1, mid: V2 = [(a[0] + b[0]) / k, (a[1] + b[1]) / k], stretch = 1 / Math.max(0.4, mid[0] * a[0] + mid[1] * a[1]);
    return { p, mid, stretch, a, b, smooth: a[0] * b[0] + a[1] * b[1] > 0.85 };
  });
  let run = 0;
  const place = (i: number, j: number): V3 => { const q = nodes[i]!, [x, d] = section[j]!; return [x, q.p[1] + q.mid[1] * d * q.stretch, q.p[0] + q.mid[0] * d * q.stretch]; };
  const area = section.reduce((s, [x, y], i) => { const [a, b] = section[(i + 1) % m]!; return s + x * b - a * y; }, 0);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, len = Math.hypot(path[j]![0] - path[i]![0], path[j]![1] - path[i]![1]); let across = 0;
    for (let k = 0; k < m; k++) {
      const l = (k + 1) % m, [x0, d0] = section[k]!, [x1, d1] = section[l]!, w = Math.hypot(x1 - x0, d1 - d0); if (w < 1e-6) continue;
      const s = area > 0 ? 1 : -1, sx = (d1 - d0) / w * s, sd = -(x1 - x0) / w * s;
      const nor = (e: number, which: V2): P => { const q = nodes[e]!, u = q.smooth ? q.mid : which; return [sx, u[1] * sd, u[0] * sd]; };
      const v = (e: number, c: number, at: number, y: number, which: V2): Vert => ({ p: place(e, c), n: nor(e, which), uv: [y, at], wear: w < 0.03 ? 1 : 0, shade: d0 < 0.02 && d1 < 0.02 ? 0.6 : 1 });
      const A = v(i, k, run, across, nodes[i]!.b), B = v(i, l, run, across + w, nodes[i]!.b), C = v(j, l, run + len, across + w, nodes[j]!.a), D = v(j, k, run + len, across, nodes[j]!.a);
      if (s > 0) f.quad(A, B, C, D); else f.quad(A, D, C, B);
      across += w;
    }
    run += len;
  }
  if (!closed && o.caps !== false) {
    const pts = section.map(([x, y]) => new THREE.Vector2(x, y)), tris = THREE.ShapeUtils.triangulateShape(pts, []);
    for (const [i, s] of [[0, -1], [n - 1, 1]] as const) {
      const d = i ? dir(n - 2) : dir(0), nn: V3 = [0, d[1] * s, d[0] * s];
      for (const t of tris) {
        const q = t.map((k): Vert => ({ p: place(i, k), n: nn, uv: [section[k]![0], section[k]![1]] })), c = cross(sub(q[1]!.p, q[0]!.p), sub(q[2]!.p, q[0]!.p));
        if (c[0] * nn[0] + c[1] * nn[1] + c[2] * nn[2] > 0) f.tri(q[0]!, q[1]!, q[2]!); else f.tri(q[0]!, q[2]!, q[1]!);
      }
    }
  }
  return f.build();
}
/** An arc as path points: centre, radius, from/to angles (0 = +z, 90° = +y), endpoints included. */
export const bend = (cz: number, cy: number, r: number, from: number, to: number, n = 8): V2[] =>
  Array.from({ length: n + 1 }, (_, i): V2 => { const a = from + (to - from) * i / n; return [cz + Math.cos(a) * r, cy + Math.sin(a) * r]; });

/** Turned about y from a profile of [radius, height], bottom to top on the outside. Hard corners wear.
 * `from`/`arc` for part of a turn. uv runs round (metres at the widest radius) and up the profile. */
export function turn(profile: V2[], seg = 20, o: TurnOptions = {}): G {
  const R = Math.max(...profile.map(([r]) => r)), part = (o.arc ?? Math.PI * 2) / (Math.PI * 2);
  if (!o.flute) seg = Math.min(seg, Math.max(1, Math.ceil(enough(Math.round(seg / part), R) * part)));
  return later(() => tiered(lathe(profile, seg, o), COARSE, o.flute || o.shade ? undefined : () => lathe(thin(profile, COARSE), Math.min(seg, Math.max(1, Math.ceil(sides(R, COARSE) * part))), o)), () => {
    // Corner by corner, which is still a hundredth of the work of making it.
    const from = o.from ?? 0, arc = o.arc ?? Math.PI * 2, wide = (j: number, a: number) => profile[j]![0] * (o.flute ? o.flute(a, j) : 1), r0 = wide(0, from), y0 = profile[0]![1];
    let far = 0;
    if (o.flute) { for (let k = 0; k <= seg; k++) { const a = arc * k / seg, c = Math.cos(a); for (let j = 0; j < profile.length; j++) { const r = wide(j, from + a); far = Math.max(far, r0 * r0 + r * r - 2 * r0 * r * c + (profile[j]![1] - y0) ** 2); } } }
    else { let c = 1; for (let k = 0; k <= seg; k++) c = Math.min(c, Math.cos(arc * k / seg)); for (const [r, y] of profile) far = Math.max(far, r0 * r0 + r * r - 2 * r0 * r * c + (y - y0) ** 2); }
    return [Math.sqrt(far) - 1e-5, Math.sqrt(far) + 1e-5];
  });
}
interface TurnOptions { from?: number; arc?: number; soft?: boolean; shade?: number[]; flute?: (a: number, i: number) => number }
function lathe(profile: V2[], seg: number, o: TurnOptions): G {
  const f = new Faces(), from = o.from ?? 0, arc = o.arc ?? Math.PI * 2, R = Math.max(...profile.map(([r]) => r)), n = profile.length;
  const normal = (i: number): V2 => { const [r0, y0] = profile[i]!, [r1, y1] = profile[i + 1]!, l = Math.hypot(r1 - r0, y1 - y0) || 1; return [(y1 - y0) / l, -(r1 - r0) / l]; };
  let along = 0;
  for (let i = 0; i < n - 1; i++) {
    const own = normal(i), prev = i ? normal(i - 1) : own, next = i < n - 2 ? normal(i + 1) : own;
    const join = (a: V2, b: V2): V2 => { const d = a[0] * b[0] + a[1] * b[1]; if (!o.soft && d < 0.75) return own; const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    const n0 = join(prev, own), n1 = join(own, next), [r0, y0] = profile[i]!, [r1, y1] = profile[i + 1]!, w = Math.hypot(r1 - r0, y1 - y0);
    // A short facet between two hard ones is a chamfer: it gets rubbed.
    const wear = w < 0.02 && n > 3 ? 1 : 0, shade = o.shade?.[i] ?? 1;
    for (let k = 0; k < seg; k++) {
      const v = (t: number, r: number, y: number, m: V2, j: number): Vert => {
        const a = from + arc * t / seg, rr = o.flute ? r * o.flute(a, j) : r;
        return { p: [Math.cos(a) * rr, y, -Math.sin(a) * rr], n: [Math.cos(a) * m[0], m[1], -Math.sin(a) * m[0]], uv: [arc * t / seg * R, along + (j > i ? w : 0)], wear, shade };
      };
      if (r0 < 1e-5) f.tri(v(k + 0.5, r0, y0, n0, i), v(k + 1, r1, y1, n1, i + 1), v(k, r1, y1, n1, i + 1));
      else if (r1 < 1e-5) f.tri(v(k, r0, y0, n0, i), v(k + 1, r0, y0, n0, i), v(k + 0.5, r1, y1, n1, i + 1));
      else f.quad(v(k, r0, y0, n0, i), v(k + 1, r0, y0, n0, i), v(k + 1, r1, y1, n1, i + 1), v(k, r1, y1, n1, i + 1));
    }
    along += w;
  }
  return f.build();
}
/** A capped cylinder standing on y = 0. */
export const rod = (r: number, h: number, seg = 12, c = Math.min(0.006, r * 0.25)) =>
  turn([[0, 0], [r - c, 0], [r, c], [r, h - c], [r - c, h], [0, h]], seg);
export const ball = (r: number, seg = 14, rings = 8) =>
  turn(Array.from({ length: rings + 1 }, (_, i): V2 => { const a = -Math.PI / 2 + Math.PI * i / rings; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; }), seg, { soft: true });

/** Parallel-transported frames along a line of points. */
export function frames(points: P[]) {
  const T = points.map((_, i) => unit(sub(points[Math.min(points.length - 1, i + 1)]!, points[Math.max(0, i - 1)]!)));
  let N = unit(cross(T[0]!, Math.abs(T[0]![1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  return points.map((p, i) => {
    const t = T[i]!, d = N[0] * t[0] + N[1] * t[1] + N[2] * t[2];
    N = unit([N[0] - t[0] * d, N[1] - t[1] * d, N[2] - t[2] * d]);
    return { p, t, n: N, b: cross(t, N) };
  });
}
/** A round tube through points already dense enough to be smooth. uv: along (v), round (u) in metres.
 * `shade` as a function of angle's downness makes undersides darker. */
export function tube(points: P[], r: number | ((t: number) => number), seg = 12, o: TubeOptions = {}): G {
  return later(() => tubeOf(points, r, seg, o), (closely) => {
    if (closely) { const far = ringsReach(points, r, seg); return [far - 1e-5, far + 1e-5]; }
    const [lo, hi] = span(points); if (typeof r === 'number') return [lo - r * 2, hi + r * 2];
    let l = 0, w = 0; const at = points.map((p, i) => l += i ? Math.hypot(...sub(p, points[i - 1]!)) : 0); for (const a of at) w = Math.max(w, r(a / (l || 1)));
    return [lo - w - r(0), hi + w + r(0)]; });
}
/** How far a tube's farthest corner lies from the first one `hoseOf` makes, without its faces. */
function ringsReach(points: P[], r: number | ((t: number) => number), seg: number) {
  points = distinct(points); seg = enough(seg, typeof r === 'number' ? r : r(0.5));
  const F = frames(points), at = [0]; for (let i = 1; i < points.length; i++) at.push(at[i - 1]! + Math.hypot(...sub(points[i]!, points[i - 1]!)));
  const total = at.at(-1)! || 1, first = F[0]!, r0 = typeof r === 'number' ? r : r(0), x0 = first.p[0]! + first.n[0] * r0, y0 = first.p[1]! + first.n[1] * r0, z0 = first.p[2]! + first.n[2] * r0; let far = 0;
  F.forEach(({ p, n, b }, i) => {
    const rr = typeof r === 'number' ? r : r(at[i]! / total);
    for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a) * rr, s = Math.sin(a) * rr; far = Math.max(far, (p[0]! + n[0] * c + b[0] * s - x0) ** 2 + (p[1]! + n[1] * c + b[1] * s - y0) ** 2 + (p[2]! + n[2] * c + b[2] * s - z0) ** 2); }
  });
  return Math.sqrt(far);
}
/** Two points in one place have no direction: their normals come out as nothing, and one such pixel blackens the frame. */
const distinct = (points: P[]) => points.filter((q, i) => !i || Math.hypot(...sub(q, points[i - 1]!)) > 1e-5);
function tubeOf(points: P[], r: number | ((t: number) => number), seg: number, o: TubeOptions): G {
  points = distinct(points);
  const big = typeof r === 'number' ? r : r(0.5);
  seg = enough(seg, big);
  return tiered(hoseOf(points, r, seg, o), COARSE, () => {
    if (typeof r === 'number') return hoseOf(thin(points, COARSE), r, Math.min(seg, sides(big, COARSE)), o);
    // Where it swells counts as much as where it bends.
    const at = [0]; for (let i = 1; i < points.length; i++) at.push(at[i - 1]! + Math.hypot(...sub(points[i]!, points[i - 1]!)));
    const all = at.at(-1)! || 1, kept = thin(points.map((p, i) => [p[0]!, p[1]!, p[2]!, r(at[i]! / all)]), COARSE);
    const len = [0]; for (let i = 1; i < kept.length; i++) len.push(len[i - 1]! + Math.hypot(...sub(kept[i]!, kept[i - 1]!)));
    let k = 0; const radius = (t: number) => { const s = t * len.at(-1)!; k = 0; while (k < len.length - 1 && len[k + 1]! <= s + 1e-6) k++; return kept[k]![3]!; };
    return hoseOf(kept.map((p) => p.slice(0, 3)), radius, Math.min(seg, sides(big, COARSE)), o, big);
  });
}
interface TubeOptions { caps?: boolean; swap?: boolean; /** The lining of a bore: seen from within, not from outside. */ inside?: boolean }
function hoseOf(points: P[], r: number | ((t: number) => number), seg: number, o: TubeOptions, wide?: number): G {
  const f = new Faces(), F = frames(points), radius = typeof r === 'number' ? () => r : r, last = F.length - 1;
  const at: number[] = [0]; for (let i = 1; i <= last; i++) at.push(at[i - 1]! + Math.hypot(...sub(points[i]!, points[i - 1]!)));
  const total = at[last]! || 1, big = wide ?? radius(0.5);
  const ring = (i: number, k: number): Vert => {
    const a = k / seg * Math.PI * 2, { p, n, b } = F[i]!, c = Math.cos(a), s = Math.sin(a), rr = radius(at[i]! / total);
    const m: V3 = [n[0] * c + b[0] * s, n[1] * c + b[1] * s, n[2] * c + b[2] * s];
    const uv: P = o.swap ? [at[i]!, k / seg * Math.PI * 2 * big] : [k / seg * Math.PI * 2 * big, at[i]!];
    return { p: [p[0]! + m[0] * rr, p[1]! + m[1] * rr, p[2]! + m[2] * rr], n: o.inside ? [-m[0], -m[1], -m[2]] : m, uv, shade: 0.9 + 0.1 * m[1] };
  };
  for (let i = 0; i < last; i++) for (let k = 0; k < seg; k++) {
    if (o.inside) f.quad(ring(i, k + 1), ring(i, k), ring(i + 1, k), ring(i + 1, k + 1));
    else f.quad(ring(i, k), ring(i, k + 1), ring(i + 1, k + 1), ring(i + 1, k));
  }
  if (o.caps) for (const [i, s] of [[0, -1], [last, 1]] as const) {
    const { p, t } = F[i]!, n: V3 = [t[0] * s, t[1] * s, t[2] * s], c: Vert = { p, n, uv: [0, 0] };
    for (let k = 0; k < seg; k++) { const a = { ...ring(i, k), n }, b = { ...ring(i, k + 1), n }; if (s > 0) f.tri(c, a, b); else f.tri(c, b, a); }
  }
  return f.build();
}

/** A flat plate cut to an outline of [x, y], front face toward +z, thickness d behind it, with holes. */
export function plate(corners: V2[], d: number, o: PlateOptions = {}): G {
  const across = (h: V2[]) => { const x = h.map((p) => p[0]), y = h.map((p) => p[1]); return Math.min(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)); };
  return later(() => tiered(stamp(corners, d, o), Math.max(COARSE, Math.min(o.c ?? 0.006, d * 0.45)), () =>
    stamp(thinLoop(corners, COARSE * 0.7), d, { ...o, c: 0, holes: o.holes?.filter((h) => across(h) > 0.022).map((h) => thinLoop(h, COARSE * 0.7)) })),
  // Its first triangle may start at any corner, and from the worst of them the farthest is only half the span away.
  () => { const [lo, hi] = span(corners), e = 4 * (o.c ?? 0.006); return [lo / 2 - e, hi + d + e]; });
}
interface PlateOptions { holes?: V2[][]; c?: number; back?: boolean }
function stamp(corners: V2[], d: number, o: PlateOptions): G {
  const area = (r: V2[]) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]!; return s + x * b - a * y; }, 0) / 2;
  const outline = corners.filter(([x, y], i) => { const [a, b] = corners[(i + 1) % corners.length]!; return Math.hypot(a - x, b - y) > 0.004; });
  if (outline.length < 3 || Math.abs(area(outline)) < 1e-4) return new Faces().build();
  const face = (area(outline) < 0 ? [...outline].reverse() : [...outline]).map(([x, y]) => new THREE.Vector2(x, y));
  const holes = (o.holes ?? []).map((h) => (area(h) > 0 ? [...h].reverse() : [...h]).map(([x, y]) => new THREE.Vector2(x, y)));
  const f = new Faces(), c = Math.min(o.c ?? 0.006, d * 0.45), all = [face, ...holes];
  const inset = (r: THREE.Vector2[], k: number) => r.map((p, i) => {
    const a = r[(i - 1 + r.length) % r.length]!, b = r[(i + 1) % r.length]!, u = p.clone().sub(a).normalize(), v = b.clone().sub(p).normalize();
    const n1 = new THREE.Vector2(-u.y, u.x), n2 = new THREE.Vector2(-v.y, v.x), m = n1.clone().add(n2).normalize();
    return p.clone().addScaledVector(m, k / Math.max(0.3, m.dot(n1)));
  });
  // Which way a square is split can hang on the last bit of a sine, and Node's isn't Chrome's: split it from rounded corners,
  // or the level's bake is refused (scripts/playtests/bake.js).
  const tops = c ? all.map((r) => inset(r, c)) : all, pts = tops.flat(), even = tops.map((r) => r.map((p) => new THREE.Vector2(Math.round(p.x * 1e5) / 1e5, Math.round(p.y * 1e5) / 1e5)));
  const tris = THREE.ShapeUtils.triangulateShape(even[0]!, even.slice(1));
  for (const t of tris) {
    const q = t.map((i): Vert => ({ p: [pts[i]!.x, pts[i]!.y, 0], n: [0, 0, 1], uv: [pts[i]!.x, pts[i]!.y] }));
    f.tri(q[0]!, q[1]!, q[2]!);
    if (o.back) { const r = t.map((i): Vert => ({ p: [pts[i]!.x, pts[i]!.y, -d], n: [0, 0, -1], uv: [pts[i]!.x, pts[i]!.y] })); f.tri(r[0]!, r[2]!, r[1]!); }
  }
  all.forEach((r, k) => {
    const top = tops[k]!; let run = 0;
    r.forEach((a, i) => {
      const j = (i + 1) % r.length, b = r[j]!, ta = top[i]!, tb = top[j]!, l = a.distanceTo(b), n: V3 = [(b.y - a.y) / l, -(b.x - a.x) / l, 0];
      const v = (p: THREE.Vector2, z: number, m: V3, s: number, wear = 0): Vert => ({ p: [p.x, p.y, z], n: m, uv: [run + s, z], wear, shade: wear ? 1 : 0.9 });
      if (c) f.quad(v(a, -c, n, 0, 1), v(b, -c, n, l, 1), v(tb, 0, [0, 0, 1], l, 1), v(ta, 0, [0, 0, 1], 0, 1));
      f.quad(v(a, -d, n, 0), v(b, -d, n, l), v(b, -c, n, l), v(a, -c, n, 0));
      run += l;
    });
  });
  return f.build();
}

/** Join shapes that share a paint. */
export function join(...parts: G[]): G {
  if (!parts.some(unmade)) return joinNow(parts);
  const now = parts.map(still);
  // Two corners far apart can't both be near the first.
  return later(() => joinNow(now.map(cook)), () => [Math.max(0, ...parts.slice(0, 40).map((g) => reachOf(g)?.[0] ?? 0)) / 2, Infinity]);
}
function joinNow(parts: G[]): G {
  const out = new Tiered(), low = parts.map((g) => g instanceof Tiered ? g.coarse : null).filter((g) => g !== null);
  fuse(parts, out);
  if (low.length) fuse(low, out.coarse = new THREE.BufferGeometry());
  for (const g of parts) if (g instanceof Tiered && g.pieces.length) out.pieces.push(...g.pieces); else out.pieces.push({ n: g.getAttribute('position').count, m: 0, until: Infinity });
  return out;
}
function fuse(parts: G[], out: G) {
  let n = 0; for (const g of parts) n += g.getAttribute('position').count;
  const P3 = new Float32Array(n * 3), N3 = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Uint8Array(n * 4);
  let at = 0;
  for (const g of parts) {
    P3.set(g.getAttribute('position').array, at * 3); N3.set(g.getAttribute('normal').array, at * 3); U.set(g.getAttribute('uv').array, at * 2); C.set(g.getAttribute('color').array, at * 4);
    at += g.getAttribute('position').count;
  }
  out.setAttribute('position', new THREE.BufferAttribute(P3, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N3, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
}
/** Move a shape: turn about x, then y, then z off the axes, then translate. Changes and returns it. */
export function move(g: G, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): G {
  if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
}
/** A cylinder-like shape standing on +y, laid along a → b. */
export function along(g: G, a: P, b: P): G {
  const d = new THREE.Vector3(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!).normalize();
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(a[0]!, a[1]!, a[2]!);
}
