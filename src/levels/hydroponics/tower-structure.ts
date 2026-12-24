import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cyl } from '../../render/models';
import { along, box as kitBox, rod as kitRod, tube } from '../kit/shape';
import { noteRun, Pipe } from '../kit/pipes';
import { hallIceCluster } from './grow-tower';
import { railToFreeze } from './tower-late-ice';

export const HULL = 'tower-shell', FLOOR = 'tower-deck-floor', STEEL = 'tower-steel', SILVER = 'tower-silver';
export const DARK = 'tower-dark', SAGE = 'farmSage';
/** The hull's frames: sage webs with pale, frosted faces. Drawn only inside `hallSkin`. */
export const FRAME = 'hall-frame', PALE = 'hall-pale';
export const COLD = 0xe6edf4, AMBER = 0xffba67;

export function box(b: LevelBuilder, mat: string, size: V3, pos: V3, bevel = 0, yaw = 0) {
  const geometry = bevel ? kitBox(...size, bevel) : new THREE.BoxGeometry(...size);
  b.geo(mat, at(geometry, ...pos, 0, yaw));
}

/** A round bar between two points. */
export const rod = (a: V3, end: V3, r: number, seg = 8) =>
  along(kitRod(r, Math.hypot(end[0] - a[0], end[1] - a[1], end[2] - a[2]), seg), a, end);

/** A service pipe: a round bar whose ends `tests/pipe-ends.test.ts` checks. */
export function service(b: LevelBuilder, mat: string, line: V3[], r: number, seg = 12, sweep = 2.2) {
  const points = line.length > 2 ? new Pipe(line, r, sweep).points : line;
  b.geo(mat, points.length > 2 ? tube(points, r, seg, { swap: true }) : rod(points[0]!, points[1]!, r, seg));
  noteRun(b, points, r);
}

/** Where a service pipe goes into a wall: a bolted plate on the wall and a packed gland round the pipe. `out` points along
 * the pipe into the room, and `at` is on the wall's face. */
export function gland(b: LevelBuilder, at: V3, out: V3, r: number, plate = r * 1.5 + 0.06) {
  const v = new THREE.Vector3(...out).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
  const set = (g: THREE.BufferGeometry) => g.applyQuaternion(q).translate(...at);
  b.geo(STEEL, set(cyl(plate, 0.036, 20).translate(0, 0.012, 0)));
  b.geo(DARK, set(cyl(r * 1.18 + 0.022, 0.075, 16).translate(0, 0.045, 0)));
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * Math.PI / 3, R = (plate + r * 1.18 + 0.022) / 2;
    b.geo(SILVER, set(cyl(0.013, 0.02, 6).translate(Math.cos(a) * R, 0.036, Math.sin(a) * R)));
  }
}
/** A bolted pair of flanges round a service pipe. */
export function coupling(b: LevelBuilder, at: V3, along: V3, r: number) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...along).normalize());
  for (const [R, h, y, mat] of [[r * 1.36 + 0.016, 0.024, -0.016, DARK], [r * 1.36 + 0.016, 0.024, 0.016, DARK], [r * 1.16 + 0.008, 0.1, 0, STEEL]] as const) {
    b.geo(mat, cyl(R, h, 16).translate(0, y, 0).applyQuaternion(q).translate(...at));
  }
}

export function beam(b: LevelBuilder, a: V3, end: V3, width: number, depth: number, material: string, solid = false) {
  const start = new THREE.Vector3(...a), finish = new THREE.Vector3(...end);
  const line = finish.clone().sub(start);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(start, finish, new THREE.Vector3(0, 1, 0)));
  const mid = start.addScaledVector(line, 0.5);
  const geometry = new THREE.BoxGeometry(width, depth, line.length()).applyQuaternion(q).translate(mid.x, mid.y, mid.z);
  b.geo(material, geometry);
  if (solid) b.physics.addStaticBox(mid, new THREE.Vector3(width / 2, depth / 2, line.length() / 2), q);
}

