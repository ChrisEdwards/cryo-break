// Walls that aren't flat. A Surface maps (along, up) in metres to a point, and everything here lies on one: bent
// panels, quilted foil, ribs, straps. Two makers cover the ring: `drumWall` stands on any outline and may lean or
// bulge with height; `vaultWall` carries a cross-section down a corridor.
import * as THREE from 'three';
import { later } from '../../render/later';
import { tiered } from '../../render/tiers';
import { Faces, box, unit, type G, type V2, type V3, type Vert } from './shape';
import { hash, pick, Part, type Coat, type Paint } from './paint';
import { hexBolt, screw } from './panels';
import { LOTS } from './walls';
import type { Outline } from '../shared/blockout';

export interface Surface {
  /** Metres along and up. */
  length: number; height: number;
  /** The point, `lift` metres off the surface into the room. */
  at(s: number, t: number, lift?: number): V3;
  normal(s: number, t: number): V3;
}
const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (u: V3 | Vert['n'], v: V3 | Vert['n']) => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
const back = (n: V3): V3 => [-n[0], -n[1], -n[2]];
/** Adds a quad whichever way round faces `n`. */
const facingQuad = (out: Faces, [a, b, c, d]: readonly [Vert, Vert, Vert, Vert], n: V3 | Vert['n']) => {
  const g = cross(minus(c.p as V3, a.p as V3), minus(d.p as V3, b.p as V3));
  if (dot(g, n) > 0) out.quad(a, b, c, d); else out.quad(a, d, c, b);
};

/** Your own surface: `base` maps (along, up) to a point, and `facing` points roughly into the room. */
export function surface(length: number, height: number, base: (s: number, t: number) => V3, facing: (s: number, t: number) => V3): Surface {
  const normal = (s: number, t: number): V3 => {
    const e = 0.01, n = unit(cross(minus(base(s + e, t), base(s - e, t)), minus(base(s, t + e), base(s, t - e))));
    return dot(n, facing(s, t)) < 0 ? back(n) : n;
  };
  return { length, height, normal, at: (s, t, lift = 0) => { const p = base(s, t); if (!lift) return p; const n = normal(s, t); return [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift]; } };
}

export interface DrumOptions {
  /** The room is on the other side of the line. By default it is on the left as you walk the points, seen from above. */
  flip?: boolean;
  /** How far the wall comes into the room at this height above `floor`: a hump in it is a bulge overhead. */
  lean?: (up: number, along: number) => number;
}
/** A wall standing on a polyline [x, z]. Its corners are rounded over the points either side, so give a curve its
 * points (`arc` in run.ts makes them). */
