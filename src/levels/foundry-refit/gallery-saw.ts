import type { LevelBuilder, V3 } from '../../game/level';
import { Part, type Paint } from '../kit/paint';
import { ball, box, rod, tube, turn } from '../kit/shape';
import { galleryHull } from './gallery-track';
import { ingot } from './layout';

// Looking from the aisle, feed from the right. All elevations from the deck.
export function coldSaw(b: LevelBuilder) {
  const p = new Part(),
    half = Math.PI / 2;
  const block = (paint: Paint, x: number, y: number, z: number, w: number, h: number, d: number, c = 0.008) =>
    p.add(paint, box(w, h, d, c).translate(x, y, z), {
      wear: 1,
      shade: paint === 'steel' || paint === 'castGrey' ? 0.47 : 0.81,
    });
  const across = (paint: Paint, x: number, y: number, z: number, r: number, w: number) =>
    p.add(
      paint,
      rod(r, w, 24)
        .rotateZ(-half)
        .translate(x - w / 2, y, z),
      { wear: 1, shade: paint === 'railSteel' ? 0.55 : 0.77 },
    );
  const pin = (paint: Paint, x: number, y: number, z: number, r: number, d: number) =>
    p.add(
      paint,
      rod(r, d, 16)
        .rotateX(half)
        .translate(x, y, z - d / 2),
    );
  const hose = (paint: Paint, r: number, ...path: V3[]) => p.add(paint, tube(path, r, 9));
  for (const x of [-1.52, -0.45, 0.64, 1.52]) {
    for (const z of [-0.36, 0.36]) {
      block('castDark', x, 0.404, z, 0.085, 0.822, 0.085);
      block('steel', x, 0.028, z, 0.16, 0.069, 0.154);
      p.add('railSteel', rod(0.017, 0.024, 6).translate(x + 0.054, 0.057, z));
    }
    block('steel', x, 0.17, 0, 0.08, 0.09, 0.77);
  }
  for (const z of [-0.37, 0.37]) block('castGrey', 0, 0.74, z, 3.17, 0.116, 0.086);
  block('dispatchSteel', 0, 0.82, 0, 3.26, 0.068, 0.91, 0.014);
  block('hullBlack', -0.982, 0.457, 0, 0.973, 0.56, 0.721);
  for (const y of [0.287, 0.46, 0.633]) {
    block('foundryOrange', -0.982, y, -0.386, 0.94, 0.16, 0.057, 0.013);
    block('castDark', -0.982, y, -0.42, 0.249, 0.069, 0.036);
    across('railSteel', -0.982, y + 0.008, -0.456, 0.014, 0.208);
    for (const x of [-1.07, -0.894]) pin('steel', x, y + 0.008, -0.436, 0.019, 0.05);
  }
  for (const x of [-1.525, -0.45, 0.64, 1.521])
    for (const y of [0.15, 0.711, 0.82]) pin('railSteel', x, y, y > 0.8 ? -0.456 : -0.414, 0.016, 0.023);
  block('castDark', 0.096, 0.083, 0, 1.087, 0.074, 0.68);
  for (const x of [-0.223, 0.392]) block('steel', x, 0.03, 0, 0.117, 0.074, 0.61);
  // Settling tank, pump, return drain and chip tray.
  block('castGrey', 0.1, 0.281, 0, 0.847, 0.348, 0.601, 0.027);
  block('steel', 0.1, 0.459, 0, 0.872, 0.047, 0.625);
  for (const x of [-0.23, 0.43]) p.add('steel', rod(0.05, 0.34).translate(x, 0.47, 0.1));
  for (let i = 0; i < 7; i++) p.add('castDark', rod(0.111, 0.027).translate(0.342, 0.485 + i * 0.033, -0.09));
  hose(
    'rubber',
    0.022,
    [0.34, 0.69, -0.09],
    [0.414, 0.735, 0.14],
    [0.44, 0.76, 0.352],
    [0.44, 1.22, 0.352],
    [0.28, 1.4, 0.27],
  );
  block('castDark', 0.48, 0.867, 0, 1.38, 0.032, 0.83);
  for (const z of [-0.41, 0.41]) block('foundryOrange', 0.48, 0.893, z, 1.39, 0.087, 0.033);
  for (const x of [-0.2, 1.16]) block('steel', x, 0.902, 0, 0.032, 0.057, 0.8);
  // One 90 mm bar, the same diameter in the scrap tote. Roller crowns at 1.035.
  const r = 0.045;
  across('railSteel', -0.235, 1.08, 0, r, 2.922);
  for (const x of [-1.45, -1.09, -0.73, -0.377, 0.79, 1.054]) {
    block('castGrey', x, 0.909, 0, 0.096, 0.108, 0.255);
    pin('cutSteel', x, 0.992, 0, 0.043, 0.217);
    for (const s of [-1, 1]) {
      block('steel', x, 0.947, s * 0.121, 0.074, 0.14, 0.035);
      pin('castDark', x, 0.992, s * 0.143, 0.023, 0.025);
    }
  }
  // Screw vice and three-spoke tommy bar.
  block('castGrey', 0.063, 0.959, 0, 0.292, 0.142, 0.49, 0.021);
  for (const s of [-1, 1]) {
    block('steel', 0.063, 1.065, s * 0.108, 0.248, 0.179, 0.1, 0.014);
    block('cutSteel', 0.063, 1.085, s * 0.052, 0.24, 0.112, 0.014, 0.003);
  }
  pin('castDark', 0.063, 1.045, -0.21, 0.062, 0.22);
  pin('railSteel', 0.063, 1.045, -0.308, 0.036, 0.109);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.24,
      tip: V3 = [0.063 + 0.124 * Math.sin(a), 1.045 + 0.124 * Math.cos(a), -0.385];
    hose('railSteel', 0.011, [0.063, 1.045, -0.34], tip);
    p.add('steel', ball(0.023).translate(...tip));
  }
  across('cutSteel', 1.322, 0.929, -0.179, 0.017, 0.594);
  block('steel', 1.545, 0.897, -0.179, 0.066, 0.091, 0.075);
  block('foundryOrange', 1.263, 1.009, -0.179, 0.078, 0.241, 0.083);
  block('castDark', 1.263, 1.08, -0.069, 0.074, 0.104, 0.237);
  hose('steel', 0.012, [1.263, 1.11, -0.18], [1.263, 1.177, -0.18], [1.14, 1.22, -0.18]);
  // Pivot and link entirely behind the stock. Nested lower and upper guards.
  block('steel', 0.443, 1.066, 0.31, 0.19, 0.37, 0.134, 0.019);
  block('castGrey', 0.443, 0.919, 0.31, 0.317, 0.08, 0.185);
  across('steel', 0.45, 1.226, 0.31, 0.078, 0.326);
  hose('castGrey', 0.075, [0.446, 1.226, 0.31], [0.446, 1.39, 0.177], [0.446, 1.39, 0]);
  across('cutSteel', 0.295, 1.39, 0, 0.229, 0.009);
  across('castGrey', 0.295, 1.39, 0, 0.239, 0.057);
  across('railSteel', 0.295, 1.39, 0, 0.086, 0.147);
  across('foundryOrange', 0.295, 1.422, 0, 0.248, 0.115);
  across('castDark', 0.295, 1.39, 0, 0.064, 0.152);
  across('steel', 0.295, 1.39, 0, 0.034, 0.175);
  block('castGrey', 0.475, 1.422, 0, 0.244, 0.233, 0.226, 0.04);
  across('castDark', 0.79, 1.422, 0, 0.128, 0.423);
  for (let k = 0; k < 16; k++)
    p.add(
      'steel',
      box(0.298, 0.024, 0.014, 0.003)
        .translate(0.79, 0.131, 0)
        .rotateX((k * Math.PI) / 8)
        .translate(0, 1.422, 0),
    );
  for (const x of [0.631, 0.974]) across('steel', x, 1.422, 0, 0.148, 0.034);
  hose('steel', 0.018, [0.483, 1.46, 0], [0.441, 1.568, -0.115], [0.233, 1.706, -0.305]);
  hose('rubber', 0.031, [0.233, 1.706, -0.305], [0.104, 1.797, -0.431]);
  hose('rubber', 0.016, [0.28, 1.4, 0.27], [0.18, 1.54, 0.21], [0.13, 1.525, -0.097], [0.196, 1.253, -0.098]);
  hose('brass', 0.012, [0.196, 1.253, -0.098], [0.252, 1.165, -0.046]);
  for (let i = 0; i < 11; i++)
    p.add('castDark', ball(0.021, 9, 5).translate(0.13 + i * 0.0066, 1.525 - i * 0.0272, -0.097));
  for (const x of [-0.162, 0.235, 0.68, 1.112]) pin('steel', x, 0.892, -0.435, 0.017, 0.026);
  for (const x of [-1.45, -1.09, -0.73, -0.377, 0.79, 1.054]) {
    block('dispatchSteel', x, 0.863, 0, 0.133, 0.03, 0.302);
    pin('hullBlack', x, 0.992, -0.144, 0.031, 0.016);
    pin('steel', x, 0.992, -0.16, 0.016, 0.018);
  }
  block('foundryOrange', -0.923, 0.911, 0.104, 1.23, 0.067, 0.047);
  p.add('rubber', ball(0.032).translate(0.104, 1.797, -0.431));
  // Curls nest around the kerf and collect against the front lip.
  for (let i = 0; i < 164; i++) {
    const path: V3[] = [],
      x = 0.365 + 0.642 * Math.sin(i * 8.2) * ((i % 19) / 19),
      z = -0.198 - 0.165 * Math.sin(i * 3.71);
    for (let j = 0; j < 10; j++)
      path.push([x + 0.013 * Math.cos(j * 0.87), 0.898 + 0.012 * Math.sin(j * 0.87), z + j * 0.002 * Math.cos(i)]);
    p.add(i % 3 ? 'cutSteel' : 'castGrey', tube(path, 0.0037, 4), { shadow: false });
  }
  block('castDark', 1.082, 0.23, -0.132, 0.718, 0.43, 0.677, 0.021);
  for (const z of [-0.459, 0.194]) block('steel', 1.082, 0.469, z, 0.72, 0.082, 0.027);
  for (const x of [0.737, 1.427]) block('steel', x, 0.471, -0.132, 0.029, 0.08, 0.666);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) {
      if ((i + j * 2) % 9 === 1) continue;
      p.add(
        'railSteel',
        turn(
          [
            [r, 0],
            [r, 0.117],
            [0.042, 0.12],
            [0, 0.12],
          ],
          16,
        )
          .rotateZ(Math.sin(i + j * 7) * 0.116)
          .translate(0.819 + i * 0.104, 0.391 + 0.028 * Math.cos(i * 13 + j), -0.36 + j * 0.113),
      );
    }
  hose('steel', 0.015, [0.94, 0.354, -0.462], [0.94, 0.354, -0.521], [1.209, 0.354, -0.521], [1.209, 0.354, -0.462]);
  // Drop from the wall junction to the isolator and back to the motor.
  block('castGrey', 0.829, 0.72, -0.464, 0.314, 0.19, 0.106, 0.017);
  for (const x of [0.762, 0.896]) {
    pin('rubber', x, 0.72, -0.52, 0.053, 0.034);
    pin(x > 0.8 ? 'rustChip' : 'coldSage', x, 0.72, -0.55, 0.042, 0.044);
  }
  hose(
    'rubber',
    0.021,
    [0.84, 0.68, -0.45],
    [0.84, 0.588, 0.34],
    [0.84, 0.647, 0.59],
    [0.84, 1.34, 0.59],
    [0.84, 1.422, 0.122],
  );
  hose(
    'steel',
    0.021,
    [0.89, 0.72, -0.449],
    [0.89, 0.722, 0.855],
    [0.89, 2.17, 0.855],
    [0.89, 2.24, 0.94],
    [0.89, 2.24, 1.25],
  );
  for (const x of [-0.61, 0.61]) block('steel', x, 2.167, 0.527, 0.054, 0.063, 1.427);
  block('castDark', 0, 2.139, -0.152, 1.667, 0.124, 0.226, 0.028);
  p.lens(box(1.51, 0.041, 0.16, 0.012).translate(0, 2.07, -0.162), 0xfff5df, 2.4);
  hose('steel', 0.014, [0.78, 2.14, -0.152], [0.89, 2.14, -0.152], [0.89, 2.14, 0.855]);
  // Backplate and grille of the chip-mist extractor, duct through the lining.
  block('dispatchSteel', -0.929, 1.57, 0.851, 0.642, 0.642, 0.219, 0.023);
  pin('hullBlack', -0.929, 1.57, 0.734, 0.275, 0.049);
  for (let k = 0; k < 6; k++) {
    p.add(
      'castGrey',
      box(0.089, 0.225, 0.021, 0.008)
        .rotateZ(0.32)
        .translate(0, 0.135, 0)
        .rotateZ((k * Math.PI) / 3)
        .translate(-0.929, 1.57, 0.702),
    );
    p.add(
      'steel',
      box(0.012, 0.282, 0.013)
        .translate(0, 0.14, 0)
        .rotateZ((k * Math.PI) / 3)
        .translate(-0.929, 1.57, 0.676),
    );
  }
  for (let k = 1; k <= 6; k++) {
    const rr = 0.045 * k;
    p.add(
      'railSteel',
      turn(
        [
          [rr, 0],
          [rr, 0.009],
          [rr - 0.006, 0.009],
          [rr - 0.006, 0],
        ],
        32,
      )
        .rotateX(-half)
        .translate(-0.929, 1.57, 0.671),
    );
  }
  pin('steel', -0.929, 1.57, 0.668, 0.041, 0.05);
  for (const dx of [-0.276, 0.276])
    for (const dy of [-0.276, 0.276]) pin('steel', -0.929 + dx, 1.57 + dy, 0.734, 0.019, 0.029);
  hose('steel', 0.016, [-0.929, 1.86, 0.797], [-0.929, 2.11, 0.797], [-0.874, 2.16, 0.797], [-0.603, 2.16, 0.797]);
  const [x, z] = ingot(15, 77.38),
    at: V3 = [x, 2, z],
    yaw = Math.PI / 12;
  galleryHull(b, at, yaw, -1.7, 1.63, 0.31, 0.87, 1.15);
  galleryHull(b, at, yaw, 0.16, 1.01, 0, 0.49, 1.72);
  p.place(b, at, yaw, { shadow: false });
}