/** `solid` gives it a collider: bodies stop at it and can jump it, shots pass between the bars. */
export function guardrail(b: LevelBuilder, a: V3, end: V3, solid = false) {
  railToFreeze(b, a, end);
  const dx = end[0] - a[0], dy = end[1] - a[1], dz = end[2] - a[2];
  const run = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
  const point = (t: number, h: number): V3 => [a[0] + dx * t, a[1] + dy * t + h, a[2] + dz * t];
  const bays = Math.ceil(run / 2.36);
  const inset = Math.min(0.10 / run, 0.2);
  for (const [h, r, mat] of [[1.08, 0.034, DARK], [0.54, 0.02, DARK], [0.12, 0.02, DARK]] as const) {
    b.geo(mat, rod(point(inset, h), point(1 - inset, h), r, 8));
  }
  for (const t of [inset, 1 - inset]) {
    b.geo(DARK, rod(point(t, 0.95), point(t, 1.08), 0.034, 8));
    // The end cap encloses the post's silver cap, 1 cm clear on every face.
    box(b, DARK, [0.092, 0.11, 0.092], point(t, 1.035), 0.012, yaw);
  }
  for (let i = 0; i <= bays; i++) {
    const t = THREE.MathUtils.lerp(inset, 1 - inset, i / bays);
    box(b, DARK, [0.05, 1.01, 0.07], point(t, 0.533), 0.01, yaw); // its foot is inside the base plate
    box(b, STEEL, [0.15, 0.03, 0.16], point(t, 0.0155), 0.008, yaw);
    box(b, STEEL, [0.08, 0.07, 0.085], point(t, 1.045), 0.01, yaw);
  }
  if (solid) {
    // On a stair it stops short at both ends, so a tight turn on to the landing doesn't catch on the end post.
    const short = (1 - run / Math.hypot(run, dy)) / 2;
    b.physics.addRail(new THREE.Vector3(...point(short, 0)), new THREE.Vector3(...point(1 - short, 0)), 1.1, 0.0475);
  }
}

/** A fitted grate between two matching edges. Bearing bars actually span the opening. */
export function grateSpan(b: LevelBuilder, a: V3, end: V3, c: V3, d: V3, truss = true) {
  const left = (t: number): V3 => [THREE.MathUtils.lerp(a[0], end[0], t), a[1], THREE.MathUtils.lerp(a[2], end[2], t)];
  const right = (t: number): V3 => [THREE.MathUtils.lerp(c[0], d[0], t), c[1], THREE.MathUtils.lerp(c[2], d[2], t)];
  const length = Math.hypot(end[0] - a[0], end[2] - a[2]);
  const y = a[1];
  // Over the channel you look up through it at a slant: wider mesh, shallower bars.
  const mesh = truss ? 0.11 : 0.16, deep = truss ? 0.032 : 0.018;
  const members = Math.ceil(length / mesh);
  const width = Math.hypot(a[0] - c[0], a[2] - c[2]);
  for (let i = 0; i < members; i++) {
    const t = (i + 0.5) / members, l = left(t), r = right(t);
    beam(b, [l[0], y - deep / 2, l[2]], [r[0], y - deep / 2, r[2]], 0.02, deep, DARK);
  }
  const cross = Math.ceil(width / mesh);
  for (let i = 1; i < cross; i++) {
    const t = i / cross;
    beam(b, [THREE.MathUtils.lerp(a[0], c[0], t), y - 0.022, THREE.MathUtils.lerp(a[2], c[2], t)],
      [THREE.MathUtils.lerp(end[0], d[0], t), y - 0.022, THREE.MathUtils.lerp(end[2], d[2], t)], 0.016, deep * 0.6, DARK);
  }
  for (const [start, finish] of [[a, end], [c, d]]) {
    beam(b, [start[0], y - 0.075, start[2]], [finish[0], y - 0.075, finish[2]], 0.16, 0.15, truss ? SILVER : DARK);
    if (truss) beam(b, [start[0], y - 0.60, start[2]], [finish[0], y - 0.60, finish[2]], 0.14, 0.23, STEEL);
  }
  const bays = Math.ceil(length / 2.55);
  for (let i = 0; i <= bays; i++) {
    const t = i / bays, l = left(t), r = right(t);
    beam(b, [l[0], y - 0.092, l[2]], [r[0], y - 0.092, r[2]], 0.104, 0.18, truss ? SILVER : DARK);
    if (!truss || i === bays) continue;
    const nextL = left((i + 1) / bays), nextR = right((i + 1) / bays);
    for (const [start, end] of [[l, nextL], [r, nextR]]) {
      const h = i % 2 ? 0.13 : 0.59, other = i % 2 ? 0.59 : 0.13;
      beam(b, [start[0], y - h, start[2]], [end[0], y - other, end[2]], 0.088, 0.128, STEEL);
      box(b, STEEL, [0.17, 0.48, 0.14], [start[0], y - 0.37, start[2]]);
    }
    beam(b, [l[0], y - 0.48, l[2]], [nextR[0], y - 0.48, nextR[2]], 0.072, 0.11, STEEL);
    if (i % 3 !== 1) hallIceCluster(b, [l[0], y - 0.21, l[2]], [nextL[0], y - 0.21, nextL[2]], 910 + i, 0.86);
    if (i % 3 !== 2) hallIceCluster(b, [r[0], y - 0.21, r[2]], [nextR[0], y - 0.21, nextR[2]], 716 + i, 0.70);
  }
}

