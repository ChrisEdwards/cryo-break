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
// Inward profile, porcelain socket, pear-shaped bulb. Only the glass emits.
export function reflector(radius: number, depth: number) {
  const p = new Part();
  p.add(
    'whiteCool',
    turn(
      [
        [0.14, 0.94],
        [0.36, 0.84],
        [0.64, 0.65],
        [0.89, 0.22],
        [0.98, 0.01],
        [1, 0],
      ],
      32,
    ).scale(radius, depth, radius),
    { wear: 0, shade: 0.69 },
  );
  p.add('dispatchSteel', rod(radius * 0.18, depth * 0.57, 16).translate(0, depth * 0.44, 0));
  p.lens(
    turn(
      [
        [0, -0.09],
        [0.1, -0.07],
        [0.16, 0.04],
        [0.17, 0.21],
        [0.105, 0.42],
        [0.1, 0.5],
        [0, 0.5],
      ],
      20,
    ).scale(radius, depth, radius),
    0xffce87,
    1.34,
  );
  return p;
}
export function shade(consoleBank = false) {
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
  p.merge(reflector(0.334, 0.195));
  p.lamp(0, -0.77, 0, 0xffd19b, consoleBank ? 5.3 : 5.2, consoleBank ? 3.6 : 6);
  return p;
}

