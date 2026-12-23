// Cryo-Bay 2's walls and roof: a long vault on pearl ribs that spring from the floor, curve in over the glazing and meet
// at a keel 15 m up, ink padding between them; a shallow half-dome over each end; the pearl portal round the way out; and
// HALCYON's one line of light, let into the cornice that runs round the whole bay. Draws only: podbay.ts has the colliders.
import * as THREE from 'three';
import type { FractDef, LevelBuilder, V3 } from '../../game/level';
import { shadowShell } from '../kit/casting';
import { coolantMain, goldLine } from '../kit/coolant';
import { loose } from '../kit/live';
import { molding, rounded } from '../kit/molding';
import { hash, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { pulseLine } from '../kit/pulse';
import { runs, type Run } from '../kit/run';
import { box, plate, tube, turn, unit, type V2 } from '../kit/shape';
import { bentSheet } from '../kit/surface';
import { VAULT_WALL, vaultBay, vaultRib } from '../kit/vault';
import type { Outline } from '../shared/blockout';
import { BAY_RING } from './podbay-light';

export const DAIS = 0.35;
/** The bay in plan. Edges: 0 and 2 the corners beside your pod, 1 the wall behind it, 3 and 7 the glazing, 5 the way out. */
export const NAVE: Outline = [[-8, -1], [-6, 1], [6, 1], [8, -1], [8, -21], [5, -24], [-5, -24], [-8, -21]];
/** Where the vault leaves the walls, and the underside of its keel. */
export const SPRING = 9.75, CROWN = 15;
/** The ribs that stand on the floor, and the lighter ones between that stand on the cornice. */
const MAIN = [-1, -6, -11, -16, -21], LIGHT = [-3.5, -8.5, -13.5, -18.5];
const RISE = CROWN - SPRING, CORNICE = 9.6;
/** The roof's height over x: a true half ellipse. */
export const vault = (x: number) => SPRING + RISE * Math.sqrt(Math.max(0, 1 - (x / 8) ** 2));
/** The panes in each long wall: middle, width, sill and height. West has the hatch to the stacks at its far end. */
export const PANES = (s: number) => [-3.5, -8.5, -13.5, ...(s > 0 ? [-18.5] : [])].map((z) => ({ z, w: 4.6 })).concat(s < 0 ? [{ z: -17.1, w: 2.2 }] : []).map((p) => ({ ...p, h: 8.1, y0: 1.2 }));
/** Over your pod the wall leans in to the cornice: from this height, this far into the bay. */
const COVE = { from: 8.1, deep: 1 };
/** The line the cornice follows: the plan, but for the cove, whose lip runs from one corner wall to the other. */
const LEDGE: Outline = NAVE.map(([x, z]): [number, number] => z > 0 ? [Math.sign(x) * (6 + COVE.deep), 1 - COVE.deep] : [x, z]);
export const HATCH = { z: -20, w: 1.4, h: 2.2 };

/** A point on the vault: `t` from 0 at the west springing to PI at the east one, `lift` metres off the padding. */
export const onVault = (t: number, z: number, lift = 0): V3 => {
  const x = -Math.cos(t), y = Math.sin(t), n = unit([x / 8, y / RISE, 0]);
  return [8 * x - n[0]! * lift, SPRING + RISE * y - n[1]! * lift, z];
};
/** How the padding darkens where it tucks in beside a rib, over the ways across a bay. */
const ACROSS = [0, 0.05, 0.1, 0.2, 0.5, 0.8, 0.9, 0.95, 1], tuck = (u: number) => { const d = Math.min(u, 1 - u); return d < 0.03 ? 0.08 : d < 0.08 ? 0.3 : d < 0.15 ? 0.72 : 1; };

export function buildShell(b: LevelBuilder) {
  roof(b);
  ribs(b);
  floods(b);
  for (const end of [1, -1] as const) halfDome(b, end);
  cornice(b);
  const walls = runs(NAVE, { face: -0.05 });
  southWall(b, walls);
  for (const run of [walls[4]!, walls[6]!]) corner(b, run);
  for (const s of [-1, 1] as const) glazing(b, s);
  portal(b, walls[5]!);
  shadowShell(b, { outline: NAVE, floor: -0.5, roof: 1.1, back: 0.3, openings: [{ edge: 5, along: 5, width: 3.4, bottom: 0, top: 1.2 }] });
}

/** Padding from rib to rib, the coolant that climbs it, and the keel. */
function roof(b: LevelBuilder) {
  const p = new Part(), all = [...MAIN, ...LIGHT].sort((a, c) => c - a), rows = 20;
  for (let i = 1; i < all.length; i++) {
    const z0 = all[i - 1]!, z1 = all[i]!;
    p.add('inkPad', bentSheet(Array.from({ length: rows + 1 }, (_, j) => ACROSS.map((u) => onVault(Math.PI * j / rows, z0 + (z1 - z0) * u))), [0, 6, (z0 + z1) / 2], (j, k) => tuck(ACROSS[k]!) * (0.62 + 0.38 * Math.sin(Math.PI * j / rows))), { slide: [0, i * 1.7] });
  }
  // The keel: a shallow girder with a dark belly, where every rib is made fast.
  const L = MAIN[0]! - MAIN.at(-1)!, k = 0.34;
  p.add('pearlCool', molding([[0, CROWN + 0.05, MAIN[0]!], [0, CROWN + 0.05, MAIN.at(-1)!]], [0, -1, 0], [[-k, 0], [-k, 0.3], [-k + 0.05, 0.36], [-0.15, 0.36], [-0.12, 0.3], [0.12, 0.3], [0.15, 0.36], [k - 0.05, 0.36], [k, 0.3], [k, 0]], { shade: [0.34, 0.8, 1, 0.5, 0.2, 0.5, 1, 0.8, 0.34, 1] }), {});
  for (const z of all) { p.add('plum', box(0.94, 0.12, z === all[0] || MAIN.includes(z) ? 0.8 : 0.5, 0.02).translate(0, CROWN - 0.3, z), {}); for (const x of [-0.38, 0.38]) p.add('stainless', hexBolt(0.028).rotateX(Math.PI / 2).translate(x, CROWN - 0.36, z), {}); }
  for (let i = 0; i < 10; i++) p.add('stainless', box(0.2, 0.03, 0.3, 0.006).translate(0, CROWN - 0.245, MAIN[0]! - L * (i + 0.5) / 10), {});
  // A fat white main lies along each springing, and in every other bay a cluster climbs off it to the keel.
  for (const s of [-1, 1]) {
    const x = s * 7.36, y = SPRING + 0.42, brackets = [...MAIN.slice(1, -1), ...LIGHT].map((z) => -1.3 - z);
    coolantMain(p, [[s * 7.7, y - 0.05, -1.32], [x, y, -1.42], [x, y, -20.6], [s * 7.7, y - 0.05, -20.7]], 0.17, { bellows: [6.6, 14.4], brackets, wall: { toward: [s, 0, 0], reach: 0.5 }, every: 1.25 });
    goldLine(p, [[s * 7.42, y + 0.27, -1.4], [s * 7.42, y + 0.27, -20.6]], 0.03, { every: 2.5 });
    for (const z0 of [-3.5, -8.5, -16]) {
      const climb = (z: number, from: number, to: number, r: number, lift: number) => { const pts = Array.from({ length: 11 }, (_, k): V3 => onVault(s < 0 ? from + (to - from) * k / 10 : Math.PI - from - (to - from) * k / 10, z, lift)); return pts; };
      const top = 1.5;
      for (const [dz, r, bell] of [[-0.68, 0.135, 2.1], [-1.1, 0.135, 3.4]] as const) coolantMain(p, [[x, y + 0.1, z0 + dz], ...climb(z0 + dz, 0.2, top, r, 0.23)], r, { bellows: [bell], brackets: [1.1, 4.2, 6.6], wall: { toward: unit([s * 0.8, 0.6, 0]), reach: 0.18 }, every: 1.9 });
      goldLine(p, [[x, y + 0.3, z0 - 1.42], ...climb(z0 - 1.42, 0.2, top, 0.03, 0.1)], 0.03, { every: 1.8 });
      p.add('plum', box(0.24, 0.2, 1.3, 0.03).translate(s * 0.44, CROWN - 0.16, z0 - 0.98), {}).add('stainless', box(0.03, 0.08, 1.1, 0.006).translate(s * 0.57, CROWN - 0.2, z0 - 0.98), {});
      // The manifold they come out of: a valve body on the main.
      p.add('pearlCool', turn([[0.22, -0.52], [0.235, -0.5], [0.235, 0.5], [0.22, 0.52], [0, 0.52]], 28).rotateX(Math.PI / 2).translate(x, y, z0 - 0.92), {});
      p.add('gold', turn([[0.24, -0.03], [0.255, -0.02], [0.255, 0.02], [0.24, 0.03]], 28).rotateX(Math.PI / 2).translate(x, y, z0 - 0.36), {});
      p.add('gold', turn([[0.24, -0.03], [0.255, -0.02], [0.255, 0.02], [0.24, 0.03]], 28).rotateX(Math.PI / 2).translate(x, y, z0 - 1.48), {});
    }
  }
  p.place(b, [0, 0, 0]);
}
/** Lamps lying in the cornice, behind the mains, that rake up the padding (podbay-light.ts). */
export const COVES: V3[] = [-1, 1].flatMap((s) => [-2.2, -4.75, -7.2, -9.75, -12.2, -14.75, -17.2, -19.75].map((z): V3 => [s * 7.78, CORNICE + 0.34, z]));

function ribs(b: LevelBuilder) {
  const curve = (from: number, n: number) => Array.from({ length: n + 1 }, (_, k): V2 => { const t = Math.PI / 2 * k / n; return [8 * (1 - Math.cos(t)), from + RISE * Math.sin(t)]; });
  for (const s of [-1, 1]) {
    const yaw = -s * Math.PI / 2;
    for (const z of MAIN) vaultRib([[0, DAIS], [0, 4.6], ...curve(SPRING, 16)], { width: 0.44, depth: 0.42, cast: true, socket: null, splices: [1.7, 5.4, 11.4, 15.2] }).merge(foot(), 0, DAIS, 0).place(b, [s * 8, 0, z], yaw);
    for (const z of LIGHT) vaultRib(curve(SPRING, 16), { width: 0.26, depth: 0.26, cast: true, socket: null, splices: [3.4, 7.2] }).place(b, [s * 8, 0, z], yaw);
  }
}
/** Where the four floods hang, under the cornice on the bay's ribs, and the way each looks: across the bay at the deck. */
// Each stands where nobody in the bay sees it mirrored in a sleeper's tablet, whose glass is off limits: moved by 20 cm, or
// opened wider, one whites out a line of a screen. (Found by mirroring each lamp in each tablet, for an eye every 25 cm.)
export const FLOODS: { at: V3; dir: V3; angle: number }[] = [
  { at: [-6.8, 9.3, -6.02], dir: [0.72, -1, 0.12], angle: 0.62 }, { at: [6.9, 9.1, -6.02], dir: [-0.72, -1, -0.2], angle: 0.48 },
  { at: [-6.9, 9.1, -15.72], dir: [0.72, -1, -0.05], angle: 0.62 }, { at: [6.8, 9.3, -16.02], dir: [-0.72, -1, -0.05], angle: 0.62 },
];
function floods(b: LevelBuilder) {
  for (const { at: [x, y, z], dir } of FLOODS) {
    const p = new Part(), q = new Part(), s = Math.sign(x);
    p.add('pearlCool', box(0.34, 0.12, 0.16, 0.03).translate(-s * -0.3, 0.12, 0), {}).add('stainless', turn([[0.045, -0.16], [0.045, 0.16], [0, 0.16]], 14).rotateX(Math.PI / 2).translate(0, 0.1, 0), {});
    // The arm: back from the head to the rib it is bolted to, which may stand a little to one side.
    const reach = 7.6 - Math.abs(x), rib = Math.round((z - 0.02 + 1) / 5) * 5 - 1 - z;
    p.add('pearlCool', tube([[s * 0.12, 0.12, 0], [s * reach * 0.6, 0.12, rib * 0.5], [s * reach, 0.12, rib]], 0.05, 12), {}).add('plum', box(0.06, 0.3, 0.3, 0.02).translate(s * reach, 0.12, rib), {});
    q.add('pearl', turn([[0.15, 0.02], [0.2, 0], [0.21, 0.04], [0.21, 0.2], [0.17, 0.3], [0.09, 0.36], [0, 0.37]], 28), {}).add('plum', turn([[0.212, 0.06], [0.222, 0.07], [0.222, 0.1], [0.212, 0.11]], 28), {});
    for (let i = 0; i < 6; i++) q.add('pearlCool', box(0.012, 0.1, 0.44, 0.003).rotateY(i * Math.PI / 6).translate(0, 0.24, 0), {});
    q.lens(turn([[0, 0.03], [0.16, 0.03]], 24), 0xe2e9ff, 2.4);
    p.mergeAt(q, new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...dir).normalize())));
    p.place(b, [x, y, z]);
  }
}
/** The bolted socket a rib stands in. */
function foot() {
  const p = new Part(), w = 0.8, d = 0.56;
  p.add('plum', box(w, 0.2, d, 0.02, { open: ['-y'] }).translate(0, 0.1, d / 2 - 0.02), {}).add('stainless', box(w - 0.1, 0.05, d - 0.04, 0.01).translate(0, 0.22, d / 2 - 0.02), {}).add('plum', box(w - 0.16, 0.34, d - 0.06, 0.03).translate(0, 0.37, d / 2 - 0.02), {});
  for (const x of [-1, 1]) for (const z of [0.16, 0.42]) p.add('stainless', hexBolt(0.02).rotateX(-Math.PI / 2).translate(x * (w / 2 - 0.05), 0.2, z), {});
  return p;
}

