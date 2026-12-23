// What people left on the sorting island. Each piece is built once, at the size a hand would know it, and stands on
// y = 0 of its own part. Nothing here is a crate: every object says somebody was counting, checking or keeping.
import * as THREE from 'three';
import { FAMILY_START } from '../../render/materials/accession';
import { hash, pick, Part, type Paint } from '../kit/paint';
import { ball, box, rod, tube, turn, type G, type V3 } from '../kit/shape';
import type { Print } from './seed-drawers';

export const WARM = 0xffb768;
/** A card lying face up, its top edge away from you. */
export const flat = (x: number, y: number, z: number, w: number, h: number, turnBy = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2, 0, turnBy, 'YXZ')).multiply(new THREE.Matrix4().makeScale(w, h, 1)).setPosition(x, y, z);

/** A bean: kidney-shaped, on its side. */
export function bean(r: number, seed: number, fine = true): G {
  const g = (fine ? ball(r, 7, 5) : ball(r, 5, 3)).scale(1.55, 0.86, 1), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r; p.setZ(i, p.getZ(i) + (0.35 - x * x * 0.24) * r * (p.getZ(i) < 0 ? 0.55 : 1)); }
  return g.rotateY(pick(0, 6.3, seed)).translate(0, r * 0.8, 0);
}

/** Bench magnifier: a cast foot, two sprung arms, and a round lens with its light in the rim, reaching toward +x. */
export function lensLamp(p: Part) {
  const knee: V3 = [-0.26, 0.55, -0.1], wrist: V3 = [0.24, 0.62, 0.02], head: V3 = [0.42, 0.47, 0.05], foot: V3 = [0, 0.15, 0];
  p.add('castDark', turn([[0, 0], [0.092, 0], [0.096, 0.012], [0.09, 0.026], [0.05, 0.036], [0.034, 0.06], [0.034, 0.1], [0, 0.1]], 24), { slide: true });
  p.add('stainless', rod(0.017, 0.07, 14).translate(0, 0.09, 0), {});
  const arm = (a: V3, c: V3) => {
    const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as V3, l = Math.hypot(...d), nx = -d[1] / l, ny = d[0] / l;
    // A parallelogram of two tubes, with the spring that holds it up between them.
    for (const s of [-0.022, 0.022]) p.add('aluminium', tube([[a[0] + nx * s, a[1] + ny * s, a[2]], [c[0] + nx * s, c[1] + ny * s, c[2]]], 0.0085, 6), { slide: true });
    const n = 78, coil = Array.from({ length: n + 1 }, (_, i): V3 => {
      const t = 0.12 + 0.38 * i / n, q = i / n * Math.PI * 26, k = Math.cos(q) * 0.0085;
      return [a[0] + d[0] * t + nx * k, a[1] + d[1] * t + ny * k, a[2] + d[2] * t + Math.sin(q) * 0.0085];
    });
    p.add('stainless', tube(coil, 0.0016, 4), {});
  };
  arm(foot, knee); arm(knee, wrist);
  for (const [x, y, z] of [foot, knee, wrist]) {
    p.add('castDark', rod(0.031, 0.05, 16).rotateX(Math.PI / 2).translate(x, y, z - 0.025), { slide: true });
    p.add('black', turn([[0, 0], [0.02, 0], [0.023, 0.005], [0.023, 0.02], [0.018, 0.026], [0, 0.026]], 9).rotateX(Math.PI / 2).translate(x, y, z + 0.025), {});
  }
  p.add('castDark', tube([wrist, [wrist[0] + 0.05, wrist[1] - 0.02, wrist[2] + 0.01], [head[0] - 0.12, head[1] + 0.06, head[2]], [head[0] - 0.09, head[1] + 0.03, head[2]]], 0.011, 8), {});
  const h = new Part(), R = 0.135;
  h.add('charcoal', turn([[R - 0.036, -0.012], [R - 0.004, -0.03], [R + 0.006, -0.026], [R + 0.01, 0], [R + 0.002, 0.026], [R - 0.02, 0.04], [R - 0.05, 0.042], [R - 0.058, 0.034], [R - 0.058, 0.006]], 40, { soft: true }), { slide: true });
  h.lens(turn([[R - 0.056, -0.004], [R - 0.034, -0.017], [R - 0.008, -0.024]], 40), WARM, 6.5);
  h.ice(turn([[0, -0.012], [0.045, -0.009], [R - 0.055, 0.004]], 28, { soft: true }), 0.18).ice(turn([[R - 0.055, 0.018], [0.045, 0.03], [0, 0.034]], 28, { soft: true }), 0.28);
  p.merge(h, ...head, 0, 0.14, -0.1);
  p.add('rubber', tube([[0, 0.15, -0.03], [-0.13, 0.34, -0.11], [knee[0] - 0.02, knee[1] + 0.03, knee[2] - 0.03], [0, 0.63, -0.08], [wrist[0], wrist[1] + 0.035, wrist[2] - 0.03], [head[0] - 0.08, head[1] + 0.05, head[2] - 0.02]], 0.0042, 5), {});
  p.lamp(head[0] + 0.01, head[1] - 0.06, head[2] + 0.02, WARM, 10, 8);
  p.wash(WARM, 0.2, 1.7, 1.7, head[0], 0.0045, head[2], 0, -Math.PI / 2);
}

