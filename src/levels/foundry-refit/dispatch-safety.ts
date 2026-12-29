import { Vector3, Quaternion } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import type { Run } from '../kit/run';
import { box, rod, tube, turn, type V3 } from '../kit/shape';
import { foundryLamp } from '../kit/foundry-fittings';

const { PI, sin, cos } = Math;
const disc = (r: number, d: number, n = 24) => rod(r, d, n).rotateX(PI / 2);
const loop = (r: number, z: number) => Array.from({ length: 33 }, (_, i): V3 => [r * sin((i * PI) / 16), r * cos((i * PI) / 16), z]);

function clock() {
  const p = new Part();
  for (const x of [-0.21, 0.21]) {
    p.add('railSteel', rod(0.023, 0.68).translate(x, 0.31, 0));
    p.add('steelDark', box(0.18, 0.07, 0.25, 0.014).translate(x, 0.945, 0));
  }
  p.add('hullBlack', disc(0.432, 0.16, 40).translate(0, 0, -0.08));
  p.add('railSteel', tube(loop(0.409, 0.08), 0.019, 8));
  p.add('cream', disc(0.386, 0.014, 40).translate(0, 0, 0.078));
  for (let i = 0; i < 60; i++) {
    const a = (i * PI) / 30;
    p.add(
      'black',
      box(i % 5 ? 0.006 : 0.023, i % 5 ? 0.023 : 0.062, 0.006)
        .translate(0, 0.344, 0.095)
        .rotateZ(-a),
    );
    if (!(i % 15))
      p.decal({ kind: 'stencil', text: String(i / 5 || 12), size: 0.075, color: 0x221d18 }, 0.249 * sin(a), 0.249 * cos(a), 0.094);
  }
  for (const [a, l, w, z] of [
    [1.1, 0.23, 0.032, 0.103],
    [-1.28, 0.316, 0.021, 0.115],
    [2.2, 0.333, 0.007, 0.128],
  ])
    p.add(
      z > 0.12 ? 'red' : 'black',
      box(w, l + 0.064, 0.01)
        .translate(0, l / 2 - 0.032, z)
        .rotateZ(a),
    );
  p.add('brass', disc(0.032, 0.054).translate(0, 0, 0.091));
  return p;
}

function lockers(p: Part) {
  p.add('hullBlack', box(2.58, 0.15, 0.57, 0.018).translate(1.89, 0.072, 0.29));
  p.add('coldSageDeep', box(2.62, 0.084, 0.63, 0.016).translate(1.89, 2.16, 0.315));
  for (let i = 0; i < 5; i++) {
    const x = 0.86 + i * 0.515,
      open = i === 2;
    p.add('steelDark', box(0.5, 2, 0.12).translate(x, 1.13, 0.06));
    p.add('coldSageDeep', box(0.032, 2.02, 0.56).translate(x - 0.25, 1.13, 0.31));
    if (i === 4) p.add('coldSage', box(0.032, 2.02, 0.56).translate(x + 0.25, 1.13, 0.31));
    if (open) {
      for (const y of [0.16, 0.61, 1.77]) p.add('warmGrey', box(0.5, 0.032, 0.52).translate(x, y, 0.32));
      for (let j = 0; j < 3; j++) {
        p.add(
          j === 1 ? 'leather' : 'dispatchCream',
          box(0.074, 0.31, 0.32, 0.012)
            .rotateZ(j === 2 ? -0.23 : 0)
            .translate(x - 0.15 + j * 0.095, 0.786, 0.381),
        );
        p.add('black', disc(0.016, 0.016, 10).translate(x - 0.15 + j * 0.095, 0.75, 0.536));
      }
      p.add(
        'brass',
        rod(0.018, 0.44)
          .rotateZ(PI / 2)
          .translate(x + 0.22, 1.638, 0.354),
      );
      p.add(
        'railSteel',
        tube(
          [
            [x, 1.641, 0.35],
            [x, 1.5, 0.35],
            [x - 0.18, 1.394, 0.35],
            [x + 0.18, 1.394, 0.35],
            [x, 1.5, 0.35],
          ],
          0.009,
          6,
        ),
      );
    }
    const d = new Part();
    d.add(i === 3 ? 'dispatchCream' : i % 2 ? 'coldSageLight' : 'coldSage', box(0.484, 1.963, 0.048, 0.011).translate(0.242, 0, 0), {
      wear: 1,
      slide: true,
    });
    for (const y of [-0.774, 0.437])
      for (let j = 0; j < 5; j++) {
        d.add('black', box(0.297, 0.026, 0.012).translate(0.24, y + j * 0.046, 0.023));
        d.add(
          'coldSageDeep',
          box(0.309, 0.023, 0.042, 0.006)
            .rotateX(0.28)
            .translate(0.24, y + 0.012 + j * 0.046, 0.036),
        );
      }
    for (const y of [-0.8, 0.02, 0.83]) d.add('railSteel', rod(0.015, 0.115, 8).translate(0, y, 0.016));
    d.add('black', box(0.098, 0.215, 0.022, 0.009).translate(0.395, -0.047, 0.029));
    d.add(
      'railSteel',
      tube(
        [
          [0.39, -0.11, 0.04],
          [0.39, -0.1, 0.095],
          [0.39, 0.025, 0.095],
          [0.39, 0.036, 0.04],
        ],
        0.012,
        7,
      ),
    );
    d.add('brass', disc(0.024, 0.022, 12).translate(0.395, -0.188, 0.02));
    d.decal({ kind: 'scuff', w: 0.15, h: 0.38, seed: i, strength: 0.87 }, 0.389, -0.08, 0.026);
    d.add('hullBlack', box(0.232, 0.134, 0.019, 0.008).translate(0.24, 0.785, 0.028));
    d.decal({ kind: 'stencil', text: String(35 + i), size: 0.093, color: 0xffe8c8 }, 0.24, 0.785, 0.04);
    p.merge(d, x - 0.238, 1.138, 0.591, open ? -1.12 : 0);
  }
}

