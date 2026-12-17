import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, rod } from '../../render/models';
import { hallIceCluster } from './grow-tower';

export const HULL = 'tower-shell', FLOOR = 'farmFloor', STEEL = 'tower-steel', SILVER = 'tower-silver';
export const DARK = 'tower-dark', SAGE = 'farmSage';
export const COLD = 0xe6edf4, AMBER = 0xffba67;

export function box(b: LevelBuilder, mat: string, size: V3, pos: V3, bevel = 0, yaw = 0) {
  const geometry = bevel ? cbox(...size, bevel) : new THREE.BoxGeometry(...size);
  b.geo(mat, at(geometry, ...pos, 0, yaw));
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

export function guardrail(b: LevelBuilder, a: V3, end: V3, solid = false) {
  const dx = end[0] - a[0], dy = end[1] - a[1], dz = end[2] - a[2];
  const run = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
  const point = (t: number, h: number): V3 => [a[0] + dx * t, a[1] + dy * t + h, a[2] + dz * t];
  const bays = Math.ceil(run / 2.36);
  const inset = Math.min(0.10 / run, 0.2);
  for (const [h, r, mat] of [[1.08, 0.043, SILVER], [0.54, 0.027, STEEL], [0.12, 0.027, DARK]] as const) {
    b.geo(mat, rod(point(inset, h), point(1 - inset, h), r, 8));
  }
  for (const t of [inset, 1 - inset]) {
    b.geo(SILVER, rod(point(t, 0.95), point(t, 1.08), 0.043, 8));
    // The end cap encloses the post's silver cap, 1 cm clear on every face.
    box(b, DARK, [0.125, 0.125, 0.125], point(t, 1.03), 0.012, yaw);
  }
  for (let i = 0; i <= bays; i++) {
    const t = THREE.MathUtils.lerp(inset, 1 - inset, i / bays);
    box(b, SAGE, [0.084, 1.035, 0.097], point(t, 0.52), 0.012, yaw);
    box(b, STEEL, [0.19, 0.055, 0.19], point(t, 0.028), 0.013, yaw);
    box(b, SILVER, [0.105, 0.09, 0.105], point(t, 1.04), 0.012, yaw);
  }
  if (solid) {
    const shape = new THREE.BoxGeometry(0.095, 1.12, run)
      .rotateX(-Math.atan2(dy, run)).rotateY(yaw).translate(...point(0.5, 0.54));
    b.physics.addStaticTrimesh(shape);
  }
}

/** A fitted grate between two matching edges. Bearing bars actually span the opening. */
export function grateSpan(b: LevelBuilder, a: V3, end: V3, c: V3, d: V3, truss = true) {
  const left = (t: number): V3 => [THREE.MathUtils.lerp(a[0], end[0], t), a[1], THREE.MathUtils.lerp(a[2], end[2], t)];
  const right = (t: number): V3 => [THREE.MathUtils.lerp(c[0], d[0], t), c[1], THREE.MathUtils.lerp(c[2], d[2], t)];
  const length = Math.hypot(end[0] - a[0], end[2] - a[2]);
  const y = a[1];
  const members = Math.ceil(length / 0.145);
  const width = Math.hypot(a[0] - c[0], a[2] - c[2]);
  for (let i = 0; i < members; i++) {
    const t = (i + 0.5) / members, l = left(t), r = right(t);
    beam(b, [l[0], y - 0.034, l[2]], [r[0], y - 0.034, r[2]], 0.034, 0.068, STEEL);
  }
  const cross = Math.ceil(width / 0.18);
  for (let i = 1; i < cross; i++) {
    const t = i / cross;
    beam(b, [THREE.MathUtils.lerp(a[0], c[0], t), y - 0.062, THREE.MathUtils.lerp(a[2], c[2], t)],
      [THREE.MathUtils.lerp(end[0], d[0], t), y - 0.062, THREE.MathUtils.lerp(end[2], d[2], t)], 0.026, 0.04, SILVER);
  }
  for (const [start, finish] of [[a, end], [c, d]]) {
    beam(b, [start[0], y - 0.075, start[2]], [finish[0], y - 0.075, finish[2]], 0.16, 0.15, SILVER);
    if (truss) beam(b, [start[0], y - 0.60, start[2]], [finish[0], y - 0.60, finish[2]], 0.14, 0.23, SAGE);
  }
  const bays = Math.ceil(length / 2.55);
  for (let i = 0; i <= bays; i++) {
    const t = i / bays, l = left(t), r = right(t);
    beam(b, [l[0], y - 0.092, l[2]], [r[0], y - 0.092, r[2]], 0.104, 0.18, SILVER);
    if (!truss || i === bays) continue;
    const nextL = left((i + 1) / bays), nextR = right((i + 1) / bays);
    for (const [start, end] of [[l, nextL], [r, nextR]]) {
      const h = i % 2 ? 0.13 : 0.59, other = i % 2 ? 0.59 : 0.13;
      beam(b, [start[0], y - h, start[2]], [end[0], y - other, end[2]], 0.088, 0.128, SAGE);
      box(b, STEEL, [0.17, 0.48, 0.14], [start[0], y - 0.37, start[2]]);
    }
    beam(b, [l[0], y - 0.48, l[2]], [nextR[0], y - 0.48, nextR[2]], 0.072, 0.11, STEEL);
    if (i % 3 !== 1) hallIceCluster(b, [l[0], y - 0.21, l[2]], [nextL[0], y - 0.21, nextL[2]], 910 + i, 0.86);
    if (i % 3 !== 2) hallIceCluster(b, [r[0], y - 0.21, r[2]], [nextR[0], y - 0.21, nextR[2]], 716 + i, 0.70);
  }
}