/** The mat with the last count on it: tens, in rows, for whoever checks. The last row stops at seven. */
export function countingMat(p: Part) {
  p.add('tealGrey', box(0.62, 0.006, 0.4, 0.002).translate(0, 0.003, 0), { slide: true });
  for (let i = 0; i <= 5; i++) p.add('jacket', box(0.0014, 0.0004, 0.37, 0.0001).translate(-0.29 + i * 0.05, 0.0064, 0), { shade: 0.7 });
  const rows: [Paint, number, number][] = [['red', 0.0062, 10], ['red', 0.0062, 10], ['red', 0.0062, 10], ['cream', 0.0055, 10], ['cream', 0.0055, 7]];
  for (const [j, [paint, r, n]] of rows.entries()) for (let i = 0; i < n; i++) {
    const s = j * 17 + i;
    p.add(paint, bean(r, s).translate(-0.265 + i * 0.025 + pick(-0.003, 0.003, s, 1), 0.006, -0.15 + j * 0.03 + pick(-0.003, 0.003, s, 2)), { shade: 0.6 + 0.2 * Math.floor(hash(s, 3) * 3) });
  }
  // Not yet counted: a loose heap, and the few that rolled.
  for (let i = 0; i < 74; i++) {
    const far = i > 66, a = pick(0, 6.3, i, 4), d = Math.abs(pick(-1, 1, i, 5)) ** 1.5 * (far ? 0.17 : 0.072), y = far ? 0 : 0.026 * (1 - d / 0.072) * hash(i, 6);
    p.add(i % 9 ? 'cream' : 'copper', bean(0.0055, i + 300).translate(0.17 + Math.cos(a) * d, 0.006 + y, 0.02 + Math.sin(a) * d * 0.8), { shade: 0.7 + 0.16 * (i % 3) });
  }
  // Tweezers laid down across the edge, and a soft brush.
  for (const s of [-1, 1]) p.add('stainless', tube([[-0.03, 0.012, 0.14 + s * 0.001], [0.03, 0.012, 0.14 + s * 0.009], [0.09, 0.01, 0.138 + s * 0.0015]], 0.0018, 5), {});
  p.add('vaultGreen', tube([[0.13, 0.013, 0.16], [0.2, 0.014, 0.13], [0.27, 0.013, 0.1]], (t) => 0.0032 + 0.0028 * Math.sin(t * Math.PI), 8, { caps: true }), {});
  p.add('stainless', tube([[0.13, 0.013, 0.16], [0.108, 0.012, 0.169]], 0.0045, 8), {});
  p.add('cream', tube([[0.108, 0.012, 0.169], [0.082, 0.01, 0.18]], (t) => 0.0055 * (1 - t * 0.55), 7, { caps: true }), { shade: 0.6 });
}

