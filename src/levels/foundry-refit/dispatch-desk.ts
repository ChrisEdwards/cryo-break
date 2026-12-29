import { instrument } from './dispatch-instruments';
import { towel } from './heat-coat';
import { reflector } from './dispatch-shift';
import { Part, hash } from '../kit/paint';
import { Faces, type Vert, box, rod, tube, turn, type V3 } from '../kit/shape';
import { mug } from '../hydroponics/archive-props';
const { PI, sin, cos } = Math;
const face = (r: number, h: number, n = 16) => rod(r, h, n).rotateX(PI / 2);

export function phone(i: number) {
  const p = new Part(),
    tilt = new Part();
  const paint = (['black', 'rubber', 'ink'] as const)[i];
  p.add('rubber', box(0.245, 0.035, 0.26, 0.016).translate(0, 0.02, 0));
  p.add(paint, box(0.235, 0.105, 0.23, 0.036).translate(0, 0.073, -0.01));
  tilt.add(paint, box(0.218, 0.19, 0.056, 0.023));
  tilt.add('brass', face(0.078, 0.009, 28).translate(0, 0, 0.027), { shade: 0.65 });
  tilt.add('cream', face(0.066, 0.008, 26).translate(0, 0, 0.036));
  tilt.add('black', face(0.06, 0.005, 28).translate(0, 0, 0.044));
  for (let j = 0; j < 10; j++) {
    const a = 0.4 + j * 0.52;
    tilt.add('cream', face(0.009, 0.006, 9).translate(0.049 * cos(a), 0.049 * sin(a), 0.045));
  }
  tilt.add('cream', face(0.026, 0.01).translate(0, 0, 0.043));
  tilt.decal({ kind: 'stencil', text: ['37', '12', '06'][i], size: 0.019, color: 0x241c17 }, 0, 0, 0.054);
  p.merge(tilt, 0, 0.112, 0.051, 0, -0.93);
  for (const s of [-1, 1]) {
    p.add(paint, box(0.035, 0.134, 0.09, 0.016).translate(s * 0.086, 0.143, -0.075));
    p.add(
      paint,
      turn(
        [
          [0, 0],
          [0.047, 0],
          [0.052, 0.012],
          [0.044, 0.025],
          [0.04, 0.058],
          [0.027, 0.077],
          [0, 0.08],
        ],
        18,
      )
        .rotateZ(s * 0.24)
        .translate(s * 0.143, 0.15, -0.077),
    );
    p.add(
      'steel',
      rod(0.049, 0.006, 18)
        .rotateZ(s * 0.24)
        .translate(s * 0.14, 0.164, -0.077),
    );
  }
  p.add(
    paint,
    tube(
      [
        [-0.13, 0.202, -0.077],
        [-0.086, 0.226, -0.077],
        [0.082, 0.226, -0.077],
        [0.13, 0.202, -0.077],
      ],
      0.023,
      10,
    ),
  );
  p.add(
    'rubber',
    tube(
      Array.from({ length: 105 }, (_, k): V3 => {
        const t = k / 104,
          a = t * 32 * PI;
        return [
          -0.149 - 0.028 * sin(t * PI) + 0.009 * cos(a),
          0.021 + 0.144 * (1 - t) ** 5 + 0.009 * sin(a),
          -0.069 + (0.34 + 0.038 * i) * sin(t * PI) - 0.028 * t,
        ];
      }),
      0.004,
      5,
    ),
  );
  return p;
}

