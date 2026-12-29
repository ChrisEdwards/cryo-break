import { Part } from '../kit/paint';
import { box, rod, tube, turn, type V3 } from '../kit/shape';

const { PI, sin, cos } = Math;
const face = (r: number, d: number, n = 16) => rod(r, d, n).rotateX(PI / 2);

// The hood's own coordinates. Its mounting plane is at 60.5 mm.
function breakers(q: Part) {
  for (let k = 0; k < 8; k++) {
    const x = (k - 3.5) * 0.18,
      off = k === 5 || k === 1;
    q.add('steelDark', box(0.161, 0.349, 0.067, 0.01).translate(x, 0, 0.089));
    q.add('black', box(0.072, 0.181, 0.024, 0.009).translate(x, 0.019, 0.129));
    q.add(
      'railSteel',
      rod(0.023, 0.106, 9)
        .rotateZ(PI / 2)
        .translate(x + 0.053, 0.018, 0.159),
    );
    const toggle = new Part();
    toggle.add('railSteel', box(0.045, 0.109, 0.026).translate(0, 0.047, 0));
    toggle.add(off ? 'red' : 'cream', box(0.118, 0.044, 0.061, 0.012).translate(0, 0.103, 0));
    q.merge(toggle, x, 0.019, 0.155, 0, off ? 2.52 : 0.59);
    q.lens(box(0.071, 0.019, 0.007).translate(x, 0.14, 0.126), off ? 0xff310b : 0xffbc50, off ? 1.8 : 0.58);
    q.decal({ kind: 'stencil', text: 'B' + (21 + k), size: 0.032, color: 0xeae0ce }, x, -0.133, 0.126);
  }
}

function patch(q: Part) {
  q.add('hullBlack', box(1.457, 0.335, 0.044, 0.009).translate(0, 0, 0.079));
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 0.118;
    q.decal({ kind: 'stencil', text: String(11 + i), size: 0.033, color: 0xffebcd }, x, 0.126, 0.103);
    for (let j = 0; j < 3; j++) {
      const y = 0.058 - j * 0.089;
      q.add('brass', face(0.032, 0.019, 10).translate(x, y, 0.096));
      q.add('black', face(0.021, 0.007, 9).translate(x, y, 0.113));
    }
  }
  for (const [i, [a, b, row]] of [
    [0, 6, 1],
    [3, 10, 2],
    [5, 8, 0],
    [7, 11, 1],
    [1, 4, 2],
  ].entries()) {
    const path: V3[] = [];
    for (const j of [a, b]) {
      const x = (j - 5.5) * 0.118,
        y = 0.058 - (j === a ? 0 : row) * 0.089;
      q.add('railSteel', face(0.023, 0.059, 9).translate(x, y, 0.115));
      q.add(i % 2 ? 'red' : 'foundryOrange', face(0.031, 0.074, 10).translate(x, y, 0.158));
    }
    for (let k = 0; k <= 20; k++) {
      const t = k / 20,
        s = sin(PI * t);
      path.push([(a + (b - a) * t - 5.5) * 0.118, 0.058 - row * 0.089 * t - (0.192 - 0.016 * i) * s, 0.229 + (0.13 + i * 0.025) * s]);
    }
    q.add(i % 2 ? 'pipeRed' : 'rubber', tube(path, 0.012, 6));
  }
}

function pyrometers(q: Part) {
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.196,
      h = [0.245, 0.317, 0.29, 0.216, 0.187, 0.265][i];
    q.add('steelDark', box(0.163, 0.48, 0.084, 0.012).translate(x, 0.068, 0.09));
    q.add('cream', box(0.121, 0.409, 0.022).translate(x, 0.074, 0.136));
    q.add('black', box(0.026, 0.372, 0.011).translate(x - 0.021, 0.079, 0.152));
    q.lens(box(0.015, h, 0.006).translate(x - 0.021, h / 2 - 0.107, 0.161), 0xf23b09, 1.05);
    for (let j = 0; j <= 15; j++) q.add('ink', box(j % 5 ? 0.016 : 0.04, 0.004, 0.006).translate(x + 0.022, -0.097 + 0.023 * j, 0.15));
    q.add('brass', face(0.031, 0.028, 10).translate(x - 0.021, -0.108, 0.148));
    q.decal({ kind: 'stencil', text: 'T' + (i + 1), size: 0.031, color: 0x201812 }, x, 0.244, 0.151);
  }
}

