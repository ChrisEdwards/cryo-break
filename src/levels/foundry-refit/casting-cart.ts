import { Part } from '../kit/paint';
import { Faces, box, rod, tube, turn, type V3 } from '../kit/shape';

// Cloth pulled over the crown of the casting. Gather the hem at one
// corner so the runner and the mould flange show on the aisle side.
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
  const flat = (x: number) => sign(x) * pow(abs(x), 0.56);
  const cloth = new Faces();
  const rows = [
    [0.001, 0.001, 1.83],
    [0.39, 0.64, 1.81],
    [0.5, 0.79, 1.76],
    [0.56, 0.89, 1.62],
    [0.63, 1.03, 1.28],
    [0.69, 1.1, 0.99],
    [0.75, 1.18, 0.67],
  ];
  const corner = (i: number, j: number) => {
    const [w, d, y] = rows[j],
      a = (i * PI) / 48,
      t = j / 6;
    const fold = sin(13 * a + t * 3) + 0.45 * sin(23 * a - t * 5) + 0.29 * sin(31 * a);
    const sag = 0.051 * t * t * fold,
      lift = 0.56 * pow(Math.max(0, cos(a - 2.47)), 10);
    const pos: V3 = [flat(cos(a)) * (w + sag), y + t * t * (lift + 0.077 * cos(5 * a) + 0.032 * fold), flat(sin(a)) * (d + sag)];
    return pos;
  };
  for (let i = 0; i < 96; i++)
    for (let j = 0; j < 6; j++) {
      const u = i / 16,
        v = j * 0.31;
      cloth.flat(
        corner(i, j),
        corner(i + 1, j),
        corner(i + 1, j + 1),
        corner(i, j + 1),
        [
          [u, v],
          [u + 0.0625, v],
          [u + 0.0625, v + 0.31],
          [u, v + 0.31],
        ],
        0.85 + 0.12 * cos(i * 0.85 + j * 0.53),
      );
    }
  p.add('jacketGrey', cloth.build(), { frost: 0.12 });
  p.add(
    'warmGrey',
    tube(
      Array.from({ length: 97 }, (_, i) => corner(i, 6)),
      0.016,
      6,
    ),
  );
  for (const z of [-0.4, 0.45])
    p.add(
      'rubberGrey',
      tube(
        [
          [-0.74, 0.53, z],
          [-0.63, 1.55, z],
          [-0.41, 1.84, z],
          [0.41, 1.84, z],
          [0.63, 1.55, z],
          [0.74, 0.53, z],
        ],
        0.023,
        8,
      ),
    );
  return p;
}