function firePoint(p: Part) {
  p.add('steelDark', box(1.56, 1.85, 0.18, 0.025).translate(0, 1.234, 0.075));
  p.add('fireOxide', box(1.49, 1.798, 0.046, 0.018, { border: 0.3 }).translate(0, 1.234, 0.173), { wear: 1 });
  p.decal({ kind: 'stencil', text: 'FIRE  /  03', size: 0.115, color: 0xffeacc }, 0, 1.99, 0.199);
  p.decal({ kind: 'scuff', w: 1.48, h: 0.154, seed: 3, strength: 0.84, color: 0xb5a590 }, 0, 2.16, 0.076, 0, -PI / 2);
  p.decal({ kind: 'drip', w: 0.33, h: 0.86, seed: 2, strength: 0.71 }, -0.56, 1.59, 0.198);
  p.decal({ kind: 'scuff', w: 0.84, h: 0.19, seed: 5, strength: 0.86, color: 0x241916 }, 0.26, 0.44, 0.198);
  // Supply riser, stop valve and swivel behind the drum.
  p.add(
    'pipeRed',
    tube(
      [
        [-0.59, -0.035, 0.29],
        [-0.59, 1.18, 0.29],
        [-0.56, 1.28, 0.29],
        [-0.18, 1.28, 0.29],
        [-0.18, 1.28, 0.41],
      ],
      0.034,
      10,
    ),
  );
  for (const y of [0.025, 0.53, 0.796, 1.1]) p.add('railSteel', rod(0.062, 0.052, 10).translate(-0.59, y, 0.29));
  p.add('brass', rod(0.077, 0.167, 8).translate(-0.59, 0.606, 0.29));
  p.add('brass', disc(0.021, 0.19).translate(-0.59, 0.69, 0.29));
  p.add('fireOxide', tube(loop(0.131, 0.48), 0.018, 7).translate(-0.59, 0.69, 0));
  for (let j = 0; j < 3; j++)
    p.add(
      'fireOxide',
      box(0.014, 0.132, 0.022)
        .translate(0, 0.066, 0)
        .rotateZ((j * 2 * PI) / 3)
        .translate(-0.59, 0.69, 0.48),
    );
  const reel = new Part();
  reel.add('fireOxide', disc(0.39, 0.06, 32).translate(0, 0, 0.306));
  for (let i = 0; i < 5; i++) reel.add('rubber', tube(loop(0.345, 0.38 + i * 0.044), 0.026, 6));
  reel.add('fireOxide', disc(0.19, 0.065).translate(0, 0, 0.562));
  reel.add('fireOxide', tube(loop(0.376, 0.596), 0.026, 8));
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    reel.add('fireOxide', box(0.082, 0.23, 0.028, 0.009).translate(0, 0.26, 0.591).rotateZ(a));
    reel.add('stainless', disc(0.014, 0.017, 6).translate(0, 0.141, 0.619).rotateZ(a));
  }
  reel.add('railSteel', disc(0.087, 0.047).translate(0, 0, 0.611));
  reel.add('brass', disc(0.052, 0.04, 8).translate(0, 0, 0.635));
  p.merge(reel, -0.1, 1.364, 0);
  p.add(
    'rubber',
    tube(
      Array.from({ length: 29 }, (_, j): V3 => {
        const t = j / 28, u = 1 - t;
        return [
          0.233 + 0.341 * t * t * (3 - 2 * t),
          1.374 * u ** 3 + 3 * u * t * (0.47 * u + 0.59 * t) + 0.99 * t ** 3,
          0.51 - 0.15 * t,
        ];
      }),
      0.024,
      9,
    ),
  );
  p.add(
    'brass',
    turn(
      [
        [0, 0],
        [0.042, 0],
        [0.047, 0.054],
        [0.032, 0.081],
        [0.027, 0.252],
        [0.048, 0.273],
        [0.048, 0.296],
        [0, 0.296],
      ],
      14,
    ).translate(0.574, 0.98, 0.36),
  );
  p.add('black', rod(0.038, 0.119).translate(0.574, 1.061, 0.36));
  p.add('railSteel', box(0.124, 0.04, 0.219).translate(0.574, 1.103, 0.28));
  for (const x of [-0.68, 0.68]) for (const y of [0.413, 2.04]) p.add('railSteel', disc(0.022, 0.022, 6).translate(x, y, 0.189));
  p.add(
    'red',
    turn(
      [
        [0, 0],
        [0.139, 0],
        [0.207, 0.349],
        [0.214, 0.351],
        [0.214, 0.375],
        [0.19, 0.375],
        [0.18, 0.31],
        [0, 0.31],
      ],
      24,
    ).translate(0, 0, 0.47),
  );
  p.add('quiltTan', rod(0.19, 0.032).translate(0, 0.304, 0.47));
  p.add(
    'railSteel',
    tube(
      [
        [-0.19, 0.287, 0.47],
        [-0.19, 0.468, 0.47],
        [-0.08, 0.548, 0.47],
        [0.08, 0.548, 0.47],
        [0.19, 0.468, 0.47],
        [0.19, 0.287, 0.47],
      ],
      0.008,
      6,
    ),
  );
  p.decal({ kind: 'stencil', text: 'SAND', size: 0.069, color: 0xffefd7 }, 0, 0.221, 0.663, 0.0, 0.18);
}

