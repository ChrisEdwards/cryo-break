// Med-Deck's equipment: clean, squared away, and ready for you. In its own space each piece has its back to a wall at
// z = 0 and faces +z. What stops you is in meddeck-props.ts.
import * as THREE from 'three';
import { roundRect } from '../kit/access';
import { goldLine } from '../kit/coolant';
import { glint } from '../kit/glints';
import { molding, rounded } from '../kit/molding';
import { hash, Part, type Paint } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { ball, box, Faces, plate, tube, turn, type G, type V2, type V3, type Vert } from '../kit/shape';
import { DAY, POOL, VIOLET } from './med-light';
import { barrelAt } from './med-plan';

const TAU = Math.PI * 2;
/** A tray with round corners on plan, its top at y. */
const tray = (w: number, d: number, h: number, r: number, c = 0.012): G => plate(roundRect(w, d, r), h, { c, back: true }).rotateX(-Math.PI / 2);
/** A panel with round corners, its face at z. */
const panel = (w: number, h: number, d: number, r: number, c = 0.01): G => plate(roundRect(w, h, r), d, { c });
const wire = (points: V3[], r: number, seg = 10): G => tube(points, r, seg, { swap: true, caps: true });
/** A line with its corners turned, for bent tube. */
const bent = (points: V3[], r: number, n = 5): V3[] => points.flatMap((q, i): V3[] => {
  if (!i || i === points.length - 1) return [q];
  const P = new THREE.Vector3(...q), a = new THREE.Vector3(...points[i - 1]!).sub(P), c = new THREE.Vector3(...points[i + 1]!).sub(P), k = Math.min(r, a.length() * 0.45, c.length() * 0.45), A = P.clone().addScaledVector(a.normalize(), k), C = P.clone().addScaledVector(c.normalize(), k);
  return Array.from({ length: n + 1 }, (_, j): V3 => { const t = j / n; return A.clone().multiplyScalar((1 - t) ** 2).addScaledVector(P, 2 * t * (1 - t)).addScaledVector(C, t * t).toArray(); });
});
/** A cushion: rounded on plan, domed, with a stitched welt round it. Its foot stands on y = 0. */
function cushion(p: Part, paint: Paint, w: number, d: number, h: number, r: number, at: V3, o: { tilt?: number; dish?: number; welt?: Paint } = {}) {
  const loop = roundRect(w, d, r, 6), f = new Faces(), n = loop.length, rings = [[1, 0, 0.7], [1.0, 0.35, 0.9], [0.985, 0.72, 1], [0.95, 0.93, 1], [0.86, 1, 1], [0.6, 1.02, 1], [0.3, 1.02, 1], [0, 1.02, 1]] as const;
  const V = rings.map(([k, y, shade]) => loop.map(([x, z]): Vert => { const lx = x * k, low = o.dish ? o.dish * Math.max(0, 1 - (lx / (w * 0.4)) ** 2) * Math.min(1, (1 - k) * 4) : 0; return { p: [lx, y * h - low, -z * k], n: [0, 1, 0], uv: [lx, z * k], shade: shade - low * 2.2 }; }));
  for (let i = 0; i < V.length; i++) for (let j = 0; j < n; j++) {
    const a = V[Math.max(0, i - 1)]![j]!.p, c = V[Math.min(V.length - 1, i + 1)]![j]!.p, l = V[Math.min(i, 5)]![(j + n - 1) % n]!.p, q = V[Math.min(i, 5)]![(j + 1) % n]!.p;
    const nn = new THREE.Vector3(q[0]! - l[0]!, q[1]! - l[1]!, q[2]! - l[2]!).cross(new THREE.Vector3(c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!)).normalize(); V[i]![j]!.n = i > 5 ? [0, 1, 0] : [nn.x, nn.y, nn.z];
  }
  for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n; f.quad(V[i]![j]!, V[i]![e]!, V[i + 1]![e]!, V[i + 1]![j]!); }
  const q = new Part(); q.add(paint, f.build(), {});
  if (o.welt) q.add(o.welt, wire([...loop, loop[0]!].map(([x, z]): V3 => [x * 0.985, h * 0.72, -z * 0.985]), 0.006, 6), {});
  p.merge(q, at[0], at[1], at[2], 0, o.tilt ?? 0);
}

// ---------------------------------------------------------------- the ward

export interface BayFit { left: number; right: number; made: boolean; curtain: -1 | 1; pulled: number; ceiling(u: number, d: number): number }
/** Services at the head, the bed, its drip, and the curtain on its track. The screen hangs at (0.85, 1.85, 0.33). */
export function bedBay(o: BayFit): Part {
  const p = new Part(), L = -Math.min(1.2, o.left - 0.2), R = Math.min(1.2, o.right - 0.2), W = R - L, M = (L + R) / 2;
  // Headwall: a bumper, a service rail with its outlets, and a back for the monitor.
  p.add('pearl', panel(W, 0.62, 0.12, 0.07, 0.014).translate(M, 0.92, 0.17), {});
  p.add('rubber', box(W - 0.2, 0.1, 0.05, 0.02, { open: ['-z'] }).translate(M, 0.76, 0.19), {});
  p.add('pearl', panel(W + 0.06, 0.6, 0.14, 0.09, 0.018).translate(M, 1.83, 0.22), {});
  p.add('plum', panel(W + 0.1, 0.26, 0.2, 0.05, 0.014).translate(M, 1.39, 0.28), {});
  p.add('pearlWarm', box(W + 0.12, 0.05, 0.26, 0.02, { open: ['-z'] }).translate(M, 2.155, 0.15), {});
  p.lens(box(W * 0.7, 0.012, 0.05, 0.003).translate(M - 0.2, 2.126, 0.245), DAY, 1.3);
  p.wash(0xdfe4ff, 0.3, W * 0.9, 0.7, M - 0.2, 1.9, 0.232);
  p.add('plum', panel(0.62, 0.56, 0.05, 0.05, 0.008).translate(0.85, 1.85, 0.264), {});
  const outlets: [Paint, number | null][] = [['chalk', null], ['pearl', null], ['pearlCool', 0xdce9f2], ['chalk', null]];
  outlets.forEach(([paint, lit], i) => {
    const x = R - 0.32 - i * 0.29 - (R < 1.1 ? 0.05 : 0); if (x < L + 0.15) return;
    p.add('stainless', turn([[0.066, 0], [0.066, 0.012], [0.056, 0.02], [0.05, 0.016], [0.05, 0.004], [0, 0.004]], 24).rotateX(Math.PI / 2).translate(x, 1.39, 0.279), {});
    p.add(paint, turn([[0.046, 0], [0.046, 0.022], [0.038, 0.03], [0.02, 0.03], [0.02, 0.012], [0, 0.012]], 20).rotateX(Math.PI / 2).translate(x, 1.39, 0.281), {});
    if (lit) p.lens(box(0.05, 0.008, 0.006, 0.002).translate(x, 1.47, 0.283), lit, 2);
  });
  // The handset, on its curl of cable.
  if (L < -1) {
    p.add('pearlWarm', panel(0.14, 0.32, 0.05, 0.04).translate(-0.98, 1.8, 0.262), {});
    p.add('rubber', box(0.06, 0.24, 0.045, 0.018).translate(-0.98, 1.82, 0.285), {});
    p.add('rubber', wire(bent([[-0.98, 1.7, 0.29], [-0.98, 1.54, 0.34], [-0.9, 1.44, 0.36], [-0.82, 1.5, 0.3]], 0.06), 0.007, 8), {});
  }
  bed(p, o.made); drip(p); track(p, o);
  return p;
}

