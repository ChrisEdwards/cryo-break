// The ring's ceiling, on any outline and in steps: main beams across the short way, coffers between them filled with
// trays, louvres, insulation or a light, and an edge beam round the walls. Heights are the undersides the blockout set:
// everything here hangs less than DEPTH below the roof it is given, so keep DEPTH clear above a jump.
import * as THREE from 'three';
import { eachTier } from '../../render/tiers';
import { barX, bend, box, plate, rib, tube, type V2 } from './shape';
import { hash, pick, Part, type Paint } from './paint';
import { hexBolt, panel, type PanelKind } from './panels';
import { panelLight, type Glow } from './fixtures';
import { insidePoly } from '../../game/level';
import type { Outline } from '../shared/blockout';
import type { LevelBuilder } from '../../game/level';

export const CEILING_DEPTH = 0.32;
export type Coffer = 'panel' | 'vent' | 'perf' | 'quilt' | 'open' | 'light' | 'ribbed';
export interface CeilingStyle { beam: Paint; panel: Paint; metal: Paint; frost: number; coffers: Coffer[]; pitch: number; bay: number;
  /** Ten metres up and more: leave off the bolts and the holes in the beams. */
  far?: boolean }
export const RING_CEILING: CeilingStyle = {
  beam: 'aluminiumDark', panel: 'sageDark', metal: 'aluminium', frost: 0.15, pitch: 2.4, bay: 1.2,
  coffers: ['panel', 'panel', 'open', 'vent', 'panel', 'perf', 'quilt', 'open'],
};
export interface CeilingOptions {
  outline: Outline;
  /** Underside of the blockout's roof. */
  y: number;
  /** Which way the main beams run. They should cross the way you walk. */
  beams?: 'x' | 'z';
  style?: Partial<CeilingStyle>;
  /** Choose what fills the coffer whose centre is here; undefined for the default deal. */
  coffer?: (x: number, z: number) => Coffer | undefined;
  /** For every 'light' coffer. */
  light?: (x: number, z: number) => Glow | undefined;
  /** Leave these out: shafts, hatches, an overhead crane. */
  holes?: Outline[];
  seed?: number;
}

/** Where the line `v = at` crosses an outline, as inside intervals of u. `axis` is the axis u runs along. */
export function crossings(outline: Outline, axis: 'x' | 'z', at: number): [number, number][] {
  const hits: number[] = [], u = axis === 'x' ? 0 : 1, v = 1 - u;
  outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]!; if ((p[v]! > at) !== (q[v]! > at)) hits.push(p[u]! + (at - p[v]!) / (q[v]! - p[v]!) * (q[u]! - p[u]!)); });
  hits.sort((a, b) => a - b);
  const out: [number, number][] = []; for (let i = 0; i + 1 < hits.length; i += 2) out.push([hits[i]!, hits[i + 1]!]);
  return out;
}

