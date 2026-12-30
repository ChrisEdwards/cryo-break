// The ring kit bent round an axis: rolled plates, ring beams, gratings, weld beads, rails and prints for the main, its
// decks and the tank. Shapes are built round the origin at world height; angles run as in riser-layout.ts (0° east,
// 90° south). Finish with `.place(b, axis)`.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { DECAL } from '../../render/materials/ring-extras';
import { RING } from '../../render/materials/ring';
import { ringWet, type RingWetOptions } from '../../render/materials/ring-wet';
import { later } from '../../render/later';
import { eachTier, thin, tiered } from '../../render/tiers';
import { box, extrude, Faces, join, rod, tube, turn, type G, type V2, type V3, type Vert } from './shape';
import { hash, pick, Part, putWash, type Coat, type Paint } from './paint';
import { hexBolt } from './panels';
import { decalQuad, type Decal } from './labels';

const rad = (deg: number) => deg * Math.PI / 180;
export const pol = (r: number, deg: number, y: number): V3 => [Math.cos(rad(deg)) * r, y, Math.sin(rad(deg)) * r];
/** Frame at a place on the round: +z away from the axis (or toward it), y up. */
export function facing(r: number, deg: number, y: number, side: 'out' | 'in' = 'out') {
  const t = rad(deg), yaw = Math.atan2(Math.cos(t), Math.sin(t)) + (side === 'in' ? Math.PI : 0);
  return new THREE.Matrix4().makeRotationY(yaw).setPosition(...pol(r, deg, y));
}

/** Everything the kit draws inside `build` wears its own wet version of the ring material. One draw per zone, as before. */
export function soaked(b: LevelBuilder, name: string, look: RingWetOptions, build: () => void) {
  b.derive(name, 'steel', () => ringWet(look));
  const geo = b.geo;
  b.geo = (mat, g, o) => geo.call(b, mat === RING ? name : mat, g, o);
  try { build(); } finally { b.geo = geo; }
}

export interface Gap { from: number; to: number; y0: number; y1: number }
/** Is this whole patch inside an opening? */
const within = (gaps: Gap[] | undefined, a: number, c: number, y0: number, y1: number) => {
  const mid = (a + c) / 2, y = (y0 + y1) / 2;
  return gaps?.some((g) => { const d = ((mid - (g.from + g.to) / 2 + 540) % 360) - 180; return Math.abs(d) < (g.to - g.from) / 2 && y > g.y0 && y < g.y1; }) ?? false;
};

/** One rolled plate: a curved face, its edges dressed back into the joint. `h` can fall from one end to the other. */
export function plate(r: number, from: number, to: number, y0: number, y1: number, side: 'out' | 'in', o: PlateOptions = {}): G {
  return later(() => tiered(rolled(r, from, to, y0, y1, side, o, false), 0.01, () => rolled(r, from, to, y0, y1, side, o, true)), () => [Math.hypot(y1 - y0, 2 * r * Math.sin(Math.min(Math.PI, rad(to - from)) / 2)) * 0.9 - 0.05, Infinity]);
}
interface PlateOptions { step?: number; lip?: number; border?: number; dip?: number }
/** From afar: the open plate and its edges, without the band beside the weld. */
function rolled(r: number, from: number, to: number, y0: number, y1: number, side: 'out' | 'in', o: PlateOptions, coarse: boolean): G {
  const f = new Faces(), s = side === 'out' ? 1 : -1, n = Math.max(1, Math.ceil((to - from) / (o.step ?? 3))), lip = o.lip ?? 0.006, edge = 0.012, border = o.border ?? 0.12;
  const da = edge / r * 180 / Math.PI, near = Math.min(0.16, (y1 - y0) * 0.2), dn = Math.min(near / r * 180 / Math.PI, (to - from) * 0.2);
  // Lines across and up: a dressed edge, a band where the weld's heat and the dirt show, then the open plate.
  const as = [from, from + da, ...(coarse ? [] : [from + da + dn]), ...Array.from({ length: n - 1 }, (_, i) => from + (to - from) * (i + 1) / n).filter((a) => a > from + da + dn + 0.2 && a < to - da - dn - 0.2), ...(coarse ? [] : [to - da - dn]), to - da, to];
  const ys = [y0, y0 + edge, ...(coarse ? [] : [y0 + edge + near, y1 - edge - near]), y1 - edge, y1], top = ys.length - 1;
  const at = (i: number, j: number): Vert => {
    const a = as[i]!, t = rad(a), rim = i === 0 || i === as.length - 1 || j === 0 || j === top, band = i === 1 || i === as.length - 2 || j === 1 || j === top - 1, R = r - (rim ? s * lip : 0) - s * (o.dip ?? 0);
    return { p: [Math.cos(t) * R, ys[j]!, Math.sin(t) * R], n: [Math.cos(t) * s, 0, Math.sin(t) * s], uv: [rad(a) * r, ys[j]!], shade: rim ? 0.62 : band ? 1 - border * (coarse ? 0.3 : 1) : 1, wear: 0 };
  };
  for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < top; j++) {
    const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
    if (side === 'out') f.quad(q[0]!, q[1]!, q[2]!, q[3]!); else f.quad(q[3]!, q[2]!, q[1]!, q[0]!);
  }
  return f.build();
}

