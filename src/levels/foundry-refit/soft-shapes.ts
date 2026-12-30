// Upholstery, fleece, gloves and bent conduit: the shapes that boxes and lathes can't make.
import { Vector3 } from 'three';
import { tiered } from '../../render/tiers';
import { hash } from '../kit/paint';
import { Faces, type G, type V3, type Vert } from '../kit/shape';

/** A quad that turns itself to face the way its normals point. */
function facing(f: Faces, a: Vert, b: Vert, c: Vert, d: Vert) {
  const p = [a, b, c].map((v) => new Vector3(...(v.p as V3)));
  const front = p[1].sub(p[0]).cross(p[2].sub(p[0]));
  const flat = c === d;
  if (front.dot(new Vector3(...(a.n as V3)).add(new Vector3(...(c.n as V3)))) >= 0) flat ? f.tri(a, b, c) : f.quad(a, b, c, d);
  else flat ? f.tri(a, c, b) : f.quad(a, d, c, b);
}

/** Carry a point on a box out to the rounded pad that fits in it. `p` 2 is a ball, 9 a hard cushion. */
function onto(q: Vector3, half: Vector3, p: number) {
  const u = q.clone().divide(half),
    sum = Math.abs(u.x) ** p + Math.abs(u.y) ** p + Math.abs(u.z) ** p;
  const at = q.clone().multiplyScalar(sum ** (-1 / p));
  const slope = (v: number, h: number) => (Math.sign(v) * Math.abs(v / h) ** (p - 1)) / h;
  return { at, n: new Vector3(slope(at.x, half.x), slope(at.y, half.y), slope(at.z, half.z)).normalize() };
}

export interface SoftOptions {
  /** How square it is: 3 is plump, 9 is firm. */
  firm?: number;
  /** Push a point along its normal, in metres. */
  dent?: (at: Vector3, n: Vector3) => number;
  shade?: (at: Vector3, n: Vector3) => number;
}
export function soft(w: number, h: number, d: number, o: SoftOptions = {}): G {
  const half = new Vector3(w / 2, h / 2, d / 2),
    firm = o.firm ?? 6;
  const cut = (step: number, most: number) => {
    const f = new Faces();
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3,
        size = half.toArray();
      const nu = Math.min(most, Math.max(3, Math.ceil((2 * size[u]) / step))),
        nv = Math.min(most, Math.max(3, Math.ceil((2 * size[v]) / step)));
      for (const side of [-1, 1]) {
        const vert = (i: number, j: number): Vert => {
          const q = [0, 0, 0];
          q[axis] = side * size[axis];
          // Rows close up toward the edges, where the pad turns.
          q[u] = size[u] * Math.sin((i / nu - 0.5) * Math.PI);
          q[v] = size[v] * Math.sin((j / nv - 0.5) * Math.PI);
          const { at, n } = onto(new Vector3(...q), half, firm),
            tone = o.shade?.(at, n) ?? 1;
          if (o.dent) at.addScaledVector(n, o.dent(at, n));
          const p = at.toArray();
          return { p, n: n.toArray(), uv: [p[u], p[v] + p[axis] * 0.5], shade: tone * (0.86 + 0.16 * n.y) };
        };
        for (let i = 0; i < nu; i++)
          for (let j = 0; j < nv; j++) facing(f, vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1));
      }
    }
    return f.build();
  };
  return tiered(cut(0.036, 16), 0.004, () => cut(0.12, 5));
}