const BED = 1.61;
function bed(p: Part, made: boolean) {
  // Chassis, a scissor lift and four braked castors.
  p.add('plum', tray(0.8, 1.86, 0.12, 0.09, 0.02).translate(0, 0.3, BED), {});
  p.add('stainless', box(0.5, 0.05, 1.2, 0.01).translate(0, 0.325, BED), {});
  for (const s of [-1, 1]) {
    for (const d of [-0.78, 0.78]) {
      p.add('plum', wire([[s * 0.36, 0.24, BED + d], [s * 0.36, 0.13, BED + d]], 0.026, 10), {});
      p.add('pearlCool', box(0.06, 0.05, 0.13, 0.015).translate(s * 0.36, 0.165, BED + d), {});
      p.add('rubber', turn([[0, -0.032], [0.075, -0.032], [0.085, -0.02], [0.085, 0.02], [0.075, 0.032], [0, 0.032]], 24).rotateZ(Math.PI / 2).translate(s * 0.36, 0.085, BED + d), {});
      p.add('stainless', turn([[0, -0.036], [0.034, -0.036], [0.034, 0.036], [0, 0.036]], 16).rotateZ(Math.PI / 2).translate(s * 0.36, 0.085, BED + d), {});
    }
    for (const [lean, x] of [[0.3, 0.3], [-0.3, 0.255]] as const) p.add('stainless', box(0.028, 0.055, 1.1, 0.008).rotateX(lean).translate(s * x, 0.43, BED), {});
    // Side rails: dark tube, up on a made bed and folded on a bare one.
    const x = s * 0.545, top = made ? 1.05 : 0.86;
    for (const [a, c] of [[1.12, 1.62], [1.72, 2.26]] as const) {
      p.add('plum', wire(bent([[x, 0.62, a + 0.05], [x, top, a + 0.05], [x, top, c - 0.05], [x, 0.62, c - 0.05]], 0.12), 0.019, 12), {});
      p.add('plum', wire([[x, (top + 0.66) / 2 + 0.03, a + 0.06], [x, (top + 0.66) / 2 + 0.03, c - 0.06]], 0.011, 8), {});
    }
  }
  p.add('pearl', tray(1.0, 2.2, 0.15, 0.13, 0.035).translate(0, 0.7, BED), {});
  p.add('pearlCool', tray(0.92, 2.06, 0.03, 0.1, 0.01).translate(0, 0.725, BED), {});
  // Foot and head boards, with a hand slot and the bed's own quiet light.
  for (const [z, turned] of [[BED + 1.13, 0], [BED - 1.12, Math.PI]] as const) {
    const q = new Part();
    q.add('pearl', plate(roundRect(1.02, 0.44, 0.12, 6), 0.075, { c: 0.024, back: true, holes: [roundRect(0.44, 0.07, 0.034, 5).map(([x, y]): V2 => [x, y + 0.13])] }), {});
    q.add('plum', panel(0.5, 0.12, 0.012, 0.03, 0.004).translate(0, -0.05, 0.01), {});
    q.lens(box(0.24, 0.016, 0.006, 0.002).translate(0, -0.05, 0.014), 0xd3f0ff, 1.8);
    p.merge(q, 0, 0.82, z, turned);
  }
  cushion(p, 'linen', 0.9, 1.3, 0.15, 0.09, [0, 0.725, 2.02], { welt: 'chalk' });
  cushion(p, 'linen', 0.9, 0.9, 0.15, 0.09, [0, 0.82, 0.95], { tilt: 0.26, welt: 'chalk' });
  cushion(p, 'linen', 0.62, 0.36, 0.12, 0.12, [0, 1.02, 0.74], { tilt: 0.3 });
  if (made) sheet(p); else {
    for (let i = 0; i < 3; i++) p.add(i === 1 ? 'chalk' : 'linen', tray(0.6 - i * 0.03, 0.34, 0.034, 0.04, 0.014).translate(0.06, 0.912 + i * 0.035, 2.34), {});
  }
}
/** A sheet drawn tight, folded back at the chest, falling over both sides. Nobody has ever pulled it up. */
function sheet(p: Part) {
  const f = new Faces(), z0 = 1.36, z1 = 2.66, us = Array.from({ length: 23 }, (_, i) => -1 + i / 11), vs = Array.from({ length: 13 }, (_, i) => i / 12);
  const at = (u: number, v: number): V3 => { const a = Math.abs(u), s = Math.sign(u), z = z0 + (z1 - z0) * v, flat = 0.62, top = 0.906 - 0.01 * Math.cos(v * 3); if (a < flat) return [u / flat * 0.44, top + 0.008 * Math.sin(v * 19 + u * 3) * a, z]; const t = (a - flat) / (1 - flat), wave = 0.012 * Math.sin(v * 34) * t; return [s * (0.44 + 0.04 * Math.sin(Math.min(1, t * 4) * Math.PI / 2) + wave), top - 0.02 * Math.min(1, t * 5) - t * 0.23, z]; };
  const V = us.map((u) => vs.map((v): Vert => { const a = new THREE.Vector3(...at(Math.min(1, u + 0.02), v)).sub(new THREE.Vector3(...at(Math.max(-1, u - 0.02), v))), c = new THREE.Vector3(...at(u, v + 0.02)).sub(new THREE.Vector3(...at(u, v - 0.02))), n = c.cross(a).normalize(); return { p: at(u, v), n: [n.x, n.y, n.z], uv: [u * 0.6, v * 1.3], shade: 1 - 0.12 * Math.abs(u) }; }));
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) f.quad(V[i]![j]!, V[i]![j + 1]!, V[i + 1]![j + 1]!, V[i + 1]![j]!);
  p.add('chalk', f.build(), {});
  p.add('linen', tray(0.97, 0.26, 0.03, 0.03, 0.012).translate(0, 0.94, 1.42), {});
}
/** Pole, pump and a full bag, waiting. */
function drip(p: Part) {
  const x = -0.71, z = 0.72;
  p.add('plum', turn([[0, 0], [0.17, 0], [0.18, 0.015], [0.17, 0.05], [0.05, 0.075], [0, 0.075]], 28).translate(x, 0, z), {});
  p.add('stainless', wire(bent([[x, 0.07, z], [x, 2.1, z], [x - 0.2, 2.1, z], [x - 0.2, 2.05, z]], 0.06), 0.016, 12), {});
  p.add('pearl', plate(roundRect(0.17, 0.24, 0.035), 0.12, { c: 0.014, back: true }).translate(x, 1.5, z + 0.09), {});
  p.add('ink', panel(0.12, 0.075, 0.006, 0.01, 0.002).translate(x, 1.55, z + 0.094), {});
  p.lens(box(0.08, 0.01, 0.004, 0.001).translate(x, 1.555, z + 0.097), 0xd3f0ff, 1.6);
  for (const k of [-0.035, 0, 0.035]) p.add('chalk', turn([[0.011, 0], [0.011, 0.006], [0, 0.007]], 10).rotateX(Math.PI / 2).translate(x + k, 1.44, z + 0.09), {});
  p.ice(plate(roundRect(0.15, 0.24, 0.045), 0.05, { c: 0.018, back: true }).translate(x - 0.2, 1.9, z + 0.025), 0.32);
  p.add('linen', panel(0.09, 0.07, 0.003, 0.008, 0.001).translate(x - 0.2, 1.9, z + 0.029), {});
  p.add('pvcWhite', wire(bent([[x - 0.2, 1.78, z], [x - 0.18, 1.62, z + 0.08], [x - 0.05, 1.6, z + 0.12], [x, 1.62, z + 0.05]], 0.05), 0.005, 6), {});
  p.add('pvcWhite', wire(bent([[x, 1.37, z + 0.05], [x + 0.03, 1.12, z + 0.08], [x + 0.2, 1.0, z + 0.2], [x + 0.3, 0.98, z + 0.3]], 0.12), 0.005, 6), {});
}
const TRACK = 2.77;
/** The curved track on drop rods, and pleated cloth parked at one end of it. */
function track(p: Part, o: BayFit) {
  const l = -o.left + 0.075, r = o.right - 0.075, z1 = 2.98, line = bent([[l, TRACK, 0.13], [l, TRACK, z1], [r, TRACK, z1], [r, TRACK, 0.13]], 0.62, 12);
  p.add('pearl', wire(line, 0.024, 14), {});
  for (const x of [l, r]) p.add('pearlWarm', turn([[0.024, 0], [0.055, 0], [0.055, 0.014], [0.036, 0.03], [0.024, 0.03]], 20).rotateX(Math.PI / 2).translate(x, TRACK, 0.15), {});
  for (const [x, z] of [[l, 1.35], [r, 1.35], [l + 0.62, z1], [r - 0.62, z1]] as const) {
    const top = o.ceiling(x, z);
    p.add('pearl', wire([[x, TRACK, z], [x, top + 0.02, z]], 0.012, 10), {});
    p.add('pearlWarm', turn([[0, -0.045], [0.05, -0.045], [0.062, -0.03], [0.062, 0.03], [0, 0.03]], 20).translate(x, top, z), {});
    p.add('stainless', turn([[0.026, -0.05], [0.036, -0.045], [0.036, 0.045], [0.026, 0.05]], 14).rotateX(Math.abs(z - z1) < 0.01 ? 0 : Math.PI / 2).rotateY(Math.abs(z - z1) < 0.01 ? 0 : 0).translate(x, TRACK, z), {});
  }
  // Cloth: a real pleat every 13 cm, tighter at the hooks and loose at the hem.
  const x = o.curtain > 0 ? r : l, from = 0.24, n = Math.round(o.pulled / 0.085), cols = n * 6, rows = 7, H0 = TRACK - 0.07, H1 = 0.3;
  const at = (u: number, v: number): V3 => { const a = u * n * TAU, loose = 0.55 + 0.45 * v, k = 0.055 + 0.018 * Math.sin(u * 9.3 + 1); return [x + Math.sin(a) * k * loose + 0.014 * Math.sin(v * 4 + u * 17) * v, H0 + (H1 - H0) * v - 0.02 * Math.cos(a) * v, from + u * o.pulled + 0.012 * Math.sin(a * 2) * loose]; };
  const f = new Faces(), V = Array.from({ length: cols + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j): Vert => { const u = i / cols, v = j / rows, e = 0.5 / cols, a = new THREE.Vector3(...at(u + e, v)).sub(new THREE.Vector3(...at(u - e, v))), n0 = new THREE.Vector3(a.z, 0, -a.x).normalize(); return { p: at(u, v), n: [n0.x, 0, n0.z], uv: [u * o.pulled * 2.2, v * 2.4], shade: 0.8 + 0.24 * Math.sin(u * n * TAU) }; }));
  const flip = (q: Vert): Vert => ({ ...q, n: q.n.map((c) => -c), shade: 1.6 - q.shade! });
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const A = V[i]![j]!, B = V[i]![j + 1]!, C = V[i + 1]![j + 1]!, D = V[i + 1]![j]!; f.quad(A, D, C, B); f.quad(flip(A), flip(B), flip(C), flip(D)); }
  p.add('curtain', f.build(), {});
  for (let i = 0; i <= n; i++) { const z = from + i / n * o.pulled; p.add('stainless', wire([[x, TRACK - 0.02, z], [x, H0 - 0.02, z]], 0.005, 5), {}); }
}

