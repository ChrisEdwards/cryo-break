// The Break: where the vault's deck parts from the hull's. The white lining stops at a bolted ring, and a pleated bellows
// swells over the gap to another. In the gap the vault stands on its thermal mounts, which go down further than you can see.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { glint } from '../kit/glints';
import { fringe, rime } from '../kit/ice';
import { molding, rounded } from '../kit/molding';
import { hash, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { pulseLine } from '../kit/pulse';
import { box, plate, tube, unit, type V2, type V3 } from '../kit/shape';
import { bentSheet } from '../kit/surface';
import { vaultRib } from '../kit/vault';
import { COLD, STRIPS } from './thaw-light';
import { CORNICE, DOCK, dockRoof, FAR, FRAMES, half, HALF, lung, NEAR, PIT, SILL, walkRoof, WIDE } from './thaw-plan';
import { across, face, spun } from './thaw-walk';

export function buildBreak(b: LevelBuilder) {
  for (const [z, f] of [[NEAR, 1], [FAR, -1]] as const) mouth(b, z, f);
  bellows(b); sills(b); for (const z of FRAMES) frame(b, z);
  plunge(b); loops(b); lips(b);
  pitWalls(b); mount(b); mains(b); service(b);
}

/** The bolted ring where a lining ends: pearl, half a metre deep, with a black joint behind it. `f` 1: the walk is in front. */
function mouth(b: LevelBuilder, z: number, f: 1 | -1) {
  const p = new Part(), roof = f > 0 ? walkRoof : dockRoof, W = HALF - 0.1, n = 26;
  const over = (g: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const x = -Math.cos(i / n * Math.PI) * W, k = 1 - g / HALF; return [x * k, roof(x) - 0.13 - g, 0]; });
  const line = (g: number): V3[] => [[-(W - g), 0, 0], ...over(g).filter(([, y]) => y > CORNICE + 0.05), [W - g, 0, 0]];
  const F: V3 = [0, 0, 1], sec: V2[] = [[0, -0.24], [0, 0.2], [0.02, 0.25], [0.07, 0.28], [0.3, 0.28], [0.35, 0.25], [0.37, 0.18], [0.37, -0.18], [0.35, -0.25], [0.3, -0.28], [0.07, -0.28], [0.02, -0.25]];
  p.add('pearl', molding(line(0), F, sec, { caps: false, shade: [0.8, 0.95, 1, 1, 1, 0.9, 0.7, 0.9, 1, 1, 1, 0.95] }), {});
  // Bolted straps over its joints, and a bolt every hand's breadth between them.
  const pts = line(0), dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const at = (s: number) => { let i = 1; while (i < pts.length - 1 && dist[i]! < s) i++; const a = pts[i - 1]!, c = pts[i]!, k = (s - dist[i - 1]!) / (dist[i]! - dist[i - 1]!), l = Math.hypot(c[0] - a[0], c[1] - a[1]); return { x: a[0] + (c[0] - a[0]) * k, y: a[1] + (c[1] - a[1]) * k, n: [-(c[1] - a[1]) / l, (c[0] - a[0]) / l] as const }; };
  const L = dist.at(-1)!, straps = [1.5, 3.55, L - 3.55, L - 1.5];
  for (const s of straps) {
    const ps = [s - 0.17, s, s + 0.17].map((q): V3 => { const e = at(q); return [e.x, e.y, 0]; });
    p.add('pearlWarm', molding(ps, F, sec.map(([x, y]): V2 => [x < 0.1 ? x - 0.014 : x + 0.014, y + Math.sign(y) * 0.016]), { shade: [0.8, 0.95, 1, 1, 1, 0.9, 0.7, 0.9, 1, 1, 1, 0.95] }), {});
    for (const q of [s - 0.11, s + 0.11]) for (const r of [0.09, 0.28]) for (const d of [1, -1]) { const e = at(q); p.add('stainless', hexBolt(0.02).rotateY(d > 0 ? 0 : Math.PI).translate(e.x + e.n[0] * r, e.y + e.n[1] * r, d * 0.296), {}); }
  }
  for (let s = 0.5; s < L - 0.4; s += 0.34) if (!straps.some((q) => Math.abs(q - s) < 0.26)) { const e = at(s); for (const d of [1, -1]) p.add('stainless', hexBolt(0.013).rotateY(d > 0 ? 0 : Math.PI).translate(e.x + e.n[0] * 0.185, e.y + e.n[1] * 0.185, d * 0.28), {}); }
  // The lining runs on behind it, so that no dark shows past its shoulder.
  for (const s of [-1, 1]) p.add('pearlCool', box(0.05, 4.2, 0.9, 0.004).translate(s * (HALF + 0.05), 2.1, f * 0.18), { shade: 0.8 });
  for (const s of [-1, 1]) p.add('plum', box(0.42, 0.24, 0.62, 0.02, { open: ['-y'] }).translate(s * (W + 0.18), 0.12, 0), {});
  // The gasket between the ring and the first pleat.
  const mid = z - f * 0.27, ring = Array.from({ length: 41 }, (_, i): V3 => { const q = lung(i / 40, mid, 0.02).p; return [q[0], q[1], -f * 0.27]; });
  p.add('rubber', molding(ring, F, [[-0.09, -0.07], [-0.09, 0.07], [0.09, 0.07], [0.09, -0.07]], { caps: false }), {});
  p.add('pearlCool', plate([...line(-0.3).map(([x, y]): V2 => [x, y]).reverse(), ...ring.map(([x, y]): V2 => [Math.sign(x) * Math.min(HALF + 0.12, Math.abs(x) * 1.03), y < SILL + 0.1 ? 0 : y + 0.05])], 0.01, { c: 0, back: true }).translate(0, 0, -f * 0.2), {});
  p.place(b, [0, 0, z]);
}