/** Locks of wool standing on a pad. `keep` says where the fleece lies. */
export function fleece(w: number, h: number, d: number, firm: number, keep: (at: Vector3, n: Vector3) => boolean, count: number): G {
  const half = new Vector3(w / 2, h / 2, d / 2);
  const areas = [h * d, w * d, w * h],
    all = areas[0] + areas[1] + areas[2];
  const cut = (n: number, fat: number) => {
    const f = new Faces();
    for (let i = 0; i < n; i++) {
      const r = hash(i, 1) * all,
        axis = r < areas[0] ? 0 : r < areas[0] + areas[1] ? 1 : 2;
      const q = [0, 1, 2].map((a) => half.getComponent(a) * (a === axis ? (hash(i, 2) < 0.5 ? -1 : 1) : hash(i, 3 + a) * 2 - 1));
      const { at, n: up } = onto(new Vector3(...q), half, firm);
      if (!keep(at, up)) continue;
      // Neighbours twist into one lock, and the locks hang.
      const cell = [at.x, at.y, at.z].map((v) => Math.floor(v / 0.038 + 0.5 * hash(i, 21))),
        knot = new Vector3(...cell.map((v) => (v + 0.5) * 0.038));
      const lay = new Vector3(hash(...cell, 7) - 0.5, hash(...cell, 8) - 0.95, hash(...cell, 9) - 0.5);
      const way = up.clone().multiplyScalar(0.7).addScaledVector(lay, 0.9).addScaledVector(knot.sub(at), 16).normalize(),
        long = 0.017 + 0.017 * hash(i, 11);
      const side = new Vector3().crossVectors(up, new Vector3(0.31, 0.2, 0.93)).normalize(),
        wide = (0.0042 + 0.0026 * hash(i, 12)) * fat,
        tone = 0.78 + 0.18 * hash(i, 13) + 0.22 * hash(...cell, 13);
      const ring = (t: number, k: number): Vert => {
        const a = (k * Math.PI * 2) / 3 + i,
          s = wide * (t === 0 ? 1 : 0.72);
        const out = side.clone().applyAxisAngle(up, a);
        const p = at
          .clone()
          .addScaledVector(up, -0.005 + 0.006 * t)
          .addScaledVector(way, long * t)
          .add(new Vector3(0, -0.006 * t * t, 0))
          .addScaledVector(out, s);
        return { p: p.toArray(), n: out.lerp(up, 0.62).normalize().toArray(), uv: [p.x * 3 + i, p.y * 3], shade: tone * (0.56 + 0.56 * t) };
      };
      const tip = at.clone().addScaledVector(way, long).add(new Vector3(0, -0.009, 0));
      for (let k = 0; k < 3; k++) {
        const a = ring(0.55, k),
          b = ring(0.55, k + 1);
        facing(f, ring(0, k), ring(0, k + 1), b, a);
        const end: Vert = { p: tip.toArray(), n: up.toArray(), uv: a.uv, shade: tone * 1.12 };
        facing(f, a, b, end, end);
      }
    }
    return f.build();
  };
  return tiered(cut(count, 1), 0.0027, () => cut(count / 9, 2.8));
}

/** A line of straight runs with its corners bent to a radius, close enough to be smooth. */
export function bent(points: readonly V3[], r = 0.05, n = 6): V3[] {
  const out: V3[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const at = new Vector3(...points[i]),
      from = new Vector3(...points[i - 1]).sub(at),
      to = new Vector3(...points[i + 1]).sub(at);
    const k = Math.min(r, from.length() * 0.48, to.length() * 0.48),
      a = from.setLength(k).add(at),
      c = to.setLength(k).add(at);
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      out.push(
        a
          .clone()
          .multiplyScalar((1 - t) ** 2)
          .addScaledVector(at, 2 * t * (1 - t))
          .addScaledVector(c, t * t)
          .toArray(),
      );
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** The same line cut into steps no longer than `step`, for a hose whose skin is ribbed. */
export function dense(points: readonly V3[], step: number): V3[] {
  const out: V3[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = new Vector3(...points[i - 1]),
      c = new Vector3(...points[i]),
      n = Math.max(1, Math.ceil(a.distanceTo(c) / step));
    for (let j = 1; j <= n; j++) out.push(a.clone().lerp(c, j / n).toArray());
  }
  return out;
}
