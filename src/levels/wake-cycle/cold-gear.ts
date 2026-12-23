// What Cold Storage holds: sample drums on the overhead line, the propellant tanks' steelwork, the crane's runway, and the
// stores along the walls. The tanks' painted jackets, the crane and everything that happens to them: coldstorage*.ts.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import * as F from '../../game/furniture';
import { coolantMain } from '../kit/coolant';
import { drift } from '../kit/drift';
import { fringe, glaze, rime, skirt } from '../kit/ice';
import { collidersOnly, hash, Part, pick } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, plate, tube, turn, type V3 } from '../kit/shape';
import { runs } from '../kit/run';
import { VAULT_WALL, vaultBay } from '../kit/vault';
import { STEEL } from './cold-shell';
import { CRANE, DEWARS, VALVE } from './coldstorage-props';

const COOL = 0xcfe2ff;
/** A hoop about y. */
const hoop = (r: number, y: number, t: number, seg = 40) => turn([[r - t, y - t], [r + t * 0.7, y - t], [r + t, y - t * 0.7], [r + t, y + t * 0.7], [r + t * 0.7, y + t], [r - t, y + t]], seg);
/** A thick crust of hoar round a tank or a drum: ragged above and below, crumbs standing off it. */
export function crust(p: Part, r: number, y: number, h: number, seed: number, thick = 0.035) {
  const n = 44, ring = (dy: number, out: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, k = r + out * (0.6 + 0.8 * hash(seed, i % n, 1)); return [Math.cos(a) * k, y + dy + (hash(seed, i % n, dy) - 0.5) * h * 0.4, Math.sin(a) * k]; });
  for (const [dy, out, w] of [[0, thick * 0.4, 0.42], [h * 0.36, 0, 0.27], [-h * 0.36, 0, 0.27]] as const) p.add('frost', tube(ring(dy, out), h * w, 7), { frost: 0.7 });
  for (let i = 0; i < 70; i++) {
    const a = hash(seed, i, 7) * Math.PI * 2, k = pick(0.012, 0.028, seed, i), up = (hash(seed, i, 8) - 0.5) * h;
    p.add('frost', turn([[k, 0], [k * 0.7, k * 1.1], [0, k * pick(2, 3.4, seed, i, 4)]], 4).rotateZ(-Math.PI / 2 + pick(-0.7, 0.7, seed, i, 5)).rotateY(-a).translate(Math.cos(a) * (r + thick * 0.5), y + up, Math.sin(a) * (r + thick * 0.5)), { frost: 0.7 });
  }
}

export function buildColdGear(b: LevelBuilder) {
  drums(b);
  stores(b);
  leftovers(b);
  s3(b);
}
/** What the lamps' shadows are for: the freight, the tanks' feet, the runway. */
export function buildColdCasters(b: LevelBuilder) {
  cages(b);
  runway(b);
  tankSteel(b);
}

// ---------------------------------------------------------------- freight