/** Aluminised cloth in deep round folds, a crease every 60 cm, hanging a little out of true. */
const LENGTHS = [NEAR - 0.26, ...FRAMES, FAR + 0.26] as const, FOLDS = [5, 6, 6, 5] as const;
function bellows(b: LevelBuilder) {
  const per = 10, across = 44, p = new Part();
  // A length from frame to frame, each with a crease under the frame, so that what is behind you isn't drawn.
  FOLDS.forEach((folds, part) => {
    const z0 = LENGTHS[part]!, z1 = LENGTHS[part + 1]!, step = (z0 - z1) / folds, rows: V3[][] = [], tone: number[][] = [];
    for (let i = 0; i <= folds * per; i++) {
      const s = i / per, n = Math.min(folds - 1, Math.floor(s)), k = s - n, id = part * 10 + n, row: V3[] = [], shades: number[] = [];
      for (let j = 0; j <= across; j++) {
        const u = j / across, side = Math.abs(u - 0.5) * 2, foot = Math.exp(-(1 - side) / 0.05), sway = (hash(id, 3) - 0.5) * 0.10 * Math.sin(side * 5 + id) + 0.05 * Math.sin(u * 19 + 2);
        // Round on the room's side and sharp at the crease; fuller where it hangs than over the crown.
        const puff = Math.sin(Math.PI * k) ** 0.62, slack = Math.exp(-(1 - side) / 0.3) * 0.022 * Math.sin(u * 47 + id * 1.9 + 2.2 * Math.sin(k * 4 + id)), deep = (0.2 + 0.13 * side ** 2 + slack) * (0.88 + 0.24 * hash(id, 5)) * (1 - 0.7 * foot), z = z0 - s * step + sway * puff;
        const q = lung(u, z, 0.03 + deep * puff).p, end = j === 0 || j === across; row.push(end ? [Math.sign(q[0]) * Math.max(Math.abs(q[0]), half(z) - 0.02), SILL - 0.03, z] : [q[0], q[1], z]); shades.push((0.2 + 0.72 * Math.min(1, puff * 1.05) ** 1.4 + 0.36 * puff ** 9 * (0.5 + 0.5 * Math.sin(u * 23 + id * 2.7) * Math.sin(u * 9 + id))) * (1 - 0.35 * foot));
      }
      rows.push(row); tone.push(shades);
    }
    // Black behind it: where one fold leans over the next you would see out between them.
    p.add('black', bentSheet(Array.from({ length: folds + 1 }, (_, i) => Array.from({ length: 25 }, (_, j): V3 => { const z = z0 - i * step, q = lung(j / 24, z, -0.07).p; return [q[0], q[1], z]; })), [0, 2.6, (z0 + z1) / 2]), {});
    p.add('pleat', bentSheet(rows, [0, 2.6, (z0 + z1) / 2], (i, j) => tone[i]![j]!), {});
  });
  p.place(b, [0, 0, 0]);
}
/** The kerb it is clamped to, along the line that stops you. */
function sills(b: LevelBuilder) {
  const p = new Part();
  for (const s of [-1, 1] as const) {
    const zs = [NEAR - 0.1, -35.5, -44.5, FAR + 0.1], line = (s > 0 ? zs : [...zs].reverse()).map((z): V3 => [s * half(z), 0, z]);
    const sec: V2[] = [[-0.12, -0.02], [0.05, -0.02], [0.05, 0.05], [0.02, 0.07], [0.02, SILL - 0.1], [0.05, SILL - 0.08], [0.05, SILL - 0.02], [0.03, SILL], [-0.12, SILL]];
    p.add('plum', molding(line, [0, 1, 0], sec, {}), {});
    for (const z of [-37.0, -37.9, -38.8, -41.2, -42.1, -43.0]) p.add('plum', plate(rounded([[-0.4, 0.1], [0.4, 0.1], [0.4, 0.38], [-0.4, 0.38]], 0.05, 4), 0.014, { c: 0.006 }).applyMatrix4(face(s, z, WIDE)).translate(-s * 0.034, 0, 0), { shade: 1.14 });
    p.add('stainless', molding(line.map(([x, , z]): V3 => [x - s * 0.02, SILL - 0.002, z]), [0, 1, 0], [[-0.02, 0], [-0.02, 0.012], [0.02, 0.012], [0.02, 0]], {}), {});
  }
  p.place(b, [0, 0, 0]);
}
/** One of the frames that hold it open: square pearl, bolted collars, plum feet on the pit's edge. */
function frame(b: LevelBuilder, z: number) {
  const x0 = -half(z), line = Array.from({ length: 49 }, (_, i): V2 => { const u = i / 48, q = lung(u, z, 0.08 + 0.13 * Math.min(1, (0.5 - Math.abs(u - 0.5)) / 0.12)).p; return [q[0] - x0, q[1]]; });
  let L = 0; for (let i = 1; i < line.length; i++) L += Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]);
  vaultRib(line, { width: 0.34, depth: 0.2, socket: null, splices: [0.85, 2.9, L / 2, L - 2.9, L - 0.85] }).place(b, [x0, 0, z], Math.PI / 2);
  const p = new Part();
  for (const s of [-1, 1]) {
    const x = s * (half(z) - 0.02);
    p.add('pearlCool', box(0.34, 0.2, 0.52, 0.03).translate(x, SILL + 0.09, z), {}).add('plum', box(0.36, SILL + 0.02, 0.56, 0.03, { open: ['-y'] }).translate(x, SILL / 2, z), {});
    for (const dz of [-0.19, 0.19]) p.add('stainless', hexBolt(0.018).rotateY(-s * Math.PI / 2).translate(x - s * 0.17, SILL + 0.1, z + dz), {});
  }
  p.place(b, [0, 0, 0]);
}

