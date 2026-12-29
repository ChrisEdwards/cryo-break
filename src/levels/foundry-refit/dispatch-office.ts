import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn, type V3 } from '../kit/shape';
import { phone, readingLamp } from './dispatch-desk';
import { mug } from '../hydroponics/archive-props';
import { control } from './layout';
import { crossings } from '../kit/ceiling';

const { PI, sin, cos } = Math;
const face = (r: number, h: number) => rod(r, h, 8).rotateX(PI / 2);
export function services() {
  const p = new Part();
  // Run to the actual wall intersections. The duct and the tray have different spans.
  for (const z of [-8.2, -4.8, 0.55]) {
    const [lo, hi] = crossings(control, 'x', z)[0],
      len = hi - lo;
    const duct = z === -8.2,
      tray = z === 0.55;
    const y = duct ? 5.18 : 5.24;
    if (duct)
      p.add(
        'dispatchSteel',
        rod(0.218, len, 28)
          .rotateZ(PI / 2)
          .translate(hi, y, z),
      );
    else {
      if (tray) {
        p.add('deckPerf', box(len, 0.025, 0.48).translate((lo + hi) / 2, y - 0.073, z));
        for (const s of [-1, 1]) p.add('pegSteel', box(len, 0.124, 0.027).translate((lo + hi) / 2, y - 0.018, z + s * 0.244));
      }
      for (let j = -2; j <= 2; j++)
        p.add(
          j === 1 ? 'foundryOrange' : tray || j % 2 ? 'black' : 'dispatchSteel',
          rod(tray ? 0.033 : 0.041, len, 10)
            .rotateZ(PI / 2)
            .translate(hi, y, z + j * 0.091),
        );
    }
    for (let x = lo + 0.54; x < hi; x += 1.91) {
      if (duct)
        p.add(
          'railSteel',
          rod(0.232, 0.065, 24)
            .rotateZ(PI / 2)
            .translate(x + 0.03, y, z),
          { shade: 0.55 },
        );
      const foot = y - (duct ? 0.246 : 0.108);
      p.add('dispatchSteel', box(0.081, 0.039, 0.62, 0.006).translate(x, foot, z));
      for (const s of [-1, 1]) {
        p.add('steelDark', rod(0.015, 5.55 - foot, 7).translate(x, foot - 0.025, z + s * 0.28));
        p.add('railSteel', rod(0.027, 0.018, 6).translate(x, foot - 0.037, z + s * 0.28));
      }
    }
  }
  const hood = new Part();
  hood.add(
    'hullBlack',
    turn(
      [
        [0.752, 0],
        [0.757, 0.025],
        [0.727, 0.061],
        [0.565, 0.238],
        [0.358, 0.35],
        [0.186, 0.383],
        [0.166, 0.494],
        [0, 0.494],
      ],
      48,
    ),
  );
  hood.add(
    'dispatchCream',
    turn(
      [
        [0.154, 0.35],
        [0.39, 0.294],
        [0.718, 0.027],
        [0.753, 0.022],
        [0.753, -0.006],
        [0.716, -0.006],
        [0.716, 0.022],
      ],
      48,
    ),
  );
  hood.add('dispatchSteel', rod(0.19, 0.053, 28).translate(0, 0.451, 0));
  hood.lens(rod(0.611, 0.022, 40).translate(0, 0.043, 0), 0xffe1af, 0.67);
  for (const x of [-0.34, 0.34]) {
    hood.add('steelDark', box(0.045, 0.42, 0.054).translate(x, 0.566, 0));
    hood.add('railSteel', face(0.036, 0.069).translate(x, 0.397, -0.03));
  }
  hood.add('dispatchSteel', box(0.862, 0.081, 0.54, 0.012).translate(0, 0.79, 0));
  hood.add(
    'black',
    tube(
      [
        [0, 0.47, 0],
        [0, 0.62, 0],
        [0.16, 0.73, 0],
        [0.17, 0.85, 0],
      ],
      0.034,
    ),
  );
  hood.lamp(0, -0.21, 0, 0xffdaac, 12, 5.3);
  p.merge(hood, -7.6, 4.339, -4.8);
  return p;
}

