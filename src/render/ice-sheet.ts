// Geometry for thick ice: a sheet that fills an outline, a section of it already cracked through, and the slabs that
// section falls into. Pattern coordinates and frost travel with each vertex, for `lakeIce` (materials/lake-ice.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { makeRng } from './materials/noise';

export type Loop = [number, number][];
/** Frost creeps in from these lines, over `reach` metres. */
export interface FrostEdge { line: Loop; closed?: boolean; reach: number; amount?: number }

/** Three out-of-step sines: a cheap, smooth, repeatable wobble in -1..1. The same point always gives the same answer. */
export const wobble = (x: number, z: number, seed = 0) =>
  0.5 * Math.sin(x * 1.7 + z * 0.9 + seed) + 0.3 * Math.sin(z * 2.9 - x * 1.3 + seed * 2.1) + 0.2 * Math.sin((x + z) * 4.7 + seed * 0.7);

/** An outline with its corners rounded off. */
export function roundLoop(loop: Loop, per = 6): Loop {
  const curve = new THREE.CatmullRomCurve3(loop.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  return curve.getSpacedPoints(loop.length * per).slice(0, -1).map(({ x, z }): [number, number] => [x, z]);
}
/** Distance to a line. Give `reach` where farther than that is all the same: it returns `reach`, much faster. */
export const lineDistance = (line: Loop, x: number, z: number, closed = true, reach = Infinity) => {
  let best = reach * reach;
  for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
    const a = line[i], b = line[(i + 1) % line.length], ax = a[0], az = a[1], bx = b[0], bz = b[1];
    if ((x < ax - reach && x < bx - reach) || (x > ax + reach && x > bx + reach) || (z < az - reach && z < bz - reach) || (z > az + reach && z > bz + reach)) continue;
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const ox = x - ax - dx * t, oz = z - az - dz * t;
    best = Math.min(best, ox * ox + oz * oz);
  }
  return Math.sqrt(best);
};
export function edgeFrost(edges: FrostEdge[], x: number, z: number) {
  let frost = 0;
  for (const { line, closed = true, reach, amount = 1 } of edges) frost = Math.max(frost, amount * (1 - lineDistance(line, x, z, closed, reach) / reach));
  return frost;
}

/** Position, normal, uv and the two attributes `lakeIce` reads. */
function iceGeometry(at: number[], normal: number[], ice: number[], rest = at) {
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2))
    .setAttribute('aIce', new THREE.Float32BufferAttribute(ice, 4)).setAttribute('aRest', new THREE.Float32BufferAttribute(rest, 3));
}

export interface SheetDef {
  outline: Loop; holes?: Loop[];
  /** Its top, and how thick it is as built. */
  y: number; thickness: number;
  /** Metres of ice to look through at a point: more than `thickness` where the pool goes on down. */
  depthAt(x: number, z: number): number;
  frost: FrostEdge[];
  stressAt?(x: number, z: number): number;
  /** Height of the underside, where it isn't level. */
  underAt?(x: number, z: number): number;
  /** Longest triangle edge, in metres: frost and depth are held per vertex. */
  detail?: number;
}

export function iceSheet({ outline, holes = [], y, thickness, depthAt, frost, stressAt, underAt, detail = 0.75 }: SheetDef) {
  const loop = <T extends THREE.Path>(path: T, points: Loop) => { points.forEach(([x, z], i) => i ? path.lineTo(x, -z) : path.moveTo(x, -z)); path.closePath(); return path; };
  const shape = loop(new THREE.Shape(), outline);
  shape.holes = holes.map((hole) => loop(new THREE.Path(), hole));
  const flat = new TessellateModifier(detail, 9).modify(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2));
  const p = flat.getAttribute('position'), top: number[] = [], under: number[] = [], up: number[] = [], down: number[] = [], ice: number[] = [], below: number[] = [];
  for (let i = 0; i < p.count; i += 3) for (const [k, j] of [[i, i], [i + 1, i + 2], [i + 2, i + 1]]) {
    const x = p.getX(k), z = p.getZ(k), values = [edgeFrost(frost, x, z), depthAt(x, z), stressAt?.(x, z) ?? 0, 0];
    top.push(x, y, z); up.push(0, 1, 0); ice.push(...values);
    const ux = p.getX(j), uz = p.getZ(j);
    under.push(ux, underAt?.(ux, uz) ?? y - thickness, uz); down.push(0, -1, 0);
    below.push(edgeFrost(frost, ux, uz) * 0.55, depthAt(ux, uz), stressAt?.(ux, uz) ?? 0, 0);
  }
  // The loop above walks each triangle as 0,1,2 for the top; ShapeGeometry already winds it to face up.
  flat.dispose();
  return { top: iceGeometry(top, up, ice), under: iceGeometry(under, down, below) };
}

export interface Slab { loop: Loop; centre: [number, number]; area: number }
/** A box of ice cracked into irregular slabs that fit together exactly. Its outer border is jagged, and never strays
 *  outside the box, so whatever collider the box had still covers it. */