/** The roof's two mains come out of the lining, cross the shoulder and go straight down past the deck, at the near corners
 * only: a second pair would stand in front of the way on. */
function plunge(b: LevelBuilder) {
  const p = new Part();
  for (const s of [-1, 1]) {
    const wall = { toward: [s, 0, 0] as V3, reach: 0.24 }, x = s * 3.9;
    coolantMain(p, [[s * 2.06, 3.77, NEAR - 0.05], [s * 2.06, 3.77, -33.9], [x, 3.15, -35.3], [x, 2.7, -36.62], [x, -9, -36.62]], 0.135, { brackets: [8.2, 10.6], bellows: [7.0], wall, every: 1.5 });
    goldLine(p, [[s * 2.3, 3.62, NEAR - 0.05], [s * 2.3, 3.62, -33.8], [s * 3.86, 2.9, -35.2], [s * 3.94, 2.4, -36.98], [s * 3.94, -9, -36.98]], 0.02, { every: 2.2, frost: 0.7 });
  }
  p.place(b, [0, 0, 0]);
}

/** HALCYON's line crosses on a slack flexible lead, clipped to each frame. */
function loops(b: LevelBuilder) {
  const p = new Part();
  for (const s of [-1, 1]) {
    const hung = (z: number): V3 => { const q = lung(s < 0 ? 0.185 : 0.815, z, 0.44).p; return [q[0], q[1], z]; };
    const ends: V3[] = [[s * (HALF - 0.22), CORNICE + 0.145, NEAR + 0.32], ...FRAMES.map(hung), [s * (HALF - 0.22), DOCK.cornice + 0.145, FAR - 0.32]], line: V3[] = [];
    for (let i = 1; i < ends.length; i++) { const a = ends[i - 1]!, c = ends[i]!, n = 12; for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n; line.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - 0.34 * 4 * t * (1 - t) * (i === 1 || i === 4 ? 0.7 : 1), a[2] + (c[2] - a[2]) * t]); } }
    const look = line.map((): V3 => unit([-s, -0.35, 0]));
    p.add('rubberGrey', tube(line, 0.026, 12, { swap: true, caps: true }), {});
    pulseLine(p, line.map(([x, y, z], i): V3 => [x + look[i]![0] * 0.032, y + look[i]![1] * 0.032, z]), look, { width: 0.036, glow: null });
    for (const q of ends.slice(1, -1)) p.add('gold', spun([[0.034, -0.05], [0.044, -0.04], [0.044, 0.04], [0.034, 0.05]], 18).rotateX(Math.PI / 2).translate(...q), {}).add('stainless', tube([[q[0] + s * 0.02, q[1] + 0.02, q[2]], [q[0] + s * 0.2, q[1] + 0.1, q[2]]], 0.011, 8), {});
  }
  p.place(b, [0, 0, 0]);
}

