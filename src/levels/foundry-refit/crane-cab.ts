import { BoxGeometry, Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube } from '../kit/shape';

// Suspended cradle. West is the door and freight window, east looks at the pour.
export function cabInterior(b: LevelBuilder, p: Part) {
  for (const x of [-73.8, -70.2]) {
    p.add('steelDark', box(0.21, 0.19, 3.55, 0.02).translate(x, 15.84, -28.97));
    for (const z of [-30.57, -27.57]) {
      const anchor = z < -29 ? -31.62 : -28.38;
      p.add('foundryOrange', box(0.12, 2.61, 0.12, 0.018).translate(x, 17.14, z));
      p.add(
        'steel',
        tube(
          [
            [x, 18.39, z],
            [x, 20.35, anchor],
            [x, 21.2, anchor],
          ],
          0.093,
          6,
        ),
      );
      p.add('steelDark', box(0.26, 0.38, 0.23, 0.023).translate(x, 18.62, z));
    }
  }
  for (const z of [-30.57, -27.57]) {
    p.add('steel', box(3.82, 0.21, 0.16, 0.01).translate(-72, 15.82, z));
    p.add('foundryOrange', box(3.6, 0.84, 0.083, 0).translate(-72, 16.42, z));
    p.add('steelDark', box(3.64, 0.086, 0.14, 0).translate(-72, 16.84, z));
    b.box([-73.8, 16, z - 0.024], [-70.2, 18.4, z + 0.024], 'casting-window');
    for (const x of [-72.76, -71.18]) p.add('steel', box(0.064, 1.59, 0.08, 0).translate(x, 17.62, z));
    p.add(
      'steel',
      tube(
        [
          [-73.8, 18.46, z],
          [-70.2, 20.85, z < -29 ? -31.62 : -28.38],
        ],
        0.052,
        5,
      ),
    );
  }
  p.add('steelDark', box(4.08, 0.18, 3.27, 0.04).translate(-71.91, 18.43, -29.07));
  p.add('foundryOrange', box(4.14, 0.094, 3.34, 0.025).translate(-71.91, 18.53, -29.07));
  b.physics_box([-71.91, 18.43, -29.07], [2.04, 0.09, 1.635]);
  p.add('steel', box(2.68, 0.14, 3, 0).translate(-72.46, 15.93, -29.07));
  b.physics_box([-72.46, 15.93, -29.07], [1.34, 0.07, 1.5]);
  b.box([-71.12, 15.91, -30.57], [-70.2, 16, -27.57], 'casting-window');
  // Raked windscreen, one plane for impact and view.
  const tilt = -0.112,
    centre = new Vector3(-70.07, 17.18, -29.07);
  b.geo('casting-window', new BoxGeometry(0.034, 2.38, 3).rotateZ(tilt).translate(...centre.toArray()), {
    castShadow: false,
  });
  b.physics.addStaticBox(
    centre,
    new Vector3(0.017, 1.19, 1.5),
    new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tilt),
  );
  for (const z of [-30.57, -29.37, -27.57])
    p.add('steelDark', box(0.081, 2.4, 0.072, 0).rotateZ(tilt).translate(-70.07, 17.18, z));
  for (const z of [-30.57, -27.57]) p.add('foundryOrange', box(0.27, 2.37, 0.075, 0).translate(-70.09, 17.18, z));
  b.box([-73.84, 16, -29.1], [-73.78, 18.38, -27.57], 'casting-window');
  p.add('steel', box(0.123, 2.34, 0.11, 0.01).translate(-73.8, 17.18, -29.1));
  p.add('foundryOrange', box(0.17, 0.23, 3, 0).translate(-73.8, 18.25, -29.07));
  // Folding rear door stacked against the switch jamb.
  for (let fold = 1; fold <= 3; fold++) {
    p.add(
      'steel',
      box(0.047, 2.08, 0.36, 0.01)
        .rotateY((fold % 2 ? -1 : 1) * 0.14)
        .translate(-73.9 - fold * 0.088, 17.05, -27.79),
    );
  }
  p.add('steelDark', box(0.096, 2.1, 0.45, 0.015).translate(-73.9, 17.06, -27.79));
  p.add(
    'railSteel',
    tube(
      [
        [-73.96, 16.9, -27.93],
        [-74.31, 16.9, -27.93],
        [-74.31, 17.3, -27.93],
        [-73.96, 17.3, -27.93],
      ],
      0.022,
      6,
    ),
  );
  p.lens(box(0.91, 0.065, 0.19).translate(-72, 18.31, -29.21), 0xffdb9c, 1.7);
  p.lamp(-72.14, 18, -29.12, 0xffc887, 12, 4);
  // Seat on a swivel column. Keep the north side free from door to windscreen.
  const chair = new Part();
  chair.add('steelDark', rod(0.29, 0.09, 12));
  chair.add('steel', rod(0.116, 0.39, 12));
  chair.add('rubber', box(0.54, 0.16, 0.55, 0.058).translate(0, 0.47, 0));
  chair.add('steelDark', box(0.115, 0.87, 0.54, 0.044).rotateZ(0.14).translate(-0.31, 0.84, 0));
  chair.add('rubber', box(0.13, 0.68, 0.51, 0.057).rotateZ(0.14).translate(-0.235, 0.87, 0));
  chair.add('rubber', box(0.19, 0.18, 0.34, 0.055).translate(-0.327, 1.25, 0));
  for (const sign of [-1, 1]) {
    const z = sign * 0.376;
    chair.add('steelDark', box(0.31, 0.35, 0.162, 0.025).translate(0, 0.5, z));
    chair.add('foundryOrange', box(0.76, 0.147, 0.19, 0.032).translate(0.086, 0.69, z));
    chair.add('rubber', box(0.38, 0.081, 0.18, 0.03).translate(-0.09, 0.79, z));
    chair.add('steel', rod(0.021, 0.18, 8).translate(0.32, 0.76, z));
    chair.add('rubber', rod(0.042, 0.124, 10).rotateZ(0.21).translate(0.32, 0.88, z));
    chair.add(
      'steel',
      box(0.24, 0.07, 0.13, 0.02)
        .rotateZ(0.47)
        .translate(0.58, 0.082, z * 0.48),
    );
  }
  p.merge(chair, -71.97, 16, -28.49);
  b.physics_box([-71.97, 16.54, -28.49], [0.44, 0.54, 0.476]);
  p.add('steelDark', box(0.27, 0.38, 1.25, 0.036).rotateZ(-0.32).translate(-70.33, 16.91, -28.48));
  for (const z of [-28.82, -28.49, -28.16]) {
    p.add(
      'railSteel',
      rod(0.115, 0.105, 16)
        .rotateZ(Math.PI / 2)
        .translate(-70.42, 16.94, z),
    );
    p.add(
      'black',
      rod(0.093, 0.02, 16)
        .rotateZ(Math.PI / 2)
        .translate(-70.52, 16.94, z),
    );
    p.lens(
      box(0.015, 0.105, 0.012)
        .rotateX(z * 4)
        .translate(-70.545, 16.94, z),
      0xffbb56,
      1.4,
    );
  }
  p.add('steel', box(0.51, 1.63, 0.49, 0.026).translate(-70.57, 16.815, -30.25));
  p.add('steelDark', box(0.038, 1.45, 0.43, 0).translate(-70.84, 16.82, -30.25));
  p.add('steel', box(0.87, 0.08, 0.34, 0.015).translate(-72.04, 16.46, -27.76));
  p.add('rubber', box(0.54, 0.22, 0.3, 0.075).rotateY(0.09).translate(-72.16, 16.59, -27.76));
  p.add('railSteel', rod(0.059, 0.28, 12).translate(-71.72, 16.5, -27.76));
  p.add('black', rod(0.053, 0.06, 12).translate(-71.72, 16.78, -27.76));
}

export function switchPlate(p: Part, x: number, y: number, z: number) {
  p.add('runwaySteel', box(0.56, 0.089, 0.62, 0.022).translate(x, y - 0.044, z), { wear: 1.92 });
  p.add('galvDark', box(0.19, 0.021, 0.373, 0.008).translate(x - 0.121, y + 0.007, z));
  for (const a of [-1, 1])
    for (const c of [-1, 1])
      p.add('railSteel', rod(0.022, 0.018, 6).translate(x + a * 0.227, y - 0.003, z + c * 0.254));
  for (const u of [-0.203, -0.038]) p.add('black', box(0.021, 0.018, 0.27, 0).translate(x + u, y + 0.019, z));
  for (let i = 0; i < 6; i++)
    p.add('dispatchSteel', box(0.012, 0.015, 0.226, 0).translate(x - 0.183 + i * 0.024, y + 0.02, z));
}