function documents(n: number) {
  const p = new Part();
  for (let j = 0; j < n; j++)
    p.add(
      j % 2 ? 'cream' : 'pearlWarm',
      box(0.446, 0.004, 0.31, 0)
        .rotateY(0.44 * hash(n, j) - 0.2)
        .translate(0.052 * hash(j), 0.003 + j * 0.005, 0),
    );
  for (let j = 0; j < 9; j++) p.add('ink', box(0.09 + 0.153 * hash(j), 0.001, 0.003, 0).translate(-0.03, 0.002 + n * 0.005, j * 0.024 - 0.105));
  p.add(
    'red',
    rod(0.006, 0.18, 6)
      .rotateZ(1.54)
      .rotateY(0.92)
      .translate(0.178, 0.012 + n * 0.005, -0.046),
  );
  return p;
}
export function writingDesk(i: number) {
  const p = new Part(),
    s = i ? -1 : 1;
  p.add('dispatchSteel', box(2.31, 0.075, 1, 0.02).translate(0, 0.795, 0));
  p.add('dispatchLino', box(2.282, 0.016, 0.978, 0.006).translate(0, 0.837, 0), { slide: true });
  p.add('hullBlack', box(2.16, 0.43, 0.052).translate(0, 0.51, -0.418));
  for (const z of [-0.4, 0.4]) {
    p.add('dispatchSteel', box(0.074, 0.77, 0.067, 0.013).translate(s, 0.39, z));
    p.add('rubber', rod(0.057, 0.038).translate(s, 0, z));
  }
  p.add('hullBlack', box(0.64, 0.76, 0.89, 0.029).translate(-s * 0.778, 0.39, 0));
  for (let j = 0; j < 3; j++) {
    const y = 0.187 + j * 0.219;
    p.add(i ? 'coldSage' : 'dispatchCream', box(0.59, 0.207, 0.043, 0.01).translate(-s * 0.778, y, 0.45), { wear: 0.85, slide: true });
    p.add('black', box(0.182, 0.052, 0.02, 0.007).translate(-s * 0.778, y, 0.478));
    p.add('railSteel', box(0.19, 0.015, 0.048).translate(-s * 0.778, y + 0.021, 0.488));
  }
  p.merge(readingLamp(), -0.838, 0.846, -0.154);
  p.merge(documents(i ? 3 : 6), 0.019, 0.85, 0.185, i ? 0.17 : -0.28);
  if (i) p.merge(phone(2), 0.714, 0.846, -0.185, -0.33);
  else {
    const cup = new Part();
    mug(cup);
    p.merge(cup, 0.59, 0.847, 0.187);
    p.merge(documents(9), 0.63, 0.846, -0.189, 0.04);
  }
  p.add(
    'dispatchSteel',
    turn(
      [
        [0, 0],
        [0.064, 0],
        [0.064, 0.126],
        [0.068, 0.128],
        [0.059, 0.132],
        [0.057, 0.021],
        [0, 0.021],
      ],
      18,
    ).translate(-0.43, 0.848, -0.216),
  );
  for (let j = 0; j < 7; j++)
    p.add(
      j % 3 ? 'foundryAmber' : 'red',
      rod(0.005, 0.161 + 0.064 * hash(i, j), 6)
        .rotateZ(0.31 * sin(j))
        .translate(-0.43, 0.87, -0.216 + 0.037 * cos(j)),
    );
  p.decal({ kind: 'scuff', w: 0.61, h: 0.22, seed: i, strength: 0.6, color: 0xc7bb9e }, -0.273, 0.847, 0.35, 0, -PI / 2);
  return p;
}