/** The deck's two edges: a bright nosing, chevrons, and under each a cold strip that shows you where the other side is. */
function lips(b: LevelBuilder) {
  const p = new Part();
  for (const [z, f] of [[PIT.z0, -1], [PIT.z1, 1]] as const) {
    const q = new Part();
    // (z out over the drop)
    q.add('steelDark', box(7.96, 0.018, 0.34, 0.004, { open: ['-y'] }).translate(0, 0.004, -0.17), {});
    q.add('stainless', molding([[-3.98, 0, 0], [3.98, 0, 0]], [0, 1, 0], [[0.05, -0.02], [0.05, 0.012], [0.035, 0.024], [-0.03, 0.03], [-0.05, 0.014], [-0.05, -0.02]].map(([x, y]): V2 => [-x!, y!])), {});
    for (let i = 0; i < 8; i++) q.decal({ kind: 'hazard', w: 1, h: 0.24, color: 0xe0a81f }, -3.5 + i, 0.0135, -0.17, 0, -Math.PI / 2);
    // The deck's own thickness, seen from across: plum channel, the strip, bolts.
    q.add('plum', box(7.98, 0.5, 0.05, 0.012, { open: ['-z', '+x', '-x'] }).translate(0, -0.27, 0.005), {});
    for (let i = 0; i < 8; i++) q.decal({ kind: 'hazard', w: 1, h: 0.16, color: 0xe0a81f }, -3.5 + i, -0.13, 0.031);
    q.add('pearlCool', box(7.4, 0.1, 0.07, 0.02).translate(0, -0.36, 0.05), {}); q.lens(box(7.2, 0.045, 0.012, 0.003).translate(0, -0.36, 0.09), COLD, 1.8);
    for (let x = -3.6; x <= 3.6; x += 0.6) q.add('stainless', hexBolt(0.013).translate(x, -0.47, 0.03), {});
    glint(q, [-3, -0.36, 0.1], [3, -0.36, 0.1], COLD, 10);
    p.merge(q, 0, 0, z, f < 0 ? Math.PI : 0);
  }
  p.place(b, [0, 0, 0]);
}

// ---------------------------------------------------------------- down the pit