export function drumWall(line: Outline, floor: number, height: number, o: DrumOptions = {}): Surface {
  const sums = [0]; for (let i = 1; i < line.length; i++) sums.push(sums[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  const side = o.flip ? -1 : 1, last = line.length - 1;
  const seg = (i: number): V2 => { const a = line[i]!, b = line[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l * side, -(b[0] - a[0]) / l * side]; };
  const normals = line.map((_, i): V2 => { const a = seg(Math.max(0, i - 1)), b = seg(Math.min(last - 1, i)), k = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; });
  const find = (s: number) => {
    let i = 1; while (i < last && sums[i]! < s) i++;
    const t = (s - sums[i - 1]!) / (sums[i]! - sums[i - 1]!), k = Math.max(0, Math.min(1, t)), a = line[i - 1]!, b = line[i]!, m = normals[i - 1]!, n = normals[i]!;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, n: unit([m[0] + (n[0] - m[0]) * k, 0, m[1] + (n[1] - m[1]) * k]) };
  };
  return surface(sums[last]!, height, (s, t) => { const q = find(s), d = o.lean?.(t, s) ?? 0; return [q.x + q.n[0] * d, floor + t, q.z + q.n[2] * d]; }, (s) => find(s).n);
}

/** A cross-section [z, y] carried along +x: s runs along x, t round the section from its first point. `inside` [z, y]
 * is any point in the room. */
export function vaultWall(section: V2[], length: number, inside: V2): Surface {
  const last = section.length - 1, sums = [0]; for (let i = 1; i <= last; i++) sums.push(sums[i - 1]! + Math.hypot(section[i]![0] - section[i - 1]![0], section[i]![1] - section[i - 1]![1]));
  const at = (t: number): V2 => { let i = 1; while (i < last && sums[i]! < t) i++; const k = (t - sums[i - 1]!) / (sums[i]! - sums[i - 1]!), a = section[i - 1]!, b = section[i]!; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  return surface(length, sums[last]!, (s, t) => { const [z, y] = at(t); return [s, y, z]; }, (_, t) => { const [z, y] = at(t); return [0, inside[1] - y, inside[0] - z]; });
}

/** Part of a surface as one of its own, for quilting one bay of a wall. */
export const crop = (f: Surface, s0: number, s1: number, t0: number, t1: number): Surface =>
  ({ length: s1 - s0, height: t1 - t0, at: (s, t, lift) => f.at(s0 + s, t0 + t, lift), normal: (s, t) => f.normal(s0 + s, t0 + t) });

/** At least half the way between two opposite corners, for `later`: whichever comes first, one of them is that far off. */
const between = (f: Surface, s0: number, s1: number, t0: number, t1: number) => { const a = f.at(s0, t0), b = f.at(s1, t1); return [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 - 0.05, Infinity] as const; };
/** A grid of points on part of a surface, raised by `lift`. */
export function patch(f: Surface, s0: number, s1: number, t0: number, t1: number, ns: number, nt: number, lift: (u: number, v: number) => number, look: (u: number, v: number) => { shade?: number; uv: V2 }): G {
  // Half as many cuts from afar. A straight strip has nothing to lose.
  return later(() => tiered(grid(f, s0, s1, t0, t1, ns, nt, lift, look), 0.01, ns * nt < 16 ? undefined : () => grid(f, s0, s1, t0, t1, Math.ceil(ns / 2), Math.ceil(nt / 2), lift, look)), () => between(f, s0, s1, t0, t1));
}
function grid(...[f, s0, s1, t0, t1, ns, nt, lift, look]: Parameters<typeof patch>): G {
  const out = new Faces(), clamp = (x: number) => Math.max(0, Math.min(1, x)), S = (u: number) => s0 + (s1 - s0) * u, T = (v: number) => t0 + (t1 - t0) * v;
  const P = Array.from({ length: ns + 3 }, (_, i) => Array.from({ length: nt + 3 }, (_, j) => { const u = (i - 1) / ns, v = (j - 1) / nt; return f.at(S(u), T(v), lift(clamp(u), clamp(v))); }));
  const V = Array.from({ length: ns + 1 }, (_, i) => Array.from({ length: nt + 1 }, (_, j): Vert => {
    const n = unit(cross(minus(P[i + 2]![j + 1]!, P[i]![j + 1]!), minus(P[i + 1]![j + 2]!, P[i + 1]![j]!)));
    return { p: P[i + 1]![j + 1]!, n: dot(n, f.normal(S(i / ns), T(j / nt))) < 0 ? back(n) : n, ...look(i / ns, j / nt) };
  }));
  for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) facingQuad(out, [V[i]![j]!, V[i + 1]![j]!, V[i + 1]![j + 1]!, V[i]![j + 1]!], V[i]![j]!.n);
  return out.build();
}

/** A sheet panel bent to the surface, its folded edges falling back to it; the face stands `lift` off. `step` is how often
 * it is cut along and up to follow the curve: make it large where the surface is flat. */
export function bentPanel(f: Surface, s0: number, s1: number, t0: number, t1: number, o: BentOptions = {}): G {
  return later(() => tiered(folded(f, s0, s1, t0, t1, o, false), 0.007, () => folded(f, s0, s1, t0, t1, o, true)), () => between(f, s0, s1, t0, t1));
}
interface BentOptions { lift?: number; gap?: number; step?: V2 }
function folded(f: Surface, s0: number, s1: number, t0: number, t1: number, o: BentOptions, coarse: boolean): G {
  const gap = o.gap ?? 0.008, lift = o.lift ?? 0.05, [ds, dt] = o.step ?? [0.5, 0.24], w = s1 - s0 - 2 * gap, h = t1 - t0 - 2 * gap, out = new Faces();
  // Lines close together at the rim make the fold; the rest follow the curve.
  const cuts = (l: number, step: number) => { const n = Math.max(1, Math.ceil(l / step)); const between = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n * l).filter((x) => x > 0.09 && x < l - 0.09); return coarse ? [0, 0.006, ...between, l - 0.006, l] : [0, 0.004, 0.014, 0.05, ...between, l - 0.05, l - 0.014, l - 0.004, l]; };
  const X = cuts(w, ds), Y = cuts(h, dt);
  const V = X.map((x) => Y.map((y): Vert => {
    const s = s0 + gap + x, t = t0 + gap + y, n = f.normal(s, t), edge = Math.min(x, w - x, y, h - y), k = edge < 0.001 ? 0 : edge < 0.005 ? 0.8 : 1;
    const us = unit(minus(f.at(s + 0.01, t), f.at(s - 0.01, t))), ut = unit(minus(f.at(s, t + 0.01), f.at(s, t - 0.01))), ds = x < 0.005 ? -1 : x > w - 0.005 ? 1 : 0, dt = y < 0.005 ? -1 : y > h - 0.005 ? 1 : 0;
    return { p: f.at(s, t, lift * k), n: unit([n[0] + us[0] * ds + ut[0] * dt, n[1] + us[1] * ds + ut[1] * dt, n[2] + us[2] * ds + ut[2] * dt]), uv: [s, t], shade: k === 0 ? 0.35 : coarse ? 0.98 : edge < 0.02 ? 0.95 : edge < 0.06 ? 0.86 : 1, wear: !coarse && edge > 0.002 && edge < 0.02 ? 1 : 0 };
  }));
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) facingQuad(out, [V[i]![j]!, V[i + 1]![j]!, V[i + 1]![j + 1]!, V[i]![j + 1]!], unit([V[i]![j]!.n[0]! + V[i + 1]![j + 1]!.n[0]!, V[i]![j]!.n[1]! + V[i + 1]![j + 1]!.n[1]!, V[i]![j]!.n[2]! + V[i + 1]![j + 1]!.n[2]!]));
  return out.build();
}

