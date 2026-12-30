import type { LevelBuilder } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn, Faces, type Vert } from '../kit/shape';
import { bridge, railHead } from './layout';

import { ringBar, rect } from '../kit/round';

// Scars beside the trolley track. The ragged primer and bare centres
// share a boundary so there are no stacked decals along the grazing view.
function flangeWear(p: Part, z: number, side: number) {
  const primer = new Faces(),
    steel = new Faces(),
    oil = new Faces();
  for (let i = 0; i < 256; i++) {
    const x = -83.875 + i * 0.25;
    for (const edge of [-1, 1]) {
      const seed = hash(i, side, edge);
      if (seed < 0.26 + 0.18 * Math.sin(x * 2 + edge)) continue;
      const dz = edge * (0.155 + 0.06 * hash(i, edge)) + 0.025 * (seed - 0.5);
      const half = 0.035 + 0.086 * seed,
        width = 0.024 + 0.058 * hash(i, side);
      const point = (j: number, scale: number): Vert => {
        const a = (j * Math.PI) / 4,
          r = scale * (0.42 + 0.58 * hash(i, j % 8, edge));
        const u = x + half * r * Math.cos(a),
          v = dz - width * r * Math.sin(a);
        return { p: [u, 23.116, z + v], n: [0, 1, 0], uv: [u, v], shade: 0.5 + seed * 0.69 };
      };
      for (let j = 0; j < 8; j++) {
        const k = 0.47 + 0.4 * seed;
        primer.quad(point(j, k), point(j, 1), point(j + 1, 1), point(j + 1, k));
        steel.tri(point(j, 0), point(j, k), point(j + 1, k));
      }
    }
    const film = (j: number, d: number): Vert => {
      const u = -84 + j * 0.25,
        v = 0.037 * d + 0.012 * hash(j, side, d);
      return {
        p: [u, 23.113, z + v],
        n: [0, 1, 0],
        uv: [u * 0.21, v * 6],
        shade: (d === 0 ? 0.75 : 0.42) * (0.49 + hash(j, side, d) * 1.28),
      };
    };
    for (const d of [-1, 0]) oil.quad(film(i, d), film(i, d + 1), film(i + 1, d + 1), film(i + 1, d));
  }
  p.add('rustChip', primer.build());
  p.add('railSteel', steel.build());
  p.add('runwaySteel', oil.build(), { wet: 0.43 });
  for (const edge of [-1, 1])
    p.add('railSteel', box(63.94, 0.022, 0.035, 0).translate(-52, 23.103, z + edge * 0.295), { frost: 0.45, shade: 1.12 });
}