/** Its walls: girders at three depths, each with a cold strip under it, and dark ribbed panels between. */
function pitWalls(b: LevelBuilder) {
  const p = new Part(), deep = PIT.deep, L = PIT.z0 - PIT.z1;
  const side = (w: number, m: THREE.Matrix4, i: number) => {
    const q = new Part(), n = Math.round(w / 1.34), step = w / n;
    q.add('charcoal', box(w + 0.1, -deep, 0.04, 0, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(0, deep / 2 - 0.02, -0.03), {});
    for (const [y, k] of STRIPS) {
      q.add('plum', box(w, 0.24, 0.12, 0.02, { open: ['-z', '+x', '-x'] }).translate(0, y + 0.2, 0.05), {}).add('plum', box(w, 0.04, 0.17, 0.01, { open: ['-z', '+x', '-x'] }).translate(0, y + 0.33, 0.07), { shade: 1.15 });
      // (the deck's lip has its own on the two ends)
      if (i > 2 && y > -2) continue;
      for (let c = 0; c < n; c += 2) { const x = -w / 2 + (c + 0.5) * step; q.add('steelDark', box(step * 0.92, 0.06, 0.08, 0.012).translate(x, y + 0.045, 0.045), {}); q.lens(box(step * 0.84, 0.035, 0.012, 0.003).translate(x, y + 0.035, 0.088), COLD, 0.9 + k * 0.7); }
    }
    for (let c = 0; c < n; c++) for (const [hi, lo] of [[-0.55, -0.72], [-1.12, -3.72], [-4.22, -6.84], [-7.3, -10.4]] as const) {
      if (hi - lo < 0.5) continue;
      const x = -w / 2 + (c + 0.5) * step, a = step / 2 - 0.02, odd = hash(i, c, lo) < 0.3;
      q.add(odd ? 'ink' : 'charcoal', plate(rounded([[-a, lo], [a, lo], [a, hi], [-a, hi]], 0.06, 4), 0.03, { c: 0.012 }).translate(x, 0, 0.02), { slide: true });
      if (!odd) for (const dx of [-0.3, 0, 0.3]) q.add('charcoal', box(0.07, hi - lo - 0.3, 0.04, 0.012, { open: ['-z'] }).translate(x + dx, (hi + lo) / 2, 0.035), { shade: 1.2 });
    }
    p.mergeAt(q, m);
  };
  p.add('ink', box(2 * WIDE, 0.05, L, 0, { open: ['-y', '+x', '-x', '+z', '-z'] }).translate(0, deep + 0.05, -40), {});
  side(L, face(1, -40, WIDE - 0.02), 1); side(L, face(-1, -40, WIDE - 0.02), 2);
  side(2 * WIDE, across(PIT.z1 + 0.04, 1), 3); side(2 * WIDE, across(PIT.z0 - 0.04, -1), 4);
  p.place(b, [0, 0, 0]);
}

/** The vault's thermal mount: a column of disc springs as thick as a car, its yoke under the joint, and a beam through it to
 * both walls. Two more struts lean off it into the dark. */
function mount(b: LevelBuilder) {
  const p = new Part(), y0 = -2.55;
  // The yoke.
  p.add('pearl', spun([[0.42, 0.34], [0.62, 0.32], [0.74, 0.22], [0.78, 0.06], [0.78, -0.22], [1.02, -0.3], [1.06, -0.36], [1.06, -0.52], [1.0, -0.56], [0.8, -0.58]], 48).translate(0, y0, 0), {});
  p.add('steelDark', spun([[0, 0.3], [0.3, 0.3], [0.42, 0.34]], 32).translate(0, y0, 0), {}).add('gold', spun([[0.3, 0.31], [0.3, 0.37], [0.24, 0.4], [0, 0.4]], 32).translate(0, y0, 0), {});
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; p.add('stainless', hexBolt(0.034, 0.04).rotateX(-Math.PI / 2).translate(Math.cos(a) * 0.93, y0 - 0.31, Math.sin(a) * 0.93), {}); }
  // Disc springs in pairs, then the cylinder they ride on, ringed every metre so that you can count how far down it goes.
  const discs: V2[] = []; for (let i = 0; i < 15; i++) { const y = -0.6 - i * 0.15; discs.push([0.62, y], [0.95, y - 0.05], [0.95, y - 0.085], [0.62, y - 0.135]); }
  p.add('stainless', spun(discs, 44).translate(0, y0, 0), {});
  p.add('pearl', spun([[0.62, -2.82], [1.08, -2.86], [1.12, -2.92], [1.12, -3.2], [1.0, -3.26], [0.86, -3.3], [0.86, -8.4]], 48).translate(0, y0, 0), { slide: true });
  for (let i = 0; i < 4; i++) p.add('pearlCool', spun([[0.86, 0.1], [0.95, 0.08], [0.95, -0.08], [0.86, -0.1]], 44).translate(0, y0 - 4.2 - i * 1.1, 0), {}).add('plum', spun([[0.955, 0.03], [0.965, 0.02], [0.965, -0.02], [0.955, -0.03]], 44).translate(0, y0 - 4.2 - i * 1.1, 0), {});
  // The beam, boxed and lightened, with a hanger at each wall.
  for (const s of [-1, 1]) {
    p.add('plum', box(3.2, 0.42, 0.5, 0.04, { open: [s > 0 ? '-x' : '+x'] }).translate(s * 2.34, y0 - 0.05, 0), {});
    for (const x of [1.45, 2.2, 2.95]) for (const f of [-1, 1]) p.add('steelDark', plate(rounded([[-0.24, -0.11], [0.24, -0.11], [0.24, 0.11], [-0.24, 0.11]], 0.1, 6), 0.01, { c: 0 }).rotateY(f > 0 ? 0 : Math.PI).translate(s * x, y0 - 0.05, f * 0.253), { shade: 0.55 });
    p.add('pearlCool', box(0.16, 0.9, 0.8, 0.03).translate(s * 3.88, y0 - 0.05, 0), {}); for (const y of [-0.32, 0.26]) for (const z of [-0.3, 0.3]) p.add('stainless', hexBolt(0.028).rotateY(-s * Math.PI / 2).translate(s * 3.8, y0 - 0.05 + y, z), {});
  }
  // Struts: a boot of pleats, a bright rod, a fat cylinder.
  for (const [sx, sz] of [[-1, 1], [1, -1]] as const) {
    const a = new THREE.Vector3(sx * 0.95, y0 - 0.3, sz * 0.62), c = new THREE.Vector3(sx * 3.1, -10.6, sz * 3.3), d = c.clone().sub(a), l = d.length(), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize())).setPosition(a);
    const q = new Part(), boot: V2[] = Array.from({ length: 25 }, (_, i): V2 => [i % 2 ? 0.33 : 0.23, -0.35 - i * 0.045]);
    q.add('pearlCool', spun([[0.2, 0], [0.32, -0.03], [0.32, -0.3], [0.24, -0.35]], 28), {}).add('rubberGrey', spun(boot, 28, { soft: true }), {}).add('stainless', spun([[0.15, -1.4], [0.15, -2.3]], 24), {});
    q.add('pearl', spun([[0.15, -2.2], [0.36, -2.24], [0.4, -2.3], [0.4, -2.5], [0.34, -2.56], [0.34, -l]], 32), {}); for (let y = -3.4; y > -l; y -= 1.3) q.add('pearlCool', spun([[0.34, 0.07], [0.39, 0.05], [0.39, -0.05], [0.34, -0.07]], 28).translate(0, y, 0), {});
    p.mergeAt(q, m);
  }
  p.place(b, [0, 0, -40.4]);
}