export interface Fixture {
  /** Centre of the face it mounts to. */
  at: V3;
  /** The way it shines, and its long axis (unit, square to each other). */
  face: V3; along: V3;
  /** Lens length and width. */
  size: [number, number];
  /** Draws the emitter in its material. */
  emit: (g: THREE.BufferGeometry) => void;
  housing?: string;
  /** Hang the fixture this far off its mount on two rods. */
  drop?: number;
  lamp?: [color: number, intensity: number, distance: number];
}

/** A recessed light: a housing pan and rim, a ribbed lens inside the rim, and the emitter set into the lens, all
 * behind the rim's face. The lamp sits just in front of the lens, so the light comes out of the fixture. */
export function lightFixture(b: LevelBuilder, f: Fixture) {
  const [length, width] = f.size, rim = 0.03, pan = 0.03, depth = 0.07, drop = f.drop ?? 0;
  const out = new THREE.Vector3(...f.face).normalize(), along = new THREE.Vector3(...f.along).normalize();
  const toMount = out.clone().negate();
  const basis = new THREE.Matrix4().makeBasis(along, toMount, along.clone().cross(toMount));
  const origin = new THREE.Vector3(...f.at).addScaledVector(out, drop);
  const place = (g: THREE.BufferGeometry) => g.applyMatrix4(basis).translate(origin.x, origin.y, origin.z);
  const part = (mat: string, w: number, h: number, d: number, x: number, y: number, z: number) =>
    b.geo(mat, place(new THREE.BoxGeometry(w, h, d).translate(x, y, z)));
  const housing = f.housing ?? DARK;
  part(housing, length + 2 * rim, pan, width + 2 * rim, 0, -pan / 2, 0);
  for (const s of [-1, 1]) {
    part(housing, length + 2 * rim, depth, rim, 0, -pan - depth / 2, s * (width + rim) / 2);
    part(housing, rim, depth, width, s * (length + rim) / 2, -pan - depth / 2, 0);
  }
  // The lens is let into the pan and the rim, and the emitter into the lens, 4 cm behind the rim's face.
  part('farmDiffuser', length + 0.01, 0.028, width + 0.01, 0, -pan - 0.009, 0);
  f.emit(place(new THREE.BoxGeometry(length - 0.1, 0.012, width * 0.55).translate(0, -pan - 0.027, 0)));
  if (drop > 0.02) for (const s of [-0.36, 0.36]) {
    b.geo(DARK, place(rod([s * length, 0, 0], [s * length, drop + 0.02, 0], 0.012, 6)));
    b.geo(DARK, place(new THREE.BoxGeometry(0.06, 0.02, 0.05).translate(s * length, drop, 0)));
  }
  if (f.lamp) {
    const p = origin.clone().addScaledVector(out, pan + depth + 0.06);
    b.lamp([p.x, p.y, p.z], ...f.lamp);
  }
}