function schedule(p: Part) {
  p.add('hullBlack', box(6.06, 1.729, 0.124, 0.031).translate(3.15, 1.955, 0.262));
  for (const y of [1.11, 2.81]) p.add('dispatchSteel', box(6.14, 0.055, 0.175).translate(3.15, y, 0.273));
  for (let j = 0; j < 3; j++) {
    const a = 0.23 + j * 2;
    p.add('black', box(1.947, 1.53, 0.025).translate(a + 0.926, 1.961, 0.335));
    p.decal(
      { kind: 'stencil', text: ['LADLE   /   QUEUE', 'MOULD   /   FILL', 'MOULD   /   RELEASE'][j], size: 0.127, color: 0xf9dcad },
      a + 0.926,
      2.59,
      0.353,
    );
    for (let row = 0; row < 3; row++) {
      const y = 2.252 - row * 0.394;
      p.add('dispatchSteel', box(1.88, 0.029, 0.036).translate(a + 0.93, y + 0.138, 0.36));
      for (let k = 0; k < 5; k++) {
        const x = a + 0.194 + k * 0.37,
          id = row * 5 + k;
        p.add(
          'brass',
          tube(
            [
              [x, y + 0.14, 0.35],
              [x, y + 0.14, 0.436],
              [x, y + 0.172, 0.443],
            ],
            0.012,
            6,
          ),
        );
        if (hash(id, j) < 0.23 || (j === 2 && id > 7)) continue;
        const q = new Part();
        q.add(j === 0 ? 'foundryAmber' : id % 4 ? 'dispatchCream' : 'coldSage', box(0.28, 0.271, 0.019, 0.009), { slide: true, wear: 0.72 });
        q.add('brass', face(0.022, 0.009).translate(0, 0.109, 0.01));
        q.decal(
          { kind: 'stencil', text: String(j ? 1 + ((id + 5 * j) % 12) : 214 + id).padStart(j ? 2 : 3, '0'), size: 0.127, color: 0x141514 },
          0,
          -0.012,
          0.014,
        );
        p.merge(q, x, y + 0.026, 0.409, 0, -0.071, 0.16 * hash(j, id) - 0.08);
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = 0.86 + 1.52 * k;
    p.add('hullBlack', box(1.51, 0.932, 0.74, 0.026).translate(x, 0.476, 0.481));
    p.add('dispatchSteel', box(1.517, 0.057, 0.84, 0.014).translate(x, 0.951, 0.493));
    for (let j = 0; j < 6; j++) {
      const y = 0.164 + j * 0.138,
        out = k === 1 && j === 4 ? 0.402 : 0,
        z = 0.868 + out;
      p.add(k === 2 ? 'coldSageDeep' : 'dispatchCream', box(1.46, 0.126, 0.035, 0.008).translate(x, y, z), { wear: 1, slide: true });
      for (const s of [-1, 1]) {
        const a = x + s * 0.464;
        p.add(
          'railSteel',
          tube(
            [
              [a - 0.105, y, z],
              [a - 0.094, y, z + 0.079],
              [a + 0.094, y, z + 0.079],
              [a + 0.105, y, z],
            ],
            0.011,
            6,
          ),
        );
        if (out) p.add('steelDark', box(0.026, 0.102, out).translate(x + s * 0.702, y, z - out / 2));
      }
      p.add('brass', box(0.205, 0.079, 0.016).translate(x, y, z + 0.024));
      p.add('cream', box(0.184, 0.055, 0.009).translate(x, y, z + 0.037));
      if (out) {
        p.add('steelDark', box(1.415, 0.022, out).translate(x, y - 0.051, z - out / 2));
        p.add('cream', box(0.71, 0.013, 0.524).translate(x, y + 0.075, z - 0.128));
        p.add(
          'cream',
          box(0.71, 0.376, 0.013)
            .rotateX(-0.086)
            .translate(x, y - 0.11, z + 0.146),
        );
        p.decal(
          { kind: 'plate', title: 'SECTION   A-A', lines: ['MOULD  06', 'REV  3'], w: 0.233, h: 0.104 },
          x + 0.189,
          y - 0.195,
          z + 0.165,
          0,
          -0.086,
        );
        for (const dx of [-0.18, 0, 0.18]) {
          const section = new Part();
          for (const sign of [-1, 1]) {
            section.add('ink', box(0.134, 0.004, 0.002, 0).translate(0, 0.065 * sign, 0));
            section.add(
              'ink',
              box(0.005, 0.13, 0.002, 0)
                .rotateZ(0.137 * sign)
                .translate(0.058 * sign, 0, 0),
            );
          }
          section.add('ink', box(0.002, 0.161, 0.002, 0));
          p.merge(section, x + dx, y - 0.036, z + 0.151, 0, -0.086);
        }
      }
    }
  }
  p.merge(documents(6), 4.24, 0.985, 0.489, 0.18);
  p.lamp(3.17, 2.87, 1.52, 0xffdeb4, 12, 6);
  for (const x of [1.19, 5.15]) p.add('hullBlack', box(0.076, 0.263, 0.433).translate(x, 2.917, 0.219));
  p.add('dispatchSteel', box(4.7, 0.115, 0.48, 0.024).translate(3.17, 3, 0.404));
  p.lens(box(4.52, 0.017, 0.129).translate(3.17, 2.935, 0.546), 0xffe8cb, 1.24);
}
function relay(p: Part) {
  for (const x of [0.24, 1.96]) for (const z of [0.19, 0.639]) p.add('dispatchSteel', box(0.057, 2.68, 0.047).translate(x, 1.34, z));
  for (let j = 0; j < 6; j++) {
    const y = 0.119 + j * 0.449;
    p.add('hullBlack', box(1.84, 0.054, 0.557, 0.011).translate(1.1, y, 0.401));
    for (let k = 0; k < 13; k++) {
      if (k > 5 + Math.floor(8 * hash(j))) break;
      const x = 0.342 + k * 0.121,
        h = 0.299 + 0.083 * hash(j, k);
      const q = new Part();
      q.add(k % 4 === 0 ? 'foundryBlue' : j % 2 ? 'vaultDark' : 'leatherDark', box(0.106, h, 0.333, 0.011).translate(0, h / 2, 0));
      q.add('cream', box(0.078, 0.136, 0.005).translate(0, h - 0.096, 0.168));
      q.add('railSteel', face(0.025, 0.006).translate(0, 0.068, 0.167));
      q.add('black', face(0.018, 0.006).translate(0, 0.068, 0.174));
      p.merge(q, x, y + 0.029, 0.398 + 0.073 * hash(k, j), 0, 0, k === 12 ? -0.22 : 0);
    }
  }
  p.add('hullBlack', box(1.46, 2.33, 0.38, 0.034).translate(3.76, 1.209, 0.382));
  for (const s of [-1, 1]) {
    p.add('coldSage', box(0.055, 2.32, 0.15).translate(3.76 + s * 0.697, 1.21, 0.624));
    p.add('dispatchSteel', rod(0.05, 1.26).translate(3.76 + s * 0.38, 2.32, 0.351));
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.472 + 0.49 * j;
    p.add('railSteel', box(1.321, 0.062, 0.052).translate(3.76, y, 0.592));
    for (let k = 0; k < 8; k++) {
      const x = 3.21 + k * 0.155;
      p.add(k % 3 ? 'dispatchCream' : 'black', box(0.119, 0.19, 0.124, 0.009).translate(x, y, 0.66));
      p.add('brass', face(0.023, 0.02).translate(x, y + 0.04, 0.724));
      p.add(
        k % 2 ? 'pipeBlue' : 'copper',
        tube(
          [
            [x, y - 0.078, 0.71],
            [x, y - 0.168, 0.75],
            [x + 0.062, y - 0.21, 0.659],
            [4.408, y - 0.23, 0.637],
            [4.408, 0.199, 0.582],
          ],
          0.009,
          5,
        ),
      );
    }
  }
  const door = new Part();
  door.add('coldSage', box(0.68, 2.28, 0.061, 0.019).translate(0.34, 0, 0), { wear: 1 });
  door.add('pegSteel', box(0.46, 0.46, 0.028).translate(0.34, 0.508, 0.034));
  door.add('railSteel', box(0.04, 0.288, 0.065).translate(0.596, 0, 0.048));
  p.merge(door, 3.06, 1.21, 0.692, -1.99);
  for (const y of [0.28, 2.1]) p.add('railSteel', rod(0.033, 0.136).translate(3.06, y, 0.694));
  p.decal({ kind: 'plate', title: 'INDEX RELAYS', lines: ['BUS  2'], w: 0.49, h: 0.151 }, 3.76, 2.235, 0.58);
}
export function dispatchWall(board: boolean) {
  const p = new Part();
  if (board) schedule(p);
  else relay(p);
  return p;
}