const HANGS = STEEL.flatMap((x) => [-78.67, -85.53, -89.03].map((z) => ({ x, z }))), DRUM = { y: 3.2, h: 2.4, r: 0.62 };
/** Pearl sample drums, white with frost on the shoulders, each with the light that says it's still cold. */
function drums(b: LevelBuilder) {
  const { y, h, r } = DRUM;
  HANGS.forEach(({ x, z }, i) => {
    const p = new Part();
    p.add('pearl', turn([[0, 0], [r * 0.6, 0.05], [r * 0.82, 0.13], [r * 0.95, 0.27], [r, 0.48], [r, h * 0.5], [r, h - 0.48], [r * 0.95, h - 0.27], [r * 0.82, h - 0.13], [r * 0.6, h - 0.05], [0, h]], 44, { soft: true }), { frost: 0.97, slide: [i * 1.3, 0] });
    p.add('frost', turn([[0.2, h - 0.02], [0.3, h - 0.02], [0.3, h + 0.08], [0.24, h + 0.12], [0.24, h + 0.2], [0, h + 0.2]], 28), { frost: 0.25 });
    for (const [at, k] of [[h - 0.3, 0.12], [0.36, 0.08]] as const) crust(p, r * (at > 1 ? 0.96 : 0.98), at, k, i * 3 + at, 0.02);
    p.lens(box(0.05, 0.42, 0.02, 0.004).translate(0, h / 2, -(r + 0.012)), COOL, 2.2); p.lens(box(0.05, 0.42, 0.02, 0.004).translate(0, h / 2, r + 0.012), COOL, 2.2);
    for (let k = 0; k < 9; k++) { const a = hash(i, k) * Math.PI * 2; fringe(p, [Math.cos(a) * 0.52, 0.12, Math.sin(a) * 0.52], [Math.cos(a + 0.5) * 0.52, 0.12, Math.sin(a + 0.5) * 0.52], { max: 0.3, seed: i * 9 + k, cover: 0.7, far: true }); }
    // The hoar the rod wears, all the way up.
    rime(p, [0.05, h + 0.5, 0], [0.05, 6.05, 0], { r: 0.035, seed: i, cover: 0.7, step: 0.2, needles: 4 });
    p.place(b, [x, y, z]);
  });
}
function cages(b: LevelBuilder) {
  const { y, h, r } = DRUM;
  HANGS.forEach(({ x, z }, i) => {
    const p = new Part();
    for (const at of [0.35, h / 2, h - 0.35]) p.add('steelDark', hoop(r + 0.03, at, 0.032), { frost: 0.05 });
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, X = Math.cos(a) * (r + 0.085), Z = Math.sin(a) * (r + 0.085);
      p.add('steelDark', tube([[X, -0.16, Z], [X, h + 0.12, Z]], 0.045, 10, { caps: true, swap: true }), { frost: 0.04 });
      for (const at of [0.35, h / 2, h - 0.35]) p.add('steelDark', box(0.12, 0.13, 0.12, 0.014).rotateY(-a).translate(X, at, Z), {});
      p.add('steelDark', tube([[X, h + 0.08, Z], [0.16 * Math.cos(a), h + 0.34, 0.16 * Math.sin(a)]], 0.026, 8), {});
    }
    // Hanger, swivel and rod up to the line.
    p.add('steelDark', turn([[0, h + 0.2], [0.2, h + 0.2], [0.21, h + 0.24], [0.21, h + 0.4], [0.12, h + 0.5], [0, h + 0.5]], 28), {});
    p.add('pearlCool', tube([[0, h + 0.45, 0], [0, 6.24, 0]], 0.05, 12, { swap: true }), { slide: [i, 0] });
    p.add('steelDark', box(0.46, 0.3, 0.34, 0.03).translate(0, 6.06, 0), {}); p.add('steelDark', turn([[0, -0.2], [0.09, -0.2], [0.12, 0], [0, 0]], 16).translate(0, 5.92, 0), {});
    p.place(b, [x, y, z]);
  });
}