/** The shallow half-dome that closes the vault: over your three pods (end 1), and over the way out (end -1). */
function halfDome(b: LevelBuilder, end: 1 | -1) {
  const p = new Part(), z0 = end > 0 ? MAIN[0]! : MAIN.at(-1)!, deep = end > 0 ? 2 : 3, half = end > 0 ? 6 : 5;
  const at = (x: number, z: number, k: number, lift = 0): V3 => { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2), R = Math.hypot(x, z) || 1, f = (R * c - lift * c) / R; return [x * f, SPRING + RISE * s - lift * s, z0 + end * z * f]; };
  const base: V2[] = [[-8, 0], [-half, deep], [-2.1, deep], [2.1, deep], [half, deep], [8, 0]], rows = 14;
  for (let i = 1; i < base.length; i++) {
    const a = base[i - 1]!, c = base[i]!;
    p.add('inkPad', bentSheet(Array.from({ length: rows + 1 }, (_, j) => ACROSS.map((u) => at(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u, j / rows))), [0, 7, z0 - end], (j, k) => tuck(ACROSS[k]!)), { slide: [0, i * 2.3] });
  }
  p.place(b, [0, 0, 0]);
  for (const [x, z] of base.slice(1, -1)) {
    const R = Math.hypot(x, z), line = Array.from({ length: 13 }, (_, k): V2 => { const t = Math.PI / 2 * k / 12; return [R * (1 - Math.cos(t)), SPRING + RISE * Math.sin(t)]; });
    vaultRib(line, { width: 0.3, depth: 0.28, cast: true, socket: null, splices: [2.6, 5.6] }).place(b, [x, 0, z0 + end * z], Math.atan2(-x, -end * z));
  }
  // Where they meet: a cast boss.
  const boss = new Part();
  boss.add('pearlCool', turn([[0, -0.62], [0.3, -0.6], [0.5, -0.5], [0.62, -0.34], [0.86, -0.3], [0.92, -0.24], [0.92, 0.1]], 40), {}).add('plum', turn([[0.5, -0.51], [0.53, -0.53], [0.6, -0.47], [0.6, -0.4]], 40), {});
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; boss.add('stainless', hexBolt(0.026).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.76, -0.33, Math.sin(a) * 0.76), {}); }
  boss.place(b, [0, CROWN + 0.02, z0]);
}

