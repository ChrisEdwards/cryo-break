import { BoxGeometry } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, tube, turn } from '../kit/shape';
import { foundryLamp } from '../kit/foundry-fittings';
import { COLD } from '../kit/fixtures';
import { hexBolt } from '../kit/panels';

export function castingCrane(b: LevelBuilder) {
  // Twin box girders with maintenance walkways, rail heads and a travelling winch.
  const p = new Part();
  for (const s of [-1, 1]) {
    const z = s * 1.62;
    p.add('foundryOrange', box(69, 1.85, 0.58, 0.045).translate(-0.5, 1, z));
    for (const y of [0.1, 1.92]) p.add('hullBlack', box(69, 0.19, 0.76).translate(-0.5, y, z));
    for (const y of [2.55, 3.16])
      p.add(
        'railSteel',
        tube(
          [
            [-35, y, z],
            [34, y, z],
          ],
          0.046,
          8,
        ),
      );
    p.add('railSteel', box(69, 0.12, 0.14).translate(-0.5, 2.06, s * 1.4));
    for (let i = 0; i < 30; i++) {
      const x = -34.7 + i * 2.35;
      p.add('foundryOrange', box(0.14, 1.7, 0.78, 0.009).translate(x, 1, z));
      p.add('steel', box(0.068, 1.21, 0.068, 0).translate(x, 2.59, z));
      if (s > 0) for (const y of [0.31, 1.67]) p.add('railSteel', hexBolt(0.055).translate(x, y, z + 0.385));
      if (s > 0) p.add('hullBlack', box(0.24, 0.31, 3.15, 0).translate(x, 0.23, 0));
    }
    for (const x of [-4, 4]) {
      p.add('foundryOrange', box(1.36, 1.12, 0.56, 0.14).translate(x, 2.7, z));
      p.add(
        'steel',
        turn(
          [
            [0.45, 0],
            [0.45, 0.24],
            [0.29, 0.26],
            [0.29, 0.34],
            [0, 0.34],
          ],
          20,
        )
          .rotateX((s * Math.PI) / 2)
          .translate(x, 2.69, z + s * 0.22),
      );
    }
    p.add(
      'steel',
      tube(
        [
          [s * 4, -0.4, -2],
          [s * 4, 0.19, -0.86],
          [s * 4, 2.9, -0.86],
        ],
        0.15,
        12,
      ),
    );
    p.add('foundryOrange', box(0.56, 1.5, 2.25, 0.08).translate(s * 3.32, 2.92, 0));
  }
  p.add('hullBlack', box(10, 0.33, 3.5).translate(0, 2.33, 0));
  p.add(
    'steel',
    turn(
      [
        [0.85, -3.32],
        [0.85, 3.32],
      ],
      28,
    )
      .rotateZ(Math.PI / 2)
      .translate(0, 3.17, 0),
  );
  for (let i = -12; i <= 12; i++)
    p.add(
      'hullBlack',
      turn(
        [
          [0.89, -0.08],
          [0.89, 0.08],
        ],
        16,
      )
        .rotateZ(Math.PI / 2)
        .translate(i * 0.24, 3.17, 0),
    );
  p.place(b, [-52, 21, -37]);

  // West face stays fully open for the pad arc.
  const cab = new Part();
  cab.add('hullBlack', box(6, 0.5, 5, 0.08).translate(0, -0.25, 0));
  cab.add('foundryDeck', box(5.9, 0.04, 4.9).translate(0, -0.016, 0));
  cab.add('hullBlack', box(6, 0.27, 5, 0.055).translate(0, 4.06, 0));
  for (const s of [-1, 1]) {
    const z = 2.35 * s;
    for (const y of [0.46, 1.6, 3.94]) cab.add('foundryOrange', box(6, y === 0.46 ? 0.92 : 0.19, 0.31).translate(0, y, z));
    for (const x of [-2.85, -1, 1, 2.85]) cab.add('foundryOrange', box(0.16, 4.97, 0.26).translate(x, 2.5, z));
    b.geo('glass', new BoxGeometry(5.76, 3, 0.06).translate(-72, 18.4, -37 + z), { castShadow: false });
    cab.add('steel', box(0.35, 1.16, 0.4).translate(-2.73, 4.51, s * 1.67));
    cab.add('hullBlack', box(0.58, 0.94, 0.52, 0.06).translate(2.57, 0.47, s * 1.77));
    for (let i = 0; i < 3; i++) cab.lens(box(0.04, 0.016, 0.1).translate(2.44 + i * 0.12, 0.95, s * 1.77), COLD, 1.1);
  }
  cab.add('foundryOrange', box(0.3, 1.19, 4.5).translate(2.85, 0.59, 0));
  cab.add('foundryOrange', box(0.26, 3, 0.12).translate(2.85, 2.5, 0));
  b.geo('glass', new BoxGeometry(0.06, 2.84, 4.5).translate(-69.15, 18.56, -37), { castShadow: false });
  cab.merge(foundryLamp(COLD), 0, 3.87, 0, 0, Math.PI / 2);
  cab.lamp(0, 2.7, 0, COLD, 11, 6);
  cab.place(b, [-72, 16, -37]);
}
