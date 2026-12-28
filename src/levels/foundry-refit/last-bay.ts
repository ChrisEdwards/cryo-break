import { glint } from '../kit/glints';
import { terminal, screenYaw, wingRack, clearance } from './inspection-layout';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn, plate } from '../kit/shape';
import { deck, floorPlan } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { backing, shadowShell } from '../kit/casting';
import { last } from './layout';
const { PI } = Math;

function solar(w: number, d: number) {
  const p = new Part();
  p.add('aluminium', box(w, 0.075, d, 0.015));
  for (let j = 0; j < 12; j++)
    for (let k = 0; k < 4; k++)
      p.add('ink', box(w / 12 - 0.012, 0.016, d / 4 - 0.011, 0.002).translate((w * (j - 5.5)) / 12, 0.043, (d * (k - 1.5)) / 4), {
        shade: 0.63 + 0.12 * ((k + j) % 3),
      });
  for (const s of [-1, 1]) p.add('gold', box(0.032, 0.082, d).translate((s * w) / 2, 0, 0));
  return p;
}

// The service order, paper and tag are carried by the inspection scene.
export function lastBay(b: LevelBuilder, openings: Opening[]) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'last')!,
    { amb: 0.61, sky: 0xe3ecff, ground: 0xd0c6be, exposure: 1.02, fogDensity: 0 },
  );
  const room = { outline: last, floor: -3, roof: 7, openings };
  backing(b, room);
  shadowShell(b, room);
  deck(
    b,
    floorPlan(b, {
      name: 'service-resin',
      outline: last,
      levels: [-3],
      base: 'epoxy',
      colors: { epoxy: 0xd1d0d4 },
      rings: [[-64, -117, -3, 4.66]],
      flecks: 0.24,
      wet: { film: 0.79, even: 1, rough: 0.18, sky: 0xdde1ee },
    }),
    last,
    -3,
  );
  const p = new Part();
  for (const r of runs(last, { openings })) {
    const q = new Part(),
      w = r.length,
      low = r.gaps[0]?.top ?? -3;
    q.add('rubber', box(w + 0.035, 7 - low, 0.064).translate(w / 2, (low + 7) / 2, -0.116));
    const n = Math.ceil(w / 2.42),
      width = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * width;
      for (const [y0, y1] of [
        [low, 3.85],
        [Math.max(low, 3.85), 7],
      ]) {
        if (y1 <= y0) continue;
        q.add(
          (r.edge + i) % 3 ? 'pearlCool' : 'pearl',
          box(width - 0.035, y1 - y0 - 0.037, 0.127, 0.013).translate(x, (y0 + y1) / 2, -0.015),
        );
        for (const sign of [-1, 1])
          for (const y of [y0 + 0.096, y1 - 0.096])
            q.add(
              'steelDark',
              rod(0.018, 0.012, 8)
                .rotateX(PI / 2)
                .translate(x + sign * (width / 2 - 0.103), y, 0.049),
            );
      }
      if (!r.gaps.length) {
        q.add('rubber', box(width - 0.027, 0.44, 0.113, 0.029).translate(x, -2.625, 0.098));
        q.add('aluminiumDark', box(width - 0.018, 0.106, 0.114).translate(x, -2.941, 0.074));
      }
    }
    q.place(b, r.matrix, 0, { shadow: false });
  }
  p.add(
    'pearl',
    plate(last, 0.06)
      .rotateX(PI / 2)
      .translate(0, 6.97, 0),
  );
  clearance(b);
  // Suspended diffuser with a continuous black baffle between each pair of lenses.
  for (const [r, y, h] of [
    [3.57, 3.56, 0.81],
    [3.45, 4.37, 0.124],
    [0.694, 4.48, 2.51],
  ]) {
    p.add('aluminiumDark', rod(r, h, 80, 0.024).translate(-64, y, -117));
    for (const dy of [0.06, h - 0.06]) p.add('steelDark', rod(r + 0.011, 0.029, 80).translate(-64, y + dy, -117));
  }
  const arc = PI / 12;
  for (let j = 0; j < 24; j++) {
    const a = j * arc;
    const segment = (r: number, R: number, y: number, h: number, gap: number) =>
      turn(
        [
          [r, y],
          [R, y],
          [R, y + h],
          [r, y + h],
          [r, y],
        ],
        6,
        { from: a + gap, arc: arc - gap * 2 },
      ).translate(-64, 0, -117);
    p.add('pearlCool', segment(3.56, 3.605, 3.697, 0.55, 0.004));
    p.add('rubber', segment(2.55, 3.44, 3.49, 0.082, 0.0001));
    p.lens(segment(2.684, 3.313, 3.458, 0.044, 0.009), 0xf5f6ff, 0.72);
    const point = (a: number, r: number, y: number): V3 => [-64 + Math.cos(a) * r, y, -117 - Math.sin(a) * r];
    glint(p, point(a + 0.01, 3, 3.45), point(a + arc - 0.01, 3, 3.45), 0xf7f6ff, 47);
    if (j % 4 === 1) p.lamp(...point(a, 3.04, 3.13), 0xf2f5ff, 19, 12);
    p.add('steelDark', segment(4.55, 4.676, -2.996, 0.005, 0.002));
    for (let i = 0; i < 11; i++)
      p.add(
        'inkPad',
        turn(
          [
            [4.562, 0],
            [4.664, 0],
            [4.664, 0.003],
            [4.562, 0.003],
            [4.562, 0],
          ],
          1,
          { from: a + ((i + 0.18) * arc) / 11, arc: (arc * 0.41) / 11 },
        ).translate(-64, -2.991, -117),
      );
  }
  for (const [where, yaw, hasScreen] of [
    [terminal, screenYaw, true],
    [[-68.22, -3, -122.5], 0.13, false],
  ] as const) {
    const q = new Part();
    q.add('aluminiumDark', box(1.47, 0.939, 0.694, 0.032).translate(0, 0.649, 0));
    q.add('rubber', box(1.513, 0.051, 0.753, 0.012).translate(0, 1.138, 0));
    for (const x of [-0.615, 0.615])
      for (const z of [-0.24, 0.24]) {
        q.add(
          'rubber',
          rod(0.092, 0.072, 16)
            .rotateZ(PI / 2)
            .translate(x + 0.036, 0.094, z),
        );
        q.add('steel', box(0.092, 0.099, 0.13).translate(x, 0.158, z));
      }
    for (let i = 0; i < 6; i++) {
      const y = 0.279 + i * 0.149;
      q.add('pearlCool', box(1.364, 0.137, 0.04, 0.008).translate(0, y, 0.351));
      q.add('steelDark', box(1.262, 0.041, 0.056, 0.006).translate(0, y + 0.033, 0.39));
      q.add('aluminium', box(1.28, 0.02, 0.058, 0.005).translate(0, y + 0.049, 0.408));
    }
    if (hasScreen) {
      q.add('aluminium', box(0.973, 0.68, 0.127, 0.033).translate(-0.82, 1.87, 0));
      q.add('rubber', box(0.927, 0.634, 0.025, 0.012).translate(-0.82, 1.87, 0.063));
      for (const [x, y] of [
        [0, 1.2],
        [0, 1.454],
        [-0.367, 1.82],
      ])
        q.add(
          'steelDark',
          rod(0.076, 0.198, 16)
            .rotateX(PI / 2)
            .translate(x, y, -0.099),
        );
      for (const z of [-0.049, 0.049])
        q.add(
          'aluminium',
          tube(
            [
              [0, 1.149, z],
              [0, 1.478, z],
              [-0.368, 1.836, z],
            ],
            0.034,
          ),
        );
      wireLead(q);
    }
    p.merge(q, ...where, yaw);
  }
  const rack = new Part();
  rack.merge(solar(2.556, 1.253), 0, 1.476, 0, 0, 1.22);
  for (const x of [-1.003, 1.003]) {
    rack.add('steelDark', box(0.084, 0.075, 0.898).translate(x, 0.212, 0));
    for (const z of [-0.33, 0.33]) {
      rack.add(
        'rubber',
        rod(0.093, 0.083)
          .rotateZ(PI / 2)
          .translate(x + 0.042, 0.094, z),
      );
      rack.add(
        'aluminium',
        tube(
          [
            [x, 0.193, z],
            [x, 1.303, -0.078],
          ],
          0.041,
        ),
      );
    }
  }
  rack.add('steel', box(2.082, 0.069, 0.081).translate(0, 0.225, 0));
  p.merge(rack, ...wingRack, -0.18);
  p.place(b, [0, 0, 0]);
}
function wireLead(q: Part) {
  q.add(
    'rubber',
    tube(
      [
        [-0.641, 1.777, -0.071],
        [-0.558, 1.477, -0.176],
        [-0.208, 1.322, -0.176],
        [0, 1.373, -0.108],
        [0.15, 1.168, -0.113],
      ],
      0.014,
    ),
  );
}