/** A pearl cornice right round the bay, with the deck's lavender line let in under its shelf. */
function cornice(b: LevelBuilder) {
  // (walked so that the room is in front and "up" on the section is up)
  const p = new Part(), [cx, cz] = [0, -11.5], line0 = [...LEDGE].reverse(), n = NAVE.length;
  const inward = line0.map((_, i): V3 => { const of = (k: number) => { const [ax, az] = line0[(k + n) % n]!, [bx, bz] = line0[(k + 1 + n) % n]!; let q: V2 = [-(bz - az), bx - ax]; if (q[0] * (cx - ax) + q[1] * (cz - az) < 0) q = [-q[0], -q[1]]; return unit([q[0], 0, q[1]]); }; const a = of(i - 1), c = of(i); return unit([a[0] + c[0], 0, a[2] + c[2]]); });
  // [up, out]: a lower lip, a sloping soffit with the light let into it, and the shelf the mains lie over.
  const sec: V2[] = [[-0.26, 0], [-0.26, 0.05], [-0.22, 0.08], [-0.16, 0.08], [-0.13, 0.05], [0.02, 0.2], [0.02, 0.27], [0.05, 0.3], [0.15, 0.3], [0.19, 0.26], [0.19, 0]];
  p.add('pearl', molding(line0.map(([x, z]): V3 => [x, CORNICE, z]), inward, sec, { closed: true, coarse: 0.02, shade: [0.4, 0.7, 1, 0.6, 0.45, 0.4, 0.7, 1, 1, 0.8, 1] }), {});
  const line = line0.map(([x, z], i): V3 => { const q = inward[i]!, s = 0.132 / Math.max(0.5, Math.cos(turnAt(line0, i) / 2)); return [x + q[0] * s, CORNICE - 0.058, z + q[2] * s]; }), down = inward.map(([x, , z]): V3 => unit([x, -1, z]));
  pulseLine(p, [...line, line[0]!], [...down, down[0]!], { width: 0.04, strength: 1.25, glow: [0.34, 0.16] });
  p.place(b, [0, 0, 0]);
}
/** How far the wall turns at a corner of the plan. */
const turnAt = (o: Outline, i: number) => { const n = o.length, [a, c, d] = [o[(i + n - 1) % n]!, o[i]!, o[(i + 1) % n]!], u = [c[0] - a[0], c[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]]; return Math.acos((u[0]! * v[0]! + u[1]! * v[1]!) / Math.hypot(...u) / Math.hypot(...v)); };

