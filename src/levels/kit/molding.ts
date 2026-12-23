// A cross-section carried along any line in space: arched cornices, door seals, recessed light lines, ribs that climb a
// wall and cross a roof. Corners are mitred; gentle bends, along the line and round the section, are smooth.
import * as THREE from 'three';
import { eachTier, later } from '../../render/later';
import { thin, tiered } from '../../render/tiers';
import { Faces, unit, type G, type V2, type V3, type Vert } from './shape';

type P = readonly number[];
const sub = (a: P, b: P): V3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const cross = (a: P, b: P): V3 => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const dot = (a: P, b: P) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
/** a·x + b·y */
const blend = (a: P, x: number, b: P, y: number): V3 => [a[0]! * x + b[0]! * y, a[1]! * x + b[1]! * y, a[2]! * x + b[2]! * y];

export interface MoldingOptions {
  /** The line joins up with itself: a seal or a frame. */
  closed?: boolean;
  caps?: boolean;
  /** Tone of the edge that starts at each corner of the section. */
  shade?: number[];
  /** The coarse version, drawn from a dozen metres, leaves out what is smaller than this. */
  coarse?: number;
}
/** `section` is [across, out], where `out` is the way `facing` points (one direction, or one per point of the line) and
 * `across` is up when you walk the line from left to right with `facing` toward you. */
export function molding(line: P[], facing: V3 | V3[], section: V2[], o: MoldingOptions = {}): G {
  const tol = o.coarse ?? 0.012, many = Array.isArray(facing[0]);
  return later(() => tiered(carry(line, facing, section, o), tol, () => {
    // Points and their directions thin out together.
    const rows = thin(line.map((p, i) => [...p, i]), tol).map((r) => r[3]!);
    return carry(rows.map((i) => line[i]!), many ? rows.map((i) => (facing as V3[])[i]!) : facing, o.shade ? section : thin([...section, section[0]!], tol).slice(0, -1), o);
  }), () => { const a = line[0]!; let far = 0; for (const p of line) far = Math.max(far, Math.hypot(...sub(p, a))); return [Math.max(0, far - 0.05), Infinity]; });
}
function carry(line: P[], facing: V3 | V3[], given: V2[], o: MoldingOptions): G {
  const f = new Faces(), n = line.length, closed = !!o.closed, m = given.length, many = Array.isArray(facing[0]);
  const area = given.reduce((s, [x, y], i) => { const [a, b] = given[(i + 1) % m]!; return s + x * b - a * y; }, 0);
  const turned = area < 0, section = turned ? [...given].reverse() : given, tone = (k: number) => o.shade?.[turned ? (2 * m - 2 - k) % m : k] ?? 1;
  const dir = (i: number) => unit(sub(line[(i + 1 + n) % n]!, line[(i + n) % n]!));
  const nodes = line.map((p, i) => {
    const a = closed || i > 0 ? dir(i - 1) : dir(0), b = closed || i < n - 1 ? dir(i) : a, t = unit(blend(a, 1, b, 1)), look = many ? (facing as V3[])[i]! : facing as V3;
    const out = unit(blend(look, 1, t, -dot(look, t))), across = cross(out, t), c = Math.max(0.3, dot(t, a));
    return { p, t, out, across, stretch: 1 / c, a, b, smooth: c > 0.93 };
  });
  // Round the section: its edges' normals [across, out], shared over gentle corners.
  const edge = section.map((q, k): V2 => { const r = section[(k + 1) % m]!, l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / l, -(r[0] - q[0]) / l]; });
  const meet = (k: number, own: number): V2 => { const a = edge[(k + m - 1) % m]!, b = edge[k % m]!, d = a[0] * b[0] + a[1] * b[1]; if (d < 0.6) return edge[own]!; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const place = (i: number, [x, d]: V2): V3 => { const q = nodes[i]!; return [0, 1, 2].map((e) => q.p[e]! + q.across[e]! * x * q.stretch + q.out[e]! * d) as V3; };
  const normal = (i: number, [x, d]: V2, along: V3): V3 => { const q = nodes[i]!; if (q.smooth) return unit(blend(q.across, x, q.out, d)); const side = cross(q.out, along); return unit(blend(side, x, q.out, d)); };
  let run = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, len = Math.hypot(...sub(line[j]!, line[i]!)), t = nodes[i]!.b; let round = 0;
    for (let k = 0; k < m; k++) {
      const l = (k + 1) % m, A = section[k]!, B = section[l]!, w = Math.hypot(B[0] - A[0], B[1] - A[1]); if (w < 1e-6) continue;
      const nk = meet(k, k), nl = meet(l, k), hidden = Math.abs(A[1]) < 0.002 && Math.abs(B[1]) < 0.002; // it lies on the wall
      if (hidden && !closed) { round += w; continue; }
      const v = (e: number, q: V2, s: number, r: number, nn: V2): Vert => ({ p: place(e, q), n: normal(e, nn, t), uv: [s, r], shade: tone(k), wear: w < 0.02 ? 1 : 0 });
      f.quad(v(i, A, run, round, nk), v(i, B, run, round + w, nl), v(j, B, run + len, round + w, nl), v(j, A, run + len, round, nk));
      round += w;
    }
    run += len;
  }
  if (!closed && o.caps !== false) for (const [i, s] of [[0, -1], [n - 1, 1]] as const) {
    const along = i ? nodes[i]!.a : nodes[i]!.b, nn = along.map((x) => x * s) as V3, v = (k: number): Vert => ({ p: place(i, section[k]!), n: nn, uv: section[k]!, shade: 0.95 });
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(section.map(([x, y]) => new THREE.Vector2(x, y)), []) as [number, number, number][]) { if (s > 0) f.tri(v(a), v(b), v(c)); else f.tri(v(a), v(c), v(b)); }
  }
  return f.build();
}

