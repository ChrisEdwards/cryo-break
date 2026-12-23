// What the Heart is built from, on top of the ring kit: its own version of the ring material (warm, damp, no frost) and
// parts for curves: beams along any line, planter fronts, walkway panels, padded cells.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { gardenEnvironment } from '../../render/materials/garden-environment';
import { GARDEN_RING, RING, ringMaterial } from '../../render/materials/ring';
import { wetten } from '../../render/materials/wet-steel';
import type { Outline } from '../shared/blockout';
import { day, heartBounce } from './heart-bounce';
import { GROUND, POND } from './heart-layout';
import { box, Faces, plate, turn, unit, type G, type V2, type Vert } from '../kit/shape';
import { hash, pick, type Coat, type Paint, type Part } from '../kit/paint';

const SKY = 0.15;
const movers = new WeakMap<LevelBuilder, THREE.Mesh[]>();
/** A part that moves by itself, in the garden's material. Call inside `dress`. */
export function mover(b: LevelBuilder, p: Part): THREE.Mesh {
  const mesh = new THREE.Mesh(p.bake()), list = movers.get(b) ?? [];
  movers.set(b, [...list, mesh]);
  return mesh;
}
/** The pond's bank: the same, wet up to the water and a little over it. */
export const BANK = `${GARDEN_RING}-bank`;
const WEATHER = { value: new THREE.Vector3(0, 0, 0.55) };
/** Draw everything `build` makes in the garden's own ring material. `sector` splits the room so that what is behind you
 * isn't drawn; only a sector named with a trailing `*` casts shadows. */
export function dress(b: LevelBuilder, sector: string, build: () => void, mat = GARDEN_RING) {
  b.derive(mat, 'steel', () => {
    const m = ringMaterial(undefined, WEATHER);
    if (mat === BANK) wetten(m, { wet: 0, tide: GROUND - POND.water + 0.03, below: 1, runs: 0, drops: 0.3, soak: 0.55 });
    heartBounce.apply(m);
    m.name = mat; m.envMap = gardenEnvironment(); m.envMapIntensity = SKY;
    if (mat === GARDEN_RING) for (const mesh of movers.get(b) ?? []) mesh.material = m;
    return m;
  });
  const { geo } = b, casts = sector.endsWith('*');
  b.geo = (name, g, o) => {
    if (name !== RING) return geo.call(b, name, g, o);
    if (g.userData.skin) g.userData.skin = g.userData.skin.replace(RING, mat);
    geo.call(b, mat, g, { nativeUV: true, batch: `heart-${sector}`, castShadow: casts });
  };
  try { build(); } finally { b.geo = geo; }
}

const sub = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const add = (p: V3, u: V3, a: number, v: V3, c: number): V3 => [p[0] + u[0] * a + v[0] * c, p[1] + u[1] * a + v[1] * c, p[2] + u[2] * a + v[2] * c];

/** Carry a section [across, out] along a line. `out` says which way its second axis points at each corner of the line;
 * across is then the line's direction × out. Mitred at the corners. Sharp edges wear if `wear`. */