/** Scrub trough: a pressed steel basin in a pearl splash, two sensor taps, and a violet lamp that never goes out. */
export function trough(violet: boolean): Part {
  const p = new Part();
  p.add('pearl', panel(2.44, 1.02, 0.07, 0.12, 0.016).translate(0, 1.42, 0.09), {});
  p.add('plum', tray(2.3, 0.62, 0.62, 0.06, 0.02).translate(0, 0.74, 0.37), {});
  for (const x of [-0.75, 0, 0.75]) { p.add('pearlCool', panel(0.68, 0.46, 0.016, 0.05, 0.006).translate(x, 0.42, 0.69), {}); p.add('rubber', box(0.24, 0.022, 0.02, 0.008).translate(x, 0.6, 0.7), {}); }
  p.add('plum', box(2.2, 0.1, 0.5, 0.01).translate(0, 0.07, 0.3), { shade: 0.6 });
  const basin = (x: number) => roundRect(1.0, 0.4, 0.13, 6).map(([a, c]): V2 => [a + x, c]);
  p.add('aluminium', plate(roundRect(2.36, 0.72, 0.06), 0.05, { c: 0.012, holes: [basin(-0.58), basin(0.58)] }).rotateX(-Math.PI / 2).translate(0, 1.0, 0.41), {});
  for (const x of [-0.58, 0.58]) {
    const loop = [...basin(x), basin(x)[0]!].map(([a, c]): V3 => [a, 0.99, 0.41 - c]);
    p.add('aluminium', molding(loop, [0, 1, 0], [[0, 0], [0.004, -0.2], [0.012, -0.2], [0.008, 0]], { caps: false }), { shade: 0.7 });
    p.add('aluminium', tray(1.02, 0.42, 0.01, 0.13, 0.002).translate(x, 0.8, 0.41), { shade: 0.55 });
    p.add('black', turn([[0.036, 0], [0.036, 0.004], [0, 0.004]], 18).translate(x, 0.802, 0.43), {});
    p.add('stainless', wire(bent([[x, 1.0, 0.16], [x, 1.33, 0.16], [x, 1.33, 0.42], [x, 1.25, 0.42]], 0.1), 0.02, 14), {});
    p.add('stainless', turn([[0.02, 0], [0.045, 0], [0.045, 0.02], [0.026, 0.04], [0.02, 0.04]], 20).translate(x, 1.0, 0.16), {});
    p.add('pearlWarm', plate(roundRect(0.13, 0.26, 0.035), 0.09, { c: 0.012 }).translate(x + 0.33, 1.5, 0.18), {});
    p.add('chalk', panel(0.07, 0.05, 0.006, 0.01, 0.002).translate(x + 0.33, 1.48, 0.184), {}); p.lens(box(0.03, 0.008, 0.004, 0.001).translate(x + 0.33, 1.57, 0.183), 0xd3f0ff, 1.8);
    // Towels, folded and stacked.
    for (let i = 0; i < 4; i++) p.add('linen', tray(0.26, 0.17, 0.028, 0.03, 0.012).translate(x - 0.3, 1.05 + i * 0.03, 0.15), { shade: 1 - i * 0.02 });
  }
  if (violet) {
    p.add('pearl', box(2.1, 0.1, 0.16, 0.03, { open: ['-z'] }).translate(0, 2.92, 0.08), {});
    p.lens(box(1.9, 0.02, 0.07, 0.004).translate(0, 2.866, 0.09), VIOLET, 1.7); glint(p, [-0.95, 2.86, 0.1], [0.95, 2.86, 0.1], VIOLET, 2.4);
    p.wash(VIOLET, 0.32, 3.2, 2.6, 0, 1.9, 0.112);
  }
  return p;
}

