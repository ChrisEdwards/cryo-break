import { Part, hash } from '../kit/paint';
import { box, rod, turn, tube } from '../kit/shape';
import { phone, readingLamp } from './dispatch-desk';

const { PI, sin, cos } = Math;

function register() {
  const p = new Part();
  p.add('leather', box(0.59, 0.024, 0.39, 0.011).translate(0, 0.012, 0));
  for (const s of [-1, 1]) {
    const page = new Part();
    page.add('cream', box(0.275, 0.019, 0.369, 0.006));
    page.decal({ kind: 'stencil', text: s < 0 ? 'SHIFT IN' : 'KEY RETURN', size: 0.021, color: 0x302722 }, 0, 0.01, -0.144, 0, -PI / 2);
    for (let j = 0; j < 10; j++) {
      const z = j * 0.029 - 0.105;
      page.add('ink', box(0.25, 0.001, 0.001, 0).translate(0, 0.01, z));
      if (j >= (s < 0 ? 7 : 5)) continue;
      for (let k = 0; k < 2; k++)
        page.add(
          'ink',
          tube(
            Array.from({ length: 19 }, (_, i) => [
              k * 0.082 - 0.11 + i * (k ? 0.006 : 0.003),
              0.011,
              z + 0.013 + 0.009 * (hash(i, j, k, s) - 0.5),
            ]),
            0.0009,
            4,
          ),
        );
    }
    page.add('red', box(0.001, 0.001, 0.264, 0).translate(-0.043, 0.01, 0.026));
    p.merge(page, 0.142 * s, 0.038, 0, 0, 0, s * 0.035);
  }
  p.add(
    'foundryOrange',
    rod(0.005, 0.176, 6)
      .rotateX(PI / 2)
      .translate(0, 0.047, -0.064),
  );
  p.add(
    'ink',
    turn(
      [
        [0.005, 0],
        [0, 0.023],
      ],
      6,
    )
      .rotateX(-PI / 2)
      .translate(0, 0.047, -0.064),
  );
  return p;
}

export function clerk() {
  const p = new Part();
  p.add('steelDark', box(1.77, 0.092, 0.738, 0.028).translate(0, 1.014, 0));
  p.add('rubber', box(1.715, 0.014, 0.708, 0.006).translate(0, 1.065, 0));
  p.add('coldSage', box(1.58, 0.729, 0.056, 0.013).translate(0, 0.61, -0.287));
  for (const s of [-1, 1]) {
    for (const z of [-0.27, 0.27]) {
      p.add('dispatchSteel', box(0.072, 0.975, 0.069, 0.009).translate(0.78 * s, 0.492, z));
      p.add('rubber', box(0.095, 0.053, 0.092, 0.008).translate(0.78 * s, 0.027, z));
    }
    p.add('steelDark', box(0.067, 0.072, 0.602).translate(s * 0.78, 0.223, 0));
    p.decal({ kind: 'scuff', w: 0.26, h: 0.049, seed: s + 1, strength: 0.82 }, 0.702 * s, 1.015, 0.37);
  }
  p.add(
    'railSteel',
    rod(0.023, 1.57)
      .rotateZ(PI / 2)
      .translate(0.785, 0.225, 0.24),
    { shade: 0.52 },
  );
  p.add('dispatchSteel', box(0.58, 0.31, 0.56, 0.021).translate(0.452, 0.82, 0));
  for (const y of [0.744, 0.89]) {
    p.add('coldSage', box(0.546, 0.137, 0.046).translate(0.45, y, 0.29));
    p.add('black', box(0.18, 0.05, 0.021).translate(0.45, y, 0.32));
    p.add('railSteel', box(0.168, 0.013, 0.044, 0.005).translate(0.45, y + 0.021, 0.333));
  }
  p.add('hullBlack', box(0.931, 0.439, 0.054, 0.018).translate(0.28, 1.289, -0.302));
  p.decal({ kind: 'stencil', text: 'SHIFT   /   KEYS', size: 0.047 }, 0.28, 1.446, -0.274);
  for (let j = 0; j < 7; j++) {
    const x = 0.124 * j - 0.092;
    p.decal({ kind: 'stencil', text: String(34 + j), size: 0.026 }, x, 1.364, -0.274);
    p.add(
      'railSteel',
      tube(
        [
          [x, 1.317, -0.28],
          [x, 1.317, -0.222],
          [x, 1.34, -0.216],
        ],
        0.006,
        7,
      ),
    );
    if (j === 3 || j === 5) continue;
    const key = new Part();
    key.add(
      'railSteel',
      turn(
        [
          [0.016, 0],
          [0.021, 0],
          [0.021, 0.006],
          [0.016, 0.006],
          [0.016, 0],
        ],
        14,
      ).rotateX(PI / 2),
    );
    key.add(
      'brass',
      rod(0.032, 0.006, 18)
        .rotateX(PI / 2)
        .translate(0, -0.041, 0.006),
    );
    key.decal({ kind: 'stencil', text: String(j + 34), size: 0.02, color: 0x281905 }, 0, -0.041, 0.013);
    key.add('railSteel', box(0.011, 0.105, 0.006, 0.002).translate(0.009, -0.096, 0));
    for (const y of [-0.14, -0.124]) key.add('railSteel', box(0.023, 0.009, 0.006, 0.002).translate(0.022, y, 0));
    p.merge(key, x, 1.302, -0.245, 0.3 * sin(j), 0, 0.21 * cos(j));
  }
  p.merge(phone(0), 0.538, 1.073, 0.009, -0.16);
  p.merge(register(), -0.046, 1.074, 0.103, -0.12);
  p.merge(readingLamp(), -0.696, 1.073, -0.066, 0.12);
  p.lamp(-0.409, 1.376, 0.05, 0xffd29a, 0.57, 1.65);
  // The high stool has been kicked around the end of the counter.
  const stool = new Part();
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    stool.add(
      'dispatchSteel',
      tube(
        [
          [0, 0, 0.255],
          [0, 0.6, 0.147],
          [0, 0.67, 0.108],
        ],
        0.018,
        9,
      ).rotateY(a),
    );
    stool.add('rubber', rod(0.026, 0.046).translate(0, 0, 0.254).rotateY(a));
  }
  stool.add(
    'railSteel',
    tube(
      Array.from({ length: 33 }, (_, i) => [0.218 * cos((i * PI) / 16), 0.216, 0.218 * sin((i * PI) / 16)]),
      0.012,
      8,
    ),
  );
  stool.add(
    'dispatchHide',
    turn(
      [
        [0, 0.65],
        [0.197, 0.65],
        [0.219, 0.676],
        [0.209, 0.72],
        [0.165, 0.735],
        [0, 0.739],
      ],
      26,
    ),
  );
  p.merge(stool, -1.197, 0, 0.237, 0.26);
  return p;
}
