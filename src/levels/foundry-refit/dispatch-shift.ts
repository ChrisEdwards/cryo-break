import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { mug } from '../hydroponics/archive-props';
const { PI } = Math;
const ring = (r: number, h: number, t: number, n = 32) =>
  turn(
    [
      [r - t, 0],
      [r, 0],
      [r, h],
      [r - t, h],
      [r - t, 0],
    ],
    n,
  );
function cup() {
  const p = new Part();
  mug(p);
  return p;
}
export function shade() {
  const p = new Part();
  p.add(
    'steelDark',
    turn(
      [
        [0.34, 0],
        [0.35, 0.025],
        [0.31, 0.07],
        [0.22, 0.18],
        [0.12, 0.21],
        [0.093, 0.29],
        [0.051, 0.31],
        [0, 0.31],
      ],
      32,
    ),
    { wear: 1 },
  );
  p.add('aluminium', ring(0.355, 0.018, 0.045).translate(0, -0.006, 0));
  p.add('railSteel', rod(0.036, 0.62).translate(0, 0.305, 0));
  p.add('steel', rod(0.119, 0.077).translate(0, 0.816, 0));
  p.lens(rod(0.31, 0.017, 26).translate(0, -0.011, 0), 0xffe9ce, 2);
  p.lamp(0, -0.27, 0, 0xffe0bd, 24, 9);
  return p;
}

