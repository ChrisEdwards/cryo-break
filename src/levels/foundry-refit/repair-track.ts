import type { LevelBuilder } from '../../game/level';
import { T } from '../../tuning';
import { Part } from '../kit/paint';
import { box, rod, plate, tube, type V2, type V3 } from '../kit/shape';
import { ringBar } from '../kit/round';
import { fringe } from '../kit/ice';
import { loads, stations } from './chassis';
import { feet, repair, span } from './layout';

const { PI, cos, sin } = Math;
const railY = 8.7;
const angle = (a: number) => (a * PI) / 180;

// The wheels bear on the lower flange. A pair of cheek plates carries the
// transverse lifting pin below the flange, clear of the running surface.
function trolley(p: Part, loaded: boolean) {
  for (const s of [-1, 1]) {
    p.add('foundryOrange', box(0.1, 0.37, 1.06, 0.042).translate(s * 0.31, -0.22, 0), { wear: 0.92 });
    for (const t of [-1, 1]) {
      p.add(
        'railSteel',
        rod(0.148, 0.15, 14)
          .rotateZ((-s * PI) / 2)
          .translate(s * 0.082, -0.046, t * 0.33),
      );
      p.add(
        'castGrey',
        rod(0.079, 0.24, 12)
          .rotateZ((-s * PI) / 2)
          .translate(s * 0.15, -0.046, t * 0.33),
      );
      p.add(
        'cutSteel',
        rod(0.051, 0.052, 6)
          .rotateZ((-s * PI) / 2)
          .translate(s * 0.365, -0.046, t * 0.33),
      );
    }
  }
  p.add('steel', box(loaded ? 1.83 : 0.78, 0.16, 0.38, 0.026).translate(0, -0.45, 0));
  if (loaded) for (const s of [-1, 1]) p.add('foundryOrange', box(0.18, 0.27, 0.42, 0.027).translate(s * 0.78, -0.47, 0));
}
function chain(p: Part, x: number, top: number, base: number) {
  const n = Math.max(1, Math.round((top - base) / 0.235)),
    step = (top - base) / n;
  // The long axes overlap by two wire diameters. Adjacent links turn 90 degrees.
  const link = tube(
    Array.from({ length: 13 }, (_, j): V3 => [0.091 * cos((j * PI) / 6), (step / 2 + 0.033) * sin((j * PI) / 6), 0]),
    0.034,
    6,
  );
  for (let i = 0; i < n; i++)
    p.add(
      'hullBlack',
      link
        .clone()
        .rotateY((i * PI) / 2 + 0.2)
        .translate(x, top - (i + 0.5) * step, 0),
      { shade: 0.36 },
    );
}
function hook(p: Part, y: number) {
  p.add('castGrey', rod(0.112, 0.19).translate(0, y - 0.1, 0));
  p.add(
    'railSteel',
    plate(
      [
        [-0.065, 0.06],
        [0.066, 0.06],
        [0.079, -0.13],
        [0.21, -0.31],
        [0.22, -0.48],
        [0.12, -0.61],
        [-0.04, -0.65],
        [-0.2, -0.55],
        [-0.24, -0.39],
        [-0.18, -0.28],
        [-0.14, -0.41],
        [-0.055, -0.48],
        [0.044, -0.454],
        [0.069, -0.36],
        [-0.073, -0.19],
      ],
      0.14,
      { c: 0.018, back: true },
    ).translate(0, y, 0.07),
  );
  p.add(
    'steel',
    rod(0.066, 0.18, 12)
      .rotateX(PI / 2)
      .translate(0, y - 0.15, -0.09),
  );
}
function track(p: Part, r: number, a: number, end: number, x = -50, z = -58) {
  const section: V2[] = [
    [-0.24, -0.25],
    [0.24, -0.25],
    [0.24, -0.19],
    [0.056, -0.16],
    [0.056, 0.17],
    [0.24, 0.196],
    [0.24, 0.25],
    [-0.24, 0.25],
    [-0.24, 0.196],
    [-0.056, 0.17],
    [-0.056, -0.16],
    [-0.24, -0.19],
  ];
  // Lower the return over the clear floor beyond the last loaded stop.
  const rise = (t: number) => (r === 51 || r === 56 ? -4.46 * Math.max(0, (t - 215) / (end - 215)) : r < 5 ? -4.46 : 0);
  const bar = (s: V2[], from = a, to = end) =>
    ringBar(
      s.map(([u, v]) => [r + u, v]),
      from,
      to,
      { step: r < 5 ? 6 : 1.5, bevel: 0, rise },
    ).translate(x, railY, z);
  p.add('foundryOrange', bar(section), { wear: 0.93 });
  p.add(
    'steel',
    bar([
      [-0.145, 0.249],
      [0.145, 0.249],
      [0.145, 0.294],
      [-0.145, 0.294],
    ]),
  );
  const n = Math.ceil(((end - a) * angle(r)) / 1.44);
  const pitch = (end - a) / n;
  for (const [i, t] of span(a, end, n).entries()) {
    if (r === 56 && i % 3 === 1 && i + 1 < n) {
      p.lens(
        bar(
          [
            [-0.227, -0.28],
            [-0.174, -0.28],
            [-0.174, -0.253],
            [-0.227, -0.253],
          ],
          t + 0.28,
          Math.min(end - 0.12, t + 3 * pitch - 0.28),
        ),
        0xfff4df,
        0.78,
      );
    }
    const q = new Part();
    q.add('castGrey', box(0.415, 0.36, 0.053, 0).translate(0, 0, 0));
    if (i % 3 === 1) {
      q.add('steel', box(0.21, 3.71 - rise(t), 0.21).translate(0, 2.14 - rise(t) / 2, 0));
      for (const h of [0.38, 3.93 - rise(t)]) q.add('hullBlack', box(0.48, 0.19, 0.52, 0.017).translate(0, h, 0));
    }
    p.merge(q, x + r * cos(angle(t)), railY + rise(t), z + r * sin(angle(t)), -angle(t));
  }
}
export function repairTrack(b: LevelBuilder) {
  const p = new Part();
  // The inner return meets the working line tangentially at the half-circle.
  for (const r of [51, 56]) track(p, r, 161, 236);
  const [x, z] = repair(236, 53.5);
  track(p, 2.5, 236, 416, x, z);
  track(p, T.foundry.hookRadius, 164, 223);
  for (const [i, { a, r, y }] of loads.entries()) {
    const q = new Part();
    if (r === 53.5) {
      // The transfer carriage spans both rails at the low inspection point.
      for (const x of [-2.5, 2.5]) {
        const end = new Part();
        trolley(end, false);
        q.merge(end, x, 0, 0);
      }
      q.add('foundryOrange', box(5.58, 0.28, 0.36).translate(0, -0.56, 0));
    } else trolley(q, true);
    const centre = y - railY;
    for (const s of [-1, 1]) chain(q, s * 0.78, -0.56, centre + 0.92);
    q.add('steel', box(0.35, 0.23, 0.41, 0.04).translate(0, centre - 0.85, 0));
    chain(q, 0, centre - 0.89, centre - 1.83);
    hook(q, centre - 1.83);
    if (i % 2) {
      const sign = i === 3 ? -1 : 1;
      q.add('foundryAmber', box(0.13, 0.68, 0.83, 0.045).translate(sign * 1.04, centre, 0), { shade: 0.56, wear: 0.95 });
      for (const z of [-0.24, 0, 0.24])
        q.add(
          'rubber',
          tube(
            [
              [sign * 1.1, centre + 0.27, z],
              [sign * 1.28, centre + 0.39, z],
              [sign * 1.35, centre - 0.49, z],
              [sign * 1.12, centre - 0.64, z],
            ],
            0.044,
            7,
          ),
        );
    }
    fringe(q, [1.05, centre - 0.77, -0.89], [1.05, centre - 0.77, 0.89], { max: 0.39, density: 10, cover: 0.52, seed: 15 + i });
    p.merge(q, ...feet(repair(a, r), railY), -angle(a));
  }
  for (const a of stations)
    for (const radius of [51, T.foundry.hookRadius]) {
      if (a === 190 && radius === 51) continue;
      const q = new Part();
      trolley(q, false);
      const h = (radius === 51 ? 2.57 : 7.45) - railY;
      chain(q, 0, -0.5, h);
      hook(q, h);
      p.merge(q, ...feet(repair(a, radius), railY), -angle(a));
    }
  const empty = new Part();
  trolley(empty, false);
  chain(empty, 0, -0.52, -2.24);
  hook(empty, -2.24);
  p.merge(empty, ...feet(repair(234, 56), railY - (4.46 * 19) / 21), -angle(234));
  p.place(b, [0, 0, 0], 0, { shadow: false });
}