export interface ShellOptions {
  side: 'out' | 'in';
  /** Heights of the horizontal joints, both ends included. */
  courses: number[];
  /** Plates in each course. Joints are staggered from course to course, as a tank's must be. */
  plates: number;
  gaps?: Gap[];
  paint: Paint;
  seed?: number;
  /** First vertical joint of the bottom course. */
  start?: number;
  weld?: Paint; step?: number; coat?: Coat;
  /** Degrees (at any height) where a climber passes close: there the beads show every ripple. */
  close?: number[];
}
/** A pipe or tank wall as it is really made: courses of rolled plate, welded, cut round its openings. */
export function shell(p: Part, r: number, o: ShellOptions) {
  const pitch = 360 / o.plates, s = o.side === 'out' ? 1 : -1, seed = o.seed ?? r;
  const cutY = (y0: number, y1: number) => [y0, ...(o.gaps ?? []).flatMap((g) => [g.y0, g.y1]).filter((y) => y > y0 + 0.02 && y < y1 - 0.02), y1].sort((a, c) => a - c);
  o.courses.slice(1).forEach((top, k) => {
    const low = o.courses[k]!, first = (o.start ?? 0) + (k % 2) * pitch / 2 + (k % 4 > 1 ? pitch * 0.17 : 0);
    for (let i = 0; i < o.plates; i++) {
      const a = first + i * pitch, c = a + pitch;
      // One plate's pieces share its tone and its patch of the photograph; the pattern's height stays put, so waterlines run on.
      const coat: Coat = { shade: pick(0.88, 1.1, seed, k, i), slide: [pick(0, 9, seed, k, i, 2), 0], ...o.coat };
      const edges = [a, ...(o.gaps ?? []).flatMap((g) => [g.from, g.to]).flatMap((d) => [d - 360, d, d + 360]).filter((d) => d > a + 0.3 && d < c - 0.3), c].sort((x, y) => x - y);
      const ys = cutY(low, top);
      for (let u = 1; u < edges.length; u++) for (let v = 1; v < ys.length; v++) {
        if (within(o.gaps, edges[u - 1]!, edges[u]!, ys[v - 1]!, ys[v]!)) continue;
        p.add(o.paint, plate(r, edges[u - 1]!, edges[u]!, ys[v - 1]!, ys[v]!, o.side, { step: o.step }), coat);
      }
      // The vertical seam, unless it stands in an opening.
      if (!within(o.gaps, a - 0.5, a + 0.5, low, top) && !(o.gaps ?? []).some((g) => within([g], a - 0.4, a + 0.4, Math.max(low, g.y0), Math.min(top, g.y1)))) {
        const near = o.close?.some((d) => Math.abs(((a - d + 540) % 360) - 180) < 30);
        bead(p, [pol(r, a, low), pol(r, a, top)], () => { const [x, , z] = pol(s, a, 0); return [x, 0, z]; }, { paint: o.weld ?? o.paint, near });
      }
    }
    if (k) {
      const spans = clear(low, o.gaps);
      for (const [a, c] of spans) for (let d = a; d < c - 0.01;) {
        const near = o.close?.some((x) => Math.abs(((d + 4 - x + 540) % 360) - 180) < 22), e = Math.min(c, d + 8);
        const n = Math.max(2, Math.ceil(rad(e - d) * r / (near ? 0.013 : 0.25))), from = d; // (the bead is laid later, when d has gone on)
        bead(p, Array.from({ length: n + 1 }, (_, i) => pol(r, d + (e - d) * i / n, low)), (i) => { const [x, , z] = pol(s, from + (e - from) * i / n, 0); return [x, 0, z]; }, { paint: o.weld ?? o.paint, near, dense: true });
        d = e;
      }
    }
  });
}
/** Arcs at this height that no opening cuts. */
export function clear(y: number, gaps: Gap[] = [], margin = 0): [number, number][] {
  const cut = gaps.filter((g) => y > g.y0 - 0.01 && y < g.y1 + 0.01).map((g) => [g.from - margin, g.to + margin] as [number, number]).sort((a, c) => a[0] - c[0]);
  if (!cut.length) return [[0, 360]];
  return cut.map(([, to], i) => [to, i + 1 < cut.length ? cut[i + 1]![0] : cut[0]![0] + 360]);
}

