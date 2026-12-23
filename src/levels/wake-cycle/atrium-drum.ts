// The Grand Atrium's walls and roof. Up to the cornice it is the octagon you walk in: a quilted wall under the walk, an
// arcade above it. On that stands a ten-sided dome that closes on a round window, low enough to show from the door. Ten
// pearl ribs hold it up, and four stays hang HALCYON's ring in it.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { shadowShell } from '../kit/casting';
import { coolantMain, goldLine } from '../kit/coolant';
import { archLine, molding } from '../kit/molding';
import { hash, Part } from '../kit/paint';
import { runs, type Opening } from '../kit/run';
import { box, Faces, plate, tube, turn, unit, type V2, type Vert } from '../kit/shape';
import { VAULT_WALL, vaultBay, vaultRib, vaultWalls } from '../kit/vault';
import type { Outline } from '../shared/blockout';
import { plantBays, switchBay } from './atrium-plant';

/** The hall's centre. */
export const AC = -81;
/** Heights: the walk, the top of the octagon, where the dome springs, and the window's collar. */
export const WALK = 6, CORNICE = 12.2, SPRING = 13.4, CROWN = 22.8;
/** The window's radius, and its collar's. */
const EYE = 6, COLLAR = 6.9;
/** Where the ribs stand, from the middle: the drum's corners. */
const RIBS: V2[] = [[22, 0], [17.8, 12.95], [7.2, 20], [-7.2, 20], [-17.8, 12.95], [-22, 0], [-17.8, -12.95], [-7.2, -20], [7.2, -20], [17.8, -12.95]];
const DRUM: Outline = RIBS.map(([x, z]) => [x, z + AC]);
/** The octagon, with a point wherever a rib comes down, so that no bay runs behind one. */
const HALL: Outline = [[-16, -61], [-7.2, -61], [7.2, -61], [16, -61], [20, -65], [20, -68.05], [20, -93.95], [20, -97], [16, -101], [7.2, -101], [-7.2, -101], [-16, -101], [-20, -97], [-20, -93.95], [-20, -68.05], [-20, -65]];
/** Its cut corners, where the plant bays are. */
const CORNERS = [3, 7, 11, 15];
const SOUTH = 1, EAST = 5, NORTH_EAST = 8, NORTH = 9, NORTH_WEST = 10, WEST = 13;
const DOORS: Opening[] = [
  { edge: SOUTH, along: 7.2, width: 3, bottom: 0, top: 3.5 }, { edge: EAST, along: 12.95, width: 3, bottom: 0, top: 3.5 },
  { edge: NORTH, along: 7.2, width: 3, bottom: 1.2, top: 4.7 }, { edge: WEST, along: 12.95, width: 3, bottom: 0, top: 3.5 },
];

/** How far in the dome has come, 0 at its foot and 1 at the collar, and its height there. */
const dome = (k: number) => ({ in: 1 - Math.cos(k * Math.PI / 2), y: SPRING + (CROWN - SPRING) * Math.sin(k * Math.PI / 2) });
/** A point of the dome over the drum's edge from corner i, `u` along it. */
const domeAt = (i: number, u: number, k: number, lift = 0): V3 => {
  const d = dome(k), at = (q: V2): V2 => { const r = Math.hypot(...q), s = (r + (COLLAR - r) * d.in - lift) / r; return [q[0] * s, q[1] * s]; }, a = at(RIBS[i]!), c = at(RIBS[(i + 1) % RIBS.length]!);
  return [a[0] + (c[0] - a[0]) * u, d.y - lift * Math.sin(k * Math.PI / 2), AC + a[1] + (c[1] - a[1]) * u];
};
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Rows of points as a sheet that faces `toward`, its texture drawn `scale` times as large. */
function sheet(rows: V3[][], toward: V3, shade: (i: number, j: number) => number = () => 1, scale = 1) {
  const f = new Faces(), n = (i: number, j: number): V3 => {
    const p = rows[i]![j]!, up = add(rows[Math.min(rows.length - 1, i + 1)]![j]!, rows[Math.max(0, i - 1)]![j]!, -1), on = add(rows[i]![Math.min(rows[i]!.length - 1, j + 1)]!, rows[i]![Math.max(0, j - 1)]!, -1);
    const m = cross(up, on); if (Math.hypot(...m) < 1e-9) return unit(add(toward, p, -1)); const q = unit(m); return dot(q, add(toward, p, -1)) < 0 ? [-q[0], -q[1], -q[2]] : q;
  };
  const len = (a: V3, b: V3) => Math.hypot(...add(a, b, -1)); let up = 0;
  // uv in metres: up the middle of the sheet, and out from it either way.
  const V: Vert[][] = rows.map((row, i) => {
    const mid = Math.floor(row.length / 2); if (i) up += len(row[mid]!, rows[i - 1]![mid]!); const v = up;
    return row.map((p, j) => { let s = 0; for (let k = Math.min(j, mid); k < Math.max(j, mid); k++) s += len(row[k]!, row[k + 1]!); return { p, n: n(i, j), uv: [(j < mid ? -s : s) / scale, v / scale], shade: shade(i, j) }; });
  });
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i]!.length; j++) {
    const q = [V[i - 1]![j - 1]!, V[i - 1]![j]!, V[i]![j]!, V[i]![j - 1]!] as const, p = q.map((v) => v.p as V3), g = cross(add(p[2]!, p[0]!, -1), add(p[3]!, p[1]!, -1));
    if (dot(g, add(toward, p[0]!, -1)) > 0) f.quad(...q); else f.quad(q[0], q[3], q[2], q[1]);
  }
  return f.build();
}