/** A bar lying on the surface: a chamfered box section, 2·half wide, `lift` proud. `at` runs 0..1 along it. */
function bar(f: Surface, n: number, at: (k: number) => V2, half: number, lift: number, up: boolean): G {
  return later(() => tiered(barOn(f, n, at, half, lift, up, false), 0.007, () => barOn(f, n, at, half, lift, up, true)), () => { const a = at(0), b = at(1); return between(f, a[0], b[0], a[1], b[1]); });
}
function barOn(f: Surface, n: number, at: (k: number) => V2, half: number, lift: number, up: boolean, coarse: boolean): G {
  const out = new Faces(), c = coarse ? 0 : Math.min(0.008, half * 0.3), L = Math.hypot(at(1)[0] - at(0)[0], at(1)[1] - at(0)[1]);
  const section: V2[] = [[-half, -0.01], [-half, lift - c], [-half + c, lift], [half - c, lift], [half, lift - c], [half, -0.01]];
  const vert = (i: number, j: number, k: number): Vert => {
    const [s, t] = at(i / n), [w, d] = section[j]!, S = up ? s + w : s, T = up ? t : t + w, m = f.normal(S, T), e = 0.01;
    const side = unit(minus(up ? f.at(S + e, T) : f.at(S, T + e), up ? f.at(S - e, T) : f.at(S, T - e))), a = [-1, -0.4, 0, 0.4, 1][k]!, o = k === 0 || k === 4 ? 0 : 1;
    return { p: f.at(S, T, d), n: unit([m[0] * o + side[0] * a, m[1] * o + side[1] * a, m[2] * o + side[2] * a]), uv: [i / n * L, w + (o ? 0 : d)], wear: k === 1 || k === 3 ? 1 : 0 };
  };
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { if (coarse && (k === 1 || k === 3)) continue; const a = vert(i, k, k); facingQuad(out, [a, vert(i + 1, k, k), vert(i + 1, k + 1, k), vert(i, k + 1, k)], a.n); }
  return out.build();
}
/** A cross-section [lift, up] carried along the surface from s0 to s1: ledges, kick plates, girts and rails that follow a
 * curved wall. Walk the section either way round; its corners are chamfered and rub. */