/** A weld bead along a line on a surface whose normal is `up`. Near ones are a row of ripples, as a hand lays them. */
export function bead(p: Part, line: V3[], up: (i: number) => V3, o: { paint?: Paint; near?: boolean; dense?: boolean; w?: number; shade?: number } = {}) {
  line = line.map((q): V3 => [...q]); // the bead is laid later, the line may be used again
  let pts = line;
  if (o.near && !o.dense) {
    const [a, c] = [line[0]!, line[line.length - 1]!], L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.ceil(L / 0.013);
    pts = Array.from({ length: n + 1 }, (_, i): V3 => [a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n, a[2] + (c[2] - a[2]) * i / n]);
  }
  p.add(o.paint ?? 'steel', later(() => tiered(beadOn(pts, up, o, line), 0.007, () => {
    // A smooth ridge from afar, cut only where the seam bends.
    const kept = thin(pts, 0.005), at = kept.map((q) => pts.indexOf(q));
    return beadOn(kept, (i) => up(at[i]!), { ...o, near: false }, line);
  }), () => { const a = line[0]!, c = line[line.length - 1]!; return [Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) - 0.05, Infinity]; }), { shadow: false });
}
function beadOn(pts: V3[], up: (i: number) => V3, o: { near?: boolean; w?: number; shade?: number }, line: V3[]): G {
  const f = new Faces(), w = o.w ?? 0.013, seed = hash(...line[0]!);
  let run = 0;
  const rows = pts.map((q, i) => {
    const prev = pts[Math.max(0, i - 1)]!, next = pts[Math.min(pts.length - 1, i + 1)]!, d = [next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]], l = Math.hypot(...d) || 1, n = up(i);
    const t = d.map((x) => x / l), side = [t[1]! * n[2] - t[2]! * n[1], t[2]! * n[0] - t[0]! * n[2], t[0]! * n[1] - t[1]! * n[0]];
    if (i) run += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]);
    const ripple = o.near ? (i % 2 ? 1 : 0.62) : 0.85, wide = w * (1 + 0.16 * Math.sin(i * 0.9 + seed * 20) + (o.near ? (i % 2) * 0.1 : 0));
    return (o.near ? [[-1, -0.12, 0.7], [-0.4, 0.62, 1.02], [0.4, 0.62, 1.02], [1, -0.12, 0.7]] as const : [[-1, -0.12, 0.7], [0, 0.72, 1.04], [1, -0.12, 0.7]] as const).map(([x, h, shade]): Vert => {
      const k = x * 0.85, hN = Math.sqrt(1 - k * k), tilt = o.near ? (i % 2 ? 0.35 : -0.35) : 0;
      const nn = [0, 1, 2].map((j) => side[j]! * k + n[j]! * hN + t[j]! * tilt), nl = Math.hypot(...nn);
      return { p: [0, 1, 2].map((j) => q[j]! + side[j]! * x * wide + n[j]! * h * w * 0.75 * (h > 0 ? ripple : 1)), n: nn.map((v) => v / nl), uv: [run, x * w], shade: shade * (o.shade ?? 1) * (o.near && !(i % 2) ? 0.86 : 1) };
    });
  });
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < rows[i]!.length - 1; k++) f.quad(rows[i - 1]![k]!, rows[i - 1]![k + 1]!, rows[i]![k + 1]!, rows[i]![k]!);
  return f.build();
}