/** How far from the middle an outline is at this angle. */
function reach(outline: Outline, angle: number) {
  const ux = Math.cos(angle), uz = Math.sin(angle); let best = 0;
  outline.forEach(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]!, ex = bx - ax, ez = bz - az, pz = az - AC, den = ux * ez - uz * ex; if (Math.abs(den) < 1e-9) return;
    const r = (ax * ez - pz * ex) / den, t = (ax * uz - pz * ux) / den; if (r > 0 && t > -1e-6 && t < 1 + 1e-6) best = Math.max(best, r);
  });
  return best;
}
const on = (o: Outline, a: number): V2 => { const r = reach(o, a); return [Math.cos(a) * r, Math.sin(a) * r]; };
/** Every corner of both outlines, by angle: between two of them each wall is straight. */
const ANGLES = [...HALL, ...DRUM].map(([x, z]) => Math.atan2(z - AC, x)).sort((a, b) => a - b).filter((a, i, all) => i === 0 || a - all[i - 1]! > 1e-4);

/** What stops shots, sight and falling dust above the octagon's walls: the cornice, the dome and its window. */
export function drumCollider(b: LevelBuilder) {
  const ring = (at: (a: number) => V2, y: number) => ANGLES.map((a): V3 => { const [x, z] = at(a); return [x, y, AC + z]; });
  const roof = Array.from({ length: 9 }, (_, i) => { const d = dome((i + 1) / 9); return ring((a) => { const [x, z] = on(DRUM, a), r = Math.hypot(x, z), s = (r + (COLLAR - r) * d.in) / r; return [x * s, z * s]; }, d.y); });
  const rows = [ring((a) => on(HALL, a), CORNICE), ring((a) => on(DRUM, a), SPRING), ...roof, ring(() => [0, 0], CROWN + 1.4)].map((r) => [...r, r[0]!]);
  b.physics.addStaticTrimesh(sheet(rows, [0, 8, AC]));
}

/** Walls, ribs, dome, window and the ring's stays. Draws only. */
export function buildDrum(b: LevelBuilder) {
  lowerWalls(b);
  arcade(b);
  cornice(b);
  liftWall(b);
  roof(b);
  ribs(b);
  ring(b);
  // Nothing next door shows through a joint, and no lamp shines through one.
  // Round the plant bays it goes out to the square of the room.
  const square = HALL.flatMap((q, i): Outline => (CORNERS.includes(i) ? [q, [Math.sign(q[0]) * 20, q[1] < AC ? -101 : -61]] : [q]));
  shadowShell(b, { outline: square, floor: 0, roof: CORNICE, openings: DOORS.map((d) => ({ ...d, edge: d.edge + CORNERS.filter((c) => c < d.edge).length })), back: 0.56 });
}

