import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { fringe, rime } from '../kit/ice';
import { Part } from '../kit/paint';
import { box, rod, tube, plate, type V3 } from '../kit/shape';
import { feet, repair, widthAt } from './layout';

const Q = Math.PI / 2;
export const stand = { a: 192, r: 43.55, y: -0.47, stage: 1 };

function arm(stage: number) {
  const p = new Part();
  for (const z of [-0.19, 0.19]) {
    p.add(
      stage ? 'foundryOrange' : 'castGrey',
      plate(
        [
          [-0.2, 0.06],
          [-0.12, 0.24],
          [0.23, 0.19],
          [0.68, -0.47],
          [0.57, -0.64],
          [0.33, -0.61],
          [-0.15, -0.12],
        ],
        0.11,
        { back: true, c: 0.025 },
      ).translate(0, 0, z + 0.055),
      { wear: 0.89 },
    );
    for (const [x, y] of [
      [0, 0],
      [0.49, -0.48],
    ]) {
      p.add(
        'steel',
        rod(0.155, 0.18, 16)
          .rotateX(Q)
          .translate(x, y, z - 0.09),
      );
      p.add(
        'cutSteel',
        rod(0.095, 0.21, 8)
          .rotateX(Q)
          .translate(x, y, z - 0.105),
      );
    }
  }
  if (stage) {
    p.add(
      'railSteel',
      tube(
        [
          [0, 0, 0],
          [0.49, -0.48, 0],
          [0.98, -0.32, 0],
        ],
        0.074,
        12,
      ),
    );
    p.add('hullBlack', box(0.69, 0.24, 0.33, 0.05).rotateZ(0.29).translate(0.77, -0.44, 0));
    p.add(
      'rubber',
      tube(
        [
          [-0.13, 0.1, 0],
          [0.18, 0.34, 0],
          [0.62, -0.19, 0],
          [0.99, -0.24, 0],
        ],
        0.041,
        8,
      ),
    );
  }
  if (stage === 2) {
    p.add('foundryOrange', box(0.53, 0.16, 0.31, 0.026).translate(1.11, -0.32, 0));
    for (const s of [-1, 1]) {
      const grip = new Part();
      grip.add(
        'steel',
        tube(
          [
            [0, 0, 0],
            [0.14, -0.14, 0],
            [0.1, -0.33, 0],
            [-0.035, -0.42, 0],
          ],
          0.067,
          8,
        ),
      );
      grip.add('cutSteel', rod(0.093, 0.37, 12).rotateX(Q).translate(0, 0, -0.185));
      p.merge(grip, 1.11 + s * 0.19, -0.32, 0, s < 0 ? Math.PI : 0);
    }
  }
  return p;
}