/** A tall pearl cabinet on a plum foot: a lit shelf of sealed packs over deep drawers with black pulls. */
export function cabinetOf(seed: number, urgent = false): Part {
  const p = new Part(), W = 1.46, D = 0.66, H = 1.84;
  p.add('plum', box(W - 0.06, 0.1, D - 0.06, 0.012, { open: ['-y', '-z'] }).translate(0, 0.05, D / 2 - 0.03), {});
  p.add('pearlCool', box(W - 0.02, H - 0.14, 0.03, 0.004).translate(0, H / 2 + 0.03, 0.03), {});
  for (const s of [-1, 1]) p.add('pearl', plate(rounded([[0, 0], [D - 0.02, 0], [D - 0.02, H - 0.12], [0, H - 0.12]], [0.01, 0.03, 0.09, 0.01], 5), 0.07, { c: 0.016, back: true }).rotateY(-Math.PI / 2).translate(s * (W / 2 - 0.035) - 0.035, 0.1, 0), {});
  p.add('pearl', plate(rounded([[-W / 2 - 0.02, 0], [W / 2 + 0.02, 0], [W / 2 + 0.02, D + 0.03], [-W / 2 - 0.02, D + 0.03]], [0.01, 0.01, 0.1, 0.1], 6), 0.09, { c: 0.026, back: true }).rotateX(Math.PI / 2).translate(0, H - 0.1, 0), {});
  // Drawers.
  for (let i = 0; i < 4; i++) {
    const y = 0.245 + i * 0.235, q = new Part(), w = W - 0.18;
    q.add(urgent && i === 3 ? 'chalk' : hash(seed, i) < 0.4 ? 'pearlWarm' : 'pearl', panel(w, 0.218, 0.05, 0.04, 0.012), { slide: [seed + i, i] });
    q.add('black', plate(roundRect(0.42, 0.07, 0.034, 5), 0.004, { c: 0 }).translate(0, 0.045, 0.002), {});
    q.add('rubber', wire(bent([[-0.17, 0.062, 0.0], [-0.17, 0.062, 0.03], [0.17, 0.062, 0.03], [0.17, 0.062, 0.0]], 0.02), 0.011, 10), {});
    q.add('chalk', panel(0.13, 0.035, 0.003, 0.006, 0.001).translate(-w / 2 + 0.12, 0.05, 0.004), {});
    p.merge(q, 0, y, D - 0.03);
  }
  // The open shelf, and what waits on it under film.
  p.add('pearlCool', box(W - 0.14, 0.03, D - 0.06, 0.006).translate(0, 1.16, D / 2), {});
  p.add('ink', box(W - 0.14, 0.52, 0.01, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(0, 1.45, 0.06), {});
  p.lens(box(W - 0.3, 0.012, 0.05, 0.003).translate(0, 1.73, D - 0.1), DAY, 1.7);
  p.wash(0xdfe4ff, 0.42, W * 1.1, 0.7, 0, 1.5, 0.075);
  for (let i = 0; i < 4; i++) {
    const x = -0.46 + i * 0.31, h = 0.16 + 0.1 * hash(seed, i, 5), paint: Paint = (['linen', 'chalk', 'pearlWarm', 'linen'] as const)[(i + Math.floor(seed)) % 4]!;
    p.add(paint, plate(roundRect(0.26, h, 0.02), 0.3, { c: 0.01, back: true }).translate(x, 1.175 + h / 2, 0.5), {});
    p.add('plum', box(0.262, 0.02, 0.302, 0.002, { open: ['+y', '-y'] }).translate(x, 1.175 + h * 0.62, 0.35), {});
  }
  p.lens(box(0.1, 0.012, 0.006, 0.002).translate(W / 2 - 0.2, H - 0.055, D + 0.032), urgent ? 0xffffff : 0xd3f0ff, 2.2);
  return p;
}

/** Gas and monitoring beside the scanner's head. Its screen hangs at (0, 1.77, 0.18). */
export function gasBay(): Part {
  const p = new Part();
  p.add('pearl', panel(1.3, 1.95, 0.12, 0.16, 0.02).translate(0, 1.1, 0.14), {});
  p.add('plum', panel(0.78, 0.74, 0.03, 0.06, 0.008).translate(0, 1.77, 0.166), {});
  p.add('plum', panel(1.16, 0.2, 0.05, 0.05, 0.012).translate(0, 1.26, 0.19), {});
  for (const s of [-1, 1]) p.add('pearlWarm', box(0.07, 2.1, 0.1, 0.02).translate(s * 0.6, 1.05, 0.05), {});
  // The machine, on its own castors.
  p.add('plum', tray(0.96, 0.5, 0.08, 0.06, 0.014).translate(0.04, 0.22, 0.45), {});
  p.add('pearl', plate(roundRect(0.92, 0.62, 0.07), 0.46, { c: 0.02, back: true }).translate(0.04, 0.55, 0.69), {});
  for (const y of [0.4, 0.62]) { p.add('pearlWarm', panel(0.8, 0.19, 0.016, 0.03, 0.006).translate(0.04, y, 0.704), {}); p.add('rubber', box(0.26, 0.02, 0.02, 0.008).translate(0.04, y + 0.05, 0.712), {}); }
  p.add('stainless', tray(1.02, 0.56, 0.04, 0.07, 0.012).translate(0.04, 0.9, 0.44), {});
  for (const x of [-0.34, 0.42]) for (const z of [0.27, 0.62]) p.add('rubber', turn([[0, -0.03], [0.06, -0.03], [0.07, -0.018], [0.07, 0.018], [0.06, 0.03], [0, 0.03]], 20).rotateZ(Math.PI / 2).translate(x, 0.07, z), {});
  p.add('pearlCool', plate(roundRect(0.5, 0.24, 0.05), 0.3, { c: 0.016, back: true }).translate(0.13, 1.03, 0.6), {});
  p.add('ink', panel(0.26, 0.09, 0.006, 0.012, 0.002).translate(0.2, 1.06, 0.604), {}); p.lens(box(0.18, 0.012, 0.004, 0.001).translate(0.2, 1.065, 0.608), 0xd3f0ff, 1.5);
  // The bellows, in a glass bell.
  p.add('rubberGrey', turn(Array.from({ length: 13 }, (_, i): V2 => [i % 2 ? 0.066 : 0.052, 0.01 + i * 0.017]), 24, { soft: true }).translate(-0.32, 0.9, 0.46), {});
  p.ice(turn([[0.085, 0], [0.085, 0.22], [0.06, 0.26], [0, 0.27]], 24, { soft: true }).translate(-0.32, 0.905, 0.46), 0.22);
  [-0.36, -0.02, 0.36].forEach((x, i) => {
    p.add('stainless', turn([[0.06, 0], [0.06, 0.012], [0.05, 0.022], [0, 0.022]], 22).rotateX(Math.PI / 2).translate(x, 1.26, 0.19), {});
    p.add(i === 1 ? 'pearl' : 'chalk', turn([[0.036, 0], [0.036, 0.035], [0.022, 0.05], [0, 0.05]], 16).rotateX(Math.PI / 2).translate(x, 1.26, 0.2), {});
    p.add(i === 1 ? 'pvcWhite' : 'hoseBraid', wire(bent([[x, 1.26, 0.25], [x, 1.2, 0.4], [x * 0.7 + 0.05, 1.05, 0.42], [x * 0.5 + 0.1, 1.0, 0.36]], 0.1), 0.014, 10), {});
  });
  return p;
}

/** Instruments laid out in a row under sealed film, on a wheeled stand. */
/** Lead aprons for whoever stays in the room while the ring turns: three on their rail, one hook empty, collars on a shelf over
 *  them. Shallow, so a shoulder passes it. */
export function aprons(): Part {
  const p = new Part(), W = 1.9, y = 1.62;
  p.add('plum', panel(W, 0.2, 0.035, 0.05, 0.008).translate(0, y, 0.035), {});
  for (const x of [-1, -0.34, 0.34, 1]) p.add('stainless', hexBolt(0.013).translate(x * (W / 2 - 0.1), y + 0.065, 0.035), {});
  p.add('pearl', tray(W, 0.2, 0.03, 0.05, 0.008).translate(0, 1.93, 0.1), {});
  for (const s of [-1, 1]) p.add('pearl', box(0.03, 0.16, 0.16, 0.006).translate(s * (W / 2 - 0.18), 1.83, 0.08), {});
  p.lens(box(W - 0.5, 0.01, 0.03, 0.003).translate(0, 1.897, 0.16), DAY, 1.4); p.wash(0xdfe4ff, 0.34, W, 0.8, 0, 1.55, 0.012);
  // Thyroid collars, rolled.
  for (let i = 0; i < 5; i++) p.add((['chalk', 'plum', 'chalk', 'linen', 'chalk'] as const)[i]!, turn([[0.05, 0], [0.07, 0.006], [0.072, 0.05], [0.07, 0.094], [0.05, 0.1]], 22).translate(-0.72 + i * 0.22 + (i > 2 ? 0.3 : 0), 1.93, 0.1), {});
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.44;
    p.add('stainless', wire(bent([[x, y, 0.03], [x, y, 0.13], [x, y + 0.05, 0.13]], 0.03), 0.009, 10), {});
    if (i === 2) continue;
    // Hung by its neck: narrow at the shoulders, full at the hem, in soft vertical folds.
    const seed = i * 2.7, L = 1.0 + 0.08 * hash(i, 4), n = 22, m = 14, f = new Faces(), lead: Paint = (['chalk', 'plum', 'chalk', 'linen'] as const)[i]!;
    const at = (u: number, v: number): V3 => {
      const half = 0.075 + 0.115 * Math.min(1, v / 0.16) ** 0.6 + 0.012 * v, dip = v < 0.02 ? 0.035 * (1 - (u * 1.2) ** 2) : 0;
      return [x + u * half, y - 0.02 - dip - v * L, 0.085 + 0.03 * (1 - u * u) + (0.004 + 0.016 * v) * Math.sin(u * 5.2 + seed + v * 0.8) + 0.008 * Math.sin(v * 5 + seed)];
    };
    const V = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, k): Vert => {
      const u = k / n * 2 - 1, v = j / m, a = new THREE.Vector3(...at(u + 0.03, v)).sub(new THREE.Vector3(...at(u - 0.03, v))), c = new THREE.Vector3(...at(u, v + 0.03)).sub(new THREE.Vector3(...at(u, Math.max(0.021, v - 0.03)))), nn = c.cross(a).normalize();
      return { p: at(u, v), n: [nn.x, nn.y, nn.z], uv: [u * 0.2, v * L], shade: 0.78 + 0.22 * Math.min(1, (1 - Math.abs(u)) * 4) };
    }));
    for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) f.quad(V[j]![k]!, V[j + 1]![k]!, V[j + 1]![k + 1]!, V[j]![k + 1]!);
    p.add(lead, f.build(), {});
    const edge: V3[] = [...V.map((r) => r[0]!.p), ...V[m]!.map((q) => q.p).slice(1), ...V.map((r) => r[n]!.p).reverse().slice(1)] as V3[];
    p.add(lead === 'plum' ? 'chalk' : 'plum', wire(edge, 0.007, 6), {});
    // Its tag, and the wall side: a flat dark back, so no wall shows through at the hem.
    p.add('pearlWarm', panel(0.07, 0.045, 0.003, 0.006, 0.001).translate(x + 0.05, y - 0.36, 0.135), {});
    p.add('ink', box(0.26, L - 0.3, 0.03, 0.01).translate(x, y - 0.06 - L / 2, 0.05), {});
  }
  return p;
}