export function sweep(f: Surface, section: V2[], s0: number, s1: number, o: SweepOptions = {}): G {
  return later(() => tiered(swept(f, section, s0, s1, o), 0.007, () => swept(f, section, s0, s1, { ...o, bevel: 0 })), () => between(f, s0, s1, 0, 0));
}
interface SweepOptions { step?: number; bevel?: number; caps?: boolean; closed?: boolean }
function swept(f: Surface, section: V2[], s0: number, s1: number, o: SweepOptions): G {
  const out = new Faces(), n = Math.max(1, Math.ceil((s1 - s0) / (o.step ?? 0.6))), bevel = o.bevel ?? 0.006, closed = o.closed ?? true, m = section.length;
  const area = section.reduce((a, [x, y], i) => { const [u, v] = section[(i + 1) % m]!; return a + x * v - u * y; }, 0), pts: V2[] = area < 0 ? [...section].reverse() : section;
  // Cut the corners first, then every edge is a flat strip with its own normal.
  const line: { p: V2; cut: boolean }[] = [];
  pts.forEach((p, i) => {
    const a = pts[(i - 1 + m) % m]!, b = pts[(i + 1) % m]!, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const straight = Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) < 0.35 * la * lb, c = Math.min(bevel, la * 0.4, lb * 0.4);
    if (straight || (!closed && (i === 0 || i === m - 1))) { line.push({ p, cut: false }); return; }
    line.push({ p: [p[0] + (a[0] - p[0]) / la * c, p[1] + (a[1] - p[1]) / la * c], cut: true }, { p: [p[0] + (b[0] - p[0]) / lb * c, p[1] + (b[1] - p[1]) / lb * c], cut: false });
  });
  const rows = Array.from({ length: n + 1 }, (_, i) => { const s = s0 + (s1 - s0) * i / n, at = f.at(s, 0), k = f.normal(s, 0); return { s, at, k: unit([k[0], 0, k[2]]) }; });
  const place = (r: typeof rows[number], [l, y]: V2): V3 => [r.at[0] + r.k[0] * l, r.at[1] + y, r.at[2] + r.k[2] * l];
  let across = 0;
  for (let j = 0; j < line.length - (closed ? 0 : 1); j++) {
    const { p: a, cut } = line[j]!, b = line[(j + 1) % line.length]!.p, w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w < 1e-6) continue;
    const nl = (b[1] - a[1]) / w, ny = -(b[0] - a[0]) / w, vert = (r: typeof rows[number], q: V2, v: number): Vert => ({ p: place(r, q), n: [r.k[0] * nl, ny, r.k[2] * nl], uv: [r.s, v], wear: cut ? 1 : 0, shade: ny < -0.5 ? 0.8 : 1 });
    for (let i = 0; i < n; i++) { const A = vert(rows[i]!, a, across); facingQuad(out, [A, vert(rows[i + 1]!, a, across), vert(rows[i + 1]!, b, across + w), vert(rows[i]!, b, across + w)], A.n); }
    across += w;
  }
  if (closed && o.caps !== false) {
    const flat = line.map(({ p }) => new THREE.Vector2(p[0], p[1])), tris = THREE.ShapeUtils.triangulateShape(flat, []);
    for (const [i, k] of [[0, -1], [n, 1]] as const) {
      const r = rows[i]!, q = rows[i ? n - 1 : 1]!, face = unit([r.at[0] - q.at[0], 0, r.at[2] - q.at[2]]);
      for (const t of tris) {
        const [a, b, c] = t.map((x): Vert => ({ p: place(r, line[x]!.p), n: face, uv: [line[x]!.p[0], line[x]!.p[1] * k] })) as [Vert, Vert, Vert];
        if (dot(cross(minus(b.p as V3, a.p as V3), minus(c.p as V3, a.p as V3)), face) > 0) out.tri(a, b, c); else out.tri(a, c, b);
      }
    }
  }
  return out.build();
}
/** Part of a surface as one of its own, so a run can be dressed bay by bay. */
export const slice = (f: Surface, s0: number, s1: number): Surface => ({ length: s1 - s0, height: f.height, at: (s, t, lift) => f.at(s0 + s, t, lift), normal: (s, t) => f.normal(s0 + s, t) });
/** Points along a surface at one height and lift, for pipes and cables that follow it. */
export const followed = (f: Surface, s0: number, s1: number, t: number, lift: number, step = 0.7): V3[] => {
  const n = Math.max(1, Math.ceil((s1 - s0) / step)); return Array.from({ length: n + 1 }, (_, i) => f.at(s0 + (s1 - s0) * i / n, t, lift));
};
/** A strap along the surface at height t. */
export const strip = (f: Surface, s0: number, s1: number, t: number, half: number, lift: number, step = 0.5): G => bar(f, Math.max(1, Math.ceil((s1 - s0) / step)), (k) => [s0 + (s1 - s0) * k, t], half, lift, false);
/** A rib up the surface at s. */
export const upright = (f: Surface, s: number, t0: number, t1: number, half: number, lift: number, step = 0.24): G => bar(f, Math.max(1, Math.ceil((t1 - t0) / step)), (k) => [s, t0 + (t1 - t0) * k], half, lift, true);
/** Turns a Part's +z out of the surface and its +y up it, for hanging things on a curve. */
export function onSurface(f: Surface, s: number, t: number, lift = 0): THREE.Matrix4 {
  const z = new THREE.Vector3(...f.normal(s, t)), y = new THREE.Vector3(...minus(f.at(s, t + 0.01), f.at(s, t - 0.01)));
  y.addScaledVector(z, -y.dot(z)).normalize();
  return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(...f.at(s, t, lift));
}