/** The day book, open, with the cards they pasted in. */
export function ledger(p: Part, prints: Print[], base: THREE.Matrix4) {
  const w = 0.2, d = 0.27;
  p.add('vaultDark', box(w * 2 + 0.03, 0.006, d + 0.02, 0.002).translate(0, 0.004, 0), { slide: true });
  for (const s of [-1, 1]) {
    p.add('cream', box(w - 0.004, 0.012, d - 0.006, 0.002).translate(s * w / 2, 0.012, 0), { shade: 0.8 });
    for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) {
      const id = (s + 1) * 4 + k * 4 + j;
      if (id === 15) continue;
      prints.push({ at: base.clone().multiply(flat(s * w / 2 + (k - 0.5) * 0.086, 0.0186, -0.095 + j * 0.062, 0.08, 0.034, pick(-0.05, 0.05, id))), card: { number: 402117 + id * 61, species: FAMILY_START[1]! + id % 6, note: (id * 7 + 1) % 31, age: 0.3 } });
    }
  }
  p.add('red', box(0.007, 0.0008, d + 0.05, 0.0002).translate(0.006, 0.0192, 0.03), { shade: 0.7 });
  p.add('stainless', tube([[0.07, 0.0225, 0.115], [0.21, 0.0225, 0.075]], 0.0038, 7, { caps: true }), {});
  p.add('vaultDark', tube([[0.1, 0.0225, 0.1064], [0.21, 0.0225, 0.075]], 0.0044, 7, { caps: true }), {});
}

/** Enamel mug, chipped, with what was left in it. */
export function mug(p: Part) {
  const r = 0.041;
  p.add('white', turn([[0, 0], [r - 0.006, 0], [r - 0.001, 0.004], [r, 0.012], [r, 0.078]], 26, { soft: true }), { wear: 1.4, slide: true });
  p.add('teal', turn([[r, 0.076], [r + 0.0022, 0.079], [r + 0.0018, 0.083], [r - 0.002, 0.083], [r - 0.003, 0.079]], 26, { soft: true }), {});
  p.add('white', turn([[r - 0.003, 0.08], [r - 0.003, 0.004], [0, 0.003]], 26), { shade: 0.7 });
  p.add('copper', turn([[r - 0.003, 0.034], [0, 0.036]], 26, { soft: true }), { shade: 0.35, wet: 1 });
  p.add('white', tube(Array.from({ length: 10 }, (_, i): V3 => { const a = -1.25 + 2.5 * i / 9; return [r - 0.004 + Math.cos(a) * 0.026, 0.042 + Math.sin(a) * 0.027, 0]; }), 0.0043, 7), {});
}

/** Aluminium carrying case for what travels: ribbed, cornered, latched. */
export function carryCase(p: Part, w: number, h: number, d: number) {
  p.add('aluminium', box(w, h * 0.62, d, 0.012).translate(0, h * 0.31, 0), { slide: true });
  p.add('aluminium', box(w, h * 0.36, d, 0.012).translate(0, h * 0.82, 0), { slide: true, shade: 1.05, frost: 0.18 });
  p.add('rubber', box(w - 0.008, 0.02, d - 0.008, 0.002).translate(0, h * 0.63, 0), {});
  for (const k of [-0.3, 0, 0.3]) p.add('aluminiumDark', box(0.02, h * 1.005, d + 0.006, 0.004).translate(k * w, h / 2, 0), { slide: true });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) for (const y of [0.016, h - 0.016]) p.add('stainless', ball(0.019, 9, 6).translate(sx * (w / 2 - 0.009), y, sz * (d / 2 - 0.009)), {});
    p.add('stainless', box(0.036, 0.062, 0.012, 0.003).translate(sx * w * 0.2, h * 0.6, d / 2 + 0.005), {});
    p.add('castDark', box(0.022, 0.03, 0.008, 0.002).translate(sx * w * 0.2, h * 0.63, d / 2 + 0.013), {});
  }
  p.add('rubber', tube([[-0.06, h * 0.4, d / 2], [-0.058, h * 0.36, d / 2 + 0.024], [0.058, h * 0.36, d / 2 + 0.024], [0.06, h * 0.4, d / 2]], 0.0085, 8), {});
}

