import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { QUILT_PITCH } from '../../render/materials/recipes-farm';
import { DRUM, GARDEN_PORTAL, HALL_FLOOR, RIBS } from './tower-layout';
import { FRAME, PALE, SILVER, STEEL, beam } from './tower-structure';
import { fringe } from '../kit/ice';
import { Part, hash, pick } from '../kit/paint';
import { crop, quilt, surface } from '../kit/surface';

// The garden drum's quilted foil is laid out on one grid of welded hems. Every edge of the foil,
// every strap, belt, plate and bracket lands on a hem, so no member crosses a puffed face.

const ARC = DRUM.reduce<number[]>((sums, [x, z], i) => {
  if (i) sums.push(sums[i - 1]! + Math.hypot(x - DRUM[i - 1]![0], z - DRUM[i - 1]![1]));
  return sums;
}, [0]);
export const DRUM_LENGTH = ARC[ARC.length - 1]!;
/** Whole foil cells round the curve, so both ends finish on a hem. The door centre falls on seam 18. */
export const QUILT_COLUMNS = 36, QUILT_ROWS = 16;
export const COLUMN = DRUM_LENGTH / QUILT_COLUMNS;
/** The top hem meets the vault where it springs from the drum, 22 m up. */
export const QUILT_BASE = HALL_FLOOR + 22 - QUILT_ROWS * QUILT_PITCH;
export const seamS = (k: number) => k * COLUMN;
export const seamY = (k: number) => QUILT_BASE + k * QUILT_PITCH;
/** Foil lift off the hull at a hem and at the crown of a cell. */
const HEM = 0.131, PUFF = 0.176;
/** Members sit in the hems and stand proud of the crowns. Plates finish at the crowns. */
const BACK = 0.12, FRONT = 0.36, PLATE = 0.30;

function drumNormal(i: number): [number, number] {
  const [ax, az] = DRUM[Math.max(0, i - 1)]!, [bx, bz] = DRUM[Math.min(DRUM.length - 1, i + 1)]!;
  const length = Math.hypot(bx - ax, bz - az);
  return [-(bz - az) / length, (bx - ax) / length];
}

/** Position, inward normal and tangent at arc length `s`, interpolated exactly as the foil is. */
export function drumFrame(s: number) {
  s = THREE.MathUtils.clamp(s, 0, DRUM_LENGTH);
  let i = 1;
  while (i < DRUM.length - 1 && ARC[i]! < s) i++;
  const t = (s - ARC[i - 1]!) / (ARC[i]! - ARC[i - 1]!);
  const [x, z] = DRUM[i - 1]!, [x2, z2] = DRUM[i]!;
  const [nx, nz] = drumNormal(i - 1), [nx2, nz2] = drumNormal(i);
  return {
    p: new THREE.Vector3(THREE.MathUtils.lerp(x, x2, t), 0, THREE.MathUtils.lerp(z, z2, t)),
    n: new THREE.Vector3(THREE.MathUtils.lerp(nx, nx2, t), 0, THREE.MathUtils.lerp(nz, nz2, t)),
    t: new THREE.Vector3(x2 - x, 0, z2 - z).normalize(),
  };
}
export function drumPoint(s: number, lift: number, y: number) {
  const f = drumFrame(s);
  return f.p.addScaledVector(f.n, lift).setY(y);
}
/** Arc length where the drum crosses `x` (x falls along the curve). */
export function drumS(x: number) {
  for (let i = 1; i < DRUM.length; i++) {
    const a = DRUM[i - 1]![0], b = DRUM[i]![0];
    if ((a - x) * (b - x) <= 0) return ARC[i - 1]! + (a - x) / (a - b) * (ARC[i]! - ARC[i - 1]!);
  }
  return -1;
}

/** Cells [c0, c1) × [r0, r1) where the foil gives way to a steel plate. */
export type Cells = [c0: number, c1: number, r0: number, r1: number];
const inside = ([c0, c1, r0, r1]: Cells, c: number, r: number) => c >= c0 && c < c1 && r >= r0 && r < r1;