/** The crane's running rails on their girders: bare dark steel under the rime, and bare again after the fire. */
function runway(b: LevelBuilder) {
  const { z, railY, gauge } = CRANE, p = new Part(), L = 18.8, STEELY = { frost: 0.24 } as const;
  for (const s of [-1, 1]) {
    const rz = s * gauge;
    p.add('steelDark', box(L, 0.36, 0.1, 0.008).translate(0, 0.29, rz), { slide: true, ...STEELY });
    p.add('steelDark', box(L, 0.09, 0.42, 0.018).translate(0, 0.51, rz), { slide: true, ...STEELY }); p.add('steelDark', box(L, 0.08, 0.34, 0.012).translate(0, 0.08, rz), { slide: true, ...STEELY });
    p.add('steelDark', box(L - 0.15, 0.12, 0.13, 0.02).translate(0, -0.017, rz), { shade: 0.8, frost: 0.05 }); p.add('stainless', box(L - 0.15, 0.055, 0.21, 0.012).translate(0, -0.095, rz), { frost: 0.2 });
    for (let x = -8.95; x < 9; x += 0.94) for (const e of [-1, 1]) p.add('steelDark', box(0.03, 0.36, 0.14, 0.004).translate(x, 0.29, rz + e * 0.11), { ...STEELY });
    for (const x of [-8.35, -4.18, 0, 4.18, 8.35]) {
      p.add('steelDark', plate([[-0.38, -0.12], [0.38, -0.12], [0.38, 0.12], [-0.38, 0.12]], 0.03, { back: true, c: 0.006 }).translate(x, 0.27, rz + s * 0.09), STEELY);
      for (const dx of [-0.28, -0.12, 0.12, 0.28]) for (const dy of [-0.06, 0.06]) p.add('stainless', hexBolt(0.02).rotateY(s > 0 ? 0 : Math.PI).translate(x + dx, 0.27 + dy, rz + s * (s > 0 ? 0.09 : 0.12)), {});
      p.add('steelDark', box(0.34, 0.18, gauge * 2 + 0.86, 0.03).translate(x, 0.66, 0), STEELY);
      p.add('steelDark', plate([[-0.29, 0.6], [0.29, 0.6], [0.18, 0.86], [0.12, 1.7], [-0.12, 1.7], [-0.18, 0.86]], 0.18, { back: true, c: 0.014 }).translate(x, 0, rz + 0.09), STEELY);
    }
    for (const e of [-1, 1]) { p.add('steelDark', box(0.28, 0.58, 0.48, 0.04).translate(e * 9.21, -0.06, rz), STEELY); p.add('rubber', box(0.16, 0.3, 0.4, 0.05).translate(e * 9.02, -0.17, rz), {}); }
    for (let x = -9.3; x < 9.2; x += 2.65) { const e = Math.min(9.3, x + 2.65); rime(p, [x, 0.57, rz + s * 0.12], [e, 0.57, rz + s * 0.12], { r: 0.085, seed: x * 3 + s, cover: 0.95, step: 0.1, needles: 12 }); rime(p, [x, 0.13, rz + s * 0.16], [e, 0.13, rz + s * 0.16], { r: 0.04, seed: x * 5 + s, cover: 0.8, step: 0.1, needles: 8 }); }
  }
  // Clear ice poured along both flanges: thick, lumpy and lit from inside, as deep as a hand where it dripped.
  for (const s of [-1, 1]) for (const [y, z0, r] of [[0.555, 0.13, 0.05], [0.09, 0.17, 0.045], [0.47, 0.2, 0.04]] as const) for (let k = 0; k < 7; k++) {
    const a = -9.3 + k * 2.65 + hash(s, y, k) * 0.5, n = 16, L = 2.6;
    p.ice(tube(Array.from({ length: n + 1 }, (_, i): V3 => [a + L * i / n, y + (hash(k, i, y) - 0.5) * 0.02, s * gauge + s * z0]), (t) => r * Math.min(1, 9 * Math.min(t, 1 - t) + 0.1) * (0.6 + 0.8 * hash(k, Math.round(t * n), y + s)), 7), 0.95);
  }
  // The power bus and its ceramic mounts.
  p.add('goldDull', tube([[-9.3, 0.29, -1.37], [9.3, 0.29, -1.37]], 0.03, 10, { swap: true }), { frost: 0.3 });
  for (let x = -8.8; x <= 9; x += 0.85) p.add('pvcWhite', turn([[0, 0], [0.06, 0], [0.06, 0.02], [0.035, 0.03], [0.06, 0.05], [0.035, 0.07], [0.05, 0.1], [0, 0.1]], 14).rotateX(-Math.PI / 2).translate(x, 0.29, -1.24), { frost: 0.3 });
  p.place(b, [36.15, railY, z]);
}

// ---------------------------------------------------------------- tanks