export function model(p: Part) {
  p.add('steel', box(2.93, 0.065, 2.93, 0.028).translate(0, 0.944, 0));
  p.add('warmGreyDark', rod(1.318, 0.018, 72).translate(0, 0.977, 0));
  p.lens(ring(1.266, 0.012, 0.024, 80).translate(0, 0.995, 0), 0xffae35, 2.7);
  p.add('black', ring(1.116, 0.061, 0.34, 64).translate(0, 1, 0));
  p.add('railSteel', ring(1.119, 0.013, 0.36, 64).translate(0, 1.058, 0));
  p.add('stainless', rod(0.208, 0.096, 32).translate(0, 0.995, 0));
  p.add('steelDark', ring(0.185, 0.024, 0.03).translate(0, 1.09, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    const q = new Part();
    q.add('cutSteel', box(0.094, 0.049, 0.72).translate(0, 1.029, 0.468));
    q.add('steelDark', box(0.028, 0.016, 0.55, 0.003).translate(0, 1.056, 0.484));
    q.add(
      'castPale',
      turn(
        [
          [0.111, 0],
          [0.17, 0],
          [0.155, 0.106],
          [0.164, 0.111],
          [0.164, 0.13],
          [0.119, 0.13],
          [0.111, 0],
        ],
        16,
      ).translate(0, 1.072, 0.941),
    );
    if (i < 6) q.add('stainless', rod(0.11, 0.082, 16).translate(0, 1.072, 0.941));
    for (const x of [-0.162, 0.162]) q.add('steel', box(0.03, 0.093, 0.045, 0.005).translate(x, 1.146, 0.94));
    q.add('cream', box(0.148, 0.079, 0.012, 0.002).translate(0, 1.056, 1.124));
    q.decal({ kind: 'stencil', text: String(i + 1).padStart(2, '0'), size: 0.056, color: 0x201910 }, 0, 1.055, 1.132);
    p.merge(q, 0, 0, 0, a);
  }
  const bridge = new Part();
  for (const s of [-1, 1]) {
    for (const z of [-0.104, 0.104]) {
      bridge.add('foundryOrange', box(0.048, 0.465, 0.045, 0.005).translate(s * 1.192, 1.235, z));
      bridge.add('steelDark', box(0.083, 0.062, 0.11).translate(s * 1.192, 1.033, z));
    }
    bridge.add('foundryOrange', box(2.48, 0.097, 0.026, 0.005).translate(0, 1.466, s * 0.106));
    bridge.add('black', box(2.51, 0.014, 0.055, 0.002).translate(0, 1.517, s * 0.106));
    for (let k = -7; k < 8; k++) bridge.add('foundryOrange', box(0.018, 0.085, 0.042, 0.002).translate(k * 0.164, 1.464, s * 0.106));
    bridge.add('yellow', box(2.42, 0.009, 0.009, 0.002).translate(0, 1.613, s * 0.145));
    for (let k = -5; k <= 5; k++) bridge.add('yellow', rod(0.005, 0.113, 5).translate(k * 0.239, 1.503, s * 0.145));
    bridge.add('black', rod(0.006, 0.19, 6).translate(0.533 + s * 0.092, 1.303, 0));
  }
  bridge.add('foundryOrange', box(0.265, 0.062, 0.298).translate(0.533, 1.555, 0));
  bridge.add(
    'castGrey',
    turn(
      [
        [0, 0],
        [0.076, 0],
        [0.102, 0.133],
        [0.089, 0.133],
        [0.06, 0.022],
        [0, 0.022],
      ],
      18,
    ).translate(0.533, 1.221, 0),
  );
  bridge.add('foundryOrange', ring(0.095, 0.026, 0.012).translate(0.533, 1.294, 0));
  p.merge(bridge, 0, 0, 0, 1.13);
  p.merge(cup(), 1.283, 0.981, -1.19);
  p.add('leather', box(0.32, 0.018, 0.45).rotateY(0.23).translate(1.186, 0.986, 1.145));
  p.add('cream', box(0.302, 0.011, 0.414, 0.003).rotateY(0.23).translate(1.186, 1.002, 1.145));
  p.add('red', rod(0.008, 0.196, 6).rotateX(1.37).rotateZ(0.9).translate(1.23, 1.03, 1.01));
  p.add('black', box(0.083, 0.153, 0.305).translate(1.279, 1.063, 0));
  p.decal({ kind: 'stencil', text: '214', size: 0.116 }, 1.323, 1.064, 0, PI / 2);
}

export function shift() {
  const p = new Part();
  for (let i = 0; i < 6; i++) {
    const x = 3.91 + i * 0.924;
    p.add('charcoal', box(0.925, 0.862, 0.56).translate(x, 0.446, 0.418));
    for (let j = 0; j < (i < 2 ? 3 : 1); j++) {
      const y = i < 2 ? 0.204 + j * 0.257 : 0.461;
      p.add(i === 3 ? 'steelDark' : 'warmGreyDark', box(0.89, i < 2 ? 0.242 : 0.752, 0.044).translate(x, y, 0.726), { slide: true, wear: 1 });
      p.add(
        'railSteel',
        tube(
          [
            [x - 0.116, y, 0.746],
            [x - 0.107, y, 0.802],
            [x + 0.107, y, 0.802],
            [x + 0.116, y, 0.746],
          ],
          0.012,
          8,
        ),
      );
    }
  }
  p.add('railSteel', box(5.59, 0.058, 0.73).translate(6.22, 0.906, 0.463));
  p.add('black', box(1.276, 1.74, 0.166, 0.043).translate(4.103, 1.936, 0.223));
  for (const [j, number] of ['037', '214', '006'].entries()) {
    const y = 2.453 - j * 0.538;
    for (let k = 0; k < 3; k++) {
      const x = 4.1 + 0.341 * (k - 1);
      for (const s of [-1, 1]) {
        p.add(s < 0 ? 'charcoal' : 'steelDark', box(0.315, 0.224, 0.032, 0.009).translate(x, y + s * 0.12, 0.323), { shade: 0.57 });
        p.add(
          'brass',
          rod(0.012, 0.029, 8)
            .rotateZ(PI / 2)
            .translate(x + 0.152 * s + 0.015, y, 0.355),
        );
      }
      p.decal({ kind: 'stencil', text: number[k], size: 0.39, color: 0xffe4bd }, x, y, 0.345);
      p.add('black', box(0.311, 0.009, 0.01, 0).translate(x, y, 0.354));
    }
  }
  p.add('charcoal', box(2.2, 1.55, 0.046).translate(6, 1.871, 0.16));
  for (let j = 0; j <= 4; j++) p.add('steel', box(2.21, 0.035, 0.49).translate(6, 1.108 + j * 0.383, 0.417));
  for (let i = 0; i < 4; i++) {
    const x = 4.926 + i * 0.716;
    p.add('warmGreyDark', box(0.032, 1.549, 0.482).translate(x, 1.87, 0.419));
    if (i === 3) break;
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < Math.floor(hash(i, j, 9) * 5); k++) {
        const r = 0.06 + 0.016 * hash(i, k, j),
          z = 0.544 + hash(j, k, i) * 0.211;
        p.add(
          k % 3 ? 'pearlWarm' : 'cream',
          ring(r, 0.453, 0.008, 15)
            .rotateX(PI / 2)
            .translate(x + 0.114 + k * 0.155, 1.127 + j * 0.383 + r, z - 0.453),
        );
        p.add(
          'leather',
          ring(r + 0.004, 0.025, 0.006, 15)
            .rotateX(PI / 2)
            .translate(x + 0.114 + k * 0.155, 1.127 + j * 0.383 + r, z - 0.172),
        );
      }
  }
  // Urn on its feet, sight tube, draw-off tap, lid knob and catch tray.
  for (const s of [-1, 1]) {
    p.add('black', rod(0.034, 0.124).translate(7.62 + s * 0.14, 0.935, 0.5));
    p.add(
      'railSteel',
      tube(
        [
          [7.62 + s * 0.204, 1.42, 0.46],
          [7.62 + s * 0.305, 1.42, 0.46],
          [7.62 + s * 0.305, 1.58, 0.46],
          [7.62 + s * 0.204, 1.58, 0.46],
        ],
        0.014,
      ),
    );
  }
  p.add(
    'stainless',
    turn(
      [
        [0, 1.046],
        [0.2, 1.046],
        [0.226, 1.084],
        [0.226, 1.65],
        [0.238, 1.663],
        [0.231, 1.699],
        [0.072, 1.756],
        [0, 1.756],
      ],
      32,
    ).translate(7.62, 0, 0.46),
  );
  p.add('rubber', rod(0.046, 0.05).translate(7.62, 1.754, 0.46));
  p.add(
    'brass',
    tube(
      [
        [7.62, 1.193, 0.66],
        [7.62, 1.193, 0.796],
        [7.62, 1.15, 0.796],
      ],
      0.021,
    ),
  );
  p.add('black', rod(0.016, 0.084).translate(7.62, 1.203, 0.768));
  p.add('copper', rod(0.016, 0.38).translate(7.75, 1.216, 0.649));
  p.add('perf', box(0.268, 0.017, 0.202).translate(7.62, 0.945, 0.723));
  p.add('railSteel', box(0.98, 0.027, 0.044).translate(8.5, 1.84, 0.28));
  for (const [i, x] of [8.16, 8.48, 8.671].entries()) {
    p.add(
      'brass',
      tube(
        [
          [x, 1.842, 0.262],
          [x, 1.794, 0.367],
          [x, 1.83, 0.381],
        ],
        0.009,
      ),
    );
    p.merge(cup(), x - 0.027, 1.746, 0.366, 0, 0, 1.18 + i * 0.12);
  }
  p.merge(cup(), 8.62, 0.94, 0.583);
  p.merge(cup(), 5.184, 0.94, 0.697);
  return p;
}