const PAD = { ...VAULT_WALL, pulse: false, rise: 0, base0: 0.34, cornice: 'ink' as const };
/** Quilting on a wall from `x0` to `x1` of its run, and the slim ribs at its ends. */
function pads(b: LevelBuilder, run: Run, posts: number[], y0: number, y1: number, plain: (i: number) => boolean = () => false) {
  const w = 0.3;
  posts.forEach((x, i) => {
    vaultRib([[0, y0], [0, y1]], { width: w, depth: 0.2, cast: true, splices: [1.3 + (i % 2) * 0.2, 5.1], socket: 'block' }).place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0)));
    const next = posts[i + 1]; if (next === undefined || plain(i)) return;
    vaultBay(next - x - w, y1 - y0, { ...PAD, seed: run.edge * 5 + i }).place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation((x + next) / 2, y0, 0)));
  });
}
/** Behind your pod: BAY 2 on the padding, the three mains that feed the pods, and small lamps under the cornice. */
function southWall(b: LevelBuilder, walls: Run[]) {
  const top = CORNICE - 0.2, posts = [0.13, 1.5, 4.15, 7.85, 10.5, 11.87], { from, deep } = COVE, W = walls[1]!, high = top - from + 0.12;
  const lean = (t: number): V2 => [deep * (1 - Math.cos(t * Math.PI / 2)), from + high * Math.sin(t * Math.PI / 2)];
  for (const x of posts) vaultRib([[0, DAIS], [0, 4.4], ...Array.from({ length: 11 }, (_, k) => lean(k / 10))], { width: 0.4, depth: 0.34, cast: true, socket: null, splices: [1.5, 5.3, 7.4] }).merge(foot(), 0, DAIS, 0).place(b, W.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0)));
  posts.slice(1).forEach((x1, i) => { const x0 = posts[i]!; vaultBay(x1 - x0 - 0.36, from - DAIS + 0.3, { ...PAD, seed: i + 5 }).place(b, W.matrix.clone().multiply(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, DAIS, 0))); });
  // The cove: padding from rib to rib that leans in overhead, mitred into the corner walls.
  const cove = new Part(), ends = [null, ...posts, null];
  for (let i = 1; i < ends.length; i++) {
    const side = (e: number | null | undefined, d: number, s: number) => e == null ? s * (6 + d) : e - 6;
    cove.add('inkPad', bentSheet(Array.from({ length: 11 }, (_, j) => { const [d, y] = lean(j / 10), x0 = side(ends[i - 1], d, -1), x1 = side(ends[i], d, 1); return ACROSS.map((u): V3 => [x0 + (x1 - x0) * u, y, 1 - 0.1 - d * 0.98]); }), [0, 6, -6], (j, k) => tuck(ACROSS[k]!) * (1 - 0.35 * j / 10)), { slide: [0, i * 1.3] });
  }
  cove.place(b, [0, 0, 0]);
  for (const run of walls.slice(0, 3)) backing(b, run);
  // The corners: slim ribs already stand at both ends.
  for (const i of [0, 2]) { const run = walls[i]!; vaultBay(run.length - 0.62, top - DAIS, { ...PAD, seed: i }).place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(run.length / 2 + (i ? 0.06 : -0.06), DAIS, 0))); }
  const p = new Part(), z = 0.46, wall = { toward: [0, 0, 1] as V3, reach: 0.5 };
  for (const [y, r, x] of [[3.28, 0.17, 6.05], [3.75, 0.125, 5.9], [4.09, 0.095, 5.75]] as const) {
    coolantMain(p, [[-x, y, 1], [-x, y, z], [x, y, z], [x, y, 1]], r, { brackets: [1.6, 4.05, 8.6, 11], bellows: y < 3.5 ? [2.9, 9.7] : [6.9], wall, every: 1.4 });
    for (const s of [-1, 1]) p.add('gold', turn([[r + 0.012, -0.05], [r + 0.04, -0.04], [r + 0.04, 0.04], [r + 0.012, 0.05]], 28).rotateZ(Math.PI / 2).translate(s * (x - 0.75), y, z), {});
  }
  goldLine(p, [[-5.6, 3.53, 1], [-5.6, 3.53, 0.36], [5.6, 3.53, 0.36], [5.6, 3.53, 1]], 0.026, { every: 1.9 });
  goldLine(p, [[-5.45, 3.92, 1], [-5.45, 3.92, 0.38], [5.45, 3.92, 0.38], [5.45, 3.92, 1]], 0.02, { every: 2.4 });
  // A drop to each pod: a tee off the fat main, an isolating valve, and a braided hose to the deck.
  for (const x of [-2.15, 0.4, 2.95]) {
    p.add('pearlCool', turn([[0.12, 0], [0.12, 0.2], [0.1, 0.24], [0, 0.24]], 24).rotateX(Math.PI).translate(x, 3.16, z), {});
    p.add('gold', turn([[0.1, 0], [0.115, 0.01], [0.115, 0.07], [0.1, 0.08], [0, 0.08]], 24).translate(x, 2.84, z), {});
    coolantMain(p, [[x, 2.86, z], [x, 1.2, z]], 0.07, { every: 1, brackets: [0.6], wall });
    p.add('hoseBraid', turn([[0.084, 0], [0.084, 0.62]], 20, { soft: true }).translate(x, 0.56, z), {}); p.add('steelDark', turn([[0.16, 0], [0.16, 0.05], [0.11, 0.09], [0.11, 0.24], [0, 0.24]], 28).translate(x, DAIS, z), {});
    p.add('steelDark', turn([[0.1, 0], [0.1, 0.08], [0, 0.08]], 20).translate(x, 1.16, z), {});
  }
  for (const x of [-3, 0, 3]) hood(p, x, 9.24, 0.42, Math.PI);
  p.place(b, [0, 0, 0]);
}
/** Lamps over the padding behind your pod. */
export const HOODS: V3[] = [-3, 0, 3].map((x) => [x, 9.1, 0.1]);
/** A small hooded lamp on a wall whose face is at z, shining down it. */
function hood(p: Part, x: number, y: number, z: number, yaw: number) {
  const q = new Part();
  q.add('pearl', box(0.6, 0.07, 0.28, 0.02).translate(0, 0, 0.18), {}).add('pearlCool', box(0.12, 0.16, 0.12, 0.02).translate(0, 0.04, 0.05), {});
  q.lens(box(0.5, 0.02, 0.2, 0.004).translate(0, -0.045, 0.18), 0xe4ecff, 1.6);
  p.merge(q, x, y, z, yaw);
}