export function trolley(): Part {
  const p = new Part(), w = 0.86, d = 0.5;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    p.add('stainless', wire([[x * (w / 2 - 0.05), 0.1, z * (d / 2 - 0.05)], [x * (w / 2 - 0.05), 0.92, z * (d / 2 - 0.05)]], 0.014, 10), {});
    p.add('rubber', turn([[0, -0.018], [0.042, -0.018], [0.05, -0.01], [0.05, 0.01], [0.042, 0.018], [0, 0.018]], 18).rotateZ(Math.PI / 2).translate(x * (w / 2 - 0.05), 0.05, z * (d / 2 - 0.05)), {});
  }
  for (const y of [0.32, 0.93]) p.add('stainless', tray(w, d, 0.03, 0.06, 0.008).translate(0, y, 0), {});
  instruments(p, w - 0.12, d - 0.12, 0.93);
  for (const [x, h] of [[-0.2, 0.14], [0.18, 0.1]] as const) p.add(x < 0 ? 'linen' : 'chalk', tray(0.32, 0.3, h, 0.02, 0.01).translate(x, 0.32 + h, 0), {});
  film(p, w + 0.03, d + 0.03, 0.93);
  return p;
}
/** Bright steel in a row, each a hand's breadth from the next, all pointing the same way. */
export function instruments(p: Part, w: number, d: number, y: number) {
  p.add('linen', tray(w, d, 0.012, 0.03, 0.004).translate(0, y + 0.012, 0), { shade: 0.5 });
  const n = Math.max(3, Math.round(w / 0.075));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, L = d * (0.62 + 0.24 * hash(i, 3)), kind = i % 3, z0 = d * 0.42;
    p.add('stainless', wire([[x, y + 0.021, z0], [x, y + 0.021, z0 - L * 0.55]], 0.0065, 8), {});
    if (kind === 0) p.add('stainless', plate([[-0.007, 0], [0.007, 0], [0.004, L * 0.4], [0, L * 0.46], [-0.007, L * 0.36]], 0.003, { c: 0.001, back: true }).rotateX(-Math.PI / 2).translate(x, y + 0.024, z0 - L * 0.54), {});
    else if (kind === 1) { for (const s of [-1, 1]) p.add('stainless', wire([[x, y + 0.021, z0 - L * 0.55], [x + s * 0.007, y + 0.021, z0 - L * 0.95]], 0.004, 6), {}); for (const s of [-1, 1]) p.add('stainless', turn([[0.012, -0.003], [0.018, 0], [0.012, 0.003], [0.009, 0], [0.012, -0.003]], 16).translate(x + s * 0.014, y + 0.02, z0 + 0.012), {}); }
    else p.add('stainless', ball(0.011, 12, 8).translate(x, y + 0.022, z0 - L * 0.62), {});
  }
}
/** Clear film drawn over a tray and falling in soft folds at its rim. */
function film(p: Part, w: number, d: number, y: number) {
  const f = new Faces(), loop = roundRect(w, d, 0.07, 4), n = loop.length;
  const ring = (k: number, h: number, wave: number) => loop.map(([x, z], i): V3 => { const s = 1 + wave * Math.sin(i * 2.4); return [x * k * s, y + h + 0.01 * Math.sin(i * 1.7) * (k > 0.9 ? 1 : 0), -z * k * s]; });
  const R = [ring(1.06, -0.11, 0.03), ring(1.02, -0.02, 0.012), ring(0.98, 0.06, 0), ring(0.6, 0.085, 0.01), ring(0.02, 0.075, 0)];
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n, a = R[i]![j]!, b = R[i]![e]!, c = R[i + 1]![e]!, q = R[i + 1]![j]!; f.flat(a, b, c, q, [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]]); }
  p.ice(f.build(), 0.2);
}