/** Two white mains as thick as a thigh lie along the walls on sprung stands, and turn down through bellows at both ends; gold
 * lines cross over them. One joint has let its cold out, and is furred. */
function mains(b: LevelBuilder) {
  const p = new Part(), R = 0.29, y = -1.72;
  for (const s of [-1, 1]) {
    const x = s * 3.22, z0 = -37.5, z1 = -42.7;
    coolantMain(p, [[x, -10, z0], [x, y, z0], [x, y, z1], [x, -10, z1]], R, { every: 1.7, bellows: [6.1, 14.6 + (s > 0 ? 0.6 : 0)] });
    for (const z of [-38.9, -41.4]) {
      // A stand: a saddle on a stack of rubber, bolted to a bracket off the wall.
      const q = new Part(), stack: V2[] = Array.from({ length: 11 }, (_, i): V2 => [i % 2 ? 0.13 : 0.1, -0.36 - i * 0.034]);
      q.add('pearlCool', box(0.72, 0.16, 0.26, 0.03).translate(0, -0.29, 0), {}).add('rubber', spun(stack, 20, { soft: true }), {}).add('steelDark', box(1.1, 0.1, 0.34, 0.02).translate(s * 0.22, -0.76, 0), {}).add('pearlCool', spun([[0.1, 0], [0.1, 0.12], [0.06, 0.16], [0, 0.16]], 20).translate(0, R - 0.01, 0), {});
      q.add('gold', spun([[0.03, 0], [0.03, 0.1], [0.05, 0.11], [0.05, 0.15], [0, 0.15]], 16).translate(0, R + 0.14, 0), {}).add('gold', tube([[-0.13, R + 0.25, 0], [0.13, R + 0.25, 0]], 0.016, 10, { caps: true }), {});
      p.merge(q, x, y, z);
    }
  }
  goldLine(p, [[-3.96, -1.02, -38.2], [-2.6, -1.02, -38.2], [-2.6, -1.3, -38.2], [2.7, -1.3, -38.2], [2.7, -0.98, -38.2], [3.96, -0.98, -38.2]], 0.03, { every: 1.9, frost: 0.8 });
  goldLine(p, [[-3.96, -1.16, -42.0], [3.96, -1.16, -42.0]], 0.024, { every: 2.6, frost: 0.6 });
  // The cold joint.
  const J: V3 = [-3.22, y, -40.15];
  p.add('pearlCool', spun([[R, -0.13], [R + 0.09, -0.12], [R + 0.09, 0.12], [R, 0.13]], 32).rotateX(Math.PI / 2).translate(...J), { frost: 0.95 });
  p.add('pearl', spun([[R + 0.004, -0.5], [R + 0.016, -0.3], [R + 0.03, 0], [R + 0.016, 0.3], [R + 0.004, 0.5]], 28).rotateX(Math.PI / 2).translate(...J), { frost: 1 });
  for (const a of [0.1, 0.9, 1.7, 2.5]) rime(p, [J[0] + Math.cos(a) * (R + 0.08), y + Math.sin(a) * (R + 0.08), J[2] - 0.32], [J[0] + Math.cos(a) * (R + 0.08), y + Math.sin(a) * (R + 0.08), J[2] + 0.32], { r: 0.035, seed: a * 3, needles: 16 });
  fringe(p, [J[0] + 0.05, y - R - 0.05, J[2] - 0.34], [J[0] + 0.05, y - R - 0.05, J[2] + 0.34], { max: 0.4, seed: 4, density: 12, cover: 0.85 });
  p.place(b, [0, 0, 0]);
}