/** How high the liquid stands: clear of the stencils above it. */
export const liquid = (h: number) => h - 1.36;
/** Feet, bands, neck, feed line and the valve's guard. The jacket between them is coldstorage-props.ts's. */
function tankSteel(b: LevelBuilder) {
  for (const { base, r, h, vent } of DEWARS) {
    const p = new Part();
    for (const y of [0.6, h - 0.54]) {
      p.add('steelDark', turn([[r - 0.01, y - 0.09], [r + 0.03, y - 0.09], [r + 0.036, y - 0.075], [r + 0.036, y + 0.075], [r + 0.03, y + 0.09], [r - 0.01, y + 0.09]], 56), { slide: [y, 0] });
      for (const e of [-1, 1]) p.add('stainless', hoop(r + 0.03, y + e * 0.078, 0.014, 56), {});
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2; p.add('stainless', hexBolt(0.016).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * (r + 0.036), y, Math.sin(a) * (r + 0.036)), {}); }
    }
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * Math.PI / 2, q = new Part();
      q.add('steelDark', plate([[-0.24, 0.1], [0.2, 0.1], [0.15, 0.62], [0.02, 0.66], [-0.17, 0.4]], 0.13, { back: true, c: 0.016 }).translate(0, 0, 0.065), {});
      q.add('steelDark', box(0.46, 0.1, 0.3, 0.02).translate(-0.02, 0.05, 0), {}); q.add('rubber', box(0.5, 0.03, 0.34, 0.01).translate(-0.02, 0.012, 0), {});
      for (const s of [-1, 1]) q.add('stainless', hexBolt(0.022).rotateX(-Math.PI / 2).translate(-0.17, 0.1, s * 0.09), {});
      p.merge(q, Math.cos(a) * r * 0.76, 0, Math.sin(a) * r * 0.76, -a);
      if (i % 2 === 0) p.add('steelDark', tube(Array.from({ length: 9 }, (_, k): V3 => { const t = k / 8 * Math.PI, u = 0.13 * Math.cos(t); return [Math.cos(a) * r * 0.62 - Math.sin(a) * u, h - 0.12 + 0.17 * Math.sin(t), Math.sin(a) * r * 0.62 + Math.cos(a) * u]; }), 0.03, 8), {});
    }
    p.add('stainless', turn([[0, h + 0.02], [r * 0.4, h - 0.05], [r * 0.4, h + 0.01], [r * 0.36, h + 0.04], [r * 0.3, h + 0.05], [r * 0.3, h + 0.13], [r * 0.33, h + 0.14], [r * 0.33, h + 0.18], [r * 0.28, h + 0.2], [0, h + 0.2]], 40), {});
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; p.add('steelDark', hexBolt(0.016).rotateX(-Math.PI / 2).translate(Math.cos(a) * r * 0.3, h + 0.18, Math.sin(a) * r * 0.3), {}); }
    const feed = new THREE.CatmullRomCurve3([[0.13, h + 0.1, -0.15], [0.26, h + 0.21, -0.53], [0.43, h - 0.23, -r * 0.98], [0.52, h - 0.65, -r * 0.96], [0.48, 0.66, -r * 0.98], [0.28, 0.41, -r * 0.84]].map((q) => new THREE.Vector3(...(q as V3)))).getPoints(34).map((q): V3 => [q.x, q.y, q.z]);
    p.add('rubber', tube(feed, 0.036, 12, { caps: true }), {});
    for (const y of [0.78, h - 0.74]) p.add('steelDark', box(0.2, 0.08, 0.16, 0.014).translate(0.49, y, -r * 0.92), {});
    // The ferns below the liquid line are the jacket's own; here only the rime round the neck.
    crust(p, r * 0.36, h + 0.02, 0.07, base[2], 0.02);
    skirt(p, -r, r, 0.004, r * 0.7, { height: 0.05, reach: 0.3, seed: base[0] });
    if (vent) {
      const y = VALVE[1];
      p.add('steelDark', turn([[0, 0], [0.24, 0], [0.24, 0.05], [0.2, 0.09], [0.14, 0.1], [0.14, 0.2], [0, 0.2]], 28).rotateZ(Math.PI / 2).translate(-r * 0.94, y, 0), {});
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.add('stainless', hexBolt(0.016).rotateY(-Math.PI / 2).translate(-r * 0.94 - 0.055, y + Math.cos(a) * 0.19, Math.sin(a) * 0.19), {}); }
      for (const s of [-1, 1]) p.add('stainless', tube([[-r * 0.96, y + s * 0.29, -0.24], [-r * 1.3, y + s * 0.25, -0.2], [-r * 1.34, y + s * 0.24, -0.12], [-r * 1.34, y + s * 0.24, 0.12], [-r * 1.3, y + s * 0.25, 0.2], [-r * 0.96, y + s * 0.29, 0.24]], 0.024, 10), {});
    }
    p.place(b, base);
  }
}