/** Draws only. Keep the blockout's roof collider. */
export function ceiling(b: LevelBuilder, o: CeilingOptions) {
  const style = { ...RING_CEILING, ...o.style }, along = o.beams ?? 'x', seed = o.seed ?? 0, y = o.y;
  const vs = o.outline.map((p) => p[along === 'x' ? 1 : 0]), v0 = Math.min(...vs), v1 = Math.max(...vs), n = Math.max(1, Math.round((v1 - v0) / style.pitch)), pitch = (v1 - v0) / n;
  // Beams run along local x; for beams along z the whole part turns a quarter.
  const yaw = along === 'x' ? 0 : -Math.PI / 2, place = (p: Part, u: number, v: number) => along === 'x' ? p.place(b, [u, y, v]) : p.place(b, [v, y, u], yaw);
  const world = (u: number, v: number): [number, number] => along === 'x' ? [u, v] : [v, u];
  const inHole = (u: number, v: number) => (o.holes ?? []).some((h) => insidePoly(h, ...world(u, v)));
  const holed = (list: [number, number][], v: number) => {
    let out = list;
    for (const h of o.holes ?? []) for (const [a, z] of crossings(h, along, v)) out = out.flatMap(([p, q]): [number, number][] => a >= q || z <= p ? [[p, q]] : [...(a - p > 0.1 ? [[p, a] as [number, number]] : []), ...(q - z > 0.1 ? [[z, q] as [number, number]] : [])]);
    return out;
  };
  for (let i = 0; i <= n; i++) {
    const v = v0 + i * pitch;
    if (i > 0 && i < n) for (const [a, z] of holed(crossings(o.outline, along, v), v)) {
      if (z - a < 0.6) continue;
      // Main beam: a box girder with a cap flange and lightening holes in its web.
      const p = new Part(), L = z - a, D = 0.26, web = 0.07;
      p.add(style.beam, barX([[-0.13, 0], [-0.13, -0.02], [-web, -0.035], [-web, -D + 0.03], [-0.115, -D + 0.018], [-0.115, -D], [0.115, -D], [0.115, -D + 0.018], [web, -D + 0.03], [web, -0.035], [0.13, -0.02], [0.13, 0]], L, { bevel: 0.005 }), { slide: [pick(0, 9, seed, i), 0], frost: style.frost });
      p.add(style.metal, box(L, 0.012, 0.1, 0.004, { open: ['+y', '+x', '-x'] }).translate(L / 2, -D - 0.006, 0), { slide: true, frost: style.frost });
      if (!style.far) for (let x = 0.3; x < L - 0.1; x += 0.6) p.add('stainless', hexBolt(0.012).rotateX(Math.PI / 2).translate(x, -D - 0.012, x % 1.2 < 0.6 ? 0.03 : -0.03), { frost: style.frost });
      if (!style.far) for (let x = 0.45; x < L - 0.4; x += 0.9) for (const s of [-1, 1]) p.add('black', plate(octagon(0.16, 0.055), 0.004, { c: 0.002 }).rotateY(s > 0 ? 0 : Math.PI).translate(x, -D / 2, s * (web + 0.0065)), {});
      place(p, a, v);
    }
    if (i === n) continue;
    // Coffers between this beam and the next: only where both sides of the bay are inside.
    const c = v + pitch / 2, near = crossings(o.outline, along, v + 0.12), far = crossings(o.outline, along, v + pitch - 0.12), mid = crossings(o.outline, along, c);
    for (const [ma, mz] of mid) {
      const cover = (list: [number, number][]) => list.find(([a, z]) => a < mz && z > ma) ?? [ma, mz];
      const a = Math.max(ma, cover(near)[0], cover(far)[0]), z = Math.min(mz, cover(near)[1], cover(far)[1]);
      const lo = Math.min(ma, cover(near)[0], cover(far)[0]), hi = Math.max(mz, cover(near)[1], cover(far)[1]);
      const m = Math.max(1, Math.round((z - a) / style.bay)), w = (z - a) / m;
      if (z - a > 0.5) for (let k = 0; k < m; k++) {
        const u = a + (k + 0.5) * w, [wx, wz] = world(u, c), s = hash(seed, i, k, 3);
        if (inHole(u, c)) continue;
        const kind = o.coffer?.(wx, wz) ?? style.coffers[Math.floor(s * style.coffers.length)]!, p = new Part();
        coffer(p, kind, w, pitch - 0.26, style, s, kind === 'light' ? o.light?.(wx, wz) : undefined);
        // Purlin between this coffer and the next.
        if (k > 0) p.add(style.beam, box(0.07, 0.12, pitch - 0.2, 0.008, { open: ['+y', '+z', '-z'] }).translate(-w / 2, -0.06, 0), { slide: true, frost: style.frost });
        place(p, u, c);
      }
      // Odd corners a coffer can't fill get plain infill, cut to the outline.
      for (const [p0, p1, side] of [[lo, a, 0], [z, hi, 1]] as const) if (p1 - p0 > 0.08) {
        const at = (vv: number) => { const list = crossings(o.outline, along, vv), hit = list.find(([p, q]) => p < mz && q > ma) ?? [ma, mz]; return hit[side]; };
        const u0 = at(v + 0.02), u1 = at(v + pitch - 0.02), inner = side ? z : a, tri: V2[] = [[inner, v], [u0, v], [u1, v + pitch], [inner, v + pitch]];
        const q = new Part(), cut = tri.map(([uu, vv]): V2 => along === 'x' ? [uu - inner, vv - v] : [vv - v, uu - inner]);
        q.add(style.panel, plate(cut, 0.03, { c: 0.008 }).rotateX(Math.PI / 2).translate(0, -0.04, 0), { slide: true, shade: 0.8, frost: style.frost });
        q.place(b, along === 'x' ? [inner, y, v] : [v, y, inner]);
      }
    }
  }
}
const octagon = (w: number, h: number): V2[] => { const c = h * 0.6; return [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]]; };

