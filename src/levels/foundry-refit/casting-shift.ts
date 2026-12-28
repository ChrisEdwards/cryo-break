import { Vector3, Quaternion } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, tube, turn } from '../kit/shape';
import * as L from './layout';

// A sling rack and a parts trolley parked in the wall bays, clear of the supply lap.
export function lastShift(b: LevelBuilder) {
  const rack = new Part();
  for (const s of [-1, 1]) {
    rack.add('foundryOrange', box(0.12, 0.085, 1.04).translate(s * 1.38, 0.045, 0));
    for (const z of [-0.44, 0.44])
      rack.add(
        'foundryOrange',
        tube(
          [
            [1.38 * s, 0.08, z],
            [1.38 * s, 2.51, 0],
          ],
          0.062,
          8,
        ),
      );
  }
  rack.add(
    'railSteel',
    tube(
      [
        [-1.48, 2.48, 0],
        [1.48, 2.48, 0],
      ],
      0.076,
      10,
    ),
  );
  for (const [x, h] of [
    [-1.03, 2],
    [-0.38, 1.55],
    [0.12, 1.86],
    [0.91, 2.18],
  ]) {
    const loop = L.span(0, 360, 24).map((t) => [
      x + 0.14 * Math.cos((t * Math.PI) / 180),
      2.56 - h / 2 + (h / 2) * Math.sin((t * Math.PI) / 180),
      0.12 * Math.sin((t * Math.PI) / 180),
    ]);
    rack.add('rubber', tube(loop, 0.046, 8));
    rack.add('steel', box(0.14, 0.2, 0.12).translate(x, 2.51 - h, 0));
  }
  for (let j = 0; j < 4; j++)
    rack.add(
      'rubber',
      tube(
        L.span(0, 360, 24).map((a) => L.feet(L.polar(2.35, 0, 0.66 + j * 0.032, a), 0.055 + j * 0.091)),
        0.053,
        8,
      ),
    );
  const up = new Vector3(0, 1, 0);
  b.physics.addStaticBox(
    new Vector3(...L.feet(L.hall(37, 1.3), 1.3)),
    new Vector3(1.45, 1.3, 0.43),
    new Quaternion().setFromAxisAngle(up, -2.22),
  );
  rack.place(b, L.feet(L.hall(37, 1.3)), -2.22);
  const cart = new Part();
  for (const y of [0.32, 1.15]) cart.add('foundryOrange', box(2.36, 0.15, 1.21, 0.036).translate(0, y, 0));
  for (const x of [-0.95, 0.95])
    for (const z of [-0.44, 0.44]) {
      cart.add(
        'rubber',
        turn(
          [
            [0, 0],
            [0.15, 0],
            [0.15, 0.12],
            [0, 0.12],
          ],
          12,
        )
          .rotateX(Math.PI / 2)
          .translate(x, 0.15, z - 0.06),
      );
      cart.add('steel', box(0.09, 1.08, 0.09).translate(x, 0.8, z));
    }
  for (let i = -1; i <= 1; i++) {
    cart.add('hullBlack', box(0.61, 0.59, 0.7, 0.04).translate(i * 0.61, 0.71, 0));
    cart.add(
      'steel',
      turn(
        [
          [0.19, 0],
          [0.27, 0.04],
          [0.27, 0.11],
          [0.22, 0.14],
          [0.22, 0.45],
          [0.26, 0.46],
          [0.26, 0.53],
          [0.14, 0.53],
          [0.14, 0],
        ],
        16,
      ).translate(i * 0.63, 1.23, 0),
    );
  }
  const centre = new Vector3(...L.feet(L.hall(143, 1.12), 0.61));
  const rotation = new Quaternion().setFromAxisAngle(up, 2.49);
  b.physics.addStaticBox(centre, new Vector3(1.18, 0.61, 0.605), rotation);
  b.physics.addStaticBox(centre.clone().setY(1.49), new Vector3(0.9, 0.27, 0.27), rotation);
  cart.place(b, L.feet(L.hall(143, 1.12)), 2.49);
}