function recorder() {
  const p = new Part();
  p.add('steelDark', box(0.61, 0.29, 0.31, 0.036).translate(0, 0.15, 0));
  for (const s of [-1, 1]) {
    p.add('dispatchSteel', box(0.067, 0.364, 0.39, 0.023).translate(s * 0.293, 0.183, 0.03), { wear: 1 });
    p.add('brass', face(0.025, 0.038).translate(s * 0.292, 0.26, 0.22));
    for (const y of [0.04, 0.32]) p.add('steel', face(0.011, 0.013, 6).translate(s * 0.296, y, 0.22));
  }
  for (const y of [0.12, 0.286])
    p.add(
      'stainless',
      rod(0.059, 0.58, 22)
        .rotateZ(PI / 2)
        .translate(0.29, y, 0.136),
    );
  // Continuous stationery, curling over the edge and concertinaed on the deck.
  const points = [
    [0.133, 0.226],
    [0.105, 0.256],
    [0.031, 0.29],
    [0.011, 0.41],
    [0.004, 0.63],
    [-0.026, 0.67],
    [-0.34, 0.704],
    [-0.62, 0.68],
    [-0.86, 0.73],
    [-0.897, 0.78],
    [-0.904, 0.88],
    [-0.87, 0.945],
    [-0.83, 0.956],
    [-0.792, 0.916],
    [-0.778, 0.81],
  ];
  let n = 0,
    prev: V3 | undefined;
  for (let j = 1; j < points.length; j++) {
    const [y, z] = points[j - 1],
      dy = points[j][0] - y,
      dz = points[j][1] - z,
      d = Math.hypot(dy, dz),
      a = -Math.atan2(dy, dz);
    p.add(
      'pearlWarm',
      box(0.38, 0.003, d + 0.002, 0)
        .rotateX(a)
        .translate(0, y + dy / 2, z + dz / 2),
    );
    const count = Math.ceil(d / 0.026);
    for (let k = 0; k < count; k++, n++) {
      const q = new Part(),
        u = k / count,
        Y = y + dy * u,
        Z = z + dz * u;
      q.add('curtain', box(0.325, 0.001, 0.0016, 0).translate(0, 0.002, 0));
      for (let x = -4; x <= 4; x++) q.add('curtain', box(0.001, 0.001, d / count, 0).translate(x * 0.038, 0.002, d / count / 2));
      for (const s of [-1, 1]) q.add('charcoal', rod(0.005, 0.002, 6).translate(0.178 * s, 0.001, 0));
      p.merge(q, 0, Y, Z, 0, a);
      const tip: V3 = [0.046 * sin(n * 0.28) + 0.064 * (hash(n) - 0.5), Y + 0.004 * cos(a), Z + 0.004 * sin(a)];
      if (prev) p.add('ink', tube([prev, tip], 0.0028, 4));
      prev = tip;
    }
  }
  return p;
}

function scope() {
  const p = new Part();
  p.add('warmGreyDark', box(0.65, 0.48, 0.47, 0.066).translate(0, 0.234, -0.2), { wear: 1 });
  p.add('rubber', box(0.547, 0.33, 0.052, 0.025).translate(0, 0.285, 0.05));
  p.add('black', box(0.492, 0.287, 0.04, 0.018).translate(0, 0.285, 0.071));
  for (const s of [-1, 1]) p.add('steelDark', box(0.031, 0.323, 0.17).translate(s * 0.269, 0.29, 0.11));
  p.add('steelDark', box(0.565, 0.037, 0.222, 0.014).translate(0, 0.456, 0.123));
  for (let i = -5; i <= 5; i++) p.add('copper', box(0.002, 0.261, 0.003, 0).translate(0.043 * i, 0.285, 0.092));
  for (let j = -2; j <= 2; j++) p.add('copper', box(0.46, 0.002, 0.003, 0).translate(0, 0.285 + 0.045 * j, 0.092));
  p.lens(
    tube(
      Array.from({ length: 81 }, (_, k): V3 => [
        -0.227 + k * 0.0057,
        0.26 + 0.018 * sin(k * 4) * hash(k) + 0.098 * (k === 31 ? 1 : k === 33 ? -0.58 : k === 59 ? 0.52 : 0),
        0.097,
      ]),
      0.0036,
      5,
    ),
    0xff780e,
    2.6,
  );
  for (let j = -2; j <= 2; j++)
    p.add(j === 2 ? 'foundryOrange' : 'black', face(j === -2 ? 0.037 : 0.023, 0.064, 10).translate(j * 0.097, 0.07, 0.03));
  return p;
}