/** Fill one coffer, centred, its opening w (x) by d (z), hanging from y = 0. */
function coffer(p: Part, kind: Coffer, w: number, d: number, style: CeilingStyle, seed: number, glow?: Glow) {
  const lay = new Part(), W = w - 0.07, up = -0.03, opts = { paint: style.panel, metal: style.metal, seed, frost: style.frost * 0.7, far: true };
  const board = (k: PanelKind, paint: Paint = style.panel) => panel(lay, k, -W / 2, W / 2, -d / 2, d / 2, 0, { ...opts, paint });
  switch (kind) {
    case 'panel': board(seed < 0.5 ? 'plain' : 'pressed'); break;
    case 'ribbed': board('ribbed', style.metal); break;
    case 'vent': board('vent', style.metal); break;
    case 'perf': board('perf', 'perf'); break;
    case 'quilt': lay.add('quiltDark', box(W, d, 0.05, 0.03, { open: ['-z'], border: 0.4 }).translate(0, 0, 0.025), { slide: true, frost: style.frost }); break;
    case 'light': lay.add(style.panel, box(W, d, 0.02, 0.004, { open: ['-z'], border: 0.3 }).translate(0, 0, 0.01), { slide: true, shade: 0.85 }); lay.merge(panelLight(Math.min(1.5, W - 0.24), Math.min(0.7, d - 0.3), glow ?? {}), 0, 0, 0.02); break;
    case 'open': {
      // The cover is off: dark plenum, joists, a run of pipe and a sagging bundle.
      lay.add('black', box(W, d, 0.01, 0.001, { open: ['-z'] }).translate(0, 0, 0.004), {});
      for (let k = 0; k < 3; k++) lay.add('steelDark', box(0.04, d, 0.06, 0.004, { open: ['-z'] }).translate(W * (k / 2 - 0.5) * 0.8, 0, 0.03), { slide: true });
      lay.add('pvcGrey', tube([[-W / 2, d * 0.2, 0.085], [W / 2, d * 0.2, 0.085]], 0.045, 10, { swap: true }), { slide: true, frost: style.frost });
      lay.add('copper', tube([[-W / 2, d * 0.32, 0.075], [W / 2, d * 0.32, 0.075]], 0.016, 8, { swap: true }), { slide: true, frost: style.frost });
      for (let k = 0; k < 5; k++) { const yy = -d * 0.15 - k * 0.028, sag = pick(0.01, 0.09, seed, k); lay.add(k % 3 ? 'rubber' : 'rubberGrey', tube(Array.from({ length: 7 }, (_, i): [number, number, number] => [W * (i / 6 - 0.5), yy + Math.sin(i / 6 * Math.PI) * 0.01, 0.075 + Math.sin(i / 6 * Math.PI) * sag]), 0.0115, 6, { swap: true }), {}); }
      break;
    }
  }
  p.merge(lay, 0, up + 0.03, 0, 0, Math.PI / 2);
}

/** A full ring frame across a corridor or hall: up one wall, over, and down the other, with haunched corners.
 * Local x = 0 is the ring's plane; it spans z0..z1 from `floor` to `roof`. `r` rounds its shoulders. */
export function ringRib(z0: number, z1: number, floor: number, roof: number, r: number, style: { frame?: Paint; metal?: Paint; frost?: number; depth?: number; width?: number } = {}): Part {
  const p = new Part(), D = style.depth ?? 0.2, W = (style.width ?? 0.34) / 2, web = W * 0.62;
  const path: V2[] = [[z1, floor], ...bend(z1 - r, roof - r, r, 0, Math.PI / 2, 10), ...bend(z0 + r, roof - r, r, Math.PI / 2, Math.PI, 10), [z0, floor]];
  const hat: V2[] = [[-W, 0], [W, 0], [W, 0.022], [web + 0.012, 0.022], [web, 0.034], [web, D - 0.012], [web - 0.012, D], [-web + 0.012, D], [-web, D - 0.012], [-web, 0.034], [-web - 0.012, 0.022], [-W, 0.022]];
  p.add(style.frame ?? 'aluminiumDark', rib(path, hat), { slide: true, frost: style.frost });
  p.add(style.metal ?? 'aluminium', rib(path, [[-web - 0.02, D], [web + 0.02, D], [web + 0.02, D + 0.014], [-web - 0.02, D + 0.014]]), { slide: true, frost: style.frost });
  for (const [z, s] of [[z0, 1], [z1, -1]] as const) for (let y = floor + 0.4; y < roof - r; y += 0.55) for (const k of [-1, 1]) p.add('stainless', hexBolt(0.014).rotateY(s > 0 ? 0 : Math.PI).translate(k * web * 0.7, y, z + s * (D + 0.014)), { frost: style.frost });
  return p;
}