/** The deck landing meets the drum on a kick band, and the airlock and its service port sit in a hard collar. */
const LANDING: Cells = [14, 22, 3, 4], COLLAR: Cells = [16, 22, 4, 7];
/** The supply pipe rides a strut on seam 12 and turns into the drum through a plate on seam 14. */
export const PIPE_SEAM = 12, PIPE_RADIUS = 0.75;
const PIPE_PLATE: Cells = [11, 13, 13, 15];
const PIPE_LIFT = FRONT + 0.06 + PIPE_RADIUS;
const pipeAxis = drumPoint(seamS(PIPE_SEAM), PIPE_LIFT, 0);
export const PIPE_X = pipeAxis.x, PIPE_Z = pipeAxis.z;
/** The riser's top bend: it rises one row, then runs back into the drum. */
export const PIPE_TOP = seamY(13), PIPE_BEND = QUILT_PITCH, PIPE_REACH = PIPE_LIFT - (BACK + PLATE) / 2;
const pipeInward = drumFrame(seamS(PIPE_SEAM)).n.normalize().negate();
export const PIPE_TURN = Math.atan2(pipeInward.x, pipeInward.z);
export const pipeSleeve = () => drumPoint(seamS(PIPE_SEAM), PLATE, seamY(14));

/** The ribs that come down on the drum stand on columns, each on a steel pilaster cut to whole cells. */
export const RIB_COLUMN: [w: number, h: number, d: number] = [1.46, 9.0, 0.76];
/** Where a rib's column stands: its back on the pilaster face, centred on the rib, square to the drum. */
function ribColumnAt(x: number) {
  let s = drumS(x);
  for (let i = 0; i < 4; i++) {
    const f = drumFrame(s), centre = f.p.addScaledVector(f.n, PLATE + RIB_COLUMN[2] / 2);
    s -= (centre.x - x) / f.t.x;
  }
  const f = drumFrame(s), n = f.n.clone().normalize();
  return { s, pos: f.p.addScaledVector(f.n, PLATE + RIB_COLUMN[2] / 2), yaw: Math.atan2(n.x, n.z) };
}
export const drumRibs = RIBS.map((x) => ({ x, wall: drumS(x), ...ribColumnAt(x) }))
  .filter(({ wall }) => wall > 1 && wall < DRUM_LENGTH - 1);
const PILASTERS: Cells[] = drumRibs.map(({ s, wall }) => {
  // Cover the column's back and the rib's bottom flange where it meets the drum.
  const from = Math.min(s - RIB_COLUMN[0] / 2, wall - 0.56) - 0.02, to = Math.max(s + RIB_COLUMN[0] / 2, wall + 0.56) + 0.02;
  return [Math.floor(from / COLUMN), Math.ceil(to / COLUMN), 9, QUILT_ROWS];
});
const PLATES: Cells[] = [LANDING, COLLAR, PIPE_PLATE, ...PILASTERS];

/** Rows with a belt round the drum. */
const BELTS = [3, 7, 11];
/** The foil's surface: along the curve, up from its lowest hem, on the same frames as everything fixed to it. */
const FOIL = surface(DRUM_LENGTH, QUILT_ROWS * QUILT_PITCH,
  (s, t) => drumPoint(s, HEM - 0.02, QUILT_BASE + t).toArray(), (s) => drumFrame(s).n.toArray());