// ---------------------------------------------------------------- the table

/** The table, and the ring it slides into. Local +y up; x across the table, z along it, the ring at z = 0.58 and the
 * foot, with its cradle, at -1.65. */
export function table(): Part {
  const p = new Part();
  // One plinth for both, in two steps.
  p.add('plum', tray(2.5, 1.7, 0.1, 0.2, 0.02).translate(-0.2, 0.1, 0.48), {});
  p.add('plum', tray(2.2, 1.2, 0.1, 0.16, 0.02).translate(-0.22, 0.2, 0.5), { shade: 1.06 });
  p.add('plum', tray(0.98, 1.9, 0.09, 0.24, 0.02).translate(0.11, 0.09, -0.56), {});
  p.add('pearl', tray(0.74, 1.35, 0.06, 0.24, 0.02).translate(0.11, 0.15, -0.5), {});
  for (let i = 0; i < 10; i++) { const [x, z] = [[-1.3, -0.2], [-0.8, -0.22], [0.85, 1.1], [-1.3, 1.16], [-0.6, 1.2], [0.2, 1.2], [0.5, -1.35], [-0.28, -1.35], [0.52, -0.4], [-0.3, -0.6]][i]!; p.add('stainless', hexBolt(0.015).rotateX(-Math.PI / 2).translate(x!, i < 6 ? 0.101 : 0.091, z!), {}); }
  // One pedestal: a waisted pearl casting, with a bellows skirt where it rises.
  const waist = (prof: readonly (readonly [number, number, number])[], paint: Paint) => { const f = new Faces(), n = 40, V = prof.map(([y, w, d]) => roundRect(w, d, Math.min(w, d) * 0.42, 9).map(([x, z]): Vert => ({ p: [x + 0.11, y, -0.5 - z], n: [0, 0, 1], uv: [x + z, y] }))), m = V[0]!.length; for (let i = 0; i < V.length; i++) for (let j = 0; j < m; j++) { const a = V[i]![(j + m - 1) % m]!.p, c = V[i]![(j + 1) % m]!.p, u = V[Math.min(V.length - 1, i + 1)]![j]!.p, q = V[Math.max(0, i - 1)]![j]!.p, nn = new THREE.Vector3(c[0]! - a[0]!, 0, c[2]! - a[2]!).cross(new THREE.Vector3(u[0]! - q[0]!, u[1]! - q[1]!, u[2]! - q[2]!)).normalize(); V[i]![j]!.n = [nn.x, nn.y, nn.z]; } for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < m; j++) { const e = (j + 1) % m; f.quad(V[i]![j]!, V[i]![e]!, V[i + 1]![e]!, V[i + 1]![j]!); } p.add(paint, f.build(), {}); return n; };
  waist([[0.15, 0.62, 1.1], [0.2, 0.54, 0.98], [0.32, 0.46, 0.84], [0.48, 0.44, 0.8], [0.58, 0.46, 0.84]], 'pearl');
  waist(Array.from({ length: 11 }, (_, i) => [0.58 + i * 0.019, (i % 2 ? 0.5 : 0.44), (i % 2 ? 0.94 : 0.86)] as const), 'rubberGrey');
  waist([[0.765, 0.6, 1.3], [0.79, 0.78, 1.7], [0.815, 0.86, 1.9]], 'pearlCool');
  // The top: a pearl tray with a stainless rail each side, and three plum pads with a hollow worn into them by design.
  p.add('pearl', tray(1.06, 2.5, 0.1, 0.16, 0.03).translate(0.11, 0.905, -0.37), {});
  for (const s of [-1, 1]) {
    p.add('stainless', box(0.022, 0.045, 1.9, 0.006).translate(0.11 + s * 0.575, 0.86, -0.5), {});
    for (const z of [-1.35, -0.75, -0.15, 0.35]) p.add('pearlCool', box(0.05, 0.036, 0.05, 0.008).translate(0.11 + s * 0.55, 0.86, z), {});
  }
  for (const [z, l] of [[-1.1, 0.86], [-0.24, 0.82], [0.53, 0.56]] as const) cushion(p, 'plumPad', 0.88, l - 0.03, 0.13, 0.08, [0.11, 0.905, z], { dish: 0.04, welt: 'pearlCool' });
  cushion(p, 'plumPad', 0.42, 0.3, 0.1, 0.12, [0.11, 1.03, 0.6], { dish: 0.035, welt: 'pearlCool', tilt: 0.02 });
  // The foot: a pearl console with a cradle for whoever's card this is.
  p.add('pearl', plate(roundRect(0.72, 0.42, 0.1, 6), 0.28, { c: 0.03, back: true }).translate(0.11, 0.9, -1.5), {});
  p.add('plum', tray(0.5, 0.22, 0.04, 0.05, 0.012).translate(0.11, 1.15, -1.66), {});
  p.add('stainless', box(0.24, 0.05, 0.02, 0.006).translate(0.11, 1.17, -1.7), {}); p.add('stainless', box(0.24, 0.03, 0.02, 0.006).translate(0.11, 1.16, -1.62), {});
  for (const s of [-1, 1]) p.lens(box(0.02, 0.008, 0.14, 0.002).translate(0.11 + s * 0.17, 1.152, -1.66), 0xeef4ff, 2.4);
  p.add('ink', panel(0.4, 0.12, 0.01, 0.03, 0.003).rotateY(Math.PI).translate(0.11, 0.95, -1.788), {}); p.lens(box(0.26, 0.012, 0.006, 0.002).translate(0.11, 0.95, -1.794), 0xd3f0ff, 1.6);
  // A tray on an arm over the legs: everything laid out, everything sealed.
  p.add('stainless', wire(bent([[0.67, 0.86, -1.0], [0.72, 1.0, -1.0], [0.72, 1.32, -1.0], [0.4, 1.32, -1.0]], 0.08), 0.016, 12), {});
  const q = new Part(); q.add('stainless', tray(0.62, 0.36, 0.02, 0.05, 0.006), {}); instruments(q, 0.54, 0.28, 0); film(q, 0.64, 0.38, 0); p.merge(q, 0.16, 1.34, -1.0);
  ring(p);
  return p;
}