export function castingCrane(b: LevelBuilder) {
  const frame = new Part(),
    detail = new Part();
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
    flangeWear(detail, z, s);
    const face = z + s * 0.29;
    for (const y of [21.06, 23.04]) {
      detail.add('foundryOrange', box(64, 0.13, 0.636, 0.014).translate(-52, y, z), { shade: 0.82, wear: 1.8 });
      detail.add('railSteel', box(63.94, 0.025, 0.029, 0).translate(-52, y + 0.055, face + s * 0.028), {
        frost: y > 22 ? 0.4 : 0.05,
        shade: 0.6,
      });
    }
    for (let i = 0; i < 20; i++) {
      const x = west + 1.6 + i * 3.2;
      detail.add('foundryOrange', box(3.17, 1.85, 0.046, 0.009).translate(x, 22.05, face), {
        wear: 1.7,
        slide: true,
        shade: 0.82 + hash(i, s) * 0.16,
      });
      const seam = x - 1.58,
        splice = i % 4 === 0;
      detail.add('foundryOrange', box(splice ? 0.36 : 0.075, 1.87, splice ? 0.14 : 0.23, 0.012).translate(seam, 22.05, face), {
        shade: 0.74,
        wear: 1.9,
      });
      if (splice)
        for (const side of [-1, 1])
          for (let j = 0; j < 6; j++)
            detail.add(
              'steelDark',
              rod(0.044, 0.044, 6)
                .rotateX((s * Math.PI) / 2)
                .translate(seam + side * 0.112, 21.31 + j * 0.292, face + s * 0.06),
              { frost: 0.14 },
            );
      for (let j = 0; j < 6; j++) {
        const u = x - 1.32 + j * 0.53;
        for (const side of [-1, 1]) detail.add('galvDark', rod(0.034, 0.023, 6).translate(u, 23.099, z + side * 0.234), { frost: 0.18 });
      }
    }
    detail.decal(
      { kind: 'stencil', text: '07', size: 1.03, color: 0x251c15, worn: 0.58 },
      -34.4,
      22.05,
      face + s * 0.028,
      s > 0 ? 0 : Math.PI,
    );
    b.physics_box([(west + east) / 2, 22.05, z], [(east - west) / 2, 1.05, 0.29]);
  }
  // The lowered end beams bear directly on four wheels apiece. Each axle points at the pivot.
  for (const [x, y, z] of bridge) {
    frame.add('foundryOrange', box(0.92, 1.96, 3.82, 0.05).translate(x, 20.22, z), { wear: 1.7 });
    const side = -Math.sign(x + 52);
    for (const dz of [-1.72, -1.04, 0, 1.04, 1.72]) {
      detail.add('foundryOrange', box(0.13, 1.99, 0.1, 0.013).translate(x + side * 0.45, 20.25, z + dz), { wear: 1.8 });
      for (const h of [19.38, 20.98])
        detail.add(
          'railSteel',
          rod(0.038, 0.04, 6)
            .rotateZ((-side * Math.PI) / 2)
            .translate(x + side * 0.51, h, z + dz),
        );
    }
    detail.add('hullBlack', box(0.68, 0.54, 1.16, 0.072).translate(x + side * 0.57, 20.28, z));
    detail.add(
      'steel',
      rod(0.217, 0.48, 16)
        .rotateZ((-side * Math.PI) / 2)
        .translate(x + side * 0.62, 20.28, z),
    );
    for (let j = 0; j < 5; j++)
      detail.add(
        'galvDark',
        rod(0.243, 0.028, 16)
          .rotateZ((-side * Math.PI) / 2)
          .translate(x + side * (0.91 + 0.039 * j), 20.28, z),
      );
    b.physics_box([x, 20.15, z], [0.46, 1.05, 1.91]);
    for (const dz of [-1.56, -0.52, 0.52, 1.56]) {
      const a = Math.asin(dz / 32),
        dx = Math.sign(x + 52) * 32 * Math.cos(a);
      const yaw = -Math.atan2(dz, dx);
      const wheel = new Part();
      for (const sign of [-1, 1]) {
        wheel.add(
          'railSteel',
          turn(
            [
              [0.46, 0.202],
              [0.54, 0.202],
              [0.54, 0.226],
              [0.46, 0.226],
              [0.46, 0.202],
            ],
            24,
          ).rotateZ((sign * Math.PI) / 2),
          { shade: 0.71 },
        );
        wheel.add(
          'steelDark',
          rod(0.35, 0.095, 20)
            .rotateZ((sign * Math.PI) / 2)
            .translate(-sign * 0.18, 0, 0),
        );
        wheel.add(
          'galv',
          rod(0.178, 0.11, 12)
            .rotateZ((sign * Math.PI) / 2)
            .translate(-sign * 0.26, 0, 0),
        );
        wheel.add(
          'hullBlack',
          rod(0.115, 0.047, 8)
            .rotateZ((sign * Math.PI) / 2)
            .translate(-sign * 0.36, 0, 0),
        );
        for (let j = 0; j < 8; j++)
          wheel.add(
            'railSteel',
            rod(0.029, 0.043, 6)
              .rotateZ((sign * Math.PI) / 2)
              .translate(-sign * 0.268, 0.268 * Math.cos((j * Math.PI) / 4), 0.268 * Math.sin((j * Math.PI) / 4)),
          );
      }
      detail.merge(wheel, -52 + dx, y + 0.5, z + dz, yaw);
      frame.add(
        'dispatchSteel',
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
  // Double-ended hoist. The east end carries the disc brake and reduction case.
  for (const z of [-31.46, -28.54]) frame.add('hullBlack', box(9.96, 0.28, 0.45, 0.04).translate(-58, 23.25, z));
  for (const x of [-62.66, -60.88, -55.12, -53.36]) {
    frame.add('foundryOrange', box(0.37, 0.23, 3.38, 0.035).translate(x, 23.48, -30), { wear: 1.7 });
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
    shaft(x - 0.071, 0.142, 1.058, 'foundryOrange');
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
  shaft(-62.85, 1.59, 0.62, 'foundryOrange');
  for (let i = 0; i < 12; i++) shaft(-62.68 + i * 0.11, 0.036, 0.67, 'steelDark');
  for (const x of [-54.78, -54.53]) shaft(x, 0.106, 0.73, 'railSteel');
  frame.add('foundryOrange', box(0.46, 0.5, 0.39, 0.07).translate(-54.63, 24.47, -29.36), { wear: 1.75 });
  frame.add('foundryOrange', box(1.25, 1.65, 1.87, 0.17).translate(-53.72, 24.41, -30), { wear: 1.85, shade: 0.8 });
  shaft(-53.21, 0.18, 0.61, 'hullBlack');
  shaft(-53.06, 0.047, 0.48, 'galvDark');
  shaft(-53.03, 0.06, 0.21, 'foundryOrange');
  for (let i = 0; i < 10; i++)
    detail.add(
      'cutSteel',
      rod(0.038, 0.058, 6)
        .rotateZ(-Math.PI / 2)
        .translate(-53.026, 24.58 + 0.4 * Math.cos((i * Math.PI) / 5), -30 + 0.4 * Math.sin((i * Math.PI) / 5)),
    );
  for (const x of [-62.65, -60.9, -55.08, -53.31]) {
    detail.add(
      'foundryOrange',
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