/** A solid that follows the drum from s0 to s1, between two lifts off the hull. The back stays open against it. */
export function drumBand(s0: number, s1: number, y0: number, y1: number, lift0: number, lift1: number) {
  const stations = [s0, ...ARC.filter((s) => s > s0 + 0.001 && s < s1 - 0.001), s1].map(drumFrame);
  const position: number[] = [], normal: number[] = [];
  const quad = (corners: THREE.Vector3[], normals: THREE.Vector3[]) => {
    const [a, b, c] = corners as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const facing = b.clone().sub(a).cross(c.clone().sub(a)).dot(normals[0]!) >= 0;
    const order = facing ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of order) {
      position.push(corners[k]!.x, corners[k]!.y, corners[k]!.z);
      normal.push(normals[k]!.x, normals[k]!.y, normals[k]!.z);
    }
  };
  const at = (f: ReturnType<typeof drumFrame>, lift: number, y: number) => f.p.clone().addScaledVector(f.n, lift).setY(y);
  const up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1]!, b = stations[i]!;
    const na = a.n.clone().normalize(), nb = b.n.clone().normalize();
    quad([at(a, lift1, y0), at(b, lift1, y0), at(b, lift1, y1), at(a, lift1, y1)], [na, nb, nb, na]);
    quad([at(a, lift0, y1), at(a, lift1, y1), at(b, lift1, y1), at(b, lift0, y1)], [up, up, up, up]);
    quad([at(a, lift0, y0), at(b, lift0, y0), at(b, lift1, y0), at(a, lift1, y0)], [down, down, down, down]);
  }
  for (const [f, sign] of [[stations[0]!, -1], [stations[stations.length - 1]!, 1]] as const) {
    const side = f.t.clone().multiplyScalar(sign);
    quad([at(f, lift0, y0), at(f, lift1, y0), at(f, lift1, y1), at(f, lift0, y1)], [side, side, side, side]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  return g;
}

/** Spans of [0, max] left after removing the given intervals. */
function spans(max: number, blocked: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  for (const [a, b] of [...blocked].sort((p, q) => p[0] - q[0])) {
    if (a > from) out.push([from, a]);
    from = Math.max(from, b);
  }
  if (from < max) out.push([from, max]);
  return out;
}

/** A run of plate, cut round the garden hatch. The frame covers the cut. */
function plateBand(s0: number, s1: number, y0: number, y1: number, lift0: number, lift1: number) {
  const left = drumS(GARDEN_PORTAL.x + GARDEN_PORTAL.w / 2), right = drumS(GARDEN_PORTAL.x - GARDEN_PORTAL.w / 2);
  const { sill, top } = GARDEN_PORTAL;
  if (s1 <= left || s0 >= right || y1 <= sill || y0 >= top) return [drumBand(s0, s1, y0, y1, lift0, lift1)];
  const pieces = [[s0, left, y0, y1], [right, s1, y0, y1], [Math.max(s0, left), Math.min(s1, right), y0, sill], [Math.max(s0, left), Math.min(s1, right), top, y1]];
  return pieces.filter(([a, c, lo, hi]) => c! - a! > 0.001 && hi! - lo! > 0.001).map(([a, c, lo, hi]) => drumBand(a!, c!, lo!, hi!, lift0, lift1));
}

export function buildSilverWall(b: LevelBuilder) {
  const foil = new Part();
  // One bay at a time, between the straps and the belts. Where nothing is let into a bay its pads may be larger, so the
  // wall was quilted by hand and not stamped.
  const rows = [0, ...BELTS, QUILT_ROWS];
  for (let c = 0; c < QUILT_COLUMNS; c += 3) for (let k = 1; k < rows.length; k++) {
    const r0 = rows[k - 1]!, r1 = rows[k]!, whole = !PLATES.some(([p0, p1, q0, q1]) => p0 < c + 3 && p1 > c && q0 < r1 && q1 > r0), lot = hash(c, k, 9);
    const bay = crop(FOIL, c * COLUMN, (c + 3) * COLUMN, r0 * QUILT_PITCH, r1 * QUILT_PITCH);
    quilt(foil, bay, {
      cell: whole ? COLUMN * (lot < 0.45 ? 3 : 1.5) : (COLUMN + QUILT_PITCH) / 2, tall: whole ? QUILT_PITCH * 1.4 : undefined, grid: whole && lot < 0.45 ? 10 : 8, paint: 'quiltBelly', puff: PUFF * (whole ? lot < 0.45 ? 2.1 : 1.6 : 1) * pick(0.85, 1.15, c, k), crease: 0.5, seed: c * 5 + k, frost: k === 1 ? 0.16 : 0.08, strap: 1, rib: 0, frame: 'whiteCool',
      skip: whole ? undefined : (s0, s1, t0, t1) => PLATES.some((plate) => inside(plate, c + Math.floor((s0 + s1) / 2 / COLUMN), r0 + Math.floor((t0 + t1) / 2 / QUILT_PITCH))),
    });
  }
  // Cold drains down the wall and settles: hoarfrost thickens on the low belts, and what melted once hangs from them.
  for (let i = 0; i < QUILT_COLUMNS; i++) for (const r of [1, 3, 7, 11]) {
    if (hash(i, r, 3) > (r < 4 ? 0.6 : 0.35) || PLATES.some((plate) => inside(plate, i, r - 1))) continue;
    const y = seamY(r) - (r === 1 ? 0.04 : 0.07), at = (k: number) => drumPoint(seamS(i + k), r === 1 ? HEM + 0.05 : FRONT - 0.01, y).toArray();
    fringe(foil, at(pick(0.05, 0.3, i, r)), at(pick(0.6, 0.95, i, r, 1)), { max: pick(0.16, 0.5, i, r, 2), density: 7, seed: i * 17 + r, cover: 0.7, far: r > 4 });
  }
  foil.place(b, [0, 0, 0]);
  const steel = (g: THREE.BufferGeometry) => b.geo(PALE, g), plate = (g: THREE.BufferGeometry) => b.geo(FRAME, g);

  // Plinth at the deck and a cove where the foil meets the vault. Both stand proud of the straps they receive.
  steel(drumBand(0, DRUM_LENGTH, HALL_FLOOR + 0.002, seamY(0) + 0.07, 0.10, FRONT + 0.03));
  steel(drumBand(0, DRUM_LENGTH, seamY(QUILT_ROWS) - 0.13, seamY(QUILT_ROWS) + 0.05, 0.10, FRONT + 0.03));

  // Hard plates where the foil stops, edged with flat bar on their hems.
  for (const [c0, c1, r0, r1] of PLATES) {
    plateBand(seamS(c0), seamS(c1), seamY(r0), seamY(r1), BACK, PLATE).forEach(plate);
    for (const c of [c0, c1]) steel(drumBand(seamS(c) - 0.035, seamS(c) + 0.035, seamY(r0), seamY(r1), BACK, PLATE + 0.03));
    for (const r of [r0, r1]) plateBand(seamS(c0), seamS(c1), seamY(r) - 0.035, seamY(r) + 0.035, BACK, PLATE + 0.03).forEach(steel);
  }

  // Vertical straps every third hem, belts on three rows. A member stops where a plate takes over.
  const straps = Array.from({ length: QUILT_COLUMNS / 3 + 1 }, (_, i) => i * 3);
  const strapRows = (k: number) => spans(QUILT_ROWS, PLATES.filter(([c0, c1]) => c0 < k && k < c1).map(([, , r0, r1]) => [r0, r1]));
  for (const k of straps) {
    const w = k === PIPE_SEAM ? 0.18 : 0.112;
    const s0 = k === 0 ? 0 : k === QUILT_COLUMNS ? DRUM_LENGTH - w : seamS(k) - w / 2;
    for (const [r0, r1] of strapRows(k)) steel(drumBand(s0, s0 + w, seamY(r0), seamY(r1), BACK, FRONT));
  }
  for (const r of BELTS) {
    const open = spans(QUILT_COLUMNS, PLATES.filter(([, , r0, r1]) => r0 < r && r < r1).map(([c0, c1]) => [c0, c1]));
    for (const [c0, c1] of open) steel(drumBand(seamS(c0), seamS(c1), seamY(r) - 0.07, seamY(r) + 0.07, BACK, FRONT));
    // Clamp plates where a strap crosses a belt.
    for (const k of straps) {
      if (!open.some(([c0, c1]) => k >= c0 && k <= c1) || !strapRows(k).some(([r0, r1]) => r >= r0 && r <= r1)) continue;
      const s = THREE.MathUtils.clamp(seamS(k), 0.14, DRUM_LENGTH - 0.14);
      b.geo(SILVER, drumBand(s - 0.14, s + 0.14, seamY(r) - 0.11, seamY(r) + 0.11, FRONT - 0.005, FRONT + 0.035));
    }
  }
  pipeSupports(b);
}

/** Clevis clamps from the strut on the pipe's hem to the riser, one on each of three rows. */
function pipeSupports(b: LevelBuilder) {
  const s = seamS(PIPE_SEAM), f = drumFrame(s), n = f.n.clone().normalize();
  const axis = new THREE.Vector3(PIPE_X, 0, PIPE_Z);
  for (const row of [2, 6, 10]) {
    const y = seamY(row);
    b.geo(STEEL, new THREE.CylinderGeometry(PIPE_RADIUS + 0.045, PIPE_RADIUS + 0.045, 0.12, 32).translate(PIPE_X, y, PIPE_Z));
    b.geo(STEEL, drumBand(s - 0.13, s + 0.13, y - 0.12, y + 0.12, FRONT - 0.005, PIPE_LIFT - PIPE_RADIUS + 0.12));
    for (const side of [-1, 1]) {
      const band = axis.clone().addScaledVector(n, -0.57 * (PIPE_RADIUS + 0.045)).addScaledVector(f.t, side * 0.82 * (PIPE_RADIUS + 0.045));
      const foot = f.p.clone().addScaledVector(f.n, FRONT - 0.01).addScaledVector(f.t, side * 0.08);
      beam(b, [band.x, y, band.z], [foot.x, y, foot.z], 0.07, 0.11, STEEL);
    }
    for (const dy of [-0.07, 0.07]) {
      const bolt = drumPoint(s, PIPE_LIFT - PIPE_RADIUS + 0.12, y + dy);
      b.geo(SILVER, new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8).rotateZ(Math.PI / 2)
        .applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-f.t.z, f.t.x))).translate(bolt.x, bolt.y, bolt.z));
    }
  }
}
