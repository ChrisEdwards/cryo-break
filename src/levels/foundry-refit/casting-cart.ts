import { Part } from '../kit/paint';
import { Faces, box, rod, tube, turn, type V3 } from '../kit/shape';

// Two casting bosses carry the cloth. Let the skirt flare over the runner bolts.
export function castingCart() {
  const p = new Part();
  for (const x of [-0.59, 0.59])
    for (const z of [-0.92, 0.92]) {
      p.add(
        'rubber',
        rod(0.21, 0.134, 16)
          .rotateZ(Math.PI / 2)
          .translate(x + 0.067, 0.214, z),
      );
      p.add(
        'railSteel',
        rod(0.128, 0.182, 16)
          .rotateZ(Math.PI / 2)
          .translate(x + 0.091, 0.214, z),
      );
      p.add('steel', box(0.071, 0.26, 0.22, 0.027).translate(x * 0.81, 0.34, z));
    }
  p.add('hullBlack', box(1.56, 0.145, 2.45, 0.026).translate(0, 0.49, 0));
  for (const x of [-0.74, 0.74]) {
    p.add('foundryOrange', box(0.094, 0.196, 2.48, 0.022).translate(x, 0.595, 0));
    for (let i = -4; i <= 4; i++)
      p.add(
        'steel',
        rod(0.033, 0.036, 6)
          .rotateZ((-Math.sign(x) * Math.PI) / 2)
          .translate(x * 1.052, 0.594, i * 0.264),
      );
  }
  p.add('castGrey', box(1.22, 0.24, 2.02, 0.069).translate(0, 0.69, 0));
  for (const z of [-0.51, 0.51])
    p.add(
      'steel',
      turn(
        [
          [0, 0],
          [0.49, 0],
          [0.49, 0.15],
          [0.34, 0.24],
          [0.32, 0.62],
          [0, 0.62],
        ],
        24,
      ).translate(0, 0.8, z),
    );
  const { sin, cos, PI, pow, abs, sign } = Math;
  const cloth = new Faces();
  const rows = [
    [0, 0, 1.37],
    [0.24, 0.54, 1.47],
    [0.37, 0.89, 1.46],
    [0.48, 0.96, 1.36],
    [0.64, 1.12, 1.08],
    [0.74, 1.21, 0.91],
    [0.85, 1.31, 0.74],
    [0.87, 1.34, 0.63],
    [0.89, 1.36, 0.52],
  ];
  const corner = (i: number, j: number): V3 => {
    const [w, d, y] = rows[j],
      a = (i * PI) / 64,
      t = j / 8;
    const flat = (v: number) => sign(v) * pow(abs(v), 0.52 - 0.37 * t);
    const fold = sin(14 * a + t) + 0.47 * sin(23 * a - t * 2) + 0.26 * sin(31 * a);
    const drape = 0.044 * t * fold;
    const z = flat(sin(a)) * (d + drape);
    const lift = 0.047 * cos(5 * a) + 0.023 * fold;
    return [flat(cos(a)) * (w + drape), y + t ** 5 * lift - (j > 0 && j < 4 ? 0.057 * Math.exp(-38 * z * z) : 0), z];
  };
  for (let i = 0; i < 128; i++)
    for (let j = 0; j < rows.length - 1; j++) {
      const u = i / 16,
        v = j * 0.23;
      cloth.flat(
        corner(i + 1, j + 1),
        corner(i, j + 1),
        corner(i, j),
        corner(i + 1, j),
        [
          [u + 0.0625, v + 0.23],
          [u, v + 0.23],
          [u, v],
          [u + 0.0625, v],
        ],
        0.51 + 0.08 * cos(i * 0.69 + j * 0.24),
      );
    }
  p.add('jacketGrey', cloth.build(), { frost: 0.035, shade: 0.58 });
  p.add(
    'rubberGrey',
    tube(
      Array.from({ length: 129 }, (_, i) => corner(i, 8)),
      0.014,
      6,
    ),
  );
  return p;
}