export function crackBox(x0: number, z0: number, x1: number, z1: number, cells: [number, number], seed: number): { slabs: Slab[]; rim: Loop } {
  const random = makeRng(seed), [nx, nz] = cells, w = (x1 - x0) / nx, d = (z1 - z0) / nz;
  const seeds: Loop = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) seeds.push([x0 + (i + 0.5 + (random() - 0.5) * 0.85) * w, z0 + (j + 0.5 + (random() - 0.5) * 0.85) * d]);
  const on = (v: number, edge: number) => Math.abs(v - edge) < 1e-4;
  /** Where a point of the crack pattern really is. Neighbours share points, so they share the answer. */
  const place = ([x, z]: [number, number]): [number, number] => {
    const into = 0.03 + 0.17 * (1 + wobble(x * 2.6, z * 2.6, seed)) ** 1.3;
    const sx = 0.16 * wobble(x * 2.1, z * 2.1, seed + 3) + 0.05 * Math.sin(x * 21 + z * 17), sz = 0.16 * wobble(z * 2.1, x * 2.1, seed + 8) + 0.05 * Math.sin(z * 23 - x * 15);
    const px = on(x, x0) ? x0 + into : on(x, x1) ? x1 - into : x + sx, pz = on(z, z0) ? z0 + into : on(z, z1) ? z1 - into : z + sz;
    return [Math.min(x1 - 0.01, Math.max(x0 + 0.01, px)), Math.min(z1 - 0.01, Math.max(z0 + 0.01, pz))];
  };
  const divide = (a: [number, number], b: [number, number]) => {
    // Always cut from the same end, whichever slab asks.
    const flip = a[0] > b[0] + 1e-6 || (Math.abs(a[0] - b[0]) <= 1e-6 && a[1] > b[1]), [p, q] = flip ? [b, a] : [a, b];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.34));
    const cut = Array.from({ length: n + 1 }, (_, i): [number, number] => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]);
    return (flip ? cut.reverse() : cut).slice(0, -1);
  };
  const rim = new Map<string, [number, number]>();
  const slabs = seeds.map(([sx, sz], i): Slab => {
    let loop: Loop = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    seeds.forEach(([ox, oz], j) => {
      if (i === j) return;
      const nxv = ox - sx, nzv = oz - sz, mid = ((ox + sx) * nxv + (oz + sz) * nzv) / 2;
      const side = ([x, z]: [number, number]) => x * nxv + z * nzv - mid;
      const next: Loop = [];
      loop.forEach((a, k) => {
        const b = loop[(k + 1) % loop.length], da = side(a), db = side(b);
        if (da <= 0) next.push(a);
        if (da * db < 0) { const t = da / (da - db); next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      });
      loop = next;
    });
    const dense = loop.flatMap((a, k) => divide(a, loop[(k + 1) % loop.length]));
    for (const at of dense) if (on(at[0], x0) || on(at[0], x1) || on(at[1], z0) || on(at[1], z1)) rim.set(at.map((v) => v.toFixed(3)).join(), at);
    const placed = dense.map(place);
    const area = Math.abs(placed.reduce((sum, [ax, az], k) => { const [bx, bz] = placed[(k + 1) % placed.length]; return sum + ax * bz - bx * az; }, 0)) / 2;
    const centre = placed.reduce(([cx, cz], [px, pz]) => [cx + px / placed.length, cz + pz / placed.length], [0, 0]) as [number, number];
    return { loop: placed, centre, area };
  });
  // Round the border in order.
  const along = ([x, z]: [number, number]) => on(z, z0) ? x - x0 : on(x, x1) ? (x1 - x0) + z - z0 : on(z, z1) ? (x1 - x0) * 2 + (z1 - z0) - (x - x0) : 2 * (x1 - x0 + z1 - z0) - (z - z0);
  return { slabs, rim: [...rim.values()].sort((a, b) => along(a) - along(b)).map(place) };
}

