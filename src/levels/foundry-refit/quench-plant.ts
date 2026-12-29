import { Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { fringe, rime } from '../kit/ice';
import { gauge } from '../kit/pipes';
import { pipeCollar } from './layout';
import { Vent } from './quench-vent';

const { PI, sin, cos } = Math;
const circle = (i: number, n: number, r: number, y: number): V3 => [r * cos((2 * PI * i) / n), y, r * sin((2 * PI * i) / n)];

// Dimensions relative to the burst collar. Bend away before the hoist sweep.
export const bendStart = 0.61, bendRadius = 0.74, returnX = bendStart + bendRadius;

function elbow(p: Part) {
  const curve = Array.from({ length: 17 }, (_, i): V3 => {
    const a = PI * i / 32;
    return [bendStart + bendRadius * sin(a), bendRadius * (1 - cos(a)), 0];
  });
  p.add('castGrey', tube([[0.4, 0, 0], ...curve, [returnX, 1.1, 0]], 0.482, 28), { frost: 0.22 });
  p.add('quiltBelly', tube([[returnX, 1, 0], [returnX, 3.61, 0]], 0.49, 24), { frost: 0.26 });
  for (const h of [0.88, 3.22]) {
    const r = h > 3 ? 0.76 : 0.655;
    for (const [dy, radius, length] of [[-0.08, r, 0.07], [-0.01, r - 0.04, 0.028], [0.018, r, 0.085], [0.103, 0.536, 0.09]])
      p.add(dy === -0.01 ? 'rubber' : 'railSteel', rod(radius, length, 32).translate(returnX, h + dy, 0), { frost: 0.16 });
    for (let i = 0; i < 12; i++) {
      const [x, , z] = circle(i, 12, r - 0.067, 0);
      p.add('cutSteel', rod(0.05, 0.28, 6).translate(returnX + x, h - 0.13, z));
    }
  }
  for (const h of [1.63, 2.57]) p.add('railSteel', rod(0.52, 0.066, 24).translate(returnX, h, 0));
  rime(p, [returnX, 1.12, -0.48], [returnX, 3.08, -0.48], { seed: 73, r: 0.046 });
}

export function coldMain(b: LevelBuilder) {
  const p = new Part();
  // Packing sleeve runs into the sloping wall. The gland sits proud of the rib.
  for (const [x, radius, length] of [[-5.88, 0.61, 1.29], [-4.75, 0.78, 0.16], [-4.575, 0.69, 0.056]])
    p.add('castDark', rod(radius, length, 32).rotateZ(-PI / 2).translate(x, 0, 0), { frost: 0.21 });
  for (let j = 0; j < 12; j++) {
    const [u, , v] = circle(j, 12, 0.714, 0);
    p.add('cutSteel', rod(0.046, 0.093, 6).rotateZ(-PI / 2).translate(-4.61, u, v));
  }
  for (const s of [-1, 1]) {
    const along = (x: number) => -s * x;
    if (s > 0) elbow(p);
    else {
      p.add(
        'quiltBelly',
        tube(
          Array.from({ length: 85 }, (_, i): V3 => [0.012 * sin(i * 2.2), (i * 6.65) / 84, 0.012 * cos(i * 1.3)]),
          (t) => 0.49 + 0.022 * sin(118 * t) + 0.012 * sin(255 * t),
          24,
        )
          .rotateZ(along(PI / 2))
          .translate(s * 0.4, 0, 0),
        { frost: 0.19 },
      );
      for (let i = 1; i <= 5; i++) {
        const x = s * i * 1.11;
        p.add(
          'railSteel',
          rod(0.529, 0.069, 24)
            .rotateZ(PI / 2)
            .translate(x, 0, 0),
          { frost: 0.13 },
        );
        rime(p, [x, -0.04, -0.51], [x + s * 0.98, -0.04, -0.51], { r: 0.027, seed: i });
      }
      fringe(p, [s * 0.58, -0.47, -0.16], [s * 5.45, -0.47, -0.16], { max: 0.61, seed: s, cover: 0.95, density: 14 });
    }
    p.add(
      'cutSteel',
      rod(0.76, 0.128, 32)
        .rotateZ(along(PI / 2))
        .translate(s * 0.38, 0, 0),
      { wear: 0.74, frost: 0.13 },
    );
    p.lens(
      turn(
        [
          [0.701, 0.51],
          [0.701, 0.546],
        ],
        32,
      ).rotateZ(along(PI / 2)),
      0x39e5ff,
      1.7,
    );
    for (let i = 0; i < 14; i++) {
      const [, y, z] = [0, 0.637 * cos((i * PI) / 7), 0.637 * sin((i * PI) / 7)];
      p.add(
        'steel',
        rod(0.072, 0.071, 6)
          .rotateZ(along(PI / 2))
          .translate(s * 0.509, y, z),
      );
      p.add(
        'cutSteel',
        rod(0.044, 0.06, 6)
          .rotateZ(along(PI / 2))
          .translate(s * 0.34, y * 1.08, z * 1.08),
      );
    }
  }
  p.add(
    'foundryOrange',
    rod(0.684, 0.78, 40)
      .rotateZ(PI / 2)
      .translate(0.39, 0, 0),
    { wear: 0.78, shade: 1.22 },
  );
  p.add('steel', rod(0.086, 0.23, 8).translate(0, 0.62, -0.19));
  gauge(p, [0, 0.69, -0.19], [0.17, 0, -1], { r: 0.32, stem: 0.134, value: 0.91, unit: 'MPa', max: 12 });
  // A deep bezel and a raised hand keep the pressure legible as the printed scale shrinks.
  const dial = new Part();
  dial.add('rubber', turn([[0.272, 0.01], [0.326, 0.01], [0.326, 0.048], [0.272, 0.048], [0.272, 0.01]], 32).rotateX(PI / 2));
  for (let i = 0; i <= 10; i++)
    dial.add('rubber', box(0.017, i % 2 ? 0.04 : 0.068, 0.008, 0).translate(0, 0.221, 0.023).rotateZ((5 - i) * 0.15 * PI));
  dial.add('rubber', box(0.26, 0.026, 0.012, 0).translate(0.076, 0, 0.036).rotateZ(-0.36));
  dial.add('rubber', rod(0.033, 0.02, 12).rotateX(PI / 2).translate(0, 0, 0.04));
  p.merge(dial, 0, 1.112, -0.19, Math.atan2(0.17, -1));
  p.place(b, pipeCollar);
  b.lamp([4.9, 1.72, -54.3], 0xfff6ea, 16, 10);
  const vent = new Vent();
  vent.position.set(...pipeCollar);
  b.live(vent, pipeCollar, (dt) => vent.tick(dt));
}

// A pair of chains, each link in the plane perpendicular to its neighbour.
function sling(p: Part, end: Vector3) {
  const start = new Vector3(0.18 * Math.sign(end.x), -0.48, 0);
  const n = Math.ceil(start.distanceTo(end) / 0.18);
  const axis = end.clone().sub(start).normalize(),
    u = new Vector3(0, 0, 1).cross(axis).normalize(),
    v = axis.clone().cross(u);
  for (let j = 0; j < n; j++) {
    const c = start.clone().lerp(end, (j + 0.5) / n);
    const loop = Array.from({ length: 13 }, (_, k) =>
      c
        .clone()
        .addScaledVector(axis, 0.116 * cos((k * PI) / 6))
        .addScaledVector(j % 2 ? u : v, 0.057 * sin((k * PI) / 6))
        .toArray(),
    );
    p.add('railSteel', tube(loop, 0.026, 6), { frost: 0.32 + 0.12 * hash(j), shade: 0.65 });
  }
}

export function carrier(b: LevelBuilder, at: V3, tipped: boolean, seed: number) {
  const p = new Part(),
    basket = new Part(),
    rad = tipped ? 1.27 : 0.89;
  p.add('foundryOrange', box(0.69, 0.54, 0.68, 0.076).translate(0, -0.026, 0), { wear: 0.7 });
  for (const s of [-1, 1]) {
    p.add('hullBlack', box(0.09, 0.62, 0.56, 0.03).translate(s * 0.33, 0, 0));
    for (const z of [-0.16, 0.16])
      p.add(
        'cutSteel',
        rod(0.082, 0.065, 8)
          .rotateZ((-s * PI) / 2)
          .translate(s * 0.37, 0.074, z),
      );
  }
  for (const y of [-0.62, -0.12, 0.54]) {
    basket.add(
      tipped ? 'rustChip' : 'railSteel',
      turn(
        [
          [rad - 0.07, y],
          [rad + 0.045, y],
          [rad + 0.06, y + 0.025],
          [rad + 0.06, y + 0.104],
          [rad - 0.07, y + 0.104],
          [rad - 0.07, y],
        ],
        tipped ? 36 : 20,
      ),
      { frost: tipped ? 0.26 : 0.08, wear: 0.83, shade: tipped ? 0.32 : 0.48 },
    );
  }
  const count = tipped ? 26 : 16;
  for (let i = 0; i < count; i++) {
    const a = (2 * PI * i) / count;
    basket.add(
      i % 4 === 0 ? 'rustChip' : 'hullBlack',
      box(0.074, 1.24, 0.074, 0.006)
        .translate(0, 0, rad - 0.05)
        .rotateY(a),
      { frost: tipped ? 0.24 : 0.05, shade: 0.48 },
    );
    if (i % 2 === 0)
      basket.add(
        'steel',
        box(0.065, 0.085, rad * 2 - 0.1, 0)
          .translate(0, -0.54, 0)
          .rotateY(a / 2),
      );
  }
  // Twin pocket wheels under the trolley. The brake on one side of the first load has slipped.
  p.add('hullBlack', box(0.56, 0.22, 0.36, 0.04).translate(0, -0.33, 0));
  for (const s of [-1, 1]) {
    const x = s * 0.18;
    p.add('foundryOrange', rod(0.165, 0.43, 16).rotateX(PI / 2).translate(x, -0.39, 0), { wear: 0.8 });
    for (const end of [-1, 1]) {
      p.add('railSteel', rod(0.12, 0.032, 16).rotateX(PI / 2).translate(x, -0.39, end * 0.226));
      p.add('cutSteel', rod(0.061, 0.05, 6).rotateX(PI / 2).translate(x, -0.39, end * 0.25));
    }
  }
  const lift = tipped ? -3.1 : -1.9 - seed * 0.12,
    angle = tipped ? -0.78 : 0,
    roll = tipped ? 0.51 : 0;
  for (const s of [-1, 1])
    sling(
      p,
      new Vector3(s * rad, 0.58, 0)
        .applyAxisAngle(new Vector3(0, 0, 1), roll)
        .applyAxisAngle(new Vector3(1, 0, 0), angle)
        .add(new Vector3(0, lift, 0)),
    );
  if (tipped) {
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = circle(i, 3, 0.57, -0.49);
      basket.add(
        'castGrey',
        turn(
          [
            [0.21, 0],
            [0.46, 0],
            [0.47, 0.18],
            [0.36, 0.19],
            [0.36, 0.61],
            [0.46, 0.62],
            [0.46, 0.75],
            [0.21, 0.75],
            [0.21, 0],
          ],
          24,
        ).translate(x, y, z),
        { frost: 0.22, shade: 0.31 },
      );
    }
    // Rime follows the tilted rims. Icicles hang vertically from the downhill arc.
    for (const y of [0.63, -0.025, -0.52]) {
      for (let j = 0; j < 24; j++) {
        rime(basket, circle(j, 24, rad, y), circle(j + 1, 24, rad, y), {
          seed: j + Math.round(y * 100), r: y > 0 ? 0.053 : 0.028, cover: 0.78, needles: 2,
        });
      }
    }
    for (let j = 0; j < 9; j++) {
      const a = PI + 0.05 + j * 0.24;
      const edge = (t: number): V3 =>
        new Vector3(...circle(t, 2 * PI, rad, -0.59))
          .applyAxisAngle(new Vector3(0, 0, 1), roll)
          .applyAxisAngle(new Vector3(1, 0, 0), angle)
          .add(new Vector3(0, lift, 0))
          .toArray();
      fringe(p, edge(a), edge(a + 0.24), { seed: j, max: 0.36, density: 16, cover: 0.78 });
    }
  }
  p.merge(basket, 0, lift, 0, 0, angle, roll);
  p.place(b, at);
}