export interface BarOptions { step?: number; rise?: (deg: number) => number; bevel?: number; caps?: boolean; shade?: number[] }
/** A cross-section [radius, height] carried round from one angle to another, climbing with `rise` if it is given. */
export function ringBar(section: V2[], from: number, to: number, o: BarOptions = {}): G {
  const r = Math.min(...section.map(([x]) => Math.abs(x)));
  return later(() => bentBar(section, from, to, o), () => [2 * r * Math.sin(Math.min(Math.PI / 2, rad(Math.abs(to - from))) / 2), Infinity]);
}
function bentBar(section: V2[], from: number, to: number, o: BarOptions): G {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / (o.step ?? 3))), out: G[] = [], rise = o.rise ?? (() => 0), whole = Math.abs(to - from) > 359.9;
  const raw = extrude(section, 1, { bevel: o.bevel ?? 0.004, caps: false, shade: o.shade }), mean = section.reduce((s, [r]) => s + Math.abs(r), 0) / section.length;
  const wrap = (all: G, a: number, c: number, along: number) => { eachTier(all, (g) => {
    const p = g.getAttribute('position'), m = g.getAttribute('normal'), uv = g.getAttribute('uv'), L = rad(c - a) * mean;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), deg = a + (c - a) * z, t = rad(deg), r = p.getX(i), slope = (rise(c) - rise(a)) / (rad(c - a) * Math.max(0.1, r)), nr = m.getX(i), ny = m.getY(i), nt = m.getZ(i) - ny * slope, l = Math.hypot(nr, ny, nt) || 1;
      p.setXYZ(i, Math.cos(t) * r, p.getY(i) + rise(deg), Math.sin(t) * r);
      m.setXYZ(i, (Math.cos(t) * nr - Math.sin(t) * nt) / l, ny / l, (Math.sin(t) * nr + Math.cos(t) * nt) / l);
      if (Math.abs(nt) < 0.7) uv.setX(i, along + uv.getX(i) * L);
    } });
    return all;
  };
  const lo = Math.min(from, to), hi = Math.max(from, to);
  for (let i = 0; i < n; i++) { const a = lo + (hi - lo) * i / n, c = lo + (hi - lo) * (i + 1) / n; out.push(wrap(raw.clone(), a, c, rad(a - lo) * mean)); }
  if (!whole && o.caps !== false) for (const [deg, keep] of [[lo, -1], [hi, 1]] as const) {
    // Both caps of a thin slice; the one that faces back into the bar is thrown away.
    const full = extrude(section, 0.001, { bevel: 0, caps: true }), p = full.getAttribute('position'), m = full.getAttribute('normal'), f = new Faces();
    for (let i = 0; i < p.count; i += 3) {
      if (m.getZ(i) * keep < 0.5) continue;
      const v = [0, 1, 2].map((k): Vert => { const [x, , z] = pol(1, deg, 0), r = p.getX(i + k), y = p.getY(i + k); return { p: [x * r, y + rise(deg), z * r], n: [-Math.sin(rad(deg)) * keep, 0, Math.cos(rad(deg)) * keep], uv: [r, y] }; });
      f.tri(v[0]!, v[1]!, v[2]!);
    }
    out.push(f.build());
  }
  return join(...out);
}
/** A rectangle section r0..r1 by y0..y1. */
export const rect = (r0: number, r1: number, y0: number, y1: number): V2[] => [[r0, y0], [r1, y0], [r1, y1], [r0, y1]];