/** Under the walk: quilted bays between slim pearl posts, with the plumbing climbing past. */
function lowerWalls(b: LevelBuilder) {
  const style = { ...VAULT_WALL, pulse: false, pitch: 2.9, post0: 0.24, post: 'plum' as const }, open = { outline: HALL, openings: DOORS, face: 0 }, north = [NORTH_EAST, NORTH, NORTH_WEST];
  const fills = ['quilt', 'riser', 'quilt', 'quilt', 'hatch', 'quilt', 'riser'] as const;
  vaultWalls(b, { ...open, floor: 0, roof: 5.7, style, skip: [...north, ...CORNERS], seed: 3, bay: ({ edge, index, x0, x1, run }) => {
    const [x, , z] = run.at((x0 + x1) / 2, 0, 0), half = (x1 - x0) / 2;
    // One bay beyond each side door holds switchgear.
    if (Math.abs(x) > 19 && Math.abs(z + 86.2) < half) { switchBay(2 * half, edge).place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0, 0))); return { fill: 'bare', recess: 0.45 }; }
    if (z > -62 && Math.abs(Math.abs(x) - 6) < half + 0.5) return 'quilt'; // the entrance's two signs hang here
    return fills[(edge * 3 + index) % fills.length];
  } });
  plantBays(b, runs(HALL, { face: 0 }).filter(({ edge }) => CORNERS.includes(edge)));
  // The dais side stands a step higher, and is plain where the watch's screens hang.
  vaultWalls(b, { ...open, floor: 1.2, roof: 5.7, style, skip: HALL.map((_, i) => i).filter((i) => !north.includes(i)), seed: 9,
    bay: ({ edge, x0, x1, run }) => { const x = Math.abs(run.at((x0 + x1) / 2, 0, 0)[0]); return edge === NORTH || x < 9.6 ? 'plain' : x > 12 ? 'riser' : 'quilt'; } });
}

/** Above the walk: tall round-headed arches, each with a small hooded lamp at its head, and white mains climbing the piers between. */
function arcade(b: LevelBuilder) {
  const h = CORNICE - WALK, deep = 0.42;
  for (const run of runs(HALL, { face: 0, skip: [NORTH] })) {
    const L = run.length, p = new Part(), i = run.edge, at = (x: number) => run.at(x, 0, 0);
    p.add('black', box(L, h, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(L / 2, h / 2, -deep - 0.02), {});
    // A lid on the cavity: from below you look up past an arch's trim to over its back.
    p.add('black', box(L, 0.02, deep + 0.04, 0.001).translate(L / 2, h - 0.03, -deep / 2), {});
    // Too narrow for an arch: the mains' own bay.
    if (L < 4) { pier(p, 0, L, h, i, 4); p.place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, WALK, 0))); continue; }
    const n = Math.max(1, Math.round(L / 4.8)), w = L / n;
    let free = 0;
    for (let k = 0; k < n; k++) {
      const m = (k + 0.5) * w, [x, , z] = at(m), map = vaultMap(i, z), cabinets = cabinet(x, z);
      // No arch, pipe or rib may cross a screen: the vault maps and the board's own cabinets have a flat dark wall.
      const half = map ? w / 2 - 0.1 : cabinets ? w / 2 : (w - 1.36) / 2;
      if (m - half > free + 0.05) pier(p, free, m - half, h, i * 10 + k, 2);
      if (map || cabinets) p.add('ink', plate([[-half, 0], [half, 0], [half, h], [-half, h]], 0.03, { c: 0.006 }).translate(m, 0, 0.034), {});
      else { p.merge(vaultBay(2 * half, h, { ...VAULT_WALL, cornice: 'pearl', pulse: false, rise: 0.5, base0: 0.3, recess: deep, seed: i * 7 + k, fill: 'quilt' }), m, 0, 0); jambs(p, m, h, half); hood(p, m, h, deep); }
      free = m + half;
    }
    if (L > free + 0.05) pier(p, free, L, h, i * 10 + 9, 2);
    p.place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, WALK, 0)));
  }
}
/** The arch's trim, carried down either side to the walk (`vaultBay` trims only the curve). */
function jambs(p: Part, x: number, h: number, half: number) {
  const spring = h - 0.286 - Math.min(half, (h - 0.286 - 0.38) * 0.4), W = 0.266, sec: V2[] = [[0, 0], [0, 0.082], [0.045, 0.082], [0.062, 0.096], [0.2, 0.096], [0.214, 0.122], [W - 0.012, 0.128], [W, 0.118], [W, 0]];
  // A gold line rides on the trim, up one side and down the other.
  goldLine(p, [[x - half - 0.13, 0, 0.17], ...archLine(2 * (half + 0.13), spring, Math.min(half, (h - 0.286 - 0.38) * 0.4) + 0.13, 20).map(([a, y]): V3 => [x + a, y, 0.17]), [x + half + 0.13, 0, 0.17]], 0.026, { joints: [1.7], clips: 1.4 });
  for (const s of [-1, 1]) p.add('pearl', molding(s > 0 ? [[x + half, spring + 0.01, 0], [x + half, 0, 0]] : [[x - half, 0, 0], [x - half, spring + 0.01, 0]], [0, 0, 1], sec, { caps: false }), {});
}
/** Where the arches' lamps hang: atrium-light.ts lets their light fall down the padding. */
export const archLamps = (): V3[] => runs(HALL, { face: 0, skip: [NORTH] }).flatMap((run) => {
  const n = run.length < 4 ? 0 : Math.max(1, Math.round(run.length / 4.8));
  return Array.from({ length: n }, (_, k) => run.at((k + 0.5) * run.length / n, CORNICE - 0.46, -0.1)).filter(([x, , z]) => !flat(run.edge, x, z));
});
/** Bays without an arch, because a screen hangs there: the vault maps and the board's own cabinets. */
const vaultMap = (edge: number, z: number) => (edge === EAST || edge === WEST) && Math.abs(z - AC) < 1;
const cabinet = (x: number, z: number) => z < -100 && Math.abs(x) < 11.6;
const flat = (edge: number, x: number, z: number) => vaultMap(edge, z) || cabinet(x, z);
/** The lamp at an arch's head. */
function hood(p: Part, x: number, h: number, deep: number) {
  const y = h - 0.42, z = -deep;
  p.add('pearl', box(0.62, 0.07, 0.3, 0.02).translate(x, y, z + 0.28), {});
  p.add('pearlCool', box(0.1, 0.14, 0.16, 0.02).translate(x, y + 0.06, z + 0.1), {});
  p.lens(box(0.54, 0.02, 0.24, 0.004).rotateX(-0.55).translate(x, y - 0.06, z + 0.4), 0xe8efff, 4.5);
}
/** Between two arches: dark padding, and what climbs it. */
function pier(p: Part, x0: number, x1: number, h: number, seed: number, mains: number) {
  const w = x1 - x0, m = (x0 + x1) / 2, wall = { toward: [0, 0, -1] as V3, reach: 0.17 }, kind = hash(seed, 3);
  p.add('ink', box(w - 0.02, h, 0.03, 0.004, { open: ['-z', '+x', '-x'] }).translate(m, h / 2, 0.01), {});
  if (w < 0.5) return;
  const n = Math.min(mains, Math.max(1, Math.floor(w / 0.5))), step = Math.min(0.34, w / (n + 1));
  for (let i = 0; i < n; i++) {
    const x = m + (i - (n - 1) / 2) * step, r = i % 2 ? 0.075 : 0.095;
    coolantMain(p, [[x, 0, 0.2], [x, h, 0.2]], r, { bellows: hash(seed, i) < 0.4 ? [1.4 + 3 * hash(seed, i, 1)] : [], brackets: [1 + i * 0.4, h - 1.1 - i * 0.3], wall, every: 2.2 });
  }
  const g = m + (kind < 0.5 ? -1 : 1) * (n * step / 2 + 0.06);
  goldLine(p, [[g, 0, 0.11], [g, h, 0.11]], 0.022, { joints: [2.2 + kind * 2], wall: { toward: [0, 0, -1], reach: 0.08 } });
}

