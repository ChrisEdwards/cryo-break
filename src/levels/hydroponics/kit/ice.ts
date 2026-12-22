// Ice where water really hung, ran and pooled. Everything takes a Part and points in its space, so ice goes on with
// the pipe or ledge it belongs to.
import * as THREE from 'three';
import { whenMade } from '../../../render/later';
import type { LevelBuilder } from '../../../game/level';
import { SHEET, sheetIceMaterial } from '../../../render/materials/sheet-ice';
import { Faces, turn, tube, type V2, type V3, type Vert } from './shape';
import { hash, pick, type Part } from './paint';

/** One icicle hanging from the origin: lumpy, slightly crooked, with a bright tip. */
export function icicle(length: number, r: number, seed: number, seg = 6, rings = Math.max(3, Math.min(7, Math.round(length / 0.09) + 2))): THREE.BufferGeometry {
  const n = rings, pts: V2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([t === 1 ? 0 : r * (1 - t) ** 0.8 * (1 + 0.16 * Math.sin(t * 19 + seed * 40)), -length * t]); }
  // Turned upward, so walk it from the tip.
  const lean = [pick(-0.06, 0.06, seed, 1), pick(-0.06, 0.06, seed, 2)];
  return whenMade(turn(pts.reverse(), seg, { soft: true }), (g) => {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = y * y / length; p.setXYZ(i, p.getX(i) + lean[0]! * t, y, p.getZ(i) + lean[1]! * t); }
  });
}

export interface FringeOptions {
  /** Longest icicle, metres. */
  max?: number;
  /** Per metre. */
  density?: number;
  seed?: number;
  /** 0..1 how much of the edge has any: they gather where water found a way. */
  cover?: number;
  /** Never seen from nearer than about four metres: four-sided, and a third of the triangles. */
  far?: boolean;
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
    p.ice(icicle(len, Math.min(0.036, 0.008 + len * 0.06), hash(seed, i, 3), o.far ? 4 : len > 0.25 ? 7 : 5, o.far ? (len > 0.3 ? 3 : 2) : undefined).translate(x, y + 0.006, z), 1);
  }
  // The lip: a run of thin ice the icicles grow from.
  const steps = Math.max(2, Math.ceil(L / (o.far ? 0.4 : 0.18))); let from = -1;
  for (let i = 0; i <= steps; i++) {
    const on = i < steps && flow(i / steps) > 1 - cover;
    if (on && from < 0) from = i;
    if (!on && from >= 0) {
      const start = from, count = i - from;
      if (count > 1) p.ice(tube(Array.from({ length: count + 1 }, (_, k) => at((start + k) / steps)), (t) => 0.018 * Math.min(1, 6 * Math.min(t, 1 - t) + 0.15), o.far ? 4 : 6), 0.85);
      from = -1;
    }
  }
}

/** Rime along an edge, a rail or a pipe: a rough white crust with needles in it, thick in patches. This is the white
 * that makes metal read as frozen from ten metres. Runs from a to c, `r` thick. */
export function rime(p: Part, a: V3, c: V3, o: { r?: number; seed?: number; cover?: number; needles?: number; step?: number } = {}) {
  const r = o.r ?? 0.03, seed = o.seed ?? 1, L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(3, Math.ceil(L / (o.step ?? 0.07))), cover = o.cover ?? 0.75;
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

/** A sheet of ice that ran down a face: fluted where it ran, ragged where it stopped, icicles on its longest runs.
 * Centred on x, hanging from y on the plane z. Start it at a ledge, a pipe or a seam: water comes from somewhere.
 * `thick` 0..1 goes from a clear skin to a milky cascade. */
export function glaze(p: Part, w: number, h: number, x: number, y: number, z: number, seed: number, o: { thick?: number; ry?: number; far?: boolean } = {}) {
  const s = sheet(), nx = Math.max(10, Math.ceil(w / (o.far ? 0.1 : 0.03))), ny = Math.max(5, Math.ceil(h / (o.far ? 0.4 : 0.11))), thick = o.thick ?? 0.55, deep = 0.02 + 0.07 * thick;
  const wave = (m: number, k: number) => { const u = m * k + seed * 13.7, i = Math.floor(u), q = u - i, e = q * q * (3 - 2 * q); return hash(seed, i, k) * (1 - e) + hash(seed, i + 1, k) * e; };
  // How far down each run got, in metres; and how proud the ice stands there.
  const run = (m: number) => h * Math.max(0.1, Math.sin(Math.min(1, Math.max(0, m / w)) * Math.PI) ** 0.5 * (0.25 + 0.42 * wave(m, 2.3) + 0.4 * wave(m, 6.5) ** 2));
  const proud = (m: number, down: number) => {
    const side = Math.min(1, Math.min(m, w - m) / 0.16), end = Math.min(1, Math.max(0, run(m) - down) / 0.22);
    return deep * Math.sqrt(Math.max(0, side * end)) * (0.12 + 1.05 * wave(m + 0.03 * Math.sin(down * 5), 10) + 0.1 * Math.sin(down * 21 + wave(m, 9) * 9));
  };
  const at = (i: number, j: number) => {
    const m = i / nx * w, down = j / ny * h, e = 0.012, a = proud(m, down);
    const nxx = -(proud(m + e, down) - proud(m - e, down)) / (2 * e), nyy = (proud(m, down + e) - proud(m, down - e)) / (2 * e), l = Math.hypot(nxx, nyy, 1);
    const inside = Math.min(1, Math.min(m, w - m) / 0.2, (run(m) - down) / 0.24 + 0.1);
    s.vert([m - w / 2, -down, 0.004 + a], [nxx / l, nyy / l, 1 / l], [m, -down * 0.5], inside, a / 0.09, thick * 0.55 + 0.25 * (1 - inside));
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (run(i / nx * w) > j / ny * h - 0.12 || run((i + 1) / nx * w) > j / ny * h - 0.12) for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]] as const) at(i + u, j + v);
  const placed = (g: THREE.BufferGeometry) => (o.ry ? g.rotateY(o.ry) : g).translate(x, y, z);
  const g = placed(s.build()); p.then((b, m) => putSheet(b, g.applyMatrix4(m)));
  for (let i = 2; i < nx - 1; i++) {
    const m = i / nx * w, r = run(m); if (r < run(m - w / nx) || r < run(m + w / nx) || r < h * 0.22 || Math.min(m, w - m) < 0.14) continue;
    // A cluster on each longest run: one long, a few short beside it.
    for (let k = 0; k < (o.far ? 1 : 4); k++) { const off = (k ? pick(-0.09, 0.09, seed, i, k) : 0), len = (k ? 0.35 : 1) * (0.1 + 0.24 * thick + 0.18 * hash(seed, i, k)); p.ice(placed(icicle(len, 0.009 + len * 0.045, hash(seed, i, k), o.far ? 4 : 6).translate(m + off - w / 2, -run(m + off) + 0.07, 0.008 + deep * 0.3)), 0.95); }
  }
}