/** A thin straight bar: top and two sides, for gratings by the thousand. */
export function slat(f: Faces, a: V3, c: V3, w: number, h: number, shade: number, under = true) {
  const d = new THREE.Vector3(c[0] - a[0], 0, c[2] - a[2]).normalize(), s: V3 = [-d.z * w / 2, 0, d.x * w / 2], L = Math.hypot(c[0] - a[0], c[2] - a[2]);
  const q = (p: V3, k: number, y: number): V3 => [p[0] + s[0] * k, p[1] + y, p[2] + s[2] * k], uv: [V2, V2, V2, V2] = [[0, 0], [L, 0], [L, h], [0, h]];
  f.flat(q(a, 1, 0), q(c, 1, 0), q(c, -1, 0), q(a, -1, 0), [[0, 0], [L, 0], [L, w], [0, w]], shade, 0.75);
  f.flat(q(a, 1, -h), q(c, 1, -h), q(c, 1, 0), q(a, 1, 0), uv, [shade * 0.55, shade * 0.55, shade * 0.9, shade * 0.9]);
  f.flat(q(c, -1, -h), q(a, -1, -h), q(a, -1, 0), q(c, -1, 0), uv, [shade * 0.55, shade * 0.55, shade * 0.9, shade * 0.9]);
  if (under) f.flat(q(a, -1, -h), q(c, -1, -h), q(c, 1, -h), q(a, 1, -h), uv, shade * 0.6);
}
export interface GratingOptions { barDrop?: number; rise?: (deg: number) => number; pitch?: number; cross?: number; paint?: Paint; frame?: Paint; seed?: number; panel?: number; depth?: number }
/** Open steel grating on a ring: bearing bars out from the axis, cross bars round it, in framed panels. Its top is at y. */
export function grating(p: Part, r0: number, r1: number, from: number, to: number, y: number, o: GratingOptions = {}) {
  const rise = o.rise ?? (() => 0), pitch = o.pitch ?? 0.05, cross = o.cross ?? 0.1, h = o.depth ?? 0.032, lo = Math.min(from, to), hi = Math.max(from, to), mean = (r0 + r1) / 2, seed = o.seed ?? r0 + lo;
  const panels = Math.max(1, Math.round((hi - lo) / (o.panel ?? Math.max(8, 1.1 / mean * 180 / Math.PI))));
  for (let k = 0; k < panels; k++) {
    const a = lo + (hi - lo) * k / panels, c = lo + (hi - lo) * (k + 1) / panels, da = 0.03 / mean * 180 / Math.PI, f = new Faces(), n = Math.max(2, Math.round(rad(c - a) * mean / pitch)), shade = pick(0.86, 1.1, seed, k);
    for (let i = 1; i < n; i++) { const d = a + (c - a) * i / n; slat(f, pol(r0 + 0.02, d, y + rise(d) - 0.002 - (o.barDrop ?? 0)), pol(r1 - 0.02, d, y + rise(d) - 0.002 - (o.barDrop ?? 0)), 0.006, h, shade); }
    const rows = Math.max(1, Math.round((r1 - r0 - 0.06) / cross)), steps = Math.max(1, Math.ceil((c - a) / 5));
    for (let i = 1; i < rows; i++) { const r = r0 + 0.03 + (r1 - r0 - 0.06) * i / rows; for (let s = 0; s < steps; s++) { const u = a + (c - a) * s / steps, v = a + (c - a) * (s + 1) / steps; slat(f, pol(r, u, y + rise(u) - 0.005 - (o.barDrop ?? 0)), pol(r, v, y + rise(v) - 0.005 - (o.barDrop ?? 0)), 0.008, 0.012, shade * 0.95); } }
    p.add(o.paint ?? 'galv', f.build(), { slide: true, shadow: false });
    // Each panel's own frame, a gap's width from its neighbour's, and the clips that hold it down.
    const frame = o.frame ?? 'galv', coat = { slide: true as const, shade: pick(0.9, 1.1, seed, k, 3) };
    for (const [u, v] of [[r0, r0 + 0.03], [r1 - 0.03, r1]] as const) p.add(frame, ringBar(rect(u, v, y - h - 0.004, y), a + da * 0.12, c - da * 0.12, { rise, step: 5, bevel: 0.003 }), coat);
    for (const d of [a + da * 0.62, c - da * 0.62]) { const g = new Faces(); slat(g, pol(r0 + 0.02, d, y + rise(d) - (o.barDrop ?? 0)), pol(r1 - 0.02, d, y + rise(d) - (o.barDrop ?? 0)), 0.03, h, shade); p.add(frame, g.build(), coat); }
    for (const r of [r0 + 0.1, r1 - 0.1]) p.mergeAt(new Part().add('stainless', hexBolt(0.011).rotateX(-Math.PI / 2).translate(0, 0, 0), {}).add(frame, box(0.05, 0.006, 0.05, 0.002).translate(0, -0.001, 0), coat), facing(r, a + da * 1.6, y + rise(a + da * 1.6)));
  }
}