export function beam(line: V3[], section: V2[], out: V3 | ((i: number) => V3), o: { closed?: boolean; open?: boolean; wear?: number; shade?: number[]; caps?: boolean } = {}): G {
  const f = new Faces(), n = line.length, m = section.length, dirOf = typeof out === 'function' ? out : () => out, seg = o.closed ? n : n - 1;
  const step = (i: number) => unit(sub(line[(i + 1 + n) % n]!, line[(i + n) % n]!));
  const area = section.reduce((s, [x, y], i) => { const [a, c] = section[(i + 1) % m]!; return s + x * c - a * y; }, 0), flip = area < 0;
  const at = line.map((p, i) => {
    const a = o.closed || i > 0 ? step(i - 1) : step(0), c = o.closed || i < n - 1 ? step(i) : step(n - 2);
    const t = unit([a[0] + c[0], a[1] + c[1], a[2] + c[2]]), side = unit(cross(dirOf(i), t)), up = unit(cross(t, side));
    const k = 1 / Math.max(0.35, a[0] * t[0] + a[1] * t[1] + a[2] * t[2]);
    return { p, side, up, k };
  });
  let run = 0;
  for (let i = 0; i < seg; i++) {
    const A = at[i]!, B = at[(i + 1) % n]!, len = Math.hypot(...sub(B.p, A.p)); let v = 0;
    for (let j = 0; j < (o.open ? m - 1 : m); j++) {
      const [x0, y0] = section[j]!, [x1, y1] = section[(j + 1) % m]!, w = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / w * (flip ? -1 : 1), ny = -(x1 - x0) / w * (flip ? -1 : 1);
      const vert = (q: typeof A, x: number, y: number, s: number, t: number): Vert => ({ p: add(q.p, q.side, x * q.k, q.up, y), n: unit(add([0, 0, 0], q.side, nx, q.up, ny)), uv: [run + s, t], wear: w < 0.035 ? o.wear ?? 1 : 0, shade: o.shade?.[j] ?? 1 });
      const q = [vert(A, x0, y0, 0, v), vert(A, x1, y1, 0, v + w), vert(B, x1, y1, len, v + w), vert(B, x0, y0, len, v)] as const;
      const g = cross(sub(q[1].p as V3, q[0].p as V3), sub(q[2].p as V3, q[0].p as V3)), nn = q[0].n;
      if (g[0] * nn[0]! + g[1] * nn[1]! + g[2] * nn[2]! > 0) f.quad(...q); else f.quad(q[0], q[3], q[2], q[1]);
      v += w;
    }
    run += len;
  }
  if (!o.closed && !o.open && o.caps !== false) {
    const tris = THREE.ShapeUtils.triangulateShape(section.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const [i, s] of [[0, -1], [n - 1, 1]] as const) {
      const q = at[i]!, d = s < 0 ? step(0) : step(n - 2), nn: V3 = [d[0] * s, d[1] * s, d[2] * s];
      for (const t of tris) {
        const c = t.map((k): Vert => ({ p: add(q.p, q.side, section[k]![0] * q.k, q.up, section[k]![1]), n: nn, uv: section[k]! })), g = cross(sub(c[1]!.p as V3, c[0]!.p as V3), sub(c[2]!.p as V3, c[0]!.p as V3));
        if (g[0] * nn[0] + g[1] * nn[1] + g[2] * nn[2] > 0) f.tri(c[0]!, c[1]!, c[2]!); else f.tri(c[0]!, c[2]!, c[1]!);
      }
    }
  }
  return f.build();
}
/** A chamfered bar section, w across and from `lo` to `hi` out. */
export const bar = (w: number, lo: number, hi: number, c = 0.012): V2[] => [[-w / 2, lo], [w / 2, lo], [w / 2, hi - c], [w / 2 - c, hi], [-w / 2 + c, hi], [-w / 2, hi - c]];
/** A round section. */
export const round = (r: number, n = 7): V2[] => Array.from({ length: n }, (_, i): V2 => [Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r]);

/** A cell of padded blanket between four corners (going round), swelling `puff` toward `n`. */
export function pillow([a, c, d, e]: readonly [V3, V3, V3, V3], n: V3, puff: number, o: { cells?: number; slide?: V2; uv?: V2 } = {}): G {
  const f = new Faces(), k = o.cells ?? 3, [u0, v0] = o.slide ?? [0, 0], [U, V] = o.uv ?? [1, 1];
  const hill = (t: number) => Math.sin(Math.PI * t) ** 0.6;
  const at = (i: number, j: number): V3 => {
    const u = Math.max(0, Math.min(1, i / k)), v = Math.max(0, Math.min(1, j / k)), h = puff * hill(u) * hill(v);
    return [0, 1, 2].map((q) => (a[q]! * (1 - u) + c[q]! * u) * (1 - v) + (e[q]! * (1 - u) + d[q]! * u) * v + n[q]! * h) as V3;
  };
  const flat = unit(cross(sub(c, a), sub(e, a))), sign = flat[0] * n[0] + flat[1] * n[1] + flat[2] * n[2] < 0 ? -1 : 1;
  const vert = (i: number, j: number): Vert => {
    // A cell drawn in to a point has no tangent there.
    const c = cross(sub(at(i + 0.5, j), at(i - 0.5, j)), sub(at(i, j + 0.5), at(i, j - 0.5))), m = Math.hypot(...c) > 1e-6 ? unit(c) : n.map((v) => v * sign), rim = Math.min(i, k - i, j, k - j) === 0;
    return { p: at(i, j), n: [m[0]! * sign, m[1]! * sign, m[2]! * sign], uv: [u0 + U * i / k, v0 + V * j / k], shade: rim ? 0.8 : 1.03 };
  };
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const q = [vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)] as const;
    if (sign > 0) f.quad(...q); else f.quad(q[0], q[3], q[2], q[1]);
  }
  return f.build();
}