// ---------------------------------------------------------------- stores

/** A pearl case the size of a kit bag, with a lid, two latches and rime on top. */
function sampleCase(w: number, h: number, d: number, seed: number): Part {
  const p = new Part(), paint = (['pearl', 'pearlCool', 'ink', 'pearl', 'plum'] as const)[Math.floor(hash(seed) * 5)]!;
  p.add(paint, box(w, h * 0.66, d, 0.022).translate(0, h * 0.33, 0), { slide: true }); p.add(paint, box(w + 0.012, h * 0.3, d + 0.012, 0.03).translate(0, h * 0.84, 0), { slide: true, frost: 0.3 });
  p.add('rubberGrey', box(w - 0.01, 0.02, d - 0.01, 0.002).translate(0, h * 0.675, 0), {});
  for (const x of [-1, 1]) p.add('stainless', box(0.035, 0.075, 0.018, 0.004).translate(x * w * 0.28, h * 0.66, d / 2 + 0.008), {});
  if (w > 0.4) p.add('stainless', tube([[-0.07, h * 0.4, d / 2], [-0.07, h * 0.4, d / 2 + 0.035], [0.07, h * 0.4, d / 2 + 0.035], [0.07, h * 0.4, d / 2]], 0.007, 6), {});
  return p;
}
/** Two open racks by the door and one past it, stocked and short of a few: same feet, same reach as the shelving they replace. */
function stores(b: LevelBuilder) {
  collidersOnly(b, () => { F.shelving(b, 21.4, 0, -74.4, -Math.PI / 2, 2.4, 3); F.shelving(b, 21.4, 0, -77.3, -Math.PI / 2, 2.4, 5); F.shelving(b, 21.4, 0, -86.8, -Math.PI / 2, 2.4, 7); });
  for (const [z, seed] of [[-74.4, 3], [-77.3, 5], [-86.8, 7]] as const) {
    const p = new Part(), L = 2.4, D = 0.64;
    for (const x of [-1, 1]) for (const d of [-1, 1]) { p.add('pearl', box(0.055, 2.42, 0.055, 0.008).translate(x * L / 2, 1.21, d * D / 2), {}); p.add('steelDark', box(0.12, 0.02, 0.12, 0.004).translate(x * L / 2, 0.01, d * D / 2), {}); }
    for (const x of [-1, 1]) p.add('pearlCool', tube([[x * L / 2, 0.3, -D / 2], [x * L / 2, 2.1, D / 2]], 0.014, 6), {});
    [0.15, 0.85, 1.55, 2.25].forEach((y, k) => {
      p.add('steelDark', box(L, 0.025, D, 0.004).translate(0, y, 0), { frost: 0.12 }); p.add('pearlCool', box(L, 0.075, 0.03, 0.006).translate(0, y - 0.01, D / 2), {});
      rime(p, [-L / 2, y + 0.03, D / 2], [L / 2, y + 0.03, D / 2], { r: 0.016, seed: seed + k, cover: 0.7 }); if (k > 1) fringe(p, [-L / 2, y - 0.045, D / 2], [L / 2, y - 0.045, D / 2], { max: 0.14, seed: seed * 3 + k, cover: 0.45 });
      if (k === 3) return;
      for (let x = -L / 2 + 0.12, n = 0; x < L / 2 - 0.3; n++) { const w = pick(0.28, 0.56, seed, k, n), h = pick(0.24, 0.54, seed, k, n, 2); if (x + w > L / 2 - 0.06) break; if (hash(seed, k, n, 3) > 0.17) p.merge(sampleCase(w, h, pick(0.4, 0.54, seed, k, n, 4), seed * 10 + k * 5 + n), x + w / 2, y + 0.014, 0.02, pick(-0.05, 0.05, seed, n)); x += w + 0.05; }
    });
    p.place(b, [21.4, 0, z], Math.PI / 2);
  }
}