/** The corners beside the way out: padding, and the valve station that serves this end of the bay. */
/** Dark sheet behind a solid wall, from corner to corner: its padding stops short of both. */
const backing = (b: LevelBuilder, run: Run) => new Part().add('ink', box(run.length + 0.24, CORNICE, 0.06, 0, { open: ['-z', '+y', '-y'] }).translate(run.length / 2, CORNICE / 2, -0.13), {}).place(b, run.matrix);

function corner(b: LevelBuilder, run: Run) {
  backing(b, run);
  const L = run.length, top = CORNICE - 0.2, p = new Part(), m = L / 2;
  vaultBay(L - 0.66, top, { ...PAD, seed: run.edge }).place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(m, 0, 0)));
  const z = 0.27, wall = { toward: [0, 0, -1] as V3, reach: 0.25 };
  for (const [x, r, y0] of [[m - 0.52, 0.155, 1.5], [m - 0.08, 0.155, 1.5]] as const) coolantMain(p, [[x, y0, z], [x, top, z]], r, { bellows: [3.1 + x * 0.3], brackets: [0.9, 2.4, 4.8, 6.9], wall, every: 2 });
  goldLine(p, [[m + 0.34, 0.9, z - 0.08], [m + 0.34, top, z - 0.08]], 0.028, { every: 2.2, wall: { toward: [0, 0, -1], reach: 0.14 } });
  p.add('pearlCool', box(1.5, 0.62, 0.3, 0.05).translate(m - 0.1, 1.2, z - 0.02), {}).add('plum', box(1.6, 0.1, 0.34, 0.02).translate(m - 0.1, 0.88, z - 0.02), {}).add('plum', plate(rounded([[-0.3, -0.2], [0.3, -0.2], [0.3, 0.2], [-0.3, 0.2]], 0.05, 3), 0.02).translate(m + 0.2, 1.24, z + 0.145), {});
  for (const dx of [-0.52, -0.16]) p.add('gold', turn([[0.02, 0], [0.09, 0.01], [0.1, 0.03], [0.09, 0.05], [0.02, 0.05]], 24).rotateX(Math.PI / 2).translate(m + dx, 1.24, z + 0.13), {}).add('steelDark', turn([[0.03, 0], [0.03, 0.05], [0, 0.05]], 14).rotateX(Math.PI / 2).translate(m + dx, 1.24, z + 0.17), {});
  p.add('pearl', box(0.3, 0.7, 0.2, 0.03, { open: ['-y'] }).translate(m - 0.1, 0.5, z - 0.06), {});
  p.place(b, run.matrix);
}