export function safety(b: LevelBuilder, r: Run, p: Part) {
  if (r.edge === 18) {
    p.merge(clock(), r.length / 2, 4.64, 0.49);
    return;
  }
  const group = new Part();
  lockers(group);
  const fire = new Part();
  firePoint(fire);
  group.merge(fire, 4.41, 0, 0);
  group.add('dispatchSteel', box(1.16, 0.922, 0.205, 0.024).translate(5.96, 1.49, 0.1));
  group.add('cream', box(1.079, 0.837, 0.021).translate(5.96, 1.49, 0.203));
  group.decal({ kind: 'stencil', text: 'DISPATCH  /  EGRESS', size: 0.064, color: 0x312c23 }, 5.96, 1.8, 0.217);
  // West window curve, plotting table, two desks and the exits.
  for (const [x, y, w, h, a] of [
    [0, -0.24, 0.84, 0.016, 0],
    [-0.41, -0.15, 0.016, 0.18, 0],
    [-0.21, 0.073, 0.51, 0.016, 0.66],
    [0.178, 0.213, 0.29, 0.016, 0],
    [0.408, 0.036, 0.016, 0.32, 0],
    [0.077, -0.051, 0.15, 0.15, 0],
    [-0.08, -0.147, 0.16, 0.049, 0],
  ])
    group.add(
      'ink',
      box(w, h, 0.008)
        .rotateZ(a)
        .translate(5.96 + x, 1.44 + y, 0.218),
    );
  group.add(
    'red',
    tube(
      [
        [5.78, 1.56, 0.23],
        [5.851, 1.436, 0.23],
        [6.202, 1.436, 0.23],
        [6.26, 1.216, 0.23],
      ],
      0.013,
      6,
    ),
  );
  group.add('red', disc(0.035, 0.011).translate(5.78, 1.56, 0.221));
  group.merge(foundryLamp(), 3.39, 2.58, 0.18);
  group.lamp(3.4, 2.41, 1.59, 0xffe1b8, 12, 5);
  p.merge(group, 0, 2, 0);
  const solid = (x: number, y: number, z: number, w: number, h: number, d: number, a = 0) =>
    b.physics.addStaticBox(
      new Vector3(...r.at(x, 2 + y, z)),
      new Vector3(w / 2, h / 2, d / 2),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), r.yaw + a),
    );
  solid(1.89, 1.1, 0.316, 2.62, 2.2, 0.632);
  solid(1.758, 1.135, 0.81, 0.49, 1.96, 0.06, -1.12);
  solid(4.41, 1.08, 0.107, 1.56, 2.16, 0.214);
  solid(4.31, 1.36, 0.439, 0.81, 0.81, 0.454);
  solid(3.82, 0.655, 0.309, 0.26, 1.31, 0.38);
  solid(4.41, 0.269, 0.47, 0.412, 0.538, 0.426);
  solid(4.91, 1, 0.318, 0.24, 0.7, 0.31);
  solid(5.96, 1.49, 0.11, 1.16, 0.92, 0.22);
}