export function model(p: Part) {
  p.add('dispatchLino', box(2.93, 0.065, 2.93, 0.028).translate(0, 0.944, 0));
  p.add('dispatchSteel', rod(1.318, 0.018, 72).translate(0, 0.977, 0));
  p.lens(ring(1.266, 0.012, 0.024, 80).translate(0, 0.995, 0), 0xffae35, 1.79);
  p.add('black', ring(1.116, 0.061, 0.34, 64).translate(0, 1, 0));
  p.add('brass', ring(1.119, 0.013, 0.36, 64).translate(0, 1.058, 0));
  p.add('stainless', rod(0.208, 0.096, 32).translate(0, 0.995, 0));
  p.add('steelDark', ring(0.185, 0.024, 0.03).translate(0, 1.09, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    // Turned brass, as model makers do it, dulled by twelve years of thumbs.
    const q = new Part();
    q.add('steelDark', box(0.094, 0.049, 0.72).translate(0, 1.029, 0.468));
    q.add('steelDark', box(0.028, 0.016, 0.55, 0.003).translate(0, 1.056, 0.484));
    q.add(
      'brass',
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
      { shade: 0.62 + 0.03 * (i % 4), wear: 0.8 },
    );
    q.add('railSteel', ring(0.165, 0.008, 0.039, 24).translate(0, 1.2, 0.941), { wear: 0.65, shade: 0.68 });
    for (const sign of [-1, 1]) {
      q.add('brass', rod(0.017, 0.116, 8).translate(0.146 * sign, 1.08, 0.94));
      q.add('black', rod(0.021, 0.014, 6).translate(0.146 * sign, 1.19, 0.94));
    }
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
  bridge.add('foundryOrange', box(0.22, 0.17, 0.164, 0.014).translate(-0.844, 1.354, 0.134));
  bridge.add('ink', box(0.195, 0.084, 0.171, 0.009).translate(-0.844, 1.379, 0.14));
  for (const x of [-0.934, -0.855, -0.748]) bridge.add('black', box(0.009, 0.107, 0.009, 0.002).translate(x, 1.377, 0.229));
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++)
      bridge.add(
        'steelDark',
        rod(0.024, 0.034, 10)
          .rotateX(PI / 2)
          .translate(0.43 + j * 0.071, 1.554, s * 0.14),
      );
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
      const drawer = new Part();
      drawer.add(i === 3 ? 'coldSage' : 'dispatchCream', box(0.89, i < 2 ? 0.242 : 0.752, 0.044).translate(x, y, 0.726), {
        slide: true,
        wear: 1,
      });
      drawer.add(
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
      const open = i === 1 && j === 2;
      if (open) {
        drawer.add('steelDark', box(0.842, 0.022, 0.38).translate(x, y - 0.094, 0.509));
        for (const side of [-1, 1]) drawer.add('dispatchSteel', box(0.018, 0.186, 0.38).translate(x + side * 0.412, y, 0.509));
        drawer.add('black', box(0.79, 0.012, 0.334).translate(x, y - 0.072, 0.524));
      }
      p.merge(drawer, 0, 0, open ? 0.187 : 0);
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
    for (let j = 0; j < 4; j++) {
      const packed = i === 1 && j === 2,
        base = 1.127 + j * 0.383;
      if (!packed && i + j === 3) {
        for (let n = 0; n < 4 + j; n++)
          p.add(
            n % 2 ? 'cream' : 'pearlWarm',
            box(0.424, 0.012, 0.363, 0.003)
              .rotateY(0.18 * hash(n, j))
              .translate(x + 0.268, base + 0.006 + n * 0.013, 0.474 + 0.064 * hash(j, n)),
          );
        continue;
      }
      const count = packed ? 12 : Math.floor(hash(i, j, 9) * 5);
      for (let k = 0; k < count; k++) {
        const r = packed ? 0.071 : 0.041 + 0.032 * hash(i, k, j),
          squash = packed ? 0.74 : k % 3 === 1 ? 0.48 : 0.96;
        const cx = x + 0.105 + (k % 4) * 0.161,
          cy = base + r * squash + 0.105 * Math.floor(k / 4);
        const len = 0.296 + 0.273 * hash(j, k, i),
          z = 0.211 + 0.048 * hash(i, j, k);
        p.add(
          (k + i) % 3 ? 'cream' : 'pearlWarm',
          ring(r, len, 0.005, 14)
            .scale(1, 1, squash)
            .rotateX(PI / 2)
            .translate(cx, cy, z),
          { shade: 0.72 + 0.26 * hash(i, j, k) },
        );
        if (k % 2 === 1)
          p.add(
            'leatherDark',
            ring(r + 0.003, 0.015, 0.004, 14)
              .scale(1, 1, squash)
              .rotateX(PI / 2)
              .translate(cx, cy, z + len * 0.77),
          );
      }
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
  for (const x of [8.064, 8.937])
    p.add(
      'steelDark',
      tube(
        [
          [x, 1.84, 0.088],
          [x, 1.84, 0.281],
        ],
        0.024,
      ),
    );
  for (const x of [5.028, 6.928])
    p.add(
      'steelDark',
      tube(
        [
          [x, 1.06, 0.129],
          [x, 1.06, 0.606],
          [x, 0.947, 0.606],
        ],
        0.022,
      ),
    );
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
  p.decal({ kind: 'plate', title: 'HOT WATER', lines: ['DRAIN DAILY'], w: 0.164, h: 0.079 }, 7.62, 1.485, 0.69);
  p.add(
    'black',
    tube(
      [
        [7.43, 1.086, 0.449],
        [7.236, 0.957, 0.467],
        [7.133, 0.954, 0.341],
        [7.148, 1.164, 0.141],
      ],
      0.008,
    ),
  );
  p.add('steel', box(0.077, 0.124, 0.065).translate(7.144, 1.172, 0.141));
  for (const x of [4.94, 5.662, 6.383]) {
    p.add('black', box(0.4, 0.071, 0.027).translate(x + 0.31, 1.091, 0.682));
    p.decal({ kind: 'stencil', text: x < 5 ? 'DIES' : x < 6 ? 'CRANE' : 'INDEX', size: 0.05 }, x + 0.31, 1.091, 0.7);
  }
  // Lipped tray, lidded tins and a squat spoon crock beside the boiler.
  p.add('dispatchSteel', box(0.884, 0.022, 0.503, 0.01).translate(8.486, 0.947, 0.516));
  for (const side of [-1, 1]) {
    p.add('railSteel', box(0.874, 0.032, 0.012, 0.005).translate(8.486, 0.968, 0.516 + side * 0.243));
    p.add('railSteel', box(0.012, 0.036, 0.497, 0.005).translate(8.922 + (side - 1) * 0.436, 0.97, 0.516));
  }
  for (const [i, label] of ['TEA', 'SUGAR'].entries()) {
    const x = 8.165 + i * 0.218,
      h = 0.244 - i * 0.054;
    p.add(
      i ? 'cream' : 'coldSage',
      turn(
        [
          [0, 0],
          [0.091, 0],
          [0.099, 0.012],
          [0.099, h - 0.018],
          [0.089, h],
          [0, h],
        ],
        24,
      ).translate(x, 0.958, 0.437),
    );
    p.add('dispatchSteel', rod(0.102, 0.028, 24).translate(x, 0.95 + h, 0.437));
    p.add('brass', rod(0.023, 0.024).translate(x, 0.978 + h, 0.437));
    p.decal({ kind: 'plate', title: label, lines: ['DISPATCH'], w: 0.137, h: 0.068 }, x, 0.951 + h * 0.55, 0.536);
  }
  p.add(
    'cream',
    turn(
      [
        [0, 0],
        [0.07, 0],
        [0.082, 0.13],
        [0.087, 0.15],
        [0.075, 0.158],
        [0.069, 0.05],
        [0, 0.05],
      ],
      22,
    ).translate(8.78, 0.958, 0.458),
  );
  for (let k = 0; k < 4; k++) {
    const spoon = new Part();
    spoon.add('railSteel', rod(0.004, 0.198, 7));
    spoon.add(
      'stainless',
      rod(0.017, 0.006, 12)
        .scale(1, 1, 1.65)
        .rotateX(PI / 2)
        .translate(0, 0.214, 0),
    );
    p.merge(spoon, 8.78, 1.016, 0.458, k * 1.74, 0, 0.36 + 0.07 * k);
  }
  for (let j = 0; j < 4; j++)
    p.add(
      'jacket',
      box(0.318, 0.024, 0.209, 0.011)
        .rotateY(0.021 * j)
        .translate(6.915, 0.948 + 0.023 * j, 0.646 - 0.007 * j),
    );
  for (const x of [6.816, 6.83]) p.add('red', box(0.006, 0.003, 0.193, 0).translate(x, 1.03, 0.629));
  p.merge(cup(), 8.604, 0.958, 0.608);
  p.merge(cup(), 5.184, 0.94, 0.697);
  return p;
}

// The kit beneath a shift's pegs. Boots have separate soles, welts and open uppers.
export function kitBench(w: number) {
  const p = new Part();
  for (const x of [0.21, w - 0.21]) {
    p.add(
      'steelDark',
      tube(
        [
          [x, 0.024, 0.23],
          [x, 0.431, 0.23],
          [x, 0.431, 0.649],
          [x, 0.024, 0.649],
        ],
        0.029,
        8,
      ),
    );
    for (const z of [0.23, 0.649]) p.add('rubber', rod(0.05, 0.033, 10).translate(x, 0, z));
  }
  for (const z of [0.27, 0.51]) p.add('dispatchHide', box(w, 0.064, 0.228, 0.017).translate(w / 2, 0.469, z), { slide: true, wear: 1 });
  for (let j = 0; j < 12; j++) {
    const x = 0.32 + 0.069 * j + 0.027 * hash(j);
    p.add(
      'quiltTanDark',
      tube(
        [
          [x, 0.457, 0.623],
          [x + 0.007, 0.469, 0.625],
          [x + 0.002, 0.475, 0.625],
          [x + 0.013, 0.486, 0.622],
        ],
        0.0015,
        4,
      ),
    );
  }
  p.add('steel', box(w, 0.039, 0.038).translate(w / 2, 0.424, 0.625));
  for (const [i, x] of [0.39, 0.59, 1.22, 1.49, 2.04].entries()) {
    const q = new Part(),
      h = 0.28 + hash(i) * 0.084;
    q.add('rubber', box(0.141, 0.043, 0.294, 0.021).translate(0, 0.023, 0.025));
    q.add('leatherDark', box(0.139, 0.109, 0.264, 0.052).translate(0, 0.087, 0.038), { wear: 1 });
    q.add(
      'leather',
      turn(
        [
          [0.079, 0.078],
          [0.069, 0.16],
          [0.075, 0.194],
          [0.068, 0.218],
          [0.085, h],
          [0.068, h],
          [0.059, 0.124],
        ],
        16,
      )
        .scale(0.93, 1, 1.04)
        .translate(0, 0, -0.029),
    );
    q.add('black', rod(0.065, 0.012, 14).translate(0, h - 0.067, -0.029));
    q.add('railSteel', box(0.093, 0.021, 0.017).translate(0, 0.183, 0.043));
    p.merge(q, x, 0, 0.463, hash(i, 1) - 0.5);
  }
  p.add(
    'galv',
    turn(
      [
        [0.11, 0.006],
        [0.149, 0.29],
        [0.16, 0.301],
        [0.148, 0.315],
        [0.139, 0.303],
        [0.097, 0.025],
        [0, 0.025],
      ],
      22,
    ).translate(w - 0.19, 0, 0.785),
  );
  return p;
}

export function visor() {
  const p = new Part();
  p.add(
    'charcoal',
    turn(
      [
        [0.141, 0],
        [0.147, 0.061],
        [0.138, 0.116],
        [0.106, 0.164],
        [0.057, 0.186],
        [0, 0.191],
      ],
      20,
    ).scale(1, 1, 1.19),
  );
  p.add('brass', ring(0.147, 0.022, 0.009, 22).scale(1, 1, 1.19).translate(0, 0.054, 0));
  const arc = { from: -PI / 2 - 1.31, arc: 2.62 };
  p.add(
    'visorSmoke',
    turn(
      [
        [0.127, -0.163],
        [0.14, -0.153],
        [0.153, -0.017],
        [0.149, 0.052],
        [0.144, 0.052],
        [0.143, -0.02],
        [0.126, -0.152],
        [0.127, -0.163],
      ],
      32,
      arc,
    ).scale(1, 1, 1.28),
  );
  for (const y of [-0.156, 0.037])
    p.add(
      'black',
      turn(
        [
          [0.136, y],
          [0.15, y],
          [0.15, y + 0.011],
          [0.135, y + 0.011],
        ],
        28,
        arc,
      ).scale(1, 1, 1.28),
    );
  for (const s of [-1, 1])
    p.add(
      'railSteel',
      rod(0.031, 0.022, 10)
        .rotateZ(PI / 2)
        .translate(0.011 + s * 0.144, 0.026, 0.046),
    );
  p.add(
    'rubber',
    tube(
      [
        [-0.148, 0.016, 0],
        [-0.126, 0.194, -0.041],
        [0, 0.244, -0.066],
        [0.126, 0.194, -0.041],
        [0.148, 0.016, 0],
      ],
      0.013,
      7,
    ),
  );
  return p;
}
