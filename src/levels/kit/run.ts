// Turning a room's outline into walls to build on: each edge as a straight run with the room on its +z side, cut
// round its doorways. In a run's own space x goes along the wall, y is world height and z comes into the room, with
// z = 0 on the blockout's wall face.
import * as THREE from 'three';
import type { Outline } from '../shared/blockout';
import type { V3 } from './shape';

/** As `blockWalls` takes them: where along which edge, how wide, and its height range. */
export interface Opening { edge: number; along: number; width: number; bottom: number; top: number; /** No doorway trim: a pipe goes through, and whoever draws it covers the edge. */ bare?: boolean }
/** The blockout's walls are 0.32 thick and centred on the outline. */
export const WALL_FACE = 0.16;

export interface Run {
  /** Which edge of the outline. */
  edge: number;
  length: number;
  /** Turn about y that lays x along the wall. */
  yaw: number;
  matrix: THREE.Matrix4;
  /** Doorways, in this run's x. */
  gaps: { from: number; to: number; bottom: number; top: number; bare?: boolean }[];
  /** Corner turn at each end, radians: positive is an inside corner. */
  turn: [number, number];
  /** World point for a place on this run. */
  at(x: number, y: number, z: number): V3;
}

const signedArea = (o: Outline) => o.reduce((s, [x, z], i) => { const [a, c] = o[(i + 1) % o.length]!; return s + x * c - a * z; }, 0) / 2;

export interface RunOptions {
  /** A polyline, not a closed room. */
  open?: boolean;
  /** Build on the far side: the outside of a drum or a casing. */
  outside?: boolean;
  openings?: Opening[];
  /** Metres from the outline to the face. 0 for things the blockout drew at true size. */
  face?: number;
  skip?: number[];
}
/** The outline's edges as runs, in the outline's order. */
export function runs(outline: Outline, o: RunOptions = {}): Run[] {
  const n = outline.length, face = o.face ?? WALL_FACE, count = o.open ? n - 1 : n, out: Run[] = [];
  // Which way round the points go decides which side of an edge the room is on.
  const flip = (o.open ? true : signedArea(outline) > 0) === !!o.outside;
  const dirOf = (i: number) => { const [ax, az] = outline[(i + n) % n]!, [bx, bz] = outline[(i + 1 + n) % n]!, l = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / l, (bz - az) / l] as const; };
  const bend = (i: number, j: number) => { const a = dirOf(i), b = dirOf(j); return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) * (flip ? -1 : 1); };
  for (let i = 0; i < count; i++) {
    if (o.skip?.includes(i)) continue;
    const from = outline[flip ? (i + 1) % n : i]!, to = outline[flip ? i : (i + 1) % n]!;
    const dx = to[0] - from[0], dz = to[1] - from[1], length = Math.hypot(dx, dz), ux = dx / length, uz = dz / length;
    const yaw = -Math.atan2(uz, ux), matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(from[0] - uz * face, 0, from[1] + ux * face);
    const gaps = (o.openings ?? []).filter((p) => p.edge === i).map((p) => {
      const x = flip ? length - p.along : p.along;
      return { from: x - p.width / 2, to: x + p.width / 2, bottom: p.bottom, top: p.top, bare: p.bare };
    }).sort((a, b) => a.from - b.from);
    const before = o.open && i === 0 ? 0 : bend(i - 1, i), after = o.open && i === count - 1 ? 0 : bend(i, i + 1);
    out.push({
      edge: i, length, yaw, matrix, gaps, turn: flip ? [after, before] : [before, after],
      at: (x, y, z) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(matrix); return [p.x, p.y, p.z]; },
    });
  }
  return out;
}

/** Points on a circle's arc as an outline, for curved walls. Angles in radians, x = cos, z = sin. */
export const arc = (cx: number, cz: number, r: number, from: number, to: number, step = 0.6): Outline => {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) * r / step));
  return Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = from + (to - from) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
};

/** Parts of 0..length by lo..hi that no gap touches: full-height spans between gaps, then what is above and below each. */
export function spans(length: number, lo: number, hi: number, gaps: Run['gaps'], margin = 0) {
  const out: { x0: number; x1: number; y0: number; y1: number; beside: boolean }[] = [];
  let x = 0;
  for (const g of gaps) {
    const a = Math.max(0, g.from - margin), b = Math.min(length, g.to + margin);
    if (a - x > 0.02) out.push({ x0: x, x1: a, y0: lo, y1: hi, beside: x > 0 });
    if (g.top + margin < hi - 0.02) out.push({ x0: a, x1: b, y0: g.top + margin, y1: hi, beside: true });
    if (g.bottom - margin > lo + 0.02) out.push({ x0: a, x1: b, y0: lo, y1: g.bottom - margin, beside: true });
    x = b;
  }
  if (length - x > 0.02) out.push({ x0: x, x1: length, y0: lo, y1: hi, beside: x > 0 });
  return out;
}