/** Vials in a drilled block: glass, a little seed in each, rubber stoppers. */
export function vialRack(p: Part, nx: number, nz: number, seed: number) {
  const s = 0.034, w = nx * s + 0.016, d = nz * s + 0.012;
  for (const y of [0.006, 0.046]) p.add('aluminium', box(w, 0.008, d, 0.002).translate(0, y, 0), { slide: true });
  for (const sx of [-1, 1]) p.add('aluminium', box(0.006, 0.05, d, 0.002).translate(sx * (w / 2 - 0.003), 0.025, 0), {});
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (hash(seed, i, j) < 0.1) continue;
    const x = (i - (nx - 1) / 2) * s, z = (j - (nz - 1) / 2) * s;
    p.add((['cream', 'copper', 'verdigris', 'jacket'] as const)[Math.floor(hash(seed, j, 3) * 4)]!, rod(0.0082, pick(0.012, 0.038, seed, i, j, 2), 8).translate(x, 0.011, z), { shade: 0.6 + 0.2 * (i % 3) });
    p.ice(rod(0.0112, 0.078, 11).translate(x, 0.01, z), 0.42);
    p.add('rubberGrey', turn([[0, 0], [0.009, 0], [0.0122, 0.004], [0.0122, 0.014], [0, 0.015]], 11).translate(x, 0.085, z), {});
  }
}

/** Two short stacks of lidded sample boxes, each with its card. */
export function sampleBoxes(p: Part, prints: Print[], base: THREE.Matrix4, seed: number) {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2 + i; j++) {
    const x = (i - 0.5) * 0.165, y = j * 0.062, s = Math.round(seed) + i * 3 + j;
    p.add('cream', box(0.158, 0.058, 0.22, 0.003, { border: 0.25 }).translate(x, y + 0.029, 0), { slide: true, shade: pick(0.6, 0.85, s) });
    p.add('jacket', box(0.161, 0.024, 0.223, 0.003).translate(x, y + 0.047, 0), { slide: true, shade: pick(0.55, 0.75, s, 2) });
    prints.push({ at: base.clone().multiply(new THREE.Matrix4().makeScale(0.09, 0.03, 1).setPosition(x, y + 0.019, 0.1112)), card: { number: 408300 + s * 13, species: s % 40, note: (s * 11) % 31, age: 0.6 } });
  }
}

/** Two-pan balance, the kind that needs no power: a pinch of seed against two weights, and the seed is winning. */
export function balance(p: Part) {
  const tilt = 0.075;
  p.add('castDark', box(0.3, 0.022, 0.12, 0.007).translate(0, 0.011, 0), { slide: true });
  p.add('stainless', turn([[0, 0.02], [0.022, 0.02], [0.014, 0.04], [0.0085, 0.07], [0.0085, 0.2], [0.013, 0.215], [0, 0.222]], 14), {});
  p.add('copper', tube([[-0.13, 0.2 + 0.13 * tilt, 0], [0, 0.206, 0], [0.13, 0.2 - 0.13 * tilt, 0]], (t) => 0.0035 + 0.0035 * Math.sin(t * Math.PI), 8), {});
  for (const s of [-1, 1]) {
    const x = s * 0.13, y = 0.2 - s * 0.13 * tilt;
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.4; p.add('stainless', tube([[x, y, 0], [x + Math.cos(a) * 0.045, y - 0.115, Math.sin(a) * 0.045]], 0.0009, 4), {}); }
    p.add('copper', turn([[0, -0.012], [0.03, -0.01], [0.05, 0.002], [0.052, 0.003], [0.048, 0.004], [0.028, -0.007], [0, -0.009]], 24, { soft: true }).translate(x, y - 0.117, 0), {});
    if (s > 0) for (let i = 0; i < 24; i++) { const a = pick(0, 6.3, i, 90), d = pick(0, 0.026, i, 91); p.add('cream', bean(0.005, i + 50).translate(x + Math.cos(a) * d, y - 0.125 + (0.026 - d) * 0.3, Math.sin(a) * d), { shade: 0.75 + 0.15 * (i % 3) }); }
    else for (const [i, r] of [0.011, 0.008].entries()) p.add('copper', turn([[0, 0], [r, 0], [r, r * 1.5], [r * 0.4, r * 1.7], [r * 0.5, r * 2.2], [0, r * 2.3]], 12).translate(x - 0.01 + i * 0.024, y - 0.127, 0.004), {});
  }
}