/** One long wall: glass between the ribs in pearl frames, lockers under the sill, and the same frames on the bays' side. */
function glazing(b: LevelBuilder, s: 1 | -1) {
  const yaw = -s * Math.PI / 2, X = (z: number) => s < 0 ? -11 - z : z + 11; // x along the wall, from its middle
  const p = new Part(), panes = PANES(s), top = 9.34, frame: V2[] = [[0, -0.02], [0, 0.05], [0.02, 0.08], [0.12, 0.08], [0.14, 0.05], [0.14, -0.02]];
  for (const { z, w, y0 } of panes) {
    const m = X(z), a = m - w / 2, c = m + w / 2, F: V3 = [0, 0, 1], y1 = 9.3;
    p.add('pearl', molding([[a, y0, 0], [a, y1, 0], [c, y1, 0], [c, y0, 0]], F, frame, { shade: [0.5, 0.9, 1, 0.8, 0.5, 1], coarse: 0.02 }), {});
    // One deep transom, and nothing else across the view.
    p.add('pearl', box(w, 0.24, 0.24, 0.035).translate(m, 5.1, 0.06), {}).add('plum', box(w, 0.05, 0.2, 0.01).translate(m, 4.965, 0.05), {});
    // Under the sill: shallow lockers with turn latches, and a deep plum ledge.
    p.add('plum', box(w + 0.06, 0.07, 0.24, 0.018).translate(m, y0 - 0.035, 0.09), {}).add('charcoal', box(w, y0 - DAIS - 0.07, 0.1, 0.004, { open: ['-z', '-y'] }).translate(m, (y0 + DAIS - 0.07) / 2, 0.03), { shade: 0.6 });
    const n = Math.max(1, Math.round(w / 0.92)), step = w / n;
    for (let i = 0; i < n; i++) {
      const x = a + (i + 0.5) * step, H = y0 - DAIS - 0.2;
      p.add(hash(i, z) < 0.25 ? 'plum' : 'charcoal', plate(rounded([[-step / 2 + 0.012, 0], [step / 2 - 0.012, 0], [step / 2 - 0.012, H], [-step / 2 + 0.012, H]], 0.03, 3), 0.03, { c: 0.008 }).translate(x, DAIS + 0.1, 0.1), { slide: true });
      p.add('stainless', turn([[0.03, 0], [0.03, 0.006], [0.02, 0.012], [0, 0.012]], 16).rotateX(Math.PI / 2).translate(x + step * 0.36, DAIS + 0.1 + H * 0.62, 0.1), {}).add('stainless', box(0.014, 0.05, 0.014, 0.003).translate(x + step * 0.36, DAIS + 0.1 + H * 0.62, 0.115), {});
    }
    // The bays' side of the same window.
    const out = new Part(); out.add('pearlCool', molding([[-w / 2, y0, 0], [-w / 2, y1, 0], [w / 2, y1, 0], [w / 2, y0, 0]], F, frame, { coarse: 0.02 }), {}).add('pearlCool', box(w, 0.2, 0.1, 0.02).translate(0, 5.1, 0.02), {});
    p.merge(out, m, 0, -0.18, Math.PI);
  }
  // What stands between the panes, on both sides; above them the wall runs up behind the cornice.
  const cuts = panes.map(({ z, w }) => [X(z) - w / 2, X(z) + w / 2] as const).sort((a, c) => a[0] - c[0]);
  let from = -10;
  for (const [a, c] of [...cuts, [10, 10] as const]) {
    const hatch = s < 0 && a - from > 1.5 || s < 0 && from < -8 && a > -9;
    if (a - from > 0.02 && !hatch) p.add('ink', box(a - from, top + 0.4, 0.2, 0.004).translate((a + from) / 2, (top + 0.4) / 2 - 0.2, -0.1), {});
    from = c;
  }
  p.add('ink', plate([[-10.4, -4.2], [10.4, -4.2], [10.4, 1.2], [-10.4, 1.2]], 0.04, { c: 0 }).rotateY(Math.PI).translate(0, 0, -0.2), {});
  p.add('ink', plate([[-10.4, 9.3], [10.4, 9.3], [10.4, 12.1], [-10.4, 12.1]], 0.04, { c: 0 }).rotateY(Math.PI).translate(0, 0, -0.22), {});
  p.place(b, [s * 8, 0, -11], yaw);
  if (s < 0) hatchWall(b);
}

