import type { LevelBuilder, V3 } from '../../game/level';
import { floorPlan } from '../kit/floor';
import { Part, hash } from '../kit/paint';
import { box, Faces, tube } from '../kit/shape';
import { hullFrame } from '../kit/foundry';
import { foundryLamp, foundryFlood } from '../kit/foundry-fittings';
import { quads, type Quad } from '../shared/blockout-round';
import { channel, feet, plan, type Rib } from './layout';
import { coldMain, carrier } from './quench-plant';

const { PI } = Math;
const centre = (r: Rib) => (r.left[0] + r.right[0]) / 2;
const width = (r: Rib) => r.right[0] - r.left[0];
const railX = (r: Rib) => centre(r) + Math.min(4, width(r) * 0.29);

// Each cross-section is horizontal. Use the exact diagonal of shell.strip on the climbs.
export function quenchChannel(b: LevelBuilder) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'channel')!,
    { amb: 0.49, sky: 0xdde8ff, ground: 0x8993a1, fog: 0x202c39, fogDensity: 0.004 },
  );
  const floor = floorPlan(b, {
    name: 'quench-deck',
    outline: plan(channel),
    levels: [0, -2, 2],
    base: 'slate',
    colors: { slate: 0x433b36 },
    traffic: [{ path: channel.map((r) => [centre(r), r.left[1]]), width: 3, weight: 1 }],
    wet: { reach: 42, film: 0.78, rough: 0.21, sky: 0x676975, even: 0.16 },
  });
  const top: Quad[] = [],
    shell = new Part(),
    rail = new Part();
  let last = -80;
  for (const [i, r] of channel.entries()) {
    const z = r.left[1],
      y = r.y,
      a = channel[i - 1];
    if (z - last > 3.65 && i < channel.length - 1) {
      last = z;
      for (const s of [-1, 1])
        shell.merge(hullFrame(8, Math.min(1.35, width(r) * 0.32), width(r) / 2, 0.76), centre(r) - (s * width(r)) / 2, y, z, (s * PI) / 2);
      shell.add('steel', box(0.19, 1.23, 0.24).translate(railX(r), y + 7.35, z));
    }
    if (!a) continue;
    top.push([feet(a.left, a.y), feet(r.left, y), feet(r.right, y), feet(a.right, a.y)]);
    const roof = new Faces();
    roof.flat(feet(a.right, a.y + 8), feet(r.right, y + 8), feet(r.left, y + 8), feet(a.left, a.y + 8), [
      [a.right[0], a.left[1]],
      [r.right[0], z],
      [r.left[0], z],
      [a.left[0], a.left[1]],
    ]);
    shell.add('hullBlack', roof.build());
    for (const side of ['left', 'right'] as const) {
      const s = side === 'left' ? 1 : -1;
      const at = (r: Rib, h: number, d = 0): V3 => [r[side][0] + s * d, r.y + h, r[side][1]];
      const [u, v] = s === 1 ? [a, r] : [r, a];
      for (const [lo, hi, paint] of [
        [-0.08, 0.36, 'hullBlack'],
        [0.36, 1.56, 'hallScorched'],
        [1.56, 6.96, 'hallCeramic'],
        [6.96, 8, 'hullBlack'],
      ] as const) {
        const f = new Faces(),
          x = u[side][1] * 2,
          w = v[side][1] * 2;
        f.flat(
          at(u, lo),
          at(u, hi),
          at(v, hi),
          at(v, lo),
          [
            [x, 0],
            [x, 2 * (hi - lo)],
            [w, 2 * (hi - lo)],
            [w, 0],
          ],
          lo === 0.36 ? [0.22, 0.76, 0.74, 0.24] : 0.95,
        );
        shell.add(paint, f.build());
      }
      for (const h of [0.36, 6.94, 7.27]) shell.add('railSteel', tube([at(a, h, 0.055), at(r, h, 0.055)], h === 0.36 ? 0.068 : 0.087, 8));
      const dx = r[side][0] - a[side][0],
        dz = z - a[side][1],
        yaw = Math.atan2(s * dz, -s * dx);
      if (y === a.y)
        shell.decal(
          { kind: 'leak', w: Math.hypot(dx, dz), h: 1.5, seed: i % 4, strength: 0.73 },
          (a[side][0] + r[side][0]) / 2 + s * 0.018,
          y + 1.03,
          z - dz / 2,
          yaw,
        );
    }
    if (a.y !== y)
      for (const t of [0.2, 0.5, 0.8]) {
        const x = a.left[0] * (1 - t) + r.left[0] * t,
          w = width(a) * (1 - t) + width(r) * t;
        shell.add('railSteel', box(w - 0.08, 0.024, 0.052, 0).translate(x + w / 2, a.y * (1 - t) + y * t + 0.008, a.left[1] * (1 - t) + z * t));
      }
  }
  b.geo(floor, quads(top));
  for (const [i, h] of [
    [0, 8],
    [channel.length - 1, 4.4],
  ]) {
    const r = channel[i];
    shell.add('hullBlack', box(width(r) + 0.04, h, 0.14).translate(centre(r), r.y + 8 - h / 2, r.left[1] + (i ? 0.07 : -0.07)));
  }
  for (const [dx, h, rad] of [
    [0, 6.69, 0.16],
    [0, 6.37, 0.14],
    [0, 6.54, 0.084],
    [-0.19, 6.33, 0.03],
    [0.19, 6.33, 0.03],
  ]) {
    rail.add(
      dx ? 'railSteel' : 'foundryOrange',
      tube(
        channel.map((r) => [railX(r) + dx, r.y + h, r.left[1]]),
        rad,
        6,
      ),
      { wear: 0.82 },
    );
  }
  for (const t of [0.24, 0.33, 0.57])
    shell.add(
      'steel',
      tube(
        channel.map((r) => [r.left[0] + width(r) * t, r.y + 7.45, r.left[1]]),
        t === 0.24 ? 0.122 : 0.068,
        8,
      ),
    );
  for (let j = 0; j < 11; j++) shell.add('railSteel', box(12, 0.08, 0.1, 0).translate(3.5, 2.04, -37.95 + j * 0.4));
  for (let x = -2.4; x < 9.5; x += 0.43) shell.add('steel', box(0.036, 0.074, 4.1, 0).translate(x, 2.033, -35.95));
  for (const z of [-38.05, -33.85]) shell.add('hullBlack', box(12, 0.16, 0.09).translate(3.5, 1.96, z));
  for (const [i, sign, power] of [
    [4, 1, 92],
    [9, -1, 67],
    [14, 1, 84],
    [18, -1, 68],
    [22, 0, 132],
    [26, 1, 75],
    [33, -1, 110],
  ]) {
    const r = channel[i],
      x = centre(r) + sign * (width(r) / 2 - 0.52),
      y = r.y + (sign ? 4.97 : 7.32),
      z = r.left[1];
    const head = new Part();
    if (i === 33) head.merge(foundryFlood(0.62));
    else {
      head.add('hullBlack', box(2.44, 0.24, 0.2, 0.038));
      head.lens(box(2.26, 0.106, 0.037).translate(0, -0.01, 0.109), 0xe2efff, 3.15);
      for (const d of [-1, 1]) head.add('steel', box(0.086, 0.19, 0.64).translate(d, 0.02, -0.27));
    }
    shell.merge(head, x, y, z, (-sign * PI) / 2, sign ? 0.45 : PI / 2);
    b.lamp([x - sign * 1.57, y - 0.67, z], 0xe1edff, power, 16);
  }
  shell.merge(foundryLamp(), 1, 6.1, -9.68, PI);
  b.lamp([1, 5.35, -11.3], 0xffb464, 31, 10);
  shell.place(b, [0, 0, 0], 0, { shadow: false });
  rail.place(b, [0, 0, 0]);
  coldMain(b);
  for (const i of [5, 18, 24, 29, 32, 35]) {
    const r = channel[i];
    carrier(b, [railX(r), r.y + 6.32, r.left[1]], i === 5, hash(i));
  }
}