/** The octagon's top edge, and the cove that carries the dome's corners over it. */
function cornice(b: LevelBuilder) {
  const p = new Part(), inward = (o: Outline) => o.map(([x, z]): V3 => unit([-x, 0, AC - z]));
  for (const [o, y, s] of [[HALL, CORNICE, 1], [DRUM, SPRING, 1.25]] as const) {
    const h = 0.17 * s, d = 0.2 * s;
    p.add('pearl', molding(o.map(([x, z]): V3 => [x, y, z]), inward(o), [[-h, 0], [-h, d * 0.5], [-h * 0.7, d * 0.62], [-h * 0.62, d * 0.92], [-h * 0.45, d], [h * 0.45, d], [h * 0.62, d * 0.92], [h * 0.7, d * 0.62], [h, d * 0.5], [h, 0]], { closed: true }), {});
  }
  const steps = 5;
  for (let i = 0; i < ANGLES.length; i++) {
    const a = ANGLES[i]!, c = i + 1 < ANGLES.length ? ANGLES[i + 1]! : ANGLES[0]! + Math.PI * 2, mid = (a + c) / 2, n = Math.max(1, Math.round((c - a) / 0.16));
    // The drum stands straight on the wall there; behind the board that is the lift's own wall.
    if (Math.abs(reach(HALL, mid) - reach(DRUM, mid)) < 0.05 && Math.sin(mid) < 0) continue;
    p.add('ink', sheet(Array.from({ length: steps + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, k): V3 => {
      const w = a + (c - a) * k / n, t = j / steps * Math.PI / 2, from = on(HALL, w), to = on(DRUM, w), over = reach(HALL, w) > reach(DRUM, w), s = over ? 1 - Math.cos(t) : Math.sin(t), y = over ? Math.sin(t) : 1 - Math.cos(t);
      return [from[0] + (to[0] - from[0]) * s, CORNICE - 0.1 + (SPRING - CORNICE + 0.1) * y, AC + from[1] + (to[1] - from[1]) * s];
    })), [0, 4, AC], (j) => 1 - 0.3 * j / steps), {});
  }
  p.place(b, [0, 0, 0]);
}