/** The west wall's far end: padding with a service hatch in it, and what the hatch says. */
function hatchWall(b: LevelBuilder) {
  const p = new Part(), top = CORNICE - 0.2, z0 = -18.2, z1 = -21, half = HATCH.w / 2, m = -HATCH.z; // x runs along -z, from z = 0
  const at = (w: number, h: number, x: number, y: number, o: Partial<typeof PAD> = {}) => p.merge(vaultBay(w, h, { ...PAD, ...o, seed: x }), x, y, -0.05);
  at(m - half - 0.14 + z0, top - DAIS, (m - half - 0.14 - z0) / 2, DAIS);
  at(-z1 - 0.24 - (m - half - 0.14), top - 3.5, (-z1 - 0.24 + m - half - 0.14) / 2, 3.5, { base0: 0.12 });
  // The lintel carries the sign out to where it has always hung.
  p.add('plum', box(1.86, 0.74, 0.17, 0.03).translate(m - 0.06, 2.96, 0.06), {}).add('ink', plate(rounded([[-0.84, -0.2], [0.84, -0.2], [0.84, 0.2], [-0.84, 0.2]], 0.04, 3), 0.01, { c: 0.004 }).translate(m, 2.9, 0.152), {});
  p.add('pearlCool', molding([[m - half - 0.02, DAIS, 0], [m - half - 0.02, DAIS + HATCH.h + 0.05, 0], [m + half + 0.02, DAIS + HATCH.h + 0.05, 0], [m + half + 0.02, DAIS, 0]], [0, 0, 1], [[0, -0.06], [0, 0.05], [0.02, 0.07], [0.1, 0.07], [0.12, 0.05], [0.12, -0.06]], { shade: [0.5, 0.9, 1, 0.8, 0.5, 1] }), {});
  p.add('ink', box(0.5, 9.6, 0.1, 0.004).translate(-z0 + 0.06, 4.8, -0.16), {}).add('ink', box(1.75, 7, 0.1, 0.004).translate(m, 6.1, -0.16), {});
  p.place(b, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-8, 0, 0));
}

/** What closes that opening until it is broken: six loose panels on their fasteners, one of them sprung at a corner. In the box's own
 * frame, facing the bay along +x; each falls by itself. */
export function hatchPanels(): FractDef['chunks'] {
  const { w, h } = HATCH, W = w / 2, H = h / 3, all: NonNullable<FractDef['chunks']> = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
    const p = new Part(), sprung = i === 1 && j === 1, a = W / 2 - 0.012, c = H / 2 - 0.012;
    p.add('steelDark', box(W - 0.004, H - 0.004, 0.06, 0.004).translate(0, 0, -0.06), {});
    const q = new Part().add(j === 1 ? 'pearlWarm' : 'pearl', plate(rounded([[-a, -c], [a, -c], [a, c], [-a, c]], 0.04, 3), 0.03, { c: 0.008 }), { shade: 0.95 + 0.07 * hash(i, j) });
    for (const x of [-1, 1]) for (const y of [-1, 1]) if (!sprung || x < 0 || y > 0) q.add('stainless', hexBolt(0.017, 0.01).rotateX(Math.PI / 2).translate(x * (a - 0.05), y * (c - 0.05), 0.03), {});
    if (j === 0) for (let k = 0; k < 6; k++) q.add('steelDark', box(W * 0.6, 0.022, 0.012, 0.004).translate(0, -0.12 + k * 0.045, 0.03), {});
    if (j === 1) for (let k = 0; k < 7; k++) q.add(k % 2 ? 'steelDark' : 'yellow', plate([[-0.02, -0.03], [0.03, -0.03], [0.055, 0.03], [0.005, 0.03]], 0.003, { c: 0.0005 }).translate((k - 3) * 0.05 - 0.017, c - 0.1, 0.031), {});
    if (j === 2) q.add('stainless', tube([[-0.09, 0, 0.03], [-0.09, 0, 0.075], [0.09, 0, 0.075], [0.09, 0, 0.03]], 0.011, 10, { swap: true }), {});
    // (its loose corner stands off the wall, and the dark behind it shows)
    p.mergeAt(q, sprung ? new THREE.Matrix4().makeTranslation(0.004, 0.012, 0.012).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.045, -0.085, -0.02))) : new THREE.Matrix4());
    const g = loose(p); g.rotateY(Math.PI / 2); g.translate(0.075, -h / 2 + H * (j + 0.5), (0.5 - i) * W);
    all.push([{ mat: BAY_RING, g }]);
  }
  return all;
}