export interface QuiltOptions {
  /** Size of a cell before fitting whole ones, and how far its crown stands out. */
  cell?: number; puff?: number;
  /** Height of a cell where it isn't as tall as it is wide. */
  tall?: number;
  /** How finely a cell is modelled: 8 up close, 5 far overhead. */
  grid?: number;
  paint?: Paint; seed?: number; frost?: number;
  /** How dark the hems fall between the puffs: 0.45 by default, more where raking light has to draw them. */
  crease?: number;
  /** Rows between the straps that hold it (0 for none), and columns between the ribs. */
  strap?: number; rib?: number;
  frame?: Paint; metal?: Paint;
  /** Leave out a cell: a doorway, a hatch, a duct coming through. */
  skip?: (s0: number, s1: number, t0: number, t1: number) => boolean;
}
/** Quilted silver blanket over a whole surface: foil puffed between welded hems, strapped and ribbed back to the hull.
 * Straps and ribs land on hems, so nothing crosses a puffed face. Returns the hem lines, for fixing more to them. */
export function quilt(p: Part, f: Surface, o: QuiltOptions = {}) {
  const cell = o.cell ?? 1.1, nx = Math.max(1, Math.round(f.length / cell)), ny = Math.max(1, Math.round(f.height / (o.tall ?? cell))), dx = f.length / nx, dy = f.height / ny;
  const seed = o.seed ?? 1, puff = o.puff ?? 0.15, frost = o.frost ?? 0.08, crease = o.crease ?? 0.45, grid = o.grid ?? 8, strap = o.strap ?? 2, rib = o.rib ?? 4, metal = o.metal ?? 'stainless', frame = o.frame ?? 'aluminium';
  const gone = (i: number, j: number) => i < 0 || j < 0 || i >= nx || j >= ny || !!o.skip?.(i * dx, (i + 1) * dx, j * dy, (j + 1) * dy);
  // A soft crown, off centre and sagging a little: filling settles.
  const hill = (x: number, c: number) => Math.max(0, Math.sin(Math.PI * (x < c ? x / c * 0.5 : 0.5 + (x - c) / (1 - c) * 0.5)));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (gone(i, j)) continue;
    const full = puff * pick(0.8, 1.15, seed, i, j), cx = pick(0.4, 0.6, seed, i, j, 2), cy = pick(0.36, 0.47, seed, i, j, 3), lot = Math.floor(hash(seed, i, j, 5) * 4);
    p.add(o.paint ?? 'quilt', patch(f, i * dx, (i + 1) * dx, j * dy, (j + 1) * dy, grid, grid, (u, v) => 0.02 + full * (hill(u, cx) * hill(v, cy)) ** 0.62,
      (u, v) => ({ uv: [i + lot + u, j + lot * 2 + v], shade: 1.03 - crease - 0.03 + (crease + 0.03) * (hill(u, 0.5) * hill(v, 0.5)) ** (crease > 0.5 ? 0.6 : 0.35) })), { shade: pick(0.88, 1.08, seed, i, j, 4), frost: frost * (j ? 1 : 2) });
  }
  const seamS = Array.from({ length: nx + 1 }, (_, i) => i * dx), seamT = Array.from({ length: ny + 1 }, (_, j) => j * dy);
  const inS = (s: number, half: number) => Math.min(f.length - half, Math.max(half, s)), inT = (t: number, half: number) => Math.min(f.height - half, Math.max(half, t));
  /** Whole stretches of a hem that still have foil on one side of it. */
  const stretches = (n: number, on: (k: number) => boolean) => { const out: [number, number][] = []; let from = -1; for (let k = 0; k <= n; k++) { const yes = k < n && on(k); if (yes && from < 0) from = k; if (!yes && from >= 0) { out.push([from, k]); from = -1; } } return out; };
  // Every hem has its thin welded bead; some carry a strap.
  seamT.forEach((t, j) => {
    const held = strap && (j % strap === 0 || j === ny), half = held ? 0.042 : 0.011;
    for (const [a, c] of stretches(nx, (i) => !gone(i, j - 1) || !gone(i, j))) {
      p.add(held ? frame : 'galvDark', strip(f, a * dx, c * dx, inT(t, half), half, held ? 0.05 : 0.03), { slide: true, frost });
      if (held) for (let i = a; i <= c; i++) if (!rib || (i % rib && i !== nx)) p.add('stainless', hexBolt(0.013).applyMatrix4(onSurface(f, inS(i * dx, 0.05), inT(t, half), 0.05)), { frost });
    }
  });
  seamS.forEach((s, i) => {
    const held = rib && (i % rib === 0 || i === nx), half = held ? 0.075 : 0.011, S = inS(s, held ? 0.12 : half), lift = held ? puff + 0.07 : 0.028;
    for (const [a, c] of stretches(ny, (j) => !gone(i - 1, j) || !gone(i, j))) {
      const coat: Coat = { slide: true, frost, shade: pick(0.92, 1.08, seed, i, 9) };
      p.add(held ? frame : 'galvDark', upright(f, S, a * dy, c * dy, half, lift, held ? 0.24 : 0.4), coat);
      if (!held) continue;
      p.add(frame, upright(f, S, a * dy, c * dy, half + 0.045, 0.062), coat);
      p.add(metal, upright(f, S, a * dy, c * dy, half - 0.016, lift + 0.012), coat);
      for (let t = a * dy + 0.3; t < c * dy - 0.1; t += 0.62) for (const k of [-1, 1]) p.add('stainless', hexBolt(0.012).applyMatrix4(onSurface(f, S + k * 0.036, t, lift + 0.012)), { frost });
    }
  });
  return { seamS, seamT };
}