export interface RoundRailOptions { rise?: (deg: number) => number; post?: Paint; rail?: Paint; /** Panel below the middle rail, where the blockout has its parapet. */ infill?: boolean; toe?: boolean; spacing?: number; height?: number; ends?: [boolean, boolean] }
/** Guard rail round an arc: bent tube, flat posts on bolted feet, a toe board. Over `railing`'s collider: its bar is at 0.96. */
export function roundRail(p: Part, r: number, from: number, to: number, y: number, o: RoundRailOptions = {}) {
  const rise = o.rise ?? (() => 0), H = o.height ?? 0.985, lo = Math.min(from, to), hi = Math.max(from, to), n = Math.max(1, Math.round(rad(hi - lo) * r / (o.spacing ?? 1.25))), post = o.post ?? 'galv', bar = o.rail ?? 'railSteel';
  const line = (h: number): V3[] => { const k = Math.max(2, Math.ceil((hi - lo) / 2.5)); return Array.from({ length: k + 1 }, (_, i) => { const d = lo + (hi - lo) * i / k; return pol(r, d, y + rise(d) + h); }); };
  p.add(bar, tube(line(H), 0.028, 12, { caps: true, swap: true }), { slide: true });
  p.add(bar, tube(line(H * 0.63), 0.017, 8, { caps: true, swap: true }), { slide: true });
  if (!o.infill) p.add(bar, tube(line(H * 0.33), 0.017, 8, { caps: true, swap: true }), { slide: true });
  for (let i = 0; i <= n; i++) {
    const d = lo + (hi - lo) * i / n, q = new Part(), k = i === 0 ? 0.03 : i === n ? -0.03 : 0;
    q.add(post, box(0.05, H - 0.03, 0.014, 0.004, { open: ['-y'] }).translate(k, (H - 0.03) / 2, 0.012), { slide: true });
    q.add(post, box(0.014, H - 0.03, 0.05, 0.004, { open: ['-y'] }).translate(k, (H - 0.03) / 2, -0.012), { slide: true });
    q.add('castGrey', box(0.12, 0.012, 0.12, 0.003, { open: ['-y'] }).translate(k, 0.006, 0), { slide: true });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.add('stainless', hexBolt(0.009).rotateX(-Math.PI / 2).translate(k + sx * 0.042, 0.012, sz * 0.042), {});
    q.add(bar, turn([[0.03, 0], [0.037, 0.004], [0.037, 0.05], [0.03, 0.054]], 12).rotateZ(Math.PI / 2).translate(k + 0.027, H, 0), {});
    p.mergeAt(q, facing(r, d, y + rise(d), 'out'));
  }
  if (o.toe !== false) p.add(post, ringBar(rect(r - 0.006, r + 0.006, 0.012, 0.11).map(([a, c]): V2 => [a, c + y]), lo, hi, { rise, step: 4, bevel: 0.002 }), { slide: true });
  if (o.infill) for (let i = 0; i < n; i++) {
    const m = 0.045 / r * 180 / Math.PI, a = lo + (hi - lo) * i / n + m, c = lo + (hi - lo) * (i + 1) / n - m;
    p.add('perf', ringBar(rect(r - 0.005, r + 0.005, y + 0.14, y + H * 0.6), a, c, { rise, step: 4, bevel: 0.002 }), { slide: true, shadow: false, shade: pick(0.85, 1.1, i, r) });
  }
}

