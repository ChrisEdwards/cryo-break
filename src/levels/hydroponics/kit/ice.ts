// Ice where water really hung, ran and pooled. Everything takes a Part and points in its space, so ice goes on with
// the pipe or ledge it belongs to.
import type * as THREE from 'three';
import { Faces, turn, tube, type V2, type V3, type Vert } from './shape';
import { hash, pick, type Part } from './paint';

/** One icicle hanging from the origin: lumpy, slightly crooked, with a bright tip. */
export function icicle(length: number, r: number, seed: number, seg = 6): THREE.BufferGeometry {
  const n = Math.max(3, Math.min(7, Math.round(length / 0.09) + 2)), pts: V2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([t === 1 ? 0 : r * (1 - t) ** 0.8 * (1 + 0.16 * Math.sin(t * 19 + seed * 40)), -length * t]); }
  // Turned upward, so walk it from the tip.
  const g = turn(pts.reverse(), seg, { soft: true }), p = g.getAttribute('position'), lean = [pick(-0.06, 0.06, seed, 1), pick(-0.06, 0.06, seed, 2)];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = y * y / length; p.setXYZ(i, p.getX(i) + lean[0]! * t, y, p.getZ(i) + lean[1]! * t); }
  return g;
}

export interface FringeOptions {
  /** Longest icicle, metres. */
  max?: number;
  /** Per metre. */
  density?: number;
  seed?: number;
  /** 0..1 how much of the edge has any: they gather where water found a way. */
  cover?: number;
}
/** Icicles along an edge: gathered in clusters, long in the middle of each, joined by a glazed lip. */
export function fringe(p: Part, a: V3, c: V3, o: FringeOptions = {}) {
  const max = o.max ?? 0.4, seed = o.seed ?? 1, L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.ceil(L * (o.density ?? 9)), cover = o.cover ?? 0.6;
  const at = (t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
  const flow = (t: number) => { const x = t * L; return 0.5 + 0.3 * Math.sin(x * 2.1 + seed * 7) + 0.2 * Math.sin(x * 5.3 + seed * 3); };
  for (let i = 0; i < n; i++) {
    const t = (i + pick(0.1, 0.9, seed, i)) / n, f = (flow(t) - (1 - cover)) / Math.max(0.05, cover);
    if (f <= 0) continue;
    const len = max * (0.12 + 0.88 * f * hash(seed, i, 2) ** 1.5), [x, y, z] = at(t);
    p.ice(icicle(len, Math.min(0.036, 0.008 + len * 0.06), hash(seed, i, 3), len > 0.25 ? 7 : 5).translate(x, y + 0.006, z), 1);
  }
  // The lip: a run of thin ice the icicles grow from.
  const steps = Math.max(2, Math.ceil(L / 0.18)); let from = -1;
  for (let i = 0; i <= steps; i++) {
    const on = i < steps && flow(i / steps) > 1 - cover;
    if (on && from < 0) from = i;
    if (!on && from >= 0) {
      const start = from, count = i - from;
      if (count > 1) p.ice(tube(Array.from({ length: count + 1 }, (_, k) => at((start + k) / steps)), (t) => 0.018 * Math.min(1, 6 * Math.min(t, 1 - t) + 0.15), 6), 0.85);
      from = -1;
    }
  }
}

/** Rime along an edge, a rail or a pipe: a rough white crust with needles in it, thick in patches. This is the white
 * that makes metal read as frozen from ten metres. Runs from a to c, `r` thick. */
export function rime(p: Part, a: V3, c: V3, o: { r?: number; seed?: number; cover?: number; needles?: number } = {}) {
  const r = o.r ?? 0.03, seed = o.seed ?? 1, L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(3, Math.ceil(L / 0.07)), cover = o.cover ?? 0.75;
  const at = (t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
  const thick = Array.from({ length: n + 1 }, (_, i) => { const x = i / n * L, f = 0.55 + 0.27 * Math.sin(x * 1.7 + seed * 5) + 0.2 * Math.sin(x * 4.3 + seed); return r * Math.max(0, Math.min(1, (f - 1 + cover) / 0.3)) * pick(0.65, 1.3, seed, i) * Math.min(1, 3 * Math.min(i, n - i) / n * L + 0.05); });
  let from = -1;
  for (let i = 0; i <= n + 1; i++) {
    const on = i <= n && thick[i]! > 0.003;
    if (on && from < 0) from = i;
    if (on || from < 0) continue;
    const lo = from, count = i - from; from = -1;
    if (count > 2) p.add('frost', tube(Array.from({ length: count }, (_, k): V3 => { const q = at((lo + k) / n); return [q[0], q[1] + thick[lo + k]! * 0.35, q[2]]; }), (t) => { const k = t * (count - 1), j = Math.min(count - 2, Math.floor(k)); return thick[lo + j]! + (thick[lo + j + 1]! - thick[lo + j]!) * (k - j); }, 6), { slide: true, frost: 0.6 });
  }
  for (let i = 0; i < L * (o.needles ?? 14); i++) {
    const t = hash(seed, i, 3), k = thick[Math.round(t * n)]!; if (k < r * 0.4) continue;
    const q = at(t);
    p.add('frost', turn([[k * 0.32, 0], [k * 0.2, k * 0.9], [0, k * pick(1.4, 2.6, seed, i, 4)]], 4).rotateX(pick(-1.3, 1.3, seed, i, 5)).rotateZ(pick(-1.3, 1.3, seed, i, 6)).translate(q[0], q[1] + k * 0.3, q[2]), { frost: 0.6 });
  }
}

/** A sheet of ice that ran down a face: thick in ribs, ragged where it stopped, with icicles on its longest runs.
 * Centred on x, hanging from y on the plane z. */
export function glaze(p: Part, w: number, h: number, x: number, y: number, z: number, seed: number, o: { thick?: number; ry?: number } = {}) {
  const f = new Faces(), nx = Math.max(8, Math.ceil(w / 0.055)), ny = Math.max(4, Math.ceil(h / 0.2));
  const wave = (t: number, k: number) => { const u = t * w * k + seed * 13.7, i = Math.floor(u), q = u - i, s = q * q * (3 - 2 * q); return hash(seed, i, k) * (1 - s) + hash(seed, i + 1, k) * s; };
  const reach = Array.from({ length: nx + 1 }, (_, i) => { const t = i / nx; return Math.max(0.03, Math.sin(t * Math.PI) ** 0.55 * (0.2 + 0.5 * wave(t, 2.6) + 0.42 * wave(t, 8) ** 2)); });
  const at = (i: number, j: number): Vert => {
    const t = i / nx, v = j / ny, body = Math.max(0, Math.sin(t * Math.PI)) ** 0.7 * (1 - v ** 4), rib = wave(t, 8) * 0.6 + wave(t, 19) * 0.4;
    const slope = (wave(t + 0.01, 8) - wave(t - 0.01, 8)) * 1.3, l = Math.hypot(slope, 0.1, 1), yy = -v * h * reach[i]!;
    return { p: [(t - 0.5) * w, yy, 0.003 + 0.035 * body * rib], n: [-slope / l, 0.1 / l, 1 / l], uv: [t * w, yy], shade: 0.7 + 0.45 * rib, wear: body * rib };
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) f.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j));
  const turned = (g: THREE.BufferGeometry) => (o.ry ? g.rotateY(o.ry) : g).translate(x, y, z);
  p.ice(turned(f.build()), o.thick ?? 0.55);
  for (let i = 2; i < nx - 1; i++) if (reach[i]! > reach[i - 1]! && reach[i]! >= reach[i + 1]!) p.ice(turned(icicle(0.05 + 0.2 * hash(seed, i, 4), 0.012, hash(seed, i)).translate((i / nx - 0.5) * w, -h * reach[i]! + 0.03, 0.012)), 1);
}

