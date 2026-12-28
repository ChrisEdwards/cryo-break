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
function spacecraft() {
  const p = new Part();
  p.add('quilt', box(2.58, 1.36, 1.36, 0.086).translate(-0.4, 0.05, 0), { wear: 0.3 });
  for (const x of [-1.64, -1.29, -0.73, 0.07, 0.81]) {
    p.add('gold', box(0.058, 1.397, 1.395, 0.023).translate(x, 0.05, 0));
  }
  for (const y of [-0.57, 0.65]) p.add('gold', box(2.54, 0.069, 0.045).translate(-0.4, y, 0.694));
  // The boards are open towards the player. Leave the lower right corner clear for the clipboard.
  p.add('aluminiumDark', box(1.24, 0.995, 0.096, 0.029).translate(-0.49, 0.06, 0.71));
  p.add('black', box(1.16, 0.91, 0.031).translate(-0.49, 0.06, 0.765));
  for (let j = 0; j < 4; j++) {
    const y = -0.286 + j * 0.213;
    p.add('vaultDark', box(0.98, 0.148, 0.04).translate(-0.5, y, 0.793));
    p.add('cutSteel', box(1.1, 0.027, 0.091).translate(-0.5, y - 0.093, 0.804));
    for (let k = 0; k < 6; k++) {
      const x = -0.91 + k * 0.152;
      p.add('rubber', box(0.106, 0.077, 0.028, 0.005).translate(x, y, 0.829));
      p.add('gold', box(0.014, 0.086, 0.026, 0.003).translate(x + 0.06, y, 0.825));
    }
    p.add(
      'white',
      tube(
        [
          [-0.097, y, 0.836],
          [0.03, y, 0.89],
          [0.18 + j * 0.033, y + 0.037, 0.89],
          [0.26 + j * 0.033, 0.48, 0.83],
          [0.32, 0.55, 0.69],
        ],
        0.016,
        8,
      ),
    );
  }
  p.add('red', box(0.066, 0.11, 0.065).translate(0.22, 0.032, 0.884));
  // Open, double-walled nozzle with a rolled edge, dark inside.
  p.add(
    'castGrey',
    turn(
      [
        [0.38, 0],
        [0.31, 0.19],
        [0.51, 0.52],
        [0.704, .92],
        [0.699, 1.05],
        [0.586, 1.05],
        [0.556, 0.987],
        [0.24, 0.38],
        [0.12, 0.27],
        [0, 0.27],
      ],
      42,
    )
      .rotateZ(PI / 2)
      .translate(-1.58, 0.05, 0),
  );
  for (let i = 0; i < 7; i++)
    p.add(
      'brass',
      rod(0.35 + 0.017 * i, 0.035, 32)
        .rotateZ(PI / 2)
        .translate(-1.71 - 0.058 * i, 0.05, 0),
    );
  p.add(
    'hullBlack',
    rod(0.61, 0.027, 40)
      .rotateZ(PI / 2)
      .translate(-2.504, 0.05, 0),
  );
  p.add('cutSteel', box(0.61, 1.149, 1.137, 0.1).translate(1.16, 0.05, 0));
  p.add('rubber', box(0.063, 0.929, 0.918, 0.017).translate(1.487, 0.05, 0));
  p.add('ink', box(0.022, 0.82, 0.808).translate(1.529, 0.05, 0), { shade: 0.22 });
  for (let i = 0; i < 9; i++)
    p.add(
      'pearlCool',
      tube(
        [
          [1.05, 0.638, -0.44 + i * 0.11],
          [1.52, 0.628, -0.44 + i * 0.11],
          [1.61, 0.54, -0.44 + i * 0.11],
          [1.61, 0.45 - i * 0.052, -0.44 + i * 0.11],
        ],
        0.067,
        8,
      ),
    );
  for (let i = 0; i < 3; i++) p.merge(solar(1.61, 1.123), -0.4, 0.85 + 0.106 * i, 0);
  p.merge(solar(3.53, 1.23), -0.4, 0.55, -1.75, 0, PI / 2 - 0.2);
  for (const x of [-1.35, 0.65]) {
    p.add('pearl', box(0.38, 1.23, 1.17, 0.04).translate(x, -0.62, 0));
    p.add(
      'foundryOrange',
      turn(
        [
          [0.647, 0],
          [0.897, 0],
          [0.897, 0.271],
          [0.647, 0.271],
          [0.647, 0],
        ],
        32,
      )
        .rotateZ(PI / 2)
        .translate(x + 0.135, 0, 0),
    );
    p.add('aluminium', box(0.72, 0.13, 1.61, 0.042).translate(x, -1.116, 0));
    p.add(
      'steel',
      tube(
        [
          [x, -1.1, -1.41],
          [x, 0.19, -1.67],
          [x, 0.7, -1.77],
        ],
        0.043,
        8,
      ),
    );
  }
  p.add('aluminium', rod(0.068, 0.69).translate(0.35, 0.93, 0.1));
  p.add(
    'pearl',
    turn(
      [
        [0, 0],
        [0.24, 0.044],
        [0.61, 0.266],
        [0.612, 0.3],
        [0.25, 0.097],
        [0, 0.058],
      ],
      32,
    )
      .rotateX(0.5)
      .translate(0.35, 1.427, -0.055),
  );
  p.add(
    'steel',
    tube(
      [
        [0.65, -0.13, 0.676],
        [0.65, -0.104, 0.912],
        [0.65, -0.16, 0.914],
      ],
      0.015,
    ),
  );
  p.add(
    'red',
    tube(
      [
        [1.08, 0.6, -1.68],
        [1.09, 0.68, -1.46],
        [1.1, 0.57, -1.42],
      ],
      0.008,
      6,
    ),
  );
  return p;
}
export function lastBay(b: LevelBuilder, openings: Opening[]) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'last')!,
    { amb: 0.76, sky: 0xe3ecff, ground: 0xd0c6be, exposure: 1.15, fogDensity: 0 },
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
      colors: { epoxy: 0xbabbbf },
      wet: { film: 0.44, even: 1, rough: 0.27, sky: 0xdde1ee },
    }),
    last,
    -3,
  );
  const p = new Part();
  for (const r of runs(last, { openings })) {
    const q = new Part(),
      w = r.length,
      low = r.gaps[0]?.top ?? -3;
    q.add(r.edge % 3 ? 'pearlCool' : 'pearl', box(w + 0.014, 7 - low, 0.134, 0.02).translate(w / 2, (low + 7) / 2, -0.069));
    if (!r.gaps.length) q.add('aluminium', box(w + 0.035, 0.215, 0.093).translate(w / 2, -2.88, 0.04));
    q.place(b, r.matrix, 0, { shadow: false });
  }
  p.add(
    'pearl',
    plate(last, 0.06)
      .rotateX(PI / 2)
      .translate(0, 6.97, 0),
  );
  p.merge(spacecraft(), -64, -0.54, -117);
  for (const [r, y, h] of [
    [2.41, -3, 0.15],
    [2.32, -2.86, 0.99],
    [2.43, -1.86, 0.21],
    [3.62, 3.49, 0.95],
    [3.38, 4.43, 0.14],
    [1.46, 4.54, 2.46],
  ]) {
    p.add('pearl', rod(r, h, 64, 0.038).translate(-64, y, -117));
    for (const a of [y + 0.045, y + h - 0.045]) p.add('aluminium', rod(r + 0.009, 0.024, 64).translate(-64, a, -117));
  }
  p.lens(
    turn(
      [
        [2.21, 0],
        [3.39, 0],
        [3.39, 0.05],
        [2.21, 0.05],
        [2.21, 0],
      ],
      64,
    ).translate(-64, 3.434, -117),
    0xf7f6ff,
    1.12,
  );
  for (let j = 0; j < 6; j++) {
    const a = (j * PI) / 3,
      x = -64 + 2.84 * Math.cos(a),
      z = -117 + 2.84 * Math.sin(a);
    p.lamp(x, 3.04, z, 0xf2f6ff, 29, 14);
    p.add(
      'steel',
      box(0.052, 0.073, 1.23)
        .rotateY(PI / 2 - a)
        .translate(x, 3.45, z),
    );
  }
  const bench = new Part();
  bench.add('pearl', box(0.81, 0.812, 0.48, 0.031).translate(0, 0.5, 0));
  for (let k = 0; k < 4; k++) {
    bench.add('aluminium', box(0.741, 0.172, 0.043).translate(0, 0.205 + 0.19 * k, 0.242));
    bench.add('steel', box(0.29, 0.035, 0.046).translate(0, 0.229 + 0.19 * k, 0.278));
  }
  bench.add('rubber', box(0.843, 0.043, 0.565).translate(0, 0.918, 0));
  bench.add('aluminium', box(0.593, 0.466, 0.079).rotateX(-0.22).translate(0, 1.191, -0.112));
  p.merge(bench, -62.05, -3, -114.65, Math.atan2(-7.2, 4.2));
  p.place(b, [0, 0, 0]);
}