const trades = ['FLOOR PA', 'BUS TIE', 'LOAD CELL', 'DISPATCH', 'CHART', 'HOIST', 'BRIDGE XY', 'TUNDISH', 'INDEX', 'PATCH', 'QUENCH'];
export function readingLamp() {
  const p = new Part();
  p.add(
    'hullBlack',
    turn(
      [
        [0, 0],
        [0.105, 0],
        [0.11, 0.033],
        [0.088, 0.052],
        [0.068, 0.123],
        [0.03, 0.135],
        [0, 0.135],
      ],
      18,
    ),
  );
  p.add('brass', rod(0.032, 0.046).translate(0, 0.124, 0));
  const neck: V3[] = Array.from({ length: 17 }, (_, i) => [
    0.145 * (1 - cos((i * PI) / 16)),
    0.16 + 0.289 * sin((i * PI) / 20) + (0.167 * i) / 16,
    (0.05 * i) / 16,
  ]);
  p.add('black', tube(neck, 0.016, 9));
  p.add(
    'dispatchSteel',
    turn(
      [
        [0.148, 0],
        [0.151, 0.014],
        [0.125, 0.064],
        [0.09, 0.099],
        [0.036, 0.12],
        [0.027, 0.158],
        [0, 0.158],
      ],
      24,
    )
      .rotateZ(0.24)
      .translate(0.32, 0.36, 0.05),
  );
  p.merge(reflector(0.145, 0.11), 0.32, 0.36, 0.05, 0, 0, 0.24);
  p.add(
    'black',
    tube(
      [
        [0, 0.032, -0.07],
        [-0.08, 0.02, -0.15],
        [-0.19, 0.009, -0.19],
        [-0.21, 0.006, -0.35],
        [-0.21, -0.09, -0.35],
      ],
      0.005,
      6,
    ),
  );
  return p;
}