export function loadTest(b: LevelBuilder) {
  // +Z looks out through the glass. Bed and clamps register with the skinned frame.
  const p = new Part(),
    yaw = Q - (stand.a * Math.PI) / 180;
  const at = feet(repair(stand.a, stand.r));
  p.add('hullBlack', box(5.48, 0.35, 2.67, 0.06).translate(0, -2.04, 0));
  for (const z of [-0.77, 0.77]) {
    p.add('steel', box(3.21, 0.46, 0.42, 0.034).translate(0, -1.64, z));
    p.add('railSteel', box(3.27, 0.105, 0.51).translate(0, -1.37, z));
    for (const s of [-1, 1]) {
      p.add('foundryAmber', box(0.31, 0.34, 0.43, 0.035).translate(s * 1.17, -1.18, z));
      p.add('cutSteel', rod(0.09, 0.37, 6).translate(s * 1.17, -1.31, z));
    }
  }
  p.merge(arm(2), 0.92, 0.06, 0.8);
  p.add('steel', rod(0.095, 0.34, 12).translate(2.03, -0.95, 0.8));
  p.add('cutSteel', rod(0.19, 0.06, 16).translate(2.03, -0.67, 0.8));
  for (let i = 0; i < 5; i++) {
    p.add(i === 2 ? 'foundryAmber' : 'castGrey', rod(0.42, 0.142, 24).translate(2.03, -1.54 + i * 0.142, 0.8));
    p.add('railSteel', rod(0.39, 0.018, 24).translate(2.03, -1.55 + i * 0.142, 0.8));
  }
  p.add('charcoal', box(0.24, 2.88, 0.14).translate(2.58, -0.39, 0.63));
  for (let i = 0; i < 26; i++) p.add('cream', box(i % 5 ? 0.083 : 0.2, 0.025, 0.019, 0).translate(2.55, -1.68 + i * 0.1, 0.71));
  for (let i = 0; i < 4; i++) {
    const x = -1.41 - i * 0.12;
    p.add(
      'rubber',
      tube(
        [
          [-0.86, 0.12, 0.75],
          [x, 0.34, 0.89],
          [x - 0.09, -0.14, 1.04],
          [x + 0.12, -1.03, 1.04],
          [-1, -1.3, 0.74],
        ],
        0.041,
        8,
      ),
    );
    p.add('railSteel', rod(0.069, 0.115, 8).translate(x - 0.09, -0.18, 1.04));
  }
  p.add('steel', box(0.67, 2.4, 0.43, 0.05).translate(-2.29, -0.68, 0.59));
  // Load on the claw, pressure behind it, and how far it has opened.
  for (let i = 0; i < 3; i++) {
    const y = 0.24 - i * 0.46;
    p.add('cutSteel', rod(0.19, 0.14, 20).rotateX(Q).translate(-2.29, y, 0.79));
    p.decal({ kind: 'dial', unit: ['kN', 'MPa', 'mm'][i], w: 0.32, max: [160, 25, 600][i], at: [0, 0.31, 0.72][i] }, -2.29, y, 0.94);
  }
  // Burst return line, frozen across the pressure cabinet.
  p.add(
    'hoseBraid',
    tube(
      [
        [-1.04, -0.48, 1],
        [-1.48, -0.64, 1.17],
        [-1.69, -0.69, 1.18],
      ],
      0.065,
      10,
    ),
  );
  for (let i = 0; i < 19; i++) {
    const tip: V3 = [-1.98 - i * 0.041, -1.17 - i * 0.031 + 0.11 * Math.cos(i * 4), 1.16 + 0.21 * Math.sin(i)];
    rime(p, [-1.69, -0.69, 1.18], tip, { r: 0.045, cover: 1, seed: i, needles: 2 });
    fringe(p, tip, [tip[0] + 0.08, tip[1], tip[2]], { max: 0.25, cover: 1, seed: i });
  }
  p.add('hullBlack', box(6.11, 3.75, 0.16).translate(0, -0.32, -2.17));
  p.decal({ kind: 'bloom', w: 2.55, h: 2.31, seed: 5, color: 0x21130d }, -0.7, -0.31, -2.076);
  for (let i = 0; i < 12; i++)
    p.add(
      'black',
      rod(0.046 + 0.03 * Math.sin(i), 0.02, 8)
        .rotateX(Q)
        .translate(Math.sin(i * 9) * 1.8, 0.81 * Math.cos(i), -2.095),
    );
  p.add('steel', box(2.27, 0.25, 0.43).translate(0, 1.46, 1.35));
  p.lens(box(2.08, 0.035, 0.31).translate(0, 1.32, 1.35), 0xd5eeff, 1.4);
  p.lamp(0, 0.74, 1.53, 0xe4f2ff, 19, 4.2);
  p.place(b, at, yaw, { shadow: false });

  const rack = new Part();
  for (const x of [-1.17, 1.17]) rack.add('steel', box(0.16, 3.65, 0.25).translate(x, -0.38, 0));
  for (let i = 0; i < 3; i++) {
    rack.add('hullBlack', box(2.7, 0.18, 0.33).translate(0, 0.96 - i * 1.1, 0));
    rack.merge(arm(i), -0.51, 0.96 - i * 1.1, 0.3);
  }
  rack.place(b, feet(repair(200, 44)), Q - (200 * Math.PI) / 180);

  const desk = new Part(),
    angle = 196,
    turn = Q - (angle * Math.PI) / 180;
  const origin = feet(repair(angle, 58 - widthAt(angle) + 0.16), -3);
  desk.add('charcoal', box(1.32, 1.01, 0.57, 0.05).translate(0, 0.51, 0.39));
  desk.add('steel', box(1.47, 0.14, 0.77, 0.035).translate(0, 1.04, 0.46));
  desk.add('foundryOrange', box(1.32, 0.47, 0.18).translate(0, 1.31, 0.32), { shade: 0.8 });
  // Each dial reads its own thing, and the control under it works that thing: a pump lever, a flow wheel, a heater switch.
  const dials = [[-0.42, 'LOAD', 'kN', 160, 0, 0.25], [-0.08, 'PRESSURE', 'MPa', 25, 0.31, 0.21], [0.2, 'FLOW', 'L/min', 60, 0, 0.16], [0.46, 'OIL TEMP', '\u00b0C', 120, 0, 0.18]] as const;
  for (const [x, title, unit, max, at, w] of dials) {
    desk.add('castSteel', rod(w / 2 + 0.014, 0.012, 28).rotateX(Q).translate(x, 1.375, 0.405), { shade: 0.6 });
    desk.decal({ kind: 'dial', unit, w, max, at }, x, 1.375, 0.42);
    desk.decal({ kind: 'plate', title, w: 0.2, h: 0.042 }, x, 1.185, 0.413);
  }
  desk.add('steelDark', box(0.11, 0.016, 0.2, 0.004).translate(-0.42, 1.118, 0.66));
  desk.add('railSteel', tube([[-0.42, 1.11, 0.62], [-0.42, 1.25, 0.72]], 0.011, 8));
  desk.add('red', rod(0.026, 0.05, 14).translate(-0.42, 1.24, 0.72), { shade: 0.7 });
  desk.add('steelDark', rod(0.02, 0.07, 10).translate(-0.08, 1.11, 0.66));
  desk.add('castDark', rod(0.075, 0.024, 6).translate(-0.08, 1.17, 0.66));
  desk.add('steelDark', rod(0.014, 0.05, 10).translate(0.2, 1.11, 0.66));
  desk.add('pipeBlue', rod(0.048, 0.02, 20).translate(0.2, 1.155, 0.66), { shade: 0.8 });
  desk.add('castDark', box(0.09, 0.02, 0.12, 0.004).translate(0.46, 1.12, 0.66));
  desk.add('dispatchCream', box(0.022, 0.05, 0.034, 0.004).rotateX(0.4).translate(0.46, 1.145, 0.66));
  desk.add('railSteel', rod(0.067, 0.63).translate(0, 0, 1.36));
  desk.add('steel', rod(0.26, 0.07).translate(0, 0, 1.36));
  desk.add('leather', rod(0.27, 0.11, 24).translate(0, 0.62, 1.36));
  b.physics.addStaticBox(
    new Vector3(...origin).add(new Vector3(Math.sin(turn) * 0.45, 0.71, Math.cos(turn) * 0.45)),
    new Vector3(0.71, 0.71, 0.39),
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn),
  );
  b.physics.addStaticBox(
    new Vector3(...origin).add(new Vector3(Math.sin(turn) * 1.36, 0.36, Math.cos(turn) * 1.36)),
    new Vector3(0.21, 0.36, 0.21),
  );
  desk.place(b, origin, turn);
}