export interface CladOptions {
  /** Metres between ribs, before fitting. */
  pitch?: number;
  /** Heights where one row of panels ends and the next begins. By default rows of about 1.25 m. */
  rows?: number[];
  paint?: Paint; frame?: Paint; metal?: Paint; frost?: number; seed?: number;
  /** Rib depth and half width; depth 0 for none. */
  rib?: [depth: number, half: number];
  /** Leave a panel out (a doorway, a hatch, a light), or paint it. */
  panel?: (bay: number, row: number, s0: number, s1: number, t0: number, t1: number) => null | Paint | undefined;
}
/** Dress a whole surface in bent sheet: a dark back, panels in production lots, latches, and ribs with cover plates on
 * a pitch. With `vaultWall` this is the Header Stair's ring frames and curved sage panels. */
export function clad(p: Part, f: Surface, o: CladOptions = {}) {
  const bays = Math.max(1, Math.round(f.length / (o.pitch ?? 2.4))), step = f.length / bays, seed = o.seed ?? 1, frost = o.frost ?? 0.12, [depth, half] = o.rib ?? [0.18, 0.13];
  const n = Math.max(1, Math.round(f.height / 1.25)), rows = o.rows ? [0, ...o.rows, f.height] : Array.from({ length: n + 1 }, (_, i) => f.height * i / n), metal = o.metal ?? 'aluminium', frame = o.frame ?? 'aluminiumDark';
  for (let i = 0; i < bays; i++) for (let j = 0; j < rows.length - 1; j++) {
    const s0 = i * step, s1 = s0 + step, t0 = rows[j]!, t1 = rows[j + 1]!, told = o.panel?.(i, j, s0, s1, t0, t1);
    if (told === null) continue;
    p.add('black', patch(f, s0, s1, t0, t1, 3, Math.max(1, Math.ceil((t1 - t0) / 0.24)), () => 0.004, (u, v) => ({ uv: [s0 + u * step, t0 + v * (t1 - t0)], shade: 0.7 })));
    const lot = hash(seed, i, j), base = told ?? o.paint ?? 'sage', family = told ? undefined : LOTS[base], paint = family ? family[Math.floor(lot * family.length)]! : base;
    const cuts = hash(seed, i, j, 2) < 0.3 ? [s0, s0 + step * (lot < 0.5 ? 0.36 : 0.64), s1] : [s0, s1];
    for (let k = 1; k < cuts.length; k++) {
      const a = cuts[k - 1]!, c = cuts[k]!, lift = 0.05 + pick(-0.003, 0.003, seed, i, j, k, 6);
      p.add(paint, bentPanel(f, a, c, t0, t1, { lift }), { shade: pick(0.88, 1.1, seed, i, j, k), slide: [pick(0, 7, seed, i, k), pick(0, 7, seed, j, k)], frost: frost * pick(0.4, 1.3, seed, i, j, k, 5) });
      for (const s of [a + 0.07, ...(c - a > 1.4 ? [(a + c) / 2] : []), c - 0.07]) for (const t of [t0 + 0.06, t1 - 0.06]) if (!depth || Math.min(s - s0, s1 - s) > half + 0.06) p.add(metal, screw(0.013).applyMatrix4(onSurface(f, s, t, lift)), { frost });
      if (hash(seed, i, j, k, 7) < 0.4 && c - a > 0.7) p.mergeAt(latch(frost), onSurface(f, a + (c - a) * 0.7, t0 + (t1 - t0) * 0.52, lift));
    }
  }
  if (depth) for (let i = 0; i <= bays; i++) {
    const s = Math.min(f.length - half - 0.056, Math.max(half + 0.056, i * step)), coat: Coat = { slide: true, frost, shade: pick(0.92, 1.08, seed, i, 9) };
    p.add(frame, upright(f, s, 0, f.height, half + 0.055, 0.066), coat);
    p.add(frame, upright(f, s, 0, f.height, half, depth), coat);
    p.add(metal, upright(f, s, 0, f.height, half - 0.022, depth + 0.012), coat);
    for (let t = 0.3; t < f.height - 0.1; t += 0.55) for (const k of [-1, 1]) p.add('stainless', hexBolt(0.0145).applyMatrix4(onSurface(f, s + k * (half - 0.05), t, depth + 0.012)), { frost });
  }
}
/** Recessed pull latch, facing +z. */
export function latch(frost = 0.1): Part {
  const p = new Part();
  p.add('castDark', box(0.085, 0.24, 0.012, 0.005, { open: ['-z'] }).translate(0, 0, 0.004), { frost });
  p.add('black', box(0.05, 0.19, 0.004, 0.001, { open: ['-z'] }).translate(0, 0, 0.0115), {});
  p.add('stainless', box(0.026, 0.13, 0.014, 0.005).translate(0, 0.004, 0.02), { frost });
  for (const y of [-0.107, 0.107]) p.add('stainless', screw(0.007).translate(0, y, 0.01), {});
  return p;
}