function plot(p: Part) {
  const d = new Part();
  d.add('charcoal', face(0.378, 0.126, 40));
  d.add('railSteel', face(0.356, 0.021, 40).translate(0, 0, 0.124));
  d.add('black', face(0.33, 0.014, 40).translate(0, 0, 0.144));
  d.lens(face(0.312, 0.005, 40).translate(0, 0, 0.158), 0x053d32, 0.25);
  for (const r of [0.08, 0.156, 0.233, 0.304])
    d.lens(
      turn(
        [
          [r - 0.004, 0],
          [r, 0],
          [r, 0.004],
          [r - 0.004, 0.004],
          [r - 0.004, 0],
        ],
        40,
      )
        .rotateX(PI / 2)
        .translate(0, 0, 0.165),
      0x86efb5,
      1.34,
    );
  for (let i = 0; i < 12; i++)
    d.lens(
      box(0.003, 0.315, 0.003)
        .translate(0, 0.157, 0.17)
        .rotateZ((i * PI) / 6),
      0x7affc8,
      0.64,
    );
  d.lens(box(0.008, 0.298, 0.004).translate(0, 0.149, 0.175).rotateZ(-0.83), 0xbaff90, 2.6);
  for (const [x, y] of [
    [0.152, 0.132],
    [-0.102, -0.035],
    [-0.089, -0.06],
  ])
    d.lens(face(0.012, 0.006, 9).translate(x, y, 0.176), 0xe6ff86, 2);
  p.add('steelDark', box(0.628, 0.194, 0.446, 0.032).translate(0, 1.01, 0.66));
  p.merge(d, 0, 1.147, 0.529, 0, -1.01);
}

function address(p: Part) {
  // Folded horn with a rolled lip, a dark throat and a rear driver.
  const horn = new Part();
  horn.add('railSteel', face(0.103, 0.128).translate(0, 0, -0.122));
  horn.add(
    'coldSageDeep',
    turn(
      [
        [0.055, 0],
        [0.084, 0],
        [0.098, 0.136],
        [0.143, 0.246],
        [0.236, 0.345],
        [0.248, 0.355],
        [0.246, 0.37],
        [0.223, 0.37],
        [0.131, 0.254],
        [0.081, 0.138],
        [0.055, 0],
      ],
      32,
    ).rotateX(PI / 2),
  );
  horn.add('black', face(0.071, 0.042).translate(0, 0, 0.047));
  horn.add('brass', face(0.036, 0.09).translate(0, 0, 0.068));
  p.merge(horn, -0.28, 1.214, 0.526, -0.16);
  p.add('dispatchSteel', box(0.32, 0.284, 0.173, 0.022).translate(-0.28, 1.051, 0.598));
  p.add('black', rod(0.133, 0.05).translate(0.364, 0.917, 0.843));
  p.add(
    'railSteel',
    tube(
      [
        [0.364, 0.956, 0.843],
        [0.364, 1.083, 0.843],
        [0.322, 1.212, 0.876],
        [0.297, 1.235, 0.92],
      ],
      0.018,
      8,
    ),
  );
  p.add('charcoal', box(0.127, 0.187, 0.107, 0.047).translate(0.297, 1.286, 0.926));
  for (let j = -3; j <= 3; j++)
    p.add('railSteel', box(0.114 - 0.004 * j * j, 0.008, 0.012, 0.003).translate(0.297, 1.286 + 0.019 * j, 0.979));
  p.add(
    'rubber',
    tube(
      [
        [0.364, 0.95, 0.759],
        [0.483, 0.934, 0.678],
        [0.39, 0.934, 0.564],
        [0.248, 0.966, 0.488],
      ],
      0.009,
      6,
    ),
  );
}

export function instrument(p: Part, q: Part, i: number) {
  switch (i) {
    case 0: {
      const pa = new Part();
      address(pa);
      p.merge(pa, -0.38, 0, 0);
      break;
    }
    case 1:
      breakers(q);
      break;
    case 6:
      plot(p);
      break;
    case 7:
      pyrometers(q);
      break;
    case 9:
      patch(q);
      break;
    default:
      return false;
  }
  return true;
}