/** One slab, with a chipped top edge, an uneven belly and thick broken sides, modelled where it lies in the sheet. */
export function iceSlab({ loop, centre: [cx, cz] }: Slab, y: number, thickness: number, depth: number, seed: number) {
  const at: number[] = [], normal: number[] = [], ice: number[] = [];
  const n = loop.length, pull = ([x, z]: [number, number], by: number): [number, number] => {
    const r = Math.hypot(x - cx, z - cz) || 1;
    return [x + (cx - x) / r * by, z + (cz - z) / r * by];
  };
  const belly = (x: number, z: number) => y - thickness * (1 + 0.34 * wobble(x * 1.9, z * 1.9, seed));
  const tri = (a: number[], b: number[], c: number[], v: number[][], up?: number) => {
    const u = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    for (const [i, p] of [a, b, c].entries()) { at.push(...p); normal.push(...(up ? [0, up, 0] : u.toArray())); ice.push(...v[i]); }
  };
  // Which way round the loop runs decides which way the faces look.
  const turn = loop.reduce((sum, [ax, az], k) => { const [bx, bz] = loop[(k + 1) % n]; return sum + ax * bz - bx * az; }, 0) > 0;
  const face = (a: number[], b: number[], c: number[], v: [number[], number[], number[]], up?: number) => turn ? tri(a, c, b, [v[0], v[2], v[1]], up) : tri(a, b, c, v, up);
  const lip = [0.92, depth, 1, 0], inner = [0.3, depth, 0.62, 0], side = [0.1, depth, 0.5, 1], crust = [0.8, depth, 0.7, 1];
  for (let k = 0; k < n; k++) {
    const a = loop[k], b = loop[(k + 1) % n], a1 = pull(a, 0.02), b1 = pull(b, 0.02), a2 = pull(a, 0.17), b2 = pull(b, 0.17);
    const ta = [a1[0], y, a1[1]], tb = [b1[0], y, b1[1]], ia = [a2[0], y, a2[1]], ib = [b2[0], y, b2[1]], c = [cx, y, cz];
    face(ta, tb, ib, [lip, lip, inner], 1); face(ta, ib, ia, [lip, inner, inner], 1); face(ia, ib, c, [inner, inner, [0.12, depth, 0.55, 0]], 1);
    const la = [a[0], y - 0.028, a[1]], lb = [b[0], y - 0.028, b[1]], ba = [a2[0] * 0.35 + a[0] * 0.65, belly(...a), a2[1] * 0.35 + a[1] * 0.65], bb = [b2[0] * 0.35 + b[0] * 0.65, belly(...b), b2[1] * 0.35 + b[1] * 0.65];
    face(tb, ta, la, [crust, crust, crust]); face(tb, la, lb, [crust, crust, crust]);
    face(lb, la, ba, [crust, crust, side]); face(lb, ba, bb, [crust, side, side]);
    face(bb, ba, [cx, belly(cx, cz), cz], [lip, lip, inner], undefined);
  }
  return iceGeometry(at, normal, ice);
}

/** The broken edge left round a hole, seen from inside it and from below, with ice fangs hanging where it tore. */
export function iceRim(rim: Loop, y: number, thickness: number, depth: number, seed: number) {
  const at: number[] = [], normal: number[] = [], ice: number[] = [], n = rim.length, random = makeRng(seed);
  const cx = rim.reduce((s, [x]) => s + x / n, 0), cz = rim.reduce((s, [, z]) => s + z / n, 0);
  const fang = rim.map(() => 0.015 + 0.06 * random() + (random() < 0.3 ? 0.07 * random() : 0));
  const push = (p: number[][], v: number[][]) => {
    const u = new THREE.Vector3(...p[1].map((q, i) => q - p[0][i]) as [number, number, number]).cross(new THREE.Vector3(...p[2].map((q, i) => q - p[0][i]) as [number, number, number])).normalize();
    // Every face of the rim looks into the hole or down.
    const into = u.x * (cx - p[0][0]) + u.z * (cz - p[0][2]) - u.y * 0.4;
    for (const i of into < 0 ? [0, 2, 1] : [0, 1, 2]) { at.push(...p[i]); normal.push(...u.clone().multiplyScalar(into < 0 ? -1 : 1).toArray()); ice.push(...v[i]); }
  };
  const outward = ([x, z]: [number, number], by: number) => { const r = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / r * by, z + (z - cz) / r * by]; };
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, a = rim[k], b = rim[j], [ax, az] = outward(a, 0.05), [bx, bz] = outward(b, 0.05), [ox, oz] = outward(a, 0.3), [qx, qz] = outward(b, 0.3);
    const ta = [a[0], y, a[1]], tb = [b[0], y, b[1]], fa = [ax, y - thickness - fang[k], az], fb = [bx, y - thickness - fang[j], bz];
    const ua = [ox, y - thickness - 0.002, oz], ub = [qx, y - thickness - 0.002, qz];
    // The middle of each stretch hangs least, so every fang stands by itself.
    const m = [(ax + bx) / 2, y - thickness * (0.9 + 0.1 * random()), (az + bz) / 2], mt = [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], mu = [(ox + qx) / 2, y - thickness - 0.002, (oz + qz) / 2];
    const crust = [0.85, depth, 0.6, 1], face = [0.12, depth, 0.45, 1], back = [0.35, depth, 0.6, 0.7];
    push([ta, mt, m], [crust, crust, face]); push([ta, m, fa], [crust, face, face]); push([mt, tb, fb], [crust, crust, face]); push([mt, fb, m], [crust, face, face]);
    push([fa, m, mu], [face, face, back]); push([fa, mu, ua], [face, back, back]); push([m, fb, ub], [face, face, back]); push([m, ub, mu], [face, back, back]);
  }
  return iceGeometry(at, normal, ice);
}
export const mergeIce = (list: THREE.BufferGeometry[]) => mergeGeometries(list, false)!;