/** Rows of points as one smooth sheet that faces `toward`: domes, vaults, coves. Its uv is in metres, up the middle and out
 * from there both ways, with the texture drawn `scale` times as large. `shade(row, column)` tones it: tuck padding dark
 * beside a rib. (Made when it is looked at: don't change `rows` afterwards.) */
export const bentSheet = (rows: V3[][], toward: V3, shade: (i: number, j: number) => number = () => 1, scale = 1): G =>
  later(() => bent(rows, toward, shade, scale), () => { const a = rows[0]![0]!, far = Math.max(...rows.flat().map((q) => Math.hypot(...minus(q, a)))); return [far / 2 - 1e-5, far * 2]; });
function bent(rows: V3[][], toward: V3, shade: (i: number, j: number) => number, scale: number): G {
  const f = new Faces(), len = (a: V3, b: V3) => Math.hypot(...minus(a, b)); let up = 0;
  const n = (i: number, j: number): V3 => {
    const p = rows[i]![j]!, rise = minus(rows[Math.min(rows.length - 1, i + 1)]![j]!, rows[Math.max(0, i - 1)]![j]!), on = minus(rows[i]![Math.min(rows[i]!.length - 1, j + 1)]!, rows[i]![Math.max(0, j - 1)]!);
    const m = cross(rise, on); if (Math.hypot(...m) < 1e-9) return unit(minus(toward, p)); const q = unit(m); return dot(q, minus(toward, p)) < 0 ? back(q) : q;
  };
  const V: Vert[][] = rows.map((row, i) => {
    const mid = Math.floor(row.length / 2); if (i) up += len(row[mid]!, rows[i - 1]![mid]!); const v = up;
    return row.map((p, j) => { let s = 0; for (let k = Math.min(j, mid); k < Math.max(j, mid); k++) s += len(row[k]!, row[k + 1]!); return { p, n: n(i, j), uv: [(j < mid ? -s : s) / scale, v / scale], shade: shade(i, j) }; });
  });
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i]!.length; j++) facingQuad(f, [V[i - 1]![j - 1]!, V[i - 1]![j]!, V[i]![j]!, V[i]![j - 1]!], minus(toward, rows[i - 1]![j - 1]!));
  return f.build();
}