/** The scanner: a great pearl C on its side, its inner edge lit. */
const RING = { y: 1.54, z: 0.58, r: 1.18, from: 0.34, to: 1.7 };
function ring(p: Part) {
  const { y, z, r, from, to } = RING, n = 56, at = (k: number, R = r): V3 => { const a = (from + (to - from) * k) * Math.PI; return [Math.cos(a) * R, y + Math.sin(a) * R, z]; }, inward = (k: number): V3 => { const a = (from + (to - from) * k) * Math.PI; return [-Math.cos(a), -Math.sin(a), 0]; };
  const ks = Array.from({ length: n + 1 }, (_, i) => i / n), line = ks.map((k) => at(k)), look = ks.map(inward), H = 0.25, D = 0.26, c = 0.07;
  const arc = (x: number, o: number, a0: number, m = 5) => Array.from({ length: m + 1 }, (_, i): V2 => { const a = a0 + Math.PI / 2 * i / m; return [x + Math.cos(a) * c, o + Math.sin(a) * c]; });
  // Across it (along the table), and in toward the middle. The two grooves carry the light and a plum inlay.
  const sec: V2[] = [...arc(D - c, c - H, -Math.PI / 2), ...arc(D - c, H - c, 0), [0.075, H], [0.065, H - 0.03], [-0.065, H - 0.03], [-0.075, H], ...arc(c - D, H - c, Math.PI / 2), ...arc(c - D, c - H, Math.PI)];
  p.add('pearl', molding(line, look, sec, {}), {});
  p.lens(moldLens(line, look, H - 0.028), 0xf3f6ff, 3.0);
  // An inlay on each flat face, a bead of screws, and thin gold round the back.
  for (const s of [-1, 1]) {
    const inlay = ks.map((k) => { const q = at(k, r - 0.07); return [q[0], q[1], z + s * D] as V3; });
    p.add('plum', molding(s > 0 ? inlay : [...inlay].reverse(), [0, 0, s], [[-0.055, -0.01], [-0.055, 0.006], [-0.045, 0.012], [0.045, 0.012], [0.055, 0.006], [0.055, -0.01]], {}), {});
    for (let i = 1; i < 14; i++) { const q = at(i / 14, r + 0.12); p.add('stainless', hexBolt(0.013).rotateY(s > 0 ? 0 : Math.PI).translate(q[0], q[1], z + s * D), {}); }
  }
  for (const u of [-0.1, 0, 0.1]) goldLine(p, ks.filter((_, i) => i > 3 && i < n - 6 && i % 2 === 0).map((k): V3 => { const q = at(k, r + H + 0.025); return [q[0], q[1], z + u]; }), 0.011, { joints: [], far: true });
  for (const k of [0.16, 0.38, 0.6, 0.82]) p.add('plum', molding([at(k - 0.012), at(k), at(k + 0.012)], [inward(k - 0.012), inward(k), inward(k + 0.012)], sec.map(([a, o]): V2 => [a * 1.05, o < 0 ? o * 1.2 : o * 1.012]), {}), {});
  // Its two ends: capped in plum, each with an eye that looks at the table.
  for (const [k, s] of [[0, -1], [1, 1]] as const) {
    const q = at(k), a = (from + (to - from) * k) * Math.PI, e = new Part();
    e.add('plum', plate(roundRect(0.54, 0.52, 0.09, 6), 0.1, { c: 0.024, back: true }).translate(0, 0, 0.08), {});
    e.add('stainless', turn([[0.13, 0], [0.13, 0.02], [0.11, 0.035], [0.1, 0.02], [0, 0.02]], 32).rotateX(Math.PI / 2).translate(0, 0, 0.08), {});
    e.add('black', turn([[0.098, 0.02], [0.07, 0.034], [0, 0.04]], 28, { soft: true }).rotateX(Math.PI / 2).translate(0, 0, 0.082), {});
    e.lens(turn([[0.03, 0], [0.022, 0.006], [0, 0.007]], 18).rotateX(Math.PI / 2).translate(0, 0, 0.121), 0xf3f6ff, 2.6);
    // +z of the cap runs along the arc, out of its end.
    const t = new THREE.Vector3(-Math.sin(a) * s, Math.cos(a) * s, 0), up = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    p.mergeAt(e, new THREE.Matrix4().makeBasis(up.clone().cross(t), up, t).setPosition(q[0], q[1], q[2]));
  }
  // Two hoses into the plinth, with some slack in them.
  for (const s of [-1, 1]) p.add('hoseBraid', wire(bent([[-0.9, 0.62, z + s * 0.2], [-1.12, 0.5, z + s * 0.34], [-1.16, 0.2, z + s * 0.42], [-1.1, 0.1, z + s * 0.42]], 0.12), 0.021, 12), {});
}
const moldLens = (line: V3[], look: V3[], out: number): G => { const g = molding(line, look, [[-0.03, out - 0.01], [0.03, out - 0.01], [0.03, out + 0.012], [-0.03, out + 0.012]], { coarse: 0.004 }); return g; };