/** Points along a segment of a circle that rises `rise` over a width, from the left springing to the right one. */
export function archLine(w: number, spring: number, rise: number, n = 14): V2[] {
  if (rise < 0.005) return [[-w / 2, spring], [w / 2, spring]];
  const r = (w * w / 4 + rise * rise) / (2 * rise), half = Math.asin(Math.min(1, w / 2 / r)), wide = rise > w / 2 ? Math.PI - half : half;
  return Array.from({ length: n + 1 }, (_, i): V2 => { const a = -wide + 2 * wide * i / n; return [Math.sin(a) * r, spring + rise - r + Math.cos(a) * r]; });
}
/** An outline with its sharp corners turned through a radius: one for all, or one each. */
export function rounded(pts: V2[], r: number | number[], n = 5): V2[] {
  const out: V2[] = [], m = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + m - 1) % m]!, b = pts[(i + 1) % m]!, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const u: V2 = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v: V2 = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], c = u[0] * v[0] + u[1] * v[1], R = typeof r === 'number' ? r : r[i]!;
    if (c < -0.94 || R < 0.002) { out.push(p); return; }
    const half = Math.acos(Math.max(-1, Math.min(1, c))) / 2, cut = Math.min(R / Math.tan(half), la * 0.49, lb * 0.49), q = cut * Math.tan(half), k = q / Math.sin(half), l = Math.hypot(u[0] + v[0], u[1] + v[1]);
    const o: V2 = [p[0] + (u[0] + v[0]) / l * k, p[1] + (u[1] + v[1]) / l * k], s: V2 = [p[0] + u[0] * cut, p[1] + u[1] * cut], e: V2 = [p[0] + v[0] * cut, p[1] + v[1] * cut];
    const a0 = Math.atan2(s[1] - o[1], s[0] - o[0]); let da = Math.atan2(e[1] - o[1], e[0] - o[0]) - a0; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    for (let j = 0; j <= n; j++) out.push([o[0] + Math.cos(a0 + da * j / n) * q, o[1] + Math.sin(a0 + da * j / n) * q]);
  });
  return out;
}
/** A lens with no ribs in it: one even line of light. */
export function evenly(g: G): G { eachTier(g, (t) => { (t.getAttribute('uv').array as Float32Array).fill(0.12); }); return g; }