/** A frozen puddle on a floor: clear in the middle, white at the rim. */
export function puddle(p: Part, rx: number, rz: number, x: number, y: number, z: number, seed: number) {
  const f = new Faces(), n = 22, rim = Array.from({ length: n }, (_, i) => 0.72 + 0.28 * hash(seed, i) + 0.12 * Math.sin(i * 1.4 + seed));
  const at = (i: number, k: number): Vert => {
    const a = i / n * Math.PI * 2, r = rim[i % n]! * k;
    return { p: [Math.cos(a) * rx * r, 0.005 + 0.012 * (1 - k * k), -Math.sin(a) * rz * r], n: [Math.cos(a) * k * 0.1, 1, -Math.sin(a) * k * 0.1], uv: [Math.cos(a) * r * rx, Math.sin(a) * r * rz], shade: k > 0.7 ? 1.1 : 0.7, wear: k === 1 ? 0 : k > 0.7 ? 0.8 : 0.35 };
  };
  const mid: Vert = { p: [0, 0.017, 0], n: [0, 1, 0], uv: [0, 0], shade: 0.65, wear: 0.3 };
  for (let i = 0; i < n; i++) {
    f.tri(mid, at(i, 0.5), at(i + 1, 0.5));
    f.quad(at(i, 0.5), at(i, 0.85), at(i + 1, 0.85), at(i + 1, 0.5)); f.quad(at(i, 0.85), at(i, 1), at(i + 1, 1), at(i + 1, 0.85));
  }
  p.ice(f.build().translate(x, y, z), 0.8);
}

/** A bank of frost where a wall or a machine meets the floor. Runs along x, piled against the plane z. */
export function skirt(p: Part, x0: number, x1: number, y: number, z: number, o: { height?: number; reach?: number; seed?: number } = {}) {
  const f = new Faces(), seed = o.seed ?? 1, H = o.height ?? 0.09, R = o.reach ?? 0.2, n = Math.max(3, Math.ceil((x1 - x0) / 0.16));
  const prof = [[0, 1], [0.18, 0.72], [0.5, 0.3], [1, 0]] as const;
  const size = (i: number) => Math.max(0.12, Math.sin(Math.min(1, Math.min(i, n - i) / 2.5) * Math.PI / 2) * pick(0.55, 1.1, seed, i));
  const at = (i: number, k: number): Vert => {
    const s = size(i), [d, h] = prof[k]!;
    return { p: [x0 + (x1 - x0) * i / n, y + H * h * s, z + R * d * s], n: k === 3 ? [0, 1, 0.1] : [0, 0.75, 0.66], uv: [i * 0.16, d * R], shade: 1.02 };
  };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f.quad(at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k));
  p.add('frost', f.build(), { slide: true });
}