function quadrant(p: Part) {
  p.merge(readingLamp(), -0.285, 0.922, 0.693);
  p.add('hullBlack', box(0.384, 0.031, 0.253, 0.013).translate(-0.138, 0.938, 0.897));
  for (const s of [-1, 1]) p.add('dispatchSteel', box(0.013, 0.058, 0.252).translate(-0.138 + s * 0.187, 0.962, 0.897));
  p.merge(towel(), -0.132, 0.946, 1.078);
  for (let j = 0; j < 3; j++) {
    const x = 0.303 + j * 0.162,
      a = -0.37 + j * 0.29;
    p.add(
      'dispatchSteel',
      rod(0.131, 0.159, 20)
        .rotateZ(PI / 2)
        .translate(x + 0.08, 0.914, 0.791),
    );
    p.add(
      'black',
      rod(0.134, 0.036, 20)
        .rotateZ(PI / 2)
        .translate(x + 0.018, 0.914, 0.791),
    );
    p.add('railSteel', rod(0.013, 0.331, 8).rotateX(a).translate(x, 0.95, 0.791));
    p.add(
      'black',
      turn(
        [
          [0, 0],
          [0.036, 0.013],
          [0.041, 0.053],
          [0.027, 0.083],
          [0, 0.09],
        ],
        14,
      )
        .translate(0, 0.29, 0)
        .rotateX(a)
        .translate(x, 0.95, 0.791),
    );
  }
}
// Rolled returns, boot grime and rubbed paint around the recessed pull.
function cupboard(w: number, buckled: boolean) {
  const f = new Faces();
  const half = w / 2;
  const xs = [-half, -half + 0.012, -half + 0.061, -0.16, -0.1, 0, 0.1, 0.16, half - 0.061, half - 0.012, half];
  const ys = [-0.3435, -0.3315, -0.23, 0.11, 0.191, 0.23, 0.263, 0.296, 0.3315, 0.3435];
  if (buckled) {
    for (let i = 0; i < 19; i++) xs.push(-0.092 + i * 0.025);
    for (let i = 0; i < 14; i++) ys.push(-0.213 + i * 0.021);
    for (const axis of [xs, ys]) axis.sort((a, b) => a - b);
  }
  function at(i: number, j: number): Vert {
    const x = xs[i], y = ys[j];
    const edge = Math.min(half - Math.abs(x), 0.3435 - Math.abs(y));
    const grip = Math.abs(x) <= 0.1 && Math.abs(y - 0.263) < 0.034;
    const a = (x - 0.137) * 6,
      b = (y + 0.074 + x * 0.21) * 19;
    const dent = buckled ? Math.exp(-a * a - b * b) : 0;
    return {
      p: [x, y, (edge < 0.001 ? 0.01 : 0.0205) - 0.027 * dent],
      n: [-0.054 * (6 * a + 4 * b) * dent, -1.026 * b * dent, 1],
      uv: [x, y],
      shade: (0.34 + 0.98 * (y + 0.3435)) * (edge < 0.02 ? 0.72 : 1) * (1 - 0.2 * dent),
      wear: edge < 0.015 ? 0.87 : grip ? 0.73 : 0,
    };
  }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) f.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  return f.build();
}
export function station(w: number, i: number) {
  const p = new Part();
  p.add('charcoal', box(w, 0.85, 0.66, 0.04).translate(0, 0.45, 0.56));
  p.add('dispatchTop', box(w, 0.085, 0.88, 0.018).translate(0, 0.875, 0.62), { slide: true });
  p.add('dispatchTop', box(w, 0.046, 0.05, 0.013).translate(0, 0.893, 1.052), { slide: true, shade: 1.17 });
  for (const s of [-1, 1]) {
    const x = s * w * 0.245;
    const paint = (i + s) % 4 ? 'dispatchSage' : 'foundryOrange';
    p.add(paint, box(w * 0.476, 0.687, 0.031, 0.006, { open: ['+z'] }).translate(x, 0.45, 0.9035));
    p.add(paint, cupboard(w * 0.476, i === 5 && s === 1).translate(x, 0.45, 0.909), {
      shade: 0.94 + hash(i, s) * 0.32,
      slide: true,
    });
    p.decal({ kind: 'scuff', seed: i + 2, w: 0.36, h: 0.17, color: 0x3b241b, strength: 0.92 }, x, 0.688, 0.934);
    p.decal({ kind: 'scuff', seed: i + 4, w: 0.62, h: 0.132, color: 0x211916, strength: 0.85 }, x + 0.16 * s, 0.17, 0.934);
    const elbow = x + 0.12 * s;
    p.decal({ kind: 'scuff', w: 0.38, h: 0.126, seed: i, strength: 0.68, color: 0xe2c598 }, elbow, 0.921, 0.967, 0, -PI / 2);
    p.decal({ kind: 'scuff', w: 0.49 + 0.34 * hash(s, i), h: 0.032, seed: i + s + 3, strength: 0.93, color: 0xaba59c },
      elbow, 0.899, 1.078);
    if ((i + s) % 3 === 0) {
      const points = Array.from({ length: 19 }, (_, j): V3 => [x + 0.054 * cos(j * 0.31), 0.92, 0.871 + 0.054 * sin(j * 0.31)]);
      p.add('leatherDark', tube(points, 0.0025, 4));
      p.add(
        'black',
        box(0.041, 0.003, 0.009, 0.001)
          .rotateY(0.45)
          .translate(x + 0.139, 0.92, 0.934),
      );
    }
    p.add('black', box(0.19, 0.046, 0.018).translate(x, 0.712, 0.938));
    p.add('dispatchTop', box(0.198, 0.017, 0.043, 0.004).translate(x, 0.734, 0.954), { shade: 1.26 });
    for (const y of [0.22, 0.64]) p.add('steel', rod(0.014, 0.08, 8).translate(x + s * w * 0.224, y, 0.934));
  }
  const q = new Part();
  q.add('dispatchSage', box(w - 0.025, 0.39, 0.121, 0.021, { border: 0.25 }), { wear: 1, shade: 0.92, slide: true });
  for (const s of [-1, 1]) {
    for (const y of [-0.158, 0.138]) q.add('stainless', face(0.012, 0.013, 6).translate(s * (w / 2 - 0.066), y, 0.058));
    p.decal({ kind: 'drip', w: 0.22, h: 0.512, seed: (i + s + 3) % 3, strength: 0.53 }, s * w * 0.266, 0.383, 0.933);
  }
  if (i === 3) {
    for (let k = 0; k < 3; k++)
      q.decal(
        { kind: 'plate', title: ['FREIGHT', 'CRANE', 'FLOOR'][k], lines: ['DIRECT'], w: 0.216, h: 0.094 },
        -0.5 + k * 0.46,
        0.058,
        0.064,
      );
    const pad = new Part();
    pad.add('leather', box(0.295, 0.019, 0.287, 0.005));
    pad.add('cream', box(0.267, 0.006, 0.265, 0).translate(0, 0.013, 0));
    for (let k = 0; k < 7; k++) pad.add('ink', box(0.14 + hash(k) * 0.056, 0.001, 0.002, 0).translate(-0.014, 0.017, -0.081 + k * 0.025));
    pad.add('brass', box(0.112, 0.016, 0.023).translate(0, 0.02, -0.119));
    p.merge(pad, -0.861, 0.931, 0.817, -0.21);
  }
  q.add('dispatchSteel', box(w, 0.041, 0.17).translate(0, 0.188, 0));
  q.decal({ kind: 'stencil', text: trades[i], size: 0.044 }, -0.919, -0.134, 0.064);
  const fitted = instrument(p, q, i);
  const count = fitted ? 0 : [0, 0, 1, 0, 2, 1, 0, 0, 2, 0, 5][i];
  for (let k = 0; k < count; k++) {
    const x = (i === 5 ? 0.921 : i === 4 ? -0.82 : i === 2 || i === 6 ? 0.72 : -(count - 1) * 0.162) + k * 0.324;
    q.add('black', face(0.117, 0.043, 22).translate(x, 0.033, 0.047));
    q.add('railSteel', face(0.103, 0.013, 24).translate(x, 0.033, 0.09));
    q.decal(
      {
        kind: 'dial',
        unit: ['Pa', 'V', 't', '', 'K', 't', 'm', 'K', 'rpm', 'A', 'bar'][i],
        max: [400, 480, 80, 0, 1800, 65, 40, 2000, 12, 900, 16][i] + k * 5,
        at: hash(i, k) * 0.79,
        w: 0.189,
      },
      x,
      0.033,
      0.104,
    );
    for (const s of [-1, 1]) {
      q.add('black', face(0.021, 0.028, 10).translate(x + s * 0.05, -0.128, 0.058));
      q.add(
        'stainless',
        rod(0.008, 0.05, 6)
          .rotateX(hash(k, s, i) + 1)
          .translate(x + s * 0.05, -0.128, 0.079),
      );
    }
  }
  if (i === 10)
    for (const [k, label] of ['INLET', 'BYPASS', 'RETURN', 'PUMP', 'HEADER'].entries()) {
      q.decal({ kind: 'stencil', text: label, size: 0.028, color: 0xd1c8b7 }, (k - 2) * 0.324, -0.094, 0.065);
    }
  if (i === 5) {
    q.add('brass', face(0.057, 0.032).translate(0.183, 0.047, 0.057));
    q.lens(face(0.042, 0.013).translate(0.183, 0.047, 0.091), 0xff8e23, 2.2);
    q.decal({ kind: 'stencil', text: 'BRAKE', size: 0.041 }, 0.183, -0.06, 0.066);
    quadrant(p);
  }
  // The pooled lamps cover the near bank. The light on the panels survives the pool handover.
  const pilot = fitted ? -0.957 : i === 5 ? -0.65 : i === 4 ? 0.36 : i === 10 ? 0.87 : -0.91;
  for (let k = 0; k < (fitted ? 1 : 1 + (i % 3)); k++) {
    const x = pilot + k * 0.093;
    q.add('dispatchSteel', face(0.041, 0.034).translate(x, 0.056, 0.057));
    q.lens(face(0.031, 0.017).translate(x, 0.056, 0.092), k === 1 ? 0xff6018 : 0xffae3b, 2.7);
  }
  q.wash(0xffefd8, 0.054, w * 0.97, 0.36, 0.04, 0.012, 0.065);
  p.wash(0xffefde, 0.018, w * 0.97, 0.57, 0.04, 0.921, 0.764, 0, -PI / 2);
  p.merge(q, 0, 1.092, 0.38, 0, -0.53);
  if (i === 3) for (let j = 0; j < 3; j++) p.merge(phone(j), -0.5 + j * 0.46, 0.921, 0.67, 0.08 - j * 0.09);
  else if (i === 4) {
    p.merge(recorder(), 0.26, 0.922, 0.456);
    // Chart speed and pen zero, below the two thermocouples.
    p.add('hullBlack', box(0.752, 0.086, 0.267, 0.022).translate(-0.651, 0.958, 0.77));
    for (const [k, label] of ['FEED', 'ZERO', 'RANGE'].entries()) {
      const x = -0.89 + k * 0.239;
      p.add('dispatchSteel', rod(0.078, 0.021, 18).translate(x, 1.001, 0.771));
      p.add('black', rod(0.055, 0.061, 16).translate(x, 1.021, 0.771));
      p.add(
        'cream',
        box(0.01, 0.004, 0.046)
          .translate(0, 0, -0.025)
          .rotateY(k * 1.25 - 0.92)
          .translate(x, 1.084, 0.771),
      );
      p.decal({ kind: 'stencil', text: label, size: 0.029 }, x, 1.004, 0.871, 0, -PI / 2);
    }
  } else if (i === 2) p.merge(scope(), -0.519, 0.92, 0.838, -0.52);
  else if (i === 8) {
    for (let k = 0; k < 2; k++) {
      const x = -0.37 + k * 0.245;
      p.add(
        'steelDark',
        rod(0.154, 0.212, 24)
          .rotateZ(PI / 2)
          .translate(x + 0.106, 0.915, 0.756),
      );
      p.add(
        'rubber',
        rod(0.164, 0.051, 24)
          .rotateZ(PI / 2)
          .translate(x + 0.025, 0.915, 0.756),
      );
      const a = -0.42 + k * 0.34;
      p.add('railSteel', rod(0.018, 0.38, 10).rotateX(a).translate(x, 0.942, 0.756));
      p.add(
        'foundryOrange',
        turn(
          [
            [0, 0],
            [0.043, 0.016],
            [0.047, 0.067],
            [0.034, 0.086],
            [0, 0.09],
          ],
          14,
        )
          .translate(0, 0.33, 0)
          .rotateX(a)
          .translate(x, 0.942, 0.756),
      );
    }
  } else if (!fitted && i !== 5)
    for (let j = 0; j < (i % 4) + 2; j++) {
      const x = -0.61 + j * 0.277;
      p.add('black', box(0.234, 0.027, 0.24).translate(x, 0.932, 0.736));
      for (let k = 0; k < 3; k++)
        p.add(k === i % 3 ? 'foundryOrange' : 'cream', box(0.049, 0.033, 0.094).translate(x + 0.067 * (k - 1), 0.956, 0.77));
      p.lens(rod(0.016, 0.01, 9).translate(x, 0.948, 0.659), j % 2 ? 0xffae46 : 0xff6022, 1.4);
    }
  if (fitted && i !== 0) {
    // Hand controls wired through the top. Keep the working area clear for charts.
    const x = i === 6 ? 0.713 : i === 7 ? -0.746 : -0.59;
    const dial = new Part();
    dial.add('dispatchSteel', box(0.387, 0.052, 0.204, 0.016).translate(0, 0.944, 0.817));
    for (const side of [-1, 1]) {
      dial.add('black', rod(0.065, 0.033, 18).translate(side * 0.09, 0.965, 0.817));
      dial.add('railSteel', rod(0.046, 0.042, 16).translate(side * 0.09, 0.995, 0.817));
      dial.add(
        'ink',
        box(0.009, 0.004, 0.035)
          .translate(0, 0, -0.021)
          .rotateY(i * side * 0.74)
          .translate(side * 0.09, 1.038, 0.817),
      );
    }
    p.merge(dial, x, 0, 0);
    p.decal(
      {
        kind: 'stencil',
        text: i === 1 ? 'TEST    RESET' : i === 6 ? 'RANGE    ZERO' : i === 7 ? 'LOW    HIGH' : 'SEND    LEVEL',
        size: 0.029,
        color: 0x211d1a,
      },
      x,
      0.921,
      0.965,
      0,
      -PI / 2,
    );
  }
  if ([0, 3, 7, 10].includes(i)) {
    const cup = new Part();
    mug(cup);
    p.merge(cup, 0.794, 0.92, 0.869, i * 0.78);
  }
  if (i % 3 === 1) {
    p.add('steel', rod(0.086, 0.057).translate(0.91, 0.92, 0.694));
    p.add(
      'black',
      tube(
        [
          [0.91, 0.96, 0.694],
          [0.91, 1.28, 0.694],
          [0.878, 1.42, 0.693],
          [0.74, 1.47, 0.71],
          [0.633, 1.44, 0.753],
        ],
        0.013,
        9,
      ),
    );
    p.add(
      'warmGreyDark',
      turn(
        [
          [0.105, 0],
          [0.11, 0.012],
          [0.04, 0.098],
          [0.038, 0.12],
          [0, 0.12],
        ],
        20,
      ).translate(0.633, 1.337, 0.753),
    );
    p.merge(reflector(0.101, 0.081), 0.633, 1.337, 0.753);
    p.lamp(0.58, 1.286, 0.852, 0xffdfb9, 0.46, 1.8);
  }
  return p;
}