/** Someone left in a hurry: a chair on its side by the inventory, a cart nobody came back for. */
function leftovers(b: LevelBuilder) {
  collidersOnly(b, () => { F.chair(b, 45.6, 5, -84.6, 1.2, true); F.toolCart(b, 45.2, 0, -90.5, 1.4); });
  const chair = new Part(), seat = new Part();
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; seat.add('steelDark', tube([[0, 0.1, 0], [Math.cos(a) * 0.3, 0.07, Math.sin(a) * 0.3]], 0.018, 8), {}); seat.add('rubber', turn([[0, -0.018], [0.036, -0.018], [0.036, 0.018], [0, 0.018]], 14).rotateX(Math.PI / 2).rotateY(-a).translate(Math.cos(a) * 0.3, 0.036, Math.sin(a) * 0.3), {}); }
  seat.add('stainless', tube([[0, 0.08, 0], [0, 0.44, 0]], 0.026, 12, { swap: true }), {});
  seat.add('plumPad', box(0.48, 0.09, 0.46, 0.04).translate(0, 0.47, 0), { frost: 0.12 }); seat.add('plumPad', box(0.44, 0.5, 0.08, 0.036).rotateX(-0.12).translate(0, 0.88, 0.26), { frost: 0.12 });
  seat.add('steelDark', tube([[0, 0.44, 0.16], [0, 0.6, 0.28], [0, 0.84, 0.3]], 0.02, 8), {});
  for (const s of [-1, 1]) seat.add('steelDark', tube([[s * 0.24, 0.5, 0.06], [s * 0.27, 0.64, 0.05], [s * 0.27, 0.66, -0.12]], 0.013, 8), {});
  chair.merge(seat, 0.3, 0.26, 0, 0, 0, Math.PI / 2 - 0.12); chair.place(b, [45.6, 5, -84.6], 1.2);
  const cart = new Part();
  for (const y of [0.25, 0.8]) { cart.add('pearl', box(0.9, 0.035, 0.5, 0.01).translate(0, y, 0), {}); cart.add('pearlCool', box(0.92, 0.06, 0.015, 0.004).translate(0, y + 0.02, 0.25), {}); cart.add('pearlCool', box(0.92, 0.06, 0.015, 0.004).translate(0, y + 0.02, -0.25), {}); }
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) { cart.add('stainless', tube([[x, 0.07, z], [x, 0.84, z]], 0.014, 8, { swap: true }), {}); cart.add('rubber', turn([[0, -0.016], [0.045, -0.016], [0.045, 0.016], [0, 0.016]], 14).rotateX(Math.PI / 2).translate(x, 0.045, z), {}); }
  cart.add('stainless', tube([[-0.46, 0.8, -0.2], [-0.53, 0.95, -0.2], [-0.53, 0.95, 0.2], [-0.46, 0.8, 0.2]], 0.012, 8), {});
  cart.merge(sampleCase(0.44, 0.26, 0.3, 4.2), 0.12, 0.82, 0, 0.12); cart.merge(sampleCase(0.36, 0.3, 0.34, 1.7), -0.2, 0.27, 0, -0.1);
  cart.add('stainless', tube([[-0.3, 0.835, 0.12], [-0.08, 0.835, 0.17]], 0.012, 8), {}); cart.add('steelDark', box(0.05, 0.03, 0.035, 0.006).translate(-0.07, 0.835, 0.17), {});
  cart.add('plum', turn([[0, 0], [0.04, 0], [0.042, 0.1], [0.036, 0.1], [0.034, 0.01], [0, 0.01]], 18).translate(0.34, 0.27, 0.1), {});
  cart.place(b, [45.2, 0, -90.5], 1.4);
}

