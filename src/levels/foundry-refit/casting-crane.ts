import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, turn } from '../kit/shape';
import { bridge, railHead } from './layout';

import { ringBar, rect } from '../kit/round';

export function castingCrane(b: LevelBuilder) {
  const frame = new Part();
  for (const [a, c, lo, hi, paint] of [
    [31.945, 32.055, 18.44, 18.56, 'rustChip'],
    [31.92, 32.08, 18.51, 18.58, 'hullBlack'],
    [31.929, 32.071, 18.568, 18.6, 'railSteel'],
  ] as const)
    frame.add(paint, ringBar(rect(a, c, lo, hi), 0, 360, { step: 1.5, bevel: 0.008 }).translate(-52, 0, -30), {
      wet: 0.18,
    });
  for (let t = 7.5; t < 360; t += 15) {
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
  const [[west], [east]] = bridge;
  for (const s of [-1, 1]) {
    const z = -30 + s * 1.62;
    frame.add('foundryOrange', box(east - west, 2.1, 0.58, 0.04).translate((west + east) / 2, 22.05, z));
    b.physics_box([(west + east) / 2, 22.05, z], [(east - west) / 2, 1.05, 0.29]);
  }
  // The lowered end beams bear directly on four wheels apiece. Each axle points at the pivot.
  for (const [x, y, z] of bridge) {
    frame.add('foundryOrange', box(0.92, 2.1, 3.82, 0.05).translate(x, 20.15, z));
    b.physics_box([x, 20.15, z], [0.46, 1.05, 1.91]);
    for (const dz of [-1.56, -0.52, 0.52, 1.56]) {
      const a = Math.asin(dz / 32),
        dx = Math.sign(x + 52) * 32 * Math.cos(a);
      frame.add(
        'steel',
        turn(
          [
            [0, -0.2],
            [0.55, -0.2],
            [0.55, -0.15],
            [0.5, -0.15],
            [0.5, 0.15],
            [0.55, 0.15],
            [0.55, 0.2],
            [0, 0.2],
          ],
          24,
        )
          .rotateZ(Math.PI / 2)
          .rotateY(-Math.atan2(dz, dx))
          .translate(-52 + dx, y + 0.5, z + dz),
      );
    }
  }
  frame.add('hullBlack', box(10, 1.95, 3.5, 0.08).translate(-58, 24.08, -30));
  frame.add(
    'steel',
    turn(
      [
        [0.92, -3.32],
        [0.92, 3.32],
      ],
      32,
    )
      .rotateZ(Math.PI / 2)
      .translate(-58, 25, -30),
  );
  b.physics_box([-58, 24.5, -30], [5, 1.4, 1.75]);
  frame.place(b, [0, 0, 0]);
}
