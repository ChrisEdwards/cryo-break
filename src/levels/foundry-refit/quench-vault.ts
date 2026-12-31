import type { V3 } from '../../game/level';
import { Part, hash, type Paint } from '../kit/paint';
import { box, tube, Faces } from '../kit/shape';
import { rime } from '../kit/ice';
import { channel, datum, WATERLINE, type Point, type Rib } from './layout';

export const width = (r: Rib) => r.right[0] - r.left[0];
export const centre = (r: Rib) => (r.left[0] + r.right[0]) / 2;
// Ease the inside bend away from the riser. The nearest point of the
// diagonal track is downstream of the elbow, not directly beside it.
export const railX = (r: Rib) => centre(r) + Math.min(4, width(r) * 0.29)
  + 1.02 * Math.max(0, 1 - ((r.left[1] + 51) / 4.95) ** 2) ** 2;

/** Pipes, cables and the crane rail under the channel's roof. Hydroponics draws the first stretch over its last ladder. */
export function crown(p: Part, rail: Part, ribs: readonly Rib[] = channel, orange: Paint = 'foundryOrange') {
  const line = (k: number, h: number, d = 0): V3[] => ribs.map((r) => [r.left[0] + width(r) * k + d, datum(r) + h, r.left[1]]);
  for (const k of [0.13, 0.36, 0.51, 0.65, 0.86]) {
    p.add('hullBlack', tube(line(k, 7.84), 0.117, 6), { shade: 0.43 });
  }
  p.add('quiltDark', tube(line(0.27, 7.05), 0.338, 16), { shade: 0.41 });
  for (const k of [0.41, 0.6]) {
    for (let j = -2; j <= 2; j++) p.add(j === -2 ? 'railSteel' : 'rubberGrey', tube(line(k, 7.26, j * 0.104), 0.048, 6), { shade: 0.52 });
  }
  // Keep the I-beam upright through the bank changes and the taper into the door.
  for (const [w, lo, hi] of [
    [0.21, 6.27, 6.36],
    [0.045, 6.36, 6.76],
    [0.21, 6.76, 6.84],
  ]) {
    const f = new Faces();
    const path = [
      [-w, lo],
      [-w, hi],
      [w, hi],
      [w, lo],
      [-w, lo],
    ];
    for (let i = 1; i < ribs.length; i++) {
      const a = ribs[i - 1],
        r = ribs[i];
      const at = (v: Rib, j: number): V3 => [railX(v) + path[j][0], datum(v) + path[j][1], v.left[1]];
      for (let j = 1; j < path.length; j++) {
        const n = Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1]);
        f.flat(
          at(a, j - 1),
          at(r, j - 1),
          at(r, j),
          at(a, j),
          [
            [a.left[1], 0],
            [r.left[1], 0],
            [r.left[1], n],
            [a.left[1], n],
          ],
          j === 4 ? 0.53 : 0.9,
          0.69,
        );
      }
    }
    rail.add(orange, f.build());
  }
  for (const [i, r] of ribs.entries()) {
    const x = railX(r),
      z = r.left[1],
      y = datum(r);
    rail.add(orange, box(0.38, 0.39, 0.054, 0.004).translate(x, y + 6.56, z), { wear: 0.7 });
    if (i % 2) continue;
    for (const d of [-1, 1]) {
      rail.add('railSteel', box(0.025, 0.32, 0.41, 0.006).translate(x + d * 0.056, y + 6.55, z));
      for (const dz of [-0.13, 0.13]) rail.add('cutSteel', box(0.042, 0.073, 0.073, 0.009).translate(x + d * 0.082, y + 6.56, z + dz));
    }
    for (const k of [0.41, 0.6]) p.add('steel', box(0.58, 0.11, 0.09).translate(r.left[0] + width(r) * k, y + 7.26, z), { shade: 0.42 });
    p.add(
      'railSteel',
      tube(
        [
          [r.left[0] + width(r) * 0.27, y + 7.05, z - 0.043],
          [r.left[0] + width(r) * 0.27, y + 7.05, z + 0.043],
        ],
        0.359,
        16,
      ),
      { shade: 0.58 },
    );
  }
}

/** The foot of a wall at one end of a stretch: where it stands, its floor, and how high its fine tiles go. */
export interface Foot { at: Point; floor: number; top: number }
/** A tank wall from u to v, seen from its left-hand side: what stood in the water goes to `wet`, the rest to `dry`. The line
 * between them is level however the floor climbs, and broken into short uneven runs. Tile courses are level too. */