/** What the fitters stand on, at the depth the pit's floor has always been: a grated ledge at each end, and the ladder up. */
function service(b: LevelBuilder) {
  const p = new Part(), y = PIT.floor;
  for (const [z, f] of [[-36.45, 1], [-43.55, -1]] as const) {
    p.add('deckPerf', box(7.9, 0.03, 0.84, 0.004).translate(0, y - 0.015, z), {}).add('steelDark', box(7.9, 0.14, 0.05, 0.01).translate(0, y - 0.07, z - f * 0.43), {}).add('yellow', box(7.9, 0.03, 0.06, 0.006).translate(0, y + 0.01, z - f * 0.42), {});
    for (let x = -3.4; x < 3.5; x += 1.7) p.add('steelDark', box(0.08, 0.1, 0.84, 0.01).translate(x, y - 0.08, z), {});
  }
  // Rungs up the far wall, beside the landing: something to measure the drop by.
  for (const x of [1.92, 2.34]) p.add('aluminium', tube([[x, y, -43.86], [x, -0.62, -43.86]], 0.02, 10), {});
  for (let h = y + 0.25; h < -0.65; h += 0.27) p.add('aluminium', tube([[1.92, h, -43.86], [2.34, h, -43.86]], 0.014, 8), {});
  p.place(b, [0, 0, 0]);
}
