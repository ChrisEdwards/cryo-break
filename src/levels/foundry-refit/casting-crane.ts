import type { LevelBuilder } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { bridge, railHead } from './layout';
import { craneGirders } from './crane-girder';
import { craneTruck } from './crane-truck';

import { ringBar, rect } from '../kit/round';

export function castingCrane(b: LevelBuilder) {
  const frame = new Part(),
    detail = new Part();
  for (const [a, c, lo, hi, paint] of [
    [31.925, 32.075, 18.448, 18.472, 'steelDark'],
    [31.985, 32.015, 18.466, 18.548, 'hullBlack'],
    [31.954, 32.046, 18.54, 18.6, 'cutSteel'],
  ] as const)
    frame.add(paint, ringBar(rect(a, c, lo, hi), 0, 360, { step: 1.5, bevel: 0.008 }).translate(-52, 0, -30), {
      wet: 0.18,
    });
  for (let t = 7.5; t < 360; t += 15) {
    if (t > 64 && t < 91) continue; // no wall behind the stairs: their columns carry the track (crane-stairs.ts)
    const [x, , z] = railHead(t),
      a = (t * Math.PI) / 180;
    const reach = 1 / Math.hypot(Math.cos(a) / 37, Math.sin(a) / 33) - 32;
    frame.add(
      'steel',
      box(reach + 0.4, 0.54, 0.35, 0)
        .translate(reach / 2, 17.83, 0)
        .rotateY(-a)
        .translate(x, 0, z),
    );
  }
  craneGirders(b, frame, detail);
  for (const [x, y, z] of bridge) {
    const end = craneTruck(x < -52 ? 0 : 1);
    // Drawn in full, but only plain blocks inside it cast: a lamp draws every caster six times.
    detail.merge(end, x, y, z, x < -52 ? Math.PI : 0);
    const out = x < -52 ? -1 : 1;
    frame.add('dispatchSteel', box(0.5, 0.52, 6.1, 0).translate(x - out * 0.06, y + 2.06, z));
    frame.add('dispatchSteel', box(0.7, 0.05, 5.7, 0).translate(x - out * 0.06, y + 1.26, z));
    for (const at of [-2.36, -0.96, 0.96, 2.36])
      frame.add('hullBlack', rod(0.35, 0.09, 12).rotateZ(Math.PI / 2).translate(x + 0.045 - out * 32 * (1 - Math.cos(at / 32)), y + 0.45, z + at));
    b.physics_box([x, y + 1.91, z], [0.44, 0.49, 3.19]);
    b.physics_box([x, y + 0.67, z], [0.52, 0.66, 3.08]);
  }
  // Double-ended hoist. The east end carries the disc brake and reduction case.
  for (const z of [-31.46, -28.54]) frame.add('hullBlack', box(9.96, 0.28, 0.45, 0.04).translate(-58, 23.25, z));
  for (const x of [-62.66, -60.88, -55.12, -53.36]) {
    frame.add('craneOrange', box(0.37, 0.23, 3.38, 0.035).translate(x, 23.48, -30), { wear: 1.7 });
    for (const z of [-31.31, -28.69]) detail.add('railSteel', rod(0.092, 0.085, 6).translate(x, 23.58, z));
  }
  const shaft = (x: number, length: number, r: number, paint: Parameters<Part['add']>[0]) =>
    detail.add(
      paint,
      rod(r, length, 28)
        .rotateZ(-Math.PI / 2)
        .translate(x, 24.58, -30),
      { wear: 1.45 },
    );
  shaft(-62.94, 9.88, 0.266, 'railSteel');
  shaft(-60.59, 5.18, 0.874, 'hullBlack');
  for (const x of [-60.66, -55.34]) {
    shaft(x - 0.071, 0.142, 1.058, 'craneOrange');
    frame.add('steelDark', box(0.45, 1.04, 1.36, 0.105).translate(x + (x < -58 ? -0.32 : 0.32), 24.07, -30));
    shaft(x < -58 ? x - 0.51 : x + 0.12, 0.4, 0.55, 'galvDark');
  }
  for (let i = 0; i < 58; i++) {
    const x = -60.5 + i * 0.0875;
    detail.add(
      i % 6 ? 'steel' : 'runwaySteel',
      tube(
        Array.from({ length: 25 }, (_, j) => [
          x + (0.0875 * j) / 24,
          24.58 + 0.89 * Math.cos((j * Math.PI) / 12),
          -30 + 0.89 * Math.sin((j * Math.PI) / 12),
        ]),
        0.044,
        5,
      ),
      { shade: 0.72 + 0.19 * hash(i) },
    );
  }
  for (const x of [-60.28, -55.73]) {
    detail.add(
      'steelDark',
      tube(
        [
          [x, 24.58, -29.11],
          [x, 22.73, -29.11],
          [x, 21.1, -30],
        ],
        0.049,
        7,
      ),
    );
  }
  shaft(-62.85, 1.59, 0.62, 'craneOrange');
  for (let i = 0; i < 12; i++) shaft(-62.68 + i * 0.11, 0.036, 0.67, 'steelDark');
  for (const x of [-54.78, -54.53]) shaft(x, 0.106, 0.73, 'railSteel');
  frame.add('craneOrange', box(0.46, 0.5, 0.39, 0.07).translate(-54.63, 24.47, -29.36), { wear: 1.75 });
  frame.add('craneOrange', box(1.25, 1.65, 1.87, 0.17).translate(-53.72, 24.41, -30), { wear: 1.85, shade: 0.8 });
  shaft(-53.21, 0.18, 0.61, 'hullBlack');
  shaft(-53.06, 0.047, 0.48, 'galvDark');
  shaft(-53.03, 0.06, 0.21, 'craneOrange');
  for (let i = 0; i < 10; i++)
    detail.add(
      'cutSteel',
      rod(0.038, 0.058, 6)
        .rotateZ(-Math.PI / 2)
        .translate(-53.026, 24.58 + 0.4 * Math.cos((i * Math.PI) / 5), -30 + 0.4 * Math.sin((i * Math.PI) / 5)),
    );
  for (const x of [-62.65, -60.9, -55.08, -53.31]) {
    detail.add(
      'craneOrange',
      tube(
        [
          [x, 23.52, -28.51],
          [x, 24.92, -28.51],
          [x, 25.43, -28.95],
        ],
        0.044,
        6,
      ),
    );
  }
  for (const y of [23.92, 24.36, 24.91]) detail.add('galvDark', box(9.41, 0.046, 0.048, 0).translate(-58, y, -28.49));
  detail.place(b, [0, 0, 0], 0, { shadow: false });
  b.physics_box([-58, 24.5, -30], [5, 1.4, 1.75]);
  frame.place(b, [0, 0, 0]);
}