export function tide(dry: Part, wet: Part, u: Foot, v: Foot) {
  const dx = v.at[0] - u.at[0], dz = v.at[1] - u.at[1], long = Math.hypot(dx, dz), n = Math.ceil(long / 0.058), seed = Math.round(u.at[0] * 7 + u.at[1] * 13);
  const along = Math.abs(dz) > Math.abs(dx) ? 1 : 0; // tiles run on from one stretch to the next
  const point = (i: number, y: number, d = 0): V3 => {
    const t = i / n;
    return [u.at[0] + dx * t + (dz / long) * d, y, u.at[1] + dz * t - (dx / long) * d];
  };
  const mix = (i: number, k: 'floor' | 'top') => u[k] + ((v[k] - u[k]) * i) / n;
  const run = (i: number) => { const [x, , z] = point(i, 0); return along ? z : x; };
  const rough = (i: number) => hash(Math.round(run(i) * 100), along + 9 + Math.sign(dz + dx));
  const foot = (i: number) => mix(i, 'floor') + 0.36;
  const level = (i: number) => Math.max(foot(i), WATERLINE + 0.03 * Math.sin(run(i) * 2.1) + 0.02 * Math.sin(run(i) * 6.2) + 0.05 * (rough(i) - 0.5));
  const under = new Faces(), upper = new Faces(), frost = new Faces();
  for (let i = 0; i < n; i++) {
    const strip = (f: Faces, y0: number, y1: number, y2: number, y3: number, shade: [number, number, number, number], d = 0) => {
      if (y1 - y0 < 0.001 && y2 - y3 < 0.001) return;
      f.flat(point(i, y0, d), point(i, y1, d), point(i + 1, y2, d), point(i + 1, y3, d),
        [[run(i) * 2, y0 * 2], [run(i) * 2, y1 * 2], [run(i + 1) * 2, y2 * 2], [run(i + 1) * 2, y3 * 2]], shade);
    };
    const l = level(i), h = level(i + 1), a0 = rough(i), a1 = rough(i + 1);
    // Darkest at the bottom, where the silt lay. It pales over the last metre to the line.
    const silt = (y: number) => 0.27 + 0.26 * Math.max(0, 1 - (WATERLINE - y) / 1.5) ** 2;
    const mid = (k: number, w: number) => Math.max(foot(k), w - 0.85);
    strip(under, foot(i), mid(i, l), mid(i + 1, h), foot(i + 1), [silt(foot(i)), silt(mid(i, l)), silt(mid(i + 1, h)), silt(foot(i + 1))]);
    strip(under, mid(i, l), l, h, mid(i + 1, h), [silt(mid(i, l)), 0.49 + a0 * 0.26, 0.49 + a1 * 0.26, silt(mid(i + 1, h))]);
    strip(upper, l, mix(i, 'top'), mix(i + 1, 'top'), h, [0.62, 0.81, 0.81, 0.62]);
    if (WATERLINE - foot(i) > 0.2 && hash(i, seed) > 0.37) strip(frost, l - 0.018 - 0.21 * a0 ** 5, l, h, h - 0.022 - 0.22 * a1 ** 6, [0.54, 0.92, 0.84, 0.4], 0.014);
  }
  if (!under.empty) wet.add('hallScorched', under.build());
  dry.add('hallCeramic', upper.build(), { frost: 0.14 + 0.07 * hash(seed) });
  if (!frost.empty) dry.add('frost', frost.build());
  // Ice is left where the last of it lay, in the angle of the wall and the floor.
  if (Math.min(u.floor, v.floor) < WATERLINE) rime(dry, point(0, u.floor + 0.052, 0.086), point(n, v.floor + 0.052, 0.086), { cover: 0.71, r: 0.056, step: 0.136, needles: 0, seed });
}
/** The left or right wall between two sections, as `tide` wants it. */
export function side(a: Rib, r: Rib, which: 'left' | 'right'): [Foot, Foot] {
  const foot = (v: Rib): Foot => ({ at: v[which], floor: v.y, top: fine(v) });
  return which === 'left' ? [foot(a), foot(r)] : [foot(r), foot(a)];
}
/** Up to here the wall is cut fine enough to carry the waterline. */
export const fine = (r: Rib) => Math.max(datum(r) + 3.36, WATERLINE + 0.6);
