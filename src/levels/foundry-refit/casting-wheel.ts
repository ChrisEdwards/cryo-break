import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, turn } from '../kit/shape';
import { hexBolt } from '../kit/panels';
import { castingLadle } from './ladle';
import { feet, wheel } from './layout';

const tau = 2 * Math.PI;
function mould(index: number) {
  const p = new Part();
  // Two clamped halves, an oxidised lid, a turned sprue bush and locating pins.
  p.add(
    'sootBlack',
    turn(
      [
        [1.44, 0],
        [1.49, 0.08],
        [1.49, 0.23],
        [1.42, 0.26],
        [1.34, 1.04],
        [1.38, 1.09],
        [1.38, 1.21],
        [1.28, 1.27],
        [0.27, 1.27],
        [0.24, 1.1],
        [0, 1.1],
      ],
      32,
    ),
    { slide: true, shade: 0.84 + 0.08 * (index % 4) },
  );
  for (const y of [0.12, 1.1]) {
    const r = y < 1 ? 1.5 : 1.39;
    p.add(
      'steel',
      turn(
        [
          [r - 0.04, y],
          [r, y],
          [r, y + 0.065],
          [r - 0.04, y + 0.065],
        ],
        32,
      ),
      { shade: 0.62, frost: y > 1 ? 0.17 : 0.04 },
    );
  }
  p.add(
    'railSteel',
    turn(
      [
        [0.37, 1.25],
        [0.34, 1.33],
        [0.25, 1.33],
        [0.24, 1.1],
      ],
      24,
    ),
  );
  for (let i = 0; i < 6; i++) {
    const clamp = new Part();
    clamp.add('steel', box(0.19, 0.91, 0.12, 0).rotateX(-0.11).translate(0, 0.68, 1.416));
    for (const y of [0.26, 1.15]) {
      clamp.add('railSteel', box(0.28, 0.17, 0.24, 0).translate(0, y, 1.49 - y * 0.1), { frost: 0.28 });
      clamp.add('cutSteel', hexBolt(0.055).translate(0, y, 1.605 - y * 0.1));
    }
    clamp.add(
      'cutSteel',
      turn(
        [
          [0.075, 1.25],
          [0.075, 1.37],
          [0.05, 1.4],
          [0, 1.4],
        ],
        10,
      ).translate(0, 0, 1.15),
    );
    p.merge(clamp, 0, 0, 0, (tau * i) / 6);
  }
  return p;
}

export function castingWheel(b: LevelBuilder) {
  const p = new Part();
  p.add(
    'hullBlack',
    turn(
      [
        [8.97, 0],
        [8.97, 0.19],
        [8.76, 0.27],
        [8.76, 1.62],
        [8.47, 1.7],
        [8.47, 2.24],
        [9, 2.27],
        [9, 2.55],
        [8.94, 2.6],
        [0, 2.6],
      ],
      96,
    ),
  );
  p.add(
    'foundryOrange',
    turn(
      [
        [9.035, 2.22],
        [9.035, 2.51],
      ],
      96,
    ),
  );
  for (const y of [0.42, 0.54, 1.46, 2.52]) {
    const r = y > 2 ? 9.02 : 8.83;
    p.add(
      'railSteel',
      turn(
        [
          [r - 0.09, y],
          [r, y],
          [r, y + 0.052],
          [r - 0.09, y + 0.052],
        ],
        96,
      ),
    );
  }
  for (let i = 0; i < 192; i++)
    p.add(
      'steel',
      box(0.162, 0.4, 0.57, 0)
        .translate(0, 1.99, 8.81)
        .rotateY((tau * i) / 192),
      { shade: 0.58 },
    );
  const rivet = () => turn([[0.03, 0], [0.018, 0.015], [0, 0.015]], 6).rotateX(Math.PI / 2);
  for (let i = 0; i < 24; i++) {
    const panel = new Part();
    // Two rows of rivets beside every seam, and one round the foot: the drum is plate, rolled and riveted.
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) panel.add('steel', rivet().rotateY(s * 0.018).translate(s * 0.17, 0.36 + k * 0.19, 8.765), { shade: 0.8 });
    for (let k = 1; k < 6; k++) panel.add('steel', rivet().translate(0, 0, 8.77).rotateY(((tau / 24) * k) / 6).translate(0, 0.34, 0), { shade: 0.8 });
    panel.add('steel', box(0.081, 0.29, 0.04, 0).translate(0, 2.36, 9.04));
    panel.add('steel', box(0.18, 1.58, 0.17, 0.012).translate(0, 0.81, 8.8));
    if (i % 3 === 0) {
      panel.add('steel', box(1.18, 1.02, 0.21, 0.09).translate(0, 0.97, 8.79));
      panel.add('sootBlack', box(0.95, 0.8, 0.08, 0.036).translate(0, 0.97, 8.91));
      for (const x of [-0.49, 0.49]) for (const y of [0.59, 1.34]) panel.add('cutSteel', hexBolt(0.052).translate(x, y, 8.9));
      panel.add('railSteel', box(0.06, 0.36, 0.11).translate(0.34, 0.95, 8.97));
    }
    for (const y of [0.18, 1.39, 2.4]) panel.add('cutSteel', hexBolt(0.046).translate(0, y, y > 2 ? 9.03 : 8.88));
    p.merge(panel, 0, 0, 0, (tau * i) / 24);
  }
  p.add(
    'steel',
    turn(
      [
        [4.45, 2.59],
        [4.45, 2.63],
        [4.34, 2.63],
        [4.34, 2.59],
      ],
      64,
    ),
  );
  p.place(b, [-52, 0, -30]);
  for (let i = 0; i < 12; i++) mould(i).place(b, feet(wheel(30 * i, 6.6), 2.6), (i * tau) / 12);
  const ladle = castingLadle();
  ladle.position.set(-52, 3.9, -36.6);
  b.live(ladle, [-52, 3.9, -36.6]);
}