/** A frozen puddle on a floor: clear and dark in the middle, white where it ends. `rx`, `rz` are about where it does. */
export function puddle(p: Part, rx: number, rz: number, x: number, y: number, z: number, seed: number) {
  const s = sheet(), n = 28, rings = [0, 0.35, 0.65, 0.85, 1] as const;
  const reach = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return 1.12 + 0.2 * Math.sin(a * 2 + seed * 3) + 0.13 * Math.sin(a * 3 + seed * 5) + 0.07 * Math.sin(a * 5 + seed); });
  const at = (i: number, r: number) => {
    const a = i / n * Math.PI * 2, k = rings[r]!, q = reach[i % n]! * k, u = Math.cos(a) * rx * q, v = -Math.sin(a) * rz * q;
    s.vert([u, 0.004 + 0.012 * (1 - k * k), v], [Math.cos(a) * k * 0.03, 1, -Math.sin(a) * k * 0.03], [u + seed, -v], Math.min(1, (1 - k) * 2.1), 0.6 - k * 0.4, 0);
  };
  for (let i = 0; i < n; i++) for (let r = 0; r < rings.length - 1; r++) { at(i, r); at(i, r + 1); at(i + 1, r + 1); if (r) { at(i, r); at(i + 1, r + 1); at(i + 1, r); } }
  const g = s.build().translate(x, y, z); p.then((b, m) => putSheet(b, g.applyMatrix4(m)));
}

/** Triangles for `sheetIceMaterial`: `inside` 0 at the outline, `thick` and `milk` 0..1. */
function sheet() {
  const pos: number[] = [], nor: number[] = [], uvs: number[] = [], col: number[] = [], byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  return {
    vert(at: V3, n: V3, uv: V2, inside: number, thick: number, milk: number) { pos.push(...at); nor.push(...n); uvs.push(...uv); col.push(byte(inside), byte(thick), byte(milk), 255); },
    build: () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
      .setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)).setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true)),
  };
}
function putSheet(b: LevelBuilder, g: THREE.BufferGeometry) {
  b.derive(SHEET, 'ice', sheetIceMaterial);
  b.geo(SHEET, g, { nativeUV: true, batch: 'kit-ice', castShadow: false });
}

/** A bank of frost where a wall or a machine meets the floor. Runs along x, piled against the plane z. */
export function skirt(p: Part, x0: number, x1: number, y: number, z: number, o: { height?: number; reach?: number; seed?: number } = {}) {
  const f = new Faces(), seed = o.seed ?? 1, H = o.height ?? 0.09, R = o.reach ?? 0.2, n = Math.max(3, Math.ceil((x1 - x0) / 0.16));
  const prof = [[0, 1], [0.18, 0.72], [0.5, 0.3], [1, 0]] as const;
  // Drifts swell and thin over half a metre or so; independent heights read as torn paper.
  const drift = (i: number) => { const u = i / 3.4, k = Math.floor(u), q = u - k, s = q * q * (3 - 2 * q); return pick(0.5, 1.12, seed, k) * (1 - s) + pick(0.5, 1.12, seed, k + 1) * s + pick(-0.09, 0.09, seed, i, 7); };
  const size = (i: number) => Math.max(0.12, Math.sin(Math.min(1, Math.min(i, n - i) / 2.5) * Math.PI / 2) * drift(i));
  const at = (i: number, k: number): Vert => {
    const s = size(i), [d, h] = prof[k]!;
    return { p: [x0 + (x1 - x0) * i / n, y + H * h * s, z + R * d * s], n: k === 3 ? [0, 1, 0.1] : [0, 0.75, 0.66], uv: [i * 0.16, d * R], shade: 1.02 };
  };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f.quad(at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k));
  p.add('frost', f.build(), { slide: true });
}