/** The stitched seams of a pillow, along its own cell lines: they turn a wide smooth swelling into a quilt. */
export function stitches(corners: readonly [V3, V3, V3, V3], n: V3, puff: number, k: number): G[] {
  const [a, c, d, e] = corners, hill = (t: number) => Math.sin(Math.PI * t) ** 0.6;
  const at = (u: number, v: number): V3 => [0, 1, 2].map((q) => (a[q]! * (1 - u) + c[q]! * u) * (1 - v) + (e[q]! * (1 - u) + d[q]! * u) * v + n[q]! * puff * hill(u) * hill(v)) as V3;
  return Array.from({ length: (k - 1) * 2 }, (_, i) => {
    const t = (i % (k - 1) + 1) / k, line = Array.from({ length: k + 1 }, (_, j) => i < k - 1 ? at(t, j / k) : at(j / k, t));
    return beam(line, [[-0.045, -0.01], [0, 0.035], [0.045, -0.01]], n, { open: true, wear: 0 });
  });
}

/** A pan-headed fixing for places nobody kneels: five triangles, standing on +y. */
export const stud = (r = 0.018) => turn([[r, 0], [r * 0.7, r * 0.5], [0, r * 0.55]], 5, { soft: true });

/** The flat of a floor as a plate: drawn in x and -z, facing up at y. */
const level = (g: G, y: number) => g.rotateX(-Math.PI / 2).translate(0, y, 0);
const shrink = (poly: V2[], by: number): V2[] => poly.map((p, i) => {
  const a = poly[(i + poly.length - 1) % poly.length]!, c = poly[(i + 1) % poly.length]!, u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]];
  const lu = Math.hypot(u[0]!, u[1]!) || 1, lv = Math.hypot(v[0]!, v[1]!) || 1, n1 = [-u[1]! / lu, u[0]! / lu], n2 = [-v[1]! / lv, v[0]! / lv];
  const k = 1 / Math.max(0.4, (1 + n1[0]! * n2[0]! + n1[1]! * n2[1]!));
  return [p[0] + (n1[0]! + n2[0]!) * by * k, p[1] + (n1[1]! + n2[1]!) * by * k];
});
const area = (p: V2[]) => p.reduce((s, [x, y], i) => { const [a, c] = p[(i + 1) % p.length]!; return s + x * c - a * y; }, 0) / 2;
/** One panel of walkway on [x, z] corners: a pressed frame, perforated sheet let into it, a fixing at each corner. */
export function deckPanel(p: Part, corners: Outline, y: number, o: { seed?: number; frame?: number; sheet?: Paint; wet?: number } = {}) {
  let poly: V2[] = corners.map(([x, z]) => [x, -z]);
  poly = poly.filter(([x, w], i) => { const [a, c] = poly[(i + 1) % poly.length]!; return Math.hypot(a - x, c - w) > 0.03; });
  if (poly.length < 3 || Math.abs(area(poly)) < 0.05) return;
  if (area(poly) < 0) poly.reverse();
  const seed = o.seed ?? hash(...poly[0]!), rim = o.frame ?? 0.055, outer = shrink(poly, 0.006), inner = shrink(poly, rim), coat: Coat = { shade: pick(0.88, 1.1, seed), slide: [pick(0, 3, seed, 1), pick(0, 3, seed, 2)], wet: o.wet };
  const rimPaint: Paint = o.wet ? 'deckWetFrame' : o.sheet === 'deckPale' ? 'aluminium' : 'deckFrame';
  if (area(inner) < 0.02) { p.add(rimPaint, level(plate(outer, 0.03, { c: 0.004 }), y), coat); return; }
  p.add(rimPaint, level(plate(outer, 0.03, { holes: [inner], c: 0.004 }), y), coat);
  p.add(o.sheet ?? (o.wet ? 'deckWet' : 'deckPerf'), level(plate(shrink(poly, rim - 0.004), 0.004, { c: 0.001 }), y - 0.007), coat);
  for (const [x, w] of shrink(poly, rim * 0.52)) p.add('stainless', stud(0.013).translate(x, y - 0.001, -w), {});
}
/** The part of a convex or concave outline inside a convex window (Sutherland–Hodgman). */
export function clip(subject: Outline, window: Outline): Outline {
  const turnOf = Math.sign(area(window as V2[])); let out = subject;
  window.forEach(([ax, az], i) => {
    const [bx, bz] = window[(i + 1) % window.length]!, side = ([x, z]: Outline[number]) => ((bx - ax) * (z - az) - (bz - az) * (x - ax)) * turnOf, list = out; out = [];
    list.forEach((p, k) => {
      const q = list[(k + 1) % list.length]!, s = side(p), t = side(q);
      if (s >= 0) out.push(p);
      if (s * t < 0) { const r = s / (s - t); out.push([p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r]); }
    });
  });
  return out;
}

export interface FrontOptions {
  paint?: Paint; cap?: Paint | null;
  /** Low lights let into every so many panels, 0 for none. */
  lamps?: number;
  /** Widest panel, and tallest before a second row. */
  pitch?: number; row?: number;
  /** A drain and its trap now and then. */
  drains?: boolean;
  foot?: boolean; seed?: number;
}
/** The front of a planter or a terrace: enamelled panels on a plinth under a rolled cap, along a polyline with the open side on its
 * left seen from above (as `beside`). The cap overhangs the bed by a hand. */