/** The end wall: rounded pearl panels under one great arch, a deep round-headed reveal for the door, and three mains that loop over it all. */
function portal(b: LevelBuilder, run: Run) {
  // (round the doorway, not across it: one sheet from corner to corner hung in the open door)
  const L = run.length - 0.3, way = 1.7, over0 = 3.7, padAt = (x: number, y: number) => run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(run.length / 2 + x, y, -0.16));
  for (const s of [-1, 1]) vaultBay(L / 2 - way, CORNICE - 0.2, { ...PAD, seed: 31 }).place(b, padAt(s * (L / 2 + way) / 2, 0));
  vaultBay(2 * way, CORNICE - 0.2 - over0, { ...PAD, base0: 0.02, seed: 31 }).place(b, padAt(0, over0));
  // (behind the padding, where this wall meets the slanting ones)
  for (const s of [-1, 1]) new Part().add('ink', box(0.6, CORNICE, 0.2, 0.004).translate(s * 5, CORNICE / 2, -24.16), {}).place(b, [0, 0, 0]);
  new Part().add('ink', box(10.2, 1.4, 0.06, 0).translate(0, CORNICE - 0.6, -24.2), {}).place(b, [0, 0, 0]);
  new Part().add('ink', box(10.2, 0.08, 0.5, 0).translate(0, CORNICE - 0.02, -24.2), {}).place(b, [0, 0, 0]); // (and a lid: from below, close in, you see over the padding)
  const p = new Part(), F: V3 = [0, 0, 1], half = 4.14, spring = 3.9, rise = 3.75, inner = 2.24, foot = 3.2, head = 1.72;
  const over = (w: number, y: number, r: number) => (x: number) => Math.abs(x) >= w ? 0 : y + r * Math.sqrt(1 - (x / w) ** 2), hi = over(half, spring, rise), lo = over(inner, foot, head);
  const loop = (w: number, y: number, r: number, from = 0): V3[] => { const n = 26; return [[-w, from, 0], ...Array.from({ length: n + 1 }, (_, i): V3 => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * w, y + Math.sin(a) * r, 0]; }), [w, from, 0]]; };
  p.add('pearlCool', plate([[-half, 0], [-inner, 0], ...loop(inner, foot, head).slice(1, -1).map(([x, y]): V2 => [x, y]), [inner, 0], [half, 0], ...loop(half, spring, rise).slice(1, -1).reverse().map(([x, y]): V2 => [x, y])], 0.01, { c: 0 }).translate(0, 0, -0.035), { shade: 0.35 });
  // Panels in courses, cut to both arches.
  const xs = [-half, -3.2, -inner, -0.75, 0.75, inner, 3.2, half], ys = [0.05, 1.32, 2.64, 3.96, 5.28, 6.6, 8], g = 0.006;
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const N = 8, mid = Math.abs(xs[i - 1]! + xs[i]!) / 2 < inner, cols = Array.from({ length: N + 1 }, (_, k) => { const x = xs[i - 1]! + g + (xs[i]! - xs[i - 1]! - 2 * g) * k / N; return [x, Math.max(ys[j - 1]! + g, mid ? lo(x) + 0.02 : 0), Math.min(ys[j]! - g, hi(x) - 0.02)] as const; }).filter(([, a, c]) => c - a > 0.03);
    if (cols.length < 2 || Math.max(...cols.map(([, a, c]) => c - a)) < 0.14) continue;
    const flat = (e: 1 | 2) => cols.every((c) => Math.abs(c[e] - cols[0]![e]) < 0.002), low = flat(1) ? [cols[0]!, cols.at(-1)!] : cols, high = flat(2) ? [cols[0]!, cols.at(-1)!] : cols;
    const pts: V2[] = [...low.map(([x, a]): V2 => [x, a]), ...[...high].reverse().map(([x, , c]): V2 => [x, c])];
    p.add(hash(i, j, 7) < 0.3 ? 'pearlWarm' : 'pearl', plate(low.length + high.length === 4 ? rounded(pts, 0.05, 3) : pts, 0.028, { c: 0.008 }).translate(0, 0, -0.008), { slide: [i * 1.3, j * 2.1], shade: 0.96 + 0.06 * hash(i, j) });
  }
  // The great arch, and the reveal: its throat runs back to the door's own frame.
  p.add('pearl', molding(loop(half, spring, rise), F, [[-0.02, -0.04], [-0.02, 0.12], [0.04, 0.2], [0.1, 0.22], [0.32, 0.22], [0.38, 0.2], [0.44, 0.12], [0.44, -0.04]], { caps: false, shade: [0.38, 0.75, 1, 1, 1, 0.75, 0.38, 1], coarse: 0.02 }), {});
  p.add('pearl', molding(loop(inner, foot, head), F, [[0, -0.2], [0, 0.03], [0.05, 0.1], [0.12, 0.13], [0.24, 0.13], [0.29, 0.1], [0.31, 0.04], [0.31, -0.03]], { caps: false, shade: [0.42, 0.75, 1, 1, 0.9, 0.7, 0.4, 1], coarse: 0.02 }), {});
  p.add('plum', molding(loop(inner - 0.05, foot, head - 0.05), F, [[-0.03, -0.18], [-0.03, -0.12], [0.05, -0.1], [0.05, -0.18]], { caps: false }), {});
  // Amber over the way out.
  p.add('pearlCool', box(0.16, 0.12, 0.2, 0.03).translate(0, foot + head - 0.14, -0.06), {}).add('gold', turn([[0.02, 0.1], [0.07, 0.09], [0.16, 0.02], [0.17, -0.02], [0.16, -0.02], [0.06, 0.06]], 28).translate(0, foot + head - 0.26, 0.06), {});
  p.lens(turn([[0.13, 0], [0.12, -0.02], [0, -0.035]], 24).translate(0, foot + head - 0.27, 0.06), 0xffa04a, 4);
  // The mains: up one side, over, down the other, and away along the corners to the valve stations.
  for (const [d, r] of [[0.58, 0.085], [0.77, 0.08], [0.94, 0.068]] as const) {
    const z = 0.2, arc = loop(half + d, spring, rise + d - 0.05, 1.2).map(([x, y]): V3 => [x, y, z]);
    coolantMain(p, arc, r, { bellows: [1.6 + d, 15.4 - d], brackets: [0.7, 3, 8.6, 14.4], wall: { toward: [0, 0, -1], reach: 0.24 }, every: 1.7 });
  }
  goldLine(p, loop(half + 0.47, spring, rise + 0.44, 0.2).map(([x, y]): V3 => [x, y, 0.1]), 0.026, { every: 2.3 });
  p.place(b, [0, 0, -24]);
}
/** The lens over the way out. */
export const EXIT_LAMP: V3 = [0, 4.6, -23.7];
