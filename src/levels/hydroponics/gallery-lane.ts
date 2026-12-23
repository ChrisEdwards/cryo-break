// The gallery's own ruler. The lane bends, so nothing in it is square to the map: every frame, pipe, panel and plate is
// placed by how far it is along each wall. Both walls are the blockout's, with their corners rounded; frame lines join
// them at a steady pitch, straight across the way you walk.
import * as THREE from 'three';
import { DRUM_WALL, GALLERY_FLOOR, GALLERY_ROOF, OUTBOARD_WALL } from './gallery-layout';
import { drumWall, type Surface } from '../kit/surface';
import type { V2, V3 } from '../kit/shape';
import { WALL_FACE } from '../kit/run';
import type { Outline } from '../shared/blockout';

/** Round a polyline's corners, cutting each `cut` metres back, and give it points about every `step`. */
function soften(line: Outline, cut: (corner: number) => number, step = 0.75): Outline {
  const out: Outline = [line[0]!];
  const reach = (from: V2, to: V2, d: number): [number, number] => { const l = Math.hypot(to[0] - from[0], to[1] - from[1]), k = Math.min(0.49, d / l); return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]; };
  const walk = (to: [number, number]) => {
    const from = out[out.length - 1]!, l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.max(1, Math.round(l / step));
    if (l > 0.02) for (let k = 1; k <= n; k++) out.push([from[0] + (to[0] - from[0]) * k / n, from[1] + (to[1] - from[1]) * k / n]);
  };
  for (let i = 1; i < line.length - 1; i++) {
    const c = line[i]!, a = reach(c, line[i - 1]!, cut(i)), b = reach(c, line[i + 1]!, cut(i));
    walk(a);
    for (const t of [0.25, 0.5, 0.75, 1]) out.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]]);
  }
  walk(line[line.length - 1]!);
  return out;
}

/** One long wall: a line, how far along it things are, and the blockout's face on it as a surface to hang things on. */
export interface LaneWall { line: Outline; length: number; face: Surface; s(x: number, z: number): number }
function laneWall(line: Outline, flip: boolean): LaneWall {
  const sums = [0]; for (let i = 1; i < line.length; i++) sums.push(sums[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  return {
    line, length: sums[sums.length - 1]!, face: drumWall(line, GALLERY_FLOOR, GALLERY_ROOF - GALLERY_FLOOR, { flip, lean: () => WALL_FACE }),
    s(x, z) {
      let best = Infinity, at = 0;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < best) { best = d; at = sums[i - 1]! + Math.sqrt(l2) * t; }
      }
      return at;
    },
  };
}
/** Both screens hang on a straight stretch, so the corners beside the west one are cut close. */
export const DRUM = laneWall(soften(DRUM_WALL, (i) => i > 7 ? 0.75 : 1.5), false);
export const OUTER = laneWall(soften(OUTBOARD_WALL, () => 1.4), true);

/** Where the frames change their slant: the same place on each wall. Between these they are spread evenly. */
const KNOTS: [drum: V2, outer: V2][] = [
  [[142.5, -48.4], [142.5, -43.6]], [[137.9, -48.3], [140.1, -43.6]], [[133.2, -45.2], [137.9, -41.3]], [[132.3, -42.9], [137.65, -39.6]],
  [[130.75, -38.2], [136.9, -35]], [[129.6, -35.7], [135, -32.1]], [[125, -32], [131, -27.1]], [[120.6, -29.8], [126.3, -23]],
  [[117.3, -28.2], [120.4, -15.6]], [[114.6, -27.7], [114.6, -10.4]], [[103.2, -26.4], [103.2, -8.9]], [[100, -26], [98.6, -9.9]],
  [[95.6, -25.4], [93.4, -13.4]], [[92.2, -24.7], [90.6, -15.5]], [[87.75, -23.2], [86.9, -16.2]], [[82, -20], [82, -14]],
];
export interface Frame {
  /** How far along each wall. */
  drum: number; outer: number;
  /** On the outer wall's face, its +z across to the drum. World height is y. */
  matrix: THREE.Matrix4; width: number;
  /** A point across the lane, 0 at the outer face and 1 at the drum's. */
  across(k: number, y?: number): V3;
}
const frameAt = (drum: number, outer: number): Frame => {
  const o = OUTER.face.at(outer, 0), d = DRUM.face.at(drum, 0), width = Math.hypot(d[0] - o[0], d[2] - o[2]);
  const z = new THREE.Vector3((d[0] - o[0]) / width, 0, (d[2] - o[2]) / width), y = new THREE.Vector3(0, 1, 0);
  return { drum, outer, width, matrix: new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(o[0], 0, o[2]),
    across: (k, h = 0) => [o[0] + (d[0] - o[0]) * k, h, o[2] + (d[2] - o[2]) * k] };
};
/** A frame every 2.6 m or so, from the Pump Hall's end to the Coil Vault's. */
export const FRAMES: Frame[] = KNOTS.flatMap(([d, o], i) => {
  const s = [DRUM.s(...d), OUTER.s(...o)] as const;
  if (i === KNOTS.length - 1) return [frameAt(s[0], s[1])];
  const [nd, no] = KNOTS[i + 1]!, e = [DRUM.s(...nd), OUTER.s(...no)] as const, n = Math.max(1, Math.round((e[0] - s[0] + e[1] - s[1]) / 2 / 2.75));
  return Array.from({ length: n }, (_, k) => frameAt(s[0] + (e[0] - s[0]) * k / n, s[1] + (e[1] - s[1]) * k / n));
});
/** The wide middle: from the first frame past the tank bank's east end to the last before its west end. */
export const inBay = (x: number) => x > 98 && x < 118.8;
/** The two flat stretches of the drum's wall that carry the screens, from frame to frame. */
export const ALCOVES: [number, number][] = [[FRAMES[4]!.drum, FRAMES[6]!.drum], [FRAMES[23]!.drum, FRAMES[25]!.drum]];