export function front(p: Part, line: Outline, y0: number, y1: number, o: FrontOptions = {}) {
  const pitch = o.pitch ?? 1.5, h = y1 - y0, foot = o.foot === false ? 0 : Math.min(0.09, h * 0.2), base = o.paint ?? 'kerbStone', seed = o.seed ?? hash(...line[0]!, y0);
  let count = Math.floor(hash(seed) * 3);
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [cx, cz] = line[i]!, run = Math.hypot(cx - ax, cz - az); if (run < 0.05) continue;
    const ux = (cx - ax) / run, uz = (cz - az) / run, yaw = Math.atan2(uz, -ux), n = Math.max(1, Math.round(run / pitch)), w = run / n, rows = Math.max(1, Math.round((h - foot) / (o.row ?? 1.05)));
    // Local: x back along the line, z out over the open side.
    const m = new THREE.Matrix4().makeRotationY(yaw), put = (paint: Paint, g: G, s: number, y: number, z: number, coat: Coat = {}) => p.add(paint, g.applyMatrix4(m).translate(ax + ux * s + uz * z, y, az + uz * s - ux * z), coat);
    if (foot) put('castDark', box(run, foot, 0.05, 0.008, { open: ['-z', '-y'] }), run / 2, y0 + foot / 2, 0.012, { slide: true });
    for (let k = 0; k < n; k++) for (let r = 0; r < rows; r++) {
      const s = (k + 0.5) * w, ph = (h - foot) / rows, y = y0 + foot + (r + 0.5) * ph, coat: Coat = { shade: pick(0.87, 1.1, seed, i, k, r), slide: [pick(0, 5, seed, i, k), pick(0, 5, seed, i, k, r)] };
      put(base, box(w - 0.014, ph - 0.014, 0.05, 0.012, { open: ['-z'], border: 0.3 }), s, y, 0.02, coat);
      if (h > 0.3) for (const x of [-1, 1]) for (const v of ph > 0.6 ? [-1, 1] : [1]) put('stainless', stud(0.013).rotateX(Math.PI / 2), s + x * (w / 2 - 0.06), y + v * (ph / 2 - 0.055), 0.045);
      if (r || h < 0.4) continue;
      count++;
      if (o.lamps && count % o.lamps === 0) {
        const at = Math.min(y0 + 0.32, y0 + h * 0.52), q = new THREE.Matrix4().makeRotationY(yaw).setPosition(ax + ux * s + uz * 0.045, at, az + uz * s - ux * 0.045);
        put('castDark', plate([[-0.085, -0.11], [0.085, -0.11], [0.085, 0.11], [-0.085, 0.11]], 0.016, { holes: [[[-0.058, -0.083], [0.058, -0.083], [0.058, 0.083], [-0.058, 0.083]]], c: 0.004 }), s, at, 0.06);
        p.lens(box(0.12, 0.17, 0.006, 0.001, { open: ['-z'] }).translate(0, 0, 0.003).applyMatrix4(q), 0xffc27a, 7);
        // Never taller than the front it lies on, or its glow stands in the air over the bed.
        p.wash(0xffb060, 0.7, 2.4, 2 * Math.min(0.9, y1 - at - 0.05), ax + ux * s + uz * 0.052, at, az + uz * s - ux * 0.052, yaw);
        p.wash(0xffb060, 0.62, 2.5, 2.3, ax + ux * s + uz * 0.55, y0 + 0.034, az + uz * s - ux * 0.55, yaw, -Math.PI / 2);
      } else if (o.drains && count % 7 === 3 && h > 0.45) {
        put('stainless', turn([[0.075, 0], [0.075, 0.012], [0.062, 0.018], [0.058, 0.01], [0, 0.01]], 14).rotateX(Math.PI / 2), s - w * 0.2, y0 + foot + 0.13, 0.044);
        put('black', turn([[0.05, 0], [0, 0.0005]], 10).rotateX(Math.PI / 2), s - w * 0.2, y0 + foot + 0.13, 0.055);
      }
    }
  }
  if (o.cap === null) return;
  // The rim you lean on: folded metal, its lip turned down over the panels.
  p.add(o.cap ?? 'castGrey', beam(line.map(([x, z]): V3 => [x, y1, z]), [[0.075, -0.055], [0.085, 0.012], [0.072, 0.026], [-0.1, 0.026], [-0.112, 0.014], [-0.112, -0.05]], [0, 1, 0], { open: true }), { slide: true, shade: pick(0.56, 0.66, seed, 9) });
}
