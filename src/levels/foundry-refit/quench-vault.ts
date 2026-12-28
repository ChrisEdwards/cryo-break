import type { V3 } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, tube, Faces } from '../kit/shape';
import { drift } from '../kit/drift';
import { rime } from '../kit/ice';
import { channel, type Rib } from './layout';

export const width = (r: Rib) => r.right[0] - r.left[0];
export const centre = (r: Rib) => (r.left[0] + r.right[0]) / 2;
export const railX = (r: Rib) => centre(r) + Math.min(4, width(r) * 0.29);

export function crown(p: Part, rail: Part) {
  const line = (k: number, h: number, d = 0): V3[] => channel.map((r) => [r.left[0] + width(r) * k + d, r.y + h, r.left[1]]);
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
    for (let i = 1; i < channel.length; i++) {
      const a = channel[i - 1],
        r = channel[i];
      const at = (v: Rib, j: number): V3 => [railX(v) + path[j][0], v.y + path[j][1], v.left[1]];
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
    rail.add('foundryOrange', f.build());
  }
  for (const [i, r] of channel.entries()) {
    const x = railX(r),
      z = r.left[1],
      y = r.y;
    rail.add('foundryOrange', box(0.38, 0.39, 0.054, 0.004).translate(x, y + 6.56, z), { wear: 0.7 });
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

// The waterline follows the wall in short irregular runs. Keep the tile UVs continuous through it.
export function tide(p: Part, a: Rib, r: Rib, side: 'left' | 'right') {
  const sign = side === 'left' ? 1 : -1;
  const [u, v] = sign === 1 ? [a, r] : [r, a];
  const n = Math.ceil(Math.hypot(u[side][0] - v[side][0], u.left[1] - v.left[1]) / 0.058);
  const point = (i: number, h: number, d = 0): V3 => {
    const t = i / n;
    return [u[side][0] * (1 - t) + v[side][0] * t + sign * d, u.y * (1 - t) + v.y * t + h, u.left[1] * (1 - t) + v.left[1] * t];
  };
  const level = (i: number) => {
    const z = point(i, 0)[2];
    return 1.49 + 0.13 * Math.sin(z * 2.1) + 0.04 * Math.sin(z * 6.2) + 0.057 * hash(Math.round(z * 100), sign);
  };
  const base = new Faces(),
    upper = new Faces(),
    frost = new Faces();
  for (let i = 0; i < n; i++) {
    const l = level(i),
      h = level(i + 1);
    const strip = (f: Faces, y0: number, y1: number, y2: number, y3: number, shade: [number, number, number, number], d = 0) => {
      const x = point(i, 0)[2] * 2,
        w = point(i + 1, 0)[2] * 2;
      f.flat(
        point(i, y0, d),
        point(i, y1, d),
        point(i + 1, y2, d),
        point(i + 1, y3, d),
        [
          [x, y0 * 2],
          [x, y1 * 2],
          [w, y2 * 2],
          [w, y3 * 2],
        ],
        shade,
      );
    };
    const run = (k: number) => hash(Math.round(point(k, 0)[2] * 100), sign + 9);
    const a0 = run(i), a1 = run(i + 1);
    strip(base, 0.36, l, h, 0.36, [0.09, 0.26 + a0 * 0.4, 0.26 + a1 * 0.4, 0.09]);
    strip(upper, l, 3.36, 3.36, h, [0.58, 0.81, 0.81, 0.58]);
    if (hash(i, u.left[1]) > 0.37) strip(frost, l - 0.018 - 0.21 * a0 ** 5, l, h, h - 0.022 - 0.22 * a1 ** 6, [0.54, 0.92, 0.84, 0.4], 0.014);
  }
  p.add('hallScorched', base.build());
  p.add('hallCeramic', upper.build());
  if (!frost.empty) p.add('frost', frost.build());
  if (side === 'right' && u.left[1] >= -67 && u.left[1] <= -63) {
    drift(p, Array.from({ length: n + 1 }, (_, k) => point(k, 0.008, 0.023)), () => [-1, 0, 0], { reach: 2.9, height: 0.23 });
    const wall = new Part();
    drift(wall, Array.from({ length: n + 1 }, (_, k) => {
      const [x, , z] = point(k, 0, 0.029);
      return [0, -x, z] as V3;
    }), () => [1, 0, 0], { reach: 1.45, height: 0.085 });
    p.merge(wall, 0, 0, 0, 0, 0, Math.PI / 2);
  }
  rime(p, point(0, 0.052, 0.086), point(n, 0.052, 0.086), { cover: 0.92, r: 0.072, step: 0.136, needles: 0, seed: Math.round(u.left[1]) });
}