/** The lift's shaft behind the board: flat ink panels, nothing on them that could draw the eye. */
function liftWall(b: LevelBuilder) {
  const p = new Part(), top = SPRING, half = 7.2, cols = 8, step = 2 * half / cols;
  p.add('black', box(2 * half, top - WALK, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(0, (top + WALK) / 2, 0.004), {});
  for (let i = 0; i < cols; i++) for (const [y0, y1] of [[WALK, 8.6], [8.6, 11.45], [11.45, top]] as const) p.add('ink', plate([[-step / 2 + 0.004, y0 + 0.004], [step / 2 - 0.004, y0 + 0.004], [step / 2 - 0.004, y1 - 0.004], [-step / 2 + 0.004, y1 - 0.004]], 0.03, { c: 0.008 }).translate(-half + (i + 0.5) * step, 0, 0.034), { slide: [i * 1.7, y0] });
  p.place(b, [0, 0, AC - 20]);
}

/** The station's own stars, seen through clean glass: no haze over them. */
const STARS = 'hall-stars';
/** Quilting in ten gores, hoops of white tube between the ribs, and the window with the stars behind it. */
function roof(b: LevelBuilder) {
  const p = new Part(), rows = 12, y = CROWN;
  // The padding tucks in dark beside each rib, and thins to black toward its foot.
  const across = [0, 0.045, 0.09, 0.17, 0.3, 0.5, 0.7, 0.83, 0.91, 0.955, 1], tuck = (u: number) => { const d = Math.min(u, 1 - u); return d < 0.05 ? 0.12 : d < 0.1 ? 0.4 : d < 0.2 ? 0.75 : 1; };
  RIBS.forEach((_, i) => {
    p.add('inkPad', sheet(Array.from({ length: rows + 1 }, (_, j) => across.map((u) => domeAt(i, u, j / rows))), [0, 14, AC], (j, k) => tuck(across[k]!) * (0.3 + 0.7 * Math.min(1, j / 6)), 1.6), { slide: [0, i * 1.3] });
    const mid = (RIBS[i]![0] + RIBS[(i + 1) % RIBS.length]![0]) / 2, deep = (RIBS[i]![1] + RIBS[(i + 1) % RIBS.length]![1]) / 2, out = unit([mid, 0, deep]);
    for (const [k, r] of [[0.17, 0.105], [0.42, 0.1], [0.69, 0.09]] as const) {
      const a = domeAt(i, 0.03, k, 0.26), c = domeAt(i, 0.97, k, 0.26), L = Math.hypot(a[0] - c[0], a[2] - c[2]);
      coolantMain(p, [a, c], r, { brackets: [0.55, L * 0.36, L * 0.64, L - 0.55], wall: { toward: unit([out[0], Math.tan(k * Math.PI / 2) * 0.6, out[2]]), reach: 0.24 }, every: 3.1, far: true });
    }
    // Two gold lines to a bay climb beside its ribs and step across to the hoops.
    for (const s of [0, 1]) {
      const u = s ? 0.925 : 0.075;
      goldLine(p, Array.from({ length: 9 }, (_, j) => domeAt(i, u, 0.02 + j * 0.107, 0.1)), 0.036, { every: 1.7, wall: { toward: out, reach: 0.09 } });
    }
  });
  // The collar: a deep pearl ring, stepped inside.
  p.add('pearl', turn(([[COLLAR + 0.42, y + 0.3], [COLLAR + 0.42, y - 0.04], [COLLAR + 0.32, y - 0.14], [EYE + 0.2, y - 0.14], [EYE + 0.1, y - 0.02], [EYE + 0.1, y + 0.3], [EYE, y + 0.42], [EYE, y + 1.5]] as V2[]).reverse(), 72).translate(0, 0, AC), {});
  p.place(b, [0, 0, 0]);
  const stars = new THREE.CircleGeometry(EYE + 0.2, 48); stars.rotateX(Math.PI / 2); stars.translate(0, y + 1.4, AC); b.raw(STARS, stars);
  b.derive(STARS, 'sky', (m) => { const near = (m as unknown as THREE.MeshBasicMaterial).clone(); near.color.set(0.72, 0.95, 1.9).multiplyScalar(1.7); near.fog = false; return near as unknown as THREE.MeshStandardMaterial; });
}

/** Ten ribs. Eight have a flat post under them, down both storeys to the floor; two stand on short brackets, clear of the rooms next door, whose roofs end at the cornice. */
function ribs(b: LevelBuilder) {
  RIBS.forEach(([x, z]) => {
    const r = Math.hypot(x, z), yaw = Math.atan2(-x, -z), p = new Part(), n = 18;
    const line = Array.from({ length: n + 1 }, (_, k): V2 => { const d = dome(k / n); return [0.02 + (r - COLLAR) * d.in, d.y]; });
    p.merge(vaultRib(line, { width: 1.02, depth: 0.78, cast: true, socket: null, splices: [3.4, 8.2, 13.2] }));
    // The casting where rib, post and cornice meet.
    p.add('pearlCool', box(1.14, 0.8, 0.95, 0.06).translate(0, SPRING, 0.36), {});
    p.add('plum', box(1.22, 0.12, 1.03, 0.03).translate(0, SPRING - 0.44, 0.36), {});
    if (Math.abs(z) < 1) p.add('pearlCool', turn([[0, -0.5], [0.16, -0.46], [0.3, -0.26], [0.42, -0.02]], 24).translate(0, SPRING - 0.48, 0.36), {});
    p.place(b, [x, 0, AC + z], yaw);
    if (Math.abs(z) < 1) return;
    // Its post stands flat on the wall below, clear of the walk, and leans in under the casting.
    // The two beside the board are dark: nothing pale may stand next to it.
    const board = z < -19, side = Math.abs(z) < 15, out = side ? 20 - Math.abs(x) : 0;
    vaultRib([[0, z < -19 ? 1.2 : 0], [0, 9.4], ...Array.from({ length: 8 }, (_, k): V2 => { const t = (k + 1) / 8; return [out * t * t, 9.4 + (SPRING - 0.5 - 9.4) * t]; })], { width: 0.74, depth: 0.15, splices: [1.9, 4.6], paint: board ? 'steelDark' : 'pearl' })
      .place(b, side ? [Math.sign(x) * 20, 0, AC + z] : [x, 0, AC + z], side ? -Math.sign(x) * Math.PI / 2 : z > 0 ? Math.PI : 0);
  });
}

/** Where the stays are made fast to the ribs. */
const STAY = 17.6;
/** HALCYON's white ring hangs in four slim stays, where a hub and eight black girders used to hold it. The ring itself is hers. */
function ring(b: LevelBuilder) {
  const p = new Part(), y = 13.24;
  p.add('pearl', turn([[1.9, y], [2.56, y], [2.62, y + 0.05], [2.62, y + 0.26], [2.5, y + 0.36], [2.02, y + 0.36], [1.9, y + 0.26], [1.9, y]], 64).translate(0, 0, AC), {});
  for (const [x, z] of [1, 4, 6, 9].map((i) => RIBS[i]!)) {
    const r = Math.hypot(x, z), at = (d: number, h: number): V3 => [x / r * d, h, AC + z / r * d];
    p.add('steelDark', tube([at(2.6, y + 0.18), at(r - 1.0, STAY)], 0.035, 8, { swap: true }), { fine: 0.035 });
    for (const [a, c] of [[at(2.45, y + 0.12), at(3.1, y + 0.36)], [at(r - 1.7, STAY - 0.2), at(r - 0.9, STAY + 0.03)]] as const) p.add('pearlCool', tube([a, c], 0.085, 10, { swap: true, caps: true }), {});
  }
  p.place(b, [0, 0, 0]);
}
/** A point on the stay that goes to rib `i`, `r` metres from the middle: what hangs from one. */
export const stayAt = (i: number, r: number): V3 => { const [x, z] = RIBS[i]!, R = Math.hypot(x, z); return [x / R * r, 13.42 + (r - 2.6) / (R - 3.6) * (STAY - 13.42), AC + z / R * r]; };