/** The doorway the burst main filled: a plain frame, frozen shut. */
function s3(b: LevelBuilder) {
  const p = new Part(), z = -68.02, x = 44;
  for (const s of [-1, 1]) p.add('pearlCool', box(0.18, 2.7, 0.2, 0.016).translate(s * 1.17, 1.35, 0), { frost: 0.3 }); p.add('pearlCool', box(2.52, 0.18, 0.2, 0.016).translate(0, 2.7, 0), { frost: 0.3 });
  // What seeped round the frame since: a beard under the lintel and rime down both sides, as every cold edge here has.
  fringe(p, [-1.24, 2.62, 0.1], [1.24, 2.62, 0.1], { max: 0.42, seed: 5, cover: 0.7 }); fringe(p, [-1.2, 2.8, 0.1], [1.2, 2.8, 0.1], { max: 0.2, seed: 9, cover: 0.45 });
  for (const s of [-1, 1]) rime(p, [s * 1.08, 0.2, 0.09], [s * 1.08, 2.6, 0.09], { r: 0.035, seed: 3 + s, cover: 0.85, needles: 12 });
  p.place(b, [x, 0, z], Math.PI);
}
/** The closet behind the ice: a service bay round the main that burst. What came out of it filled the doorway and froze. */
export function buildNook(b: LevelBuilder) {
  const x0 = 41.5, x1 = 46.5, z0 = -67, z1 = -63, H = 2.8, p = new Part();
  for (const run of runs([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], { face: 0, openings: [{ edge: 2, along: x1 - 44, width: 2.2, bottom: 0, top: 2.6 }] })) {
    const gap = run.gaps[0], spans = gap ? [[0, gap.from], [gap.to, run.length]] : [[0, run.length / 2], [run.length / 2, run.length]];
    for (const [i, [a, c]] of (spans as [number, number][]).entries()) vaultBay(c - a - 0.04, H, { ...VAULT_WALL, fill: run.edge === 0 && i ? 'riser' : 'quilt', pulse: false, cornice: 'plum', base: 'plum', seed: 70 + run.edge * 3 + i }).place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation((a + c) / 2, 0, 0)));
  }
  p.add('rubberGrey', box(x1 - x0, 0.03, z1 - z0 + 1.1, 0.002, { open: ['-y'] }).translate(44, -0.008, (z0 + z1) / 2 - 0.55), { slide: true, frost: 0.2 });
  p.add('ink', box(x1 - x0, 0.03, z1 - z0, 0.002, { open: ['+y'] }).translate(44, H - 0.015, (z0 + z1) / 2), {});
  for (const x of [42.6, 44, 45.4]) p.add('pearlCool', box(0.12, 0.12, z1 - z0, 0.014, { open: ['+y'] }).translate(x, H - 0.09, (z0 + z1) / 2), { slide: true });
  // The way through the wall.
  for (const s of [-1, 1]) p.add('pearlCool', box(0.05, 2.6, 1.0, 0.004).translate(44 + s * 1.125, 1.3, -67.5), { frost: 0.4 }); p.add('pearlCool', box(2.3, 0.05, 1.0, 0.004).translate(44, 2.625, -67.5), { frost: 0.4 });
  // The main, split at its bellows, and the fall of ice under the split.
  coolantMain(p, [[x0 + 0.02, 2.28, z1 - 0.34], [x1 - 0.02, 2.28, z1 - 0.34]], 0.12, { bellows: [1.6], every: 1.7 });
  p.place(b, [0, 0, 0]);
  const q = new Part();
  glaze(q, 1.9, 2.1, 0, 2.2, 0.0, 31, { thick: 1 }); glaze(q, 1.1, 1.5, 0.5, 2.24, 0.12, 33, { thick: 0.8 }); q.place(b, [43.1, 0, z1 - 0.2], Math.PI);
  const d = new Part(), foot = (n: number, at: (t: number) => V3) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
  drift(d, foot(16, (t) => [x0 + 5 * t, 0.01, z1 - 0.05]), () => [0, 0, -1], { reach: 1.3, height: 0.16, seed: 41 }); drift(d, foot(12, (t) => [x0 + 0.05, 0.01, z0 + 4 * t]), () => [1, 0, 0], { reach: 0.6, height: 0.07, seed: 43 });
  d.place(b, [0, 0, 0]);
}