/** The two lamp heads on slim jointed arms from a hub in the middle of the window. They have stopped where they were. */
export function booms(top: number): Part {
  const p = new Part(), hub = 5.62;
  p.add('pearl', turn([[0, -0.2], [0.1, -0.2], [0.16, -0.12], [0.3, -0.06], [0.36, 0.02], [0.34, 0.06], [0, 0.06]], 36).translate(0, top, 0), {});
  p.add('pearl', turn([[0.075, hub - 0.2], [0.075, top - 0.1]], 24).translate(0, 0, 0), {});
  for (const y of [hub + 0.5, hub + 1.2]) p.add('plum', turn([[0.076, -0.05], [0.1, -0.04], [0.1, 0.04], [0.076, 0.05]], 24).translate(0, y, 0), {});
  for (const s of [-1, 1]) {
    const y = hub - 0.1 - (s > 0 ? 0 : 0.26), u = s * 1.32, d = s * 0.8, hx = u * 0.7, hz = d, headY = 4.07 + s * 0.25;
    p.add('plum', turn([[0.08, -0.1], [0.135, -0.09], [0.14, -0.06], [0.14, 0.06], [0.135, 0.09], [0.08, 0.1]], 28).translate(0, y, 0), {});
    // A sprung arm out, an elbow, a drop, a yoke.
    p.add('pearl', wire([[s * 0.1, y, d * 0.08], [u, y + 0.1, d]], 0.05, 16), {});
    p.add('pearlCool', wire([[s * 0.3, y + 0.1, d * 0.24], [u * 0.8, y + 0.17, d * 0.8]], 0.02, 10), {});
    p.add('plum', turn([[0, -0.12], [0.075, -0.12], [0.09, -0.1], [0.09, 0.1], [0.075, 0.12], [0, 0.12]], 24).translate(u, y + 0.1, d), {});
    const yoke = headY + 0.42;
    p.add('pearl', wire([[u, y, d], [hx, yoke, hz]], 0.036, 14), {});
    p.add('plum', ball(0.075, 20, 12).translate(hx, yoke, hz), {});
    p.add('pearl', wire(bent([[hx, yoke, hz], [hx, yoke - 0.02, hz + 0.3], [hx, headY + 0.03, hz + 0.3]], 0.1), 0.022, 12), {});
    const h = head(); p.merge(h, hx, headY, hz, 0, 0);
    p.add('stainless', wire([[hx, headY + 0.02, hz + 0.28], [hx, headY + 0.02, hz + 0.34]], 0.04, 14), {});
  }
  return p;
}
/** Six lights round one, in a shallow pearl dish with a sterile grip in its middle. */
function head(): Part {
  const p = new Part(), R = 0.58;
  p.add('pearl', turn([[0, -0.03], [R - 0.05, -0.03], [R - 0.02, -0.05], [R, -0.03], [R + 0.012, 0.01], [R - 0.01, 0.06], [R * 0.72, 0.13], [R * 0.3, 0.16], [0, 0.165]], 56), {});
  p.add('plum', turn([[R + 0.008, -0.012], [R + 0.024, -0.004], [R + 0.024, 0.016], [R + 0.006, 0.026]], 56), {});
  for (let i = 0; i < 7; i++) {
    const a = i / 6 * TAU, r = i === 6 ? 0 : 0.36, x = Math.cos(a) * r, z = Math.sin(a) * r, k = i === 6 ? 0.1 : 0.135;
    p.add('stainless', turn([[k - 0.012, 0], [k, -0.012], [k + 0.016, -0.004], [k + 0.018, 0.012]], 30).translate(x, -0.034, z), {});
    p.lens(turn([[0, -0.012], [k * 0.7, -0.01], [k - 0.008, 0]], 28, { soft: true }).translate(x, -0.034, z), POOL, 3.2);
    if (i < 6) p.add('pearlCool', box(0.05, 0.02, 0.16, 0.006).rotateY(-a + Math.PI / 6).translate(Math.cos(a + Math.PI / 6) * 0.44, 0.115, Math.sin(a + Math.PI / 6) * 0.44), {});
  }
  p.add('pearlWarm', turn([[0, -0.2], [0.02, -0.2], [0.026, -0.18], [0.02, -0.06], [0.034, -0.04], [0, -0.04]], 18), {});
  return p;
}

// ---------------------------------------------------------------- desks

/** What stands under a terminal's screens: a desk 1.6 m wide, its top at 0.79. `front` closes the visitors' side. */
export function desk(paint: Paint, front: Paint | null, stool: boolean): Part {
  const p = new Part(), top = 0.79;
  p.add(paint, plate(roundRect(1.62, 0.8, 0.08, 5), 0.05, { c: 0.016, back: true }).rotateX(-Math.PI / 2).translate(0, top, -0.0), {});
  p.add(paint, plate(roundRect(0.5, 0.68, 0.03), 0.62, { c: 0.01, back: true }).translate(-0.5, 0.4, 0.31), { shade: 0.94 });
  for (const y of [0.22, 0.42, 0.61]) { p.add(paint, panel(0.44, 0.18, 0.014, 0.02, 0.005).translate(-0.5, y, 0.322), { shade: 1.08 }); p.add('stainless', box(0.16, 0.012, 0.02, 0.005).translate(-0.5, y + 0.05, 0.334), {}); }
  p.add(paint, plate(roundRect(0.6, 0.7, 0.03), 0.05, { c: 0.01, back: true }).rotateY(Math.PI / 2).translate(0.755, 0.39, -0.0), { shade: 0.94 });
  p.add(paint, box(1.5, 0.5, 0.03, 0.006).translate(0, 0.52, -0.3), { shade: 0.8 });
  if (front) {
    p.add(front, plate(roundRect(1.84, 0.74, 0.1, 6), 0.08, { c: 0.02, back: true }).rotateY(Math.PI).translate(0, 0.42, -0.42), {});
    p.add('plum', plate(roundRect(1.4, 0.36, 0.06, 5), 0.012, { c: 0.004 }).rotateY(Math.PI).translate(0, 0.46, -0.425), {});
    p.lens(box(1.2, 0.016, 0.006, 0.002).translate(0, 0.72, -0.424), DAY, 1.4);
  }
  if (stool) {
    p.add('plum', plate(roundRect(0.44, 0.44, 0.07, 5), 0.3, { c: 0.02, back: true }).rotateX(-Math.PI / 2).translate(0.2, 0.36, 0.1), { shade: 0.9 });
    cushion(p, 'plumPad', 0.46, 0.46, 0.1, 0.08, [0.2, 0.36, 0.1], { welt: 'plum' });
  }
  return p;
}
/** A padded bench on two pearl feet. */
export function longSeat(length: number): Part {
  const p = new Part();
  for (const s of [-1, 1]) p.add('pearl', plate(rounded([[-0.17, 0], [0.17, 0], [0.13, 0.36], [-0.13, 0.36]], 0.03, 3), 0.06, { c: 0.014, back: true }).rotateY(Math.PI / 2).translate(s * (length / 2 - 0.2), 0, 0), {});
  p.add('pearlCool', tray(length, 0.4, 0.04, 0.05, 0.01).translate(0, 0.4, 0), {});
  for (let i = 0; i < 3; i++) cushion(p, 'plumPad', length / 3 - 0.02, 0.4, 0.09, 0.06, [(i - 1) * length / 3, 0.4, 0], { welt: 'plum' });
  return p;
}
/** The ward's roof over a bed, in the bed's own metres. */
export const overBed = (wallX: number, into: 1 | -1) => (_: number, d: number) => barrelAt(wallX + into * d);