/** A print that follows the curve. `turned` runs it up the pipe. */
export function print(p: Part, d: Decal, r: number, deg: number, y: number, side: 'out' | 'in' = 'out', turned = false) {
  const lift = side === 'out' ? 0.004 : -0.004;
  return p.then((b, m) => {
    const quad = decalQuad(b, d); quad.computeBoundingBox();
    const { min, max } = quad.boundingBox!, w = max.x - min.x, h = max.y - min.y, uv = quad.getAttribute('uv'), color = quad.getAttribute('color');
    const us = Array.from({ length: uv.count }, (_, i) => uv.getX(i)), vs = Array.from({ length: uv.count }, (_, i) => uv.getY(i)), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const across = turned ? h : w, n = Math.max(1, Math.ceil(across / r / 0.06)), f = new Faces(), k = side === 'out' ? -1 : 1;
    const at = (s: number, t: number): Vert => { // s, t across and up the print's place on the wall
      const a = rad(deg) + k * (s - 0.5) * across / r, up = (t - 0.5) * (turned ? w : h), [u, v] = turned ? [t, 1 - s] : [s, t];
      return { p: [Math.cos(a) * (r + lift), y + up, Math.sin(a) * (r + lift)], n: [-k * Math.cos(a), 0, -k * Math.sin(a)], uv: [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v] };
    };
    for (let i = 0; i < n; i++) f.quad(at(i / n, 0), at((i + 1) / n, 0), at((i + 1) / n, 1), at(i / n, 1));
    const g = f.build(), c = g.getAttribute('color').array as Uint8Array, from = color.array as Uint8Array;
    for (let i = 0; i < c.length; i++) c[i] = from[i % 4]!;
    b.geo(DECAL, g.applyMatrix4(m), { nativeUV: true, batch: 'kit-print', castShadow: false });
  });
}

/** Light a fixture leaves on the curve it hangs on: the kit's `wash`, bent to the wall so that the wall doesn't cut it off. */
export function pool(p: Part, color: number, strength: number, w: number, h: number, r: number, deg: number, y: number, side: 'out' | 'in' = 'out') {
  const k = side === 'out' ? -1 : 1, R = r - k * 0.012, n = Math.max(2, Math.ceil(w / R / 0.09)), half = w / 2 / R, f = new Faces();
  const at = (s: number, t: number): Vert => { const a = rad(deg) + k * s * half; return { p: [Math.cos(a) * R, y + t * h / 2, Math.sin(a) * R], n: [-k * Math.cos(a), 0, -k * Math.sin(a)], uv: [s, t] }; };
  for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, c = -1 + 2 * (i + 1) / n; f.quad(at(a, -1), at(c, -1), at(c, 1), at(a, 1)); }
  const g = f.build(), c = new THREE.Color(color).convertLinearToSRGB(), tint = g.getAttribute('color').array as Uint8Array;
  for (let i = 0; i < tint.length; i += 4) tint.set([c.r * 255, c.g * 255, c.b * 255, Math.min(255, strength * 255)], i);
  return p.then((b, m) => putWash(b, g.applyMatrix4(m)));
}

/** Hex bolts round a circle, heads up or down. */
export function boltCircle(p: Part, r: number, y: number, count: number, size: number, up: boolean, o: { gaps?: Gap[]; paint?: Paint; start?: number; stud?: number } = {}) {
  for (let i = 0; i < count; i++) {
    const deg = (o.start ?? 0) + (i + 0.5) / count * 360;
    if (within(o.gaps, deg - 0.1, deg + 0.1, y - 0.01, y + 0.01)) continue;
    const g = hexBolt(size, size * 0.95).rotateY(0).rotateX(up ? -Math.PI / 2 : Math.PI / 2), q = pol(r, deg, y);
    p.add(o.paint ?? 'stainless', g.rotateY(hash(i, r, y) * 3).translate(...q), {});
    if (o.stud) p.add('stainless', rod(size * 0.55, o.stud, 6).translate(q[0], y + (up ? 0 : -o.stud), q[2]), {});
  }
}
/** Pipe or cable on a line of points, with a clamp at each of `clamps` (a distance along it). */
export const lineOf = (points: V3[], r: number, seg = 10) => tube(points, r, seg, { swap: true, caps: true });
export { Part };