/** Rectangular duct along +x with flanged joints, hung under y = 0. */
export function duct(length: number, w: number, h: number, o: { paint?: Paint; frost?: number; hang?: number; grille?: number } = {}): Part {
  const p = new Part(), paint = o.paint ?? 'galv', drop = o.hang ?? 0.12, n = Math.max(1, Math.round(length / 1.25)), L = length / n, frost = o.frost ?? 0.1;
  for (let i = 0; i < n; i++) {
    // Sheet sides are cross-broken: pressed very slightly outward so they don't drum.
    p.add(paint, box(L - 0.004, h, w, 0.012, { open: ['+x', '-x'] }).translate((i + 0.5) * L, -drop - h / 2, 0), { slide: true, shade: pick(0.88, 1.1, i, w, h), frost });
    for (const x of [i * L + 0.018, (i + 1) * L - 0.018]) p.add('galvDark', box(0.03, h + 0.06, w + 0.06, 0.004).translate(x, -drop - h / 2, 0), { slide: true, frost });
    for (const s of [-1, 1]) p.add('steel', box(0.014, drop + 0.02, 0.014, 0.002).translate(i * L + 0.05, -drop / 2, s * (w / 2 + 0.01)), {});
    if (o.grille && i % o.grille === 1) { const q = new Part(); panel(q, 'vent', -L * 0.32, L * 0.32, -h * 0.36, h * 0.36, 0, { paint: 'aluminium', seed: i, far: true }); p.merge(q, (i + 0.5) * L, -drop - h / 2, w / 2 - 0.012); }
  }
  return p;
}

/** Any height field roofed in flat sheets between beams along x and purlins along z. Draws only, just under `roof`. */
export function sheetRoof(b: LevelBuilder, [x0, z0, x1, z1]: readonly [number, number, number, number], roof: (x: number, z: number) => number, o: { px?: number; pz?: number; lots?: Paint[]; beam?: Paint; deep?: number; frost?: number; seed?: number } = {}) {
  const nx = Math.max(1, Math.round((x1 - x0) / (o.px ?? 1.5))), nz = Math.max(1, Math.round((z1 - z0) / (o.pz ?? 2))), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  const lots = o.lots ?? ['galv', 'aluminium', 'galv', 'aluminiumDark'], beam = o.beam ?? 'aluminiumDark', deep = o.deep ?? 0.2, frost = o.frost ?? 0.2, seed = o.seed ?? 0, p = new Part();
  /** Built flat with its underside at y = 0, then bent to the roof. */
  const hang = (g: THREE.BufferGeometry, drop: number) => {
    eachTier(g, (t) => {
      const v = t.getAttribute('position');
      for (let i = 0; i < v.count; i++) v.setY(i, v.getY(i) - drop + roof(Math.min(x1, Math.max(x0, v.getX(i))), Math.min(z1, Math.max(z0, v.getZ(i)))));
      t.computeVertexNormals();
    });
    return g;
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + (i + 0.5) * dx, z = z0 + (j + 0.5) * dz, h = hash(i, j, seed);
    p.add('black', hang(box(dx, 0.01, dz, 0.001, { open: ['+y', '+x', '-x', '+z', '-z'] }).translate(x, 0, z), -0.15), {}); // well clear: where the roof twists, the two bend differently
    p.add(lots[Math.floor(h * lots.length)]!, hang(plate([[-dx / 2 + 0.015, -dz / 2 + 0.015], [dx / 2 - 0.015, -dz / 2 + 0.015], [dx / 2 - 0.015, dz / 2 - 0.015], [-dx / 2 + 0.015, dz / 2 - 0.015]], 0.025, { c: 0.01 }).rotateX(Math.PI / 2).translate(x, 0, z), 0.04), { slide: [h * 7, h * 13], shade: pick(0.78, 1.06, i, j, seed), frost: frost * pick(0.3, 1.9, j, i, seed) });
  }
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) {
    const z = Math.min(z1 - 0.13, Math.max(z0 + 0.13, z0 + j * dz)), x = x0 + (i + 0.5) * dx;
    p.add(beam, hang(box(dx, deep, 0.09, 0.008, { open: ['+x', '-x', '+y'] }).translate(x, deep / 2, z), deep), { slide: true, frost });
    p.add(beam, hang(box(dx, 0.025, 0.24, 0.006, { open: ['+x', '-x'] }).translate(x, 0.0125, z), deep + 0.02), { slide: true, frost: frost * 1.4 });
  }
  for (let i = 1; i < nx; i++) for (let j = 0; j < nz; j++) p.add('galv', hang(box(0.06, 0.07, dz, 0.006, { open: ['+z', '-z', '+y'] }).translate(x0 + i * dx, 0.035, z0 + (j + 0.5) * dz), 0.085), { slide: true, frost });
  p.place(b, [0, 0, 0]);
}
