import { Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { fringe, glaze, puddle, rime } from '../kit/ice';
import { gauge } from '../kit/pipes';
import { pipeCollar } from './layout';
import { Vent } from './quench-vent';

const { PI, sin, cos } = Math;
const circle = (i: number, n: number, r: number, y: number): V3 => [r * cos((2 * PI * i) / n), y, r * sin((2 * PI * i) / n)];

export function coldMain(b: LevelBuilder) {
  const p = new Part();
  for (const s of [-1, 1]) {
    const along = (x: number) => -s * x;
    p.add(
      'stainless',
      rod(0.5, 6.65, 32)
        .rotateZ(along(PI / 2))
        .translate(s * 0.4, 0, 0),
      { frost: 0.58 },
    );
    for (let i = 1; i <= 5; i++) {
      const x = s * i * 1.11;
      p.add(
        'railSteel',
        rod(0.529, 0.069, 24)
          .rotateZ(PI / 2)
          .translate(x, 0, 0),
        { frost: 0.42 },
      );
      rime(p, [x, -0.04, -0.51], [x + s * 0.98, -0.04, -0.51], { r: 0.027, seed: i });
    }
    fringe(p, [s * 0.58, -0.47, -0.16], [s * 5.45, -0.47, -0.16], { max: 0.42, seed: s, cover: 0.81 });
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
        rod(0.044, 0.048, 6)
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
  gauge(p, [0, 0.69, -0.19], [0.17, 0, -1], { r: 0.256, stem: 0.134, value: 0.91, unit: 'MPa', max: 12 });
  p.place(b, pipeCollar);
  b.lamp([3.6, 3.8, -54.3], 0xf5faff, 47, 11);
  const vent = new Vent();
  vent.position.set(...pipeCollar);
  b.live(vent, pipeCollar, (dt) => vent.tick(dt));
}

// A pair of chains, each link in the plane perpendicular to its neighbour.
function sling(p: Part, end: Vector3, detail: boolean) {
  const start = new Vector3(0.11 * Math.sign(end.x), -0.27, 0);
  const n = Math.ceil(start.distanceTo(end) / 0.18);
  if (!detail) {
    p.add('railSteel', tube([start.toArray(), end.toArray()], 0.037, 7));
    return;
  }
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
    p.add('railSteel', tube(loop, 0.022, 6));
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
      'railSteel',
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
      { frost: 0.27, wear: 0.83 },
    );
  }
  const count = tipped ? 26 : 16;
  for (let i = 0; i < count; i++) {
    const a = (2 * PI * i) / count;
    basket.add(
      'steel',
      box(0.074, 1.24, 0.074, 0.006)
        .translate(0, 0, rad - 0.05)
        .rotateY(a),
      { frost: 0.19 },
    );
    if (i % 2 === 0)
      basket.add(
        'steel',
        box(0.065, 0.085, rad * 2 - 0.1, 0)
          .translate(0, -0.54, 0)
          .rotateY(a / 2),
      );
  }
  const lift = tipped ? -3.79 : -2.17 - seed * 0.32,
    angle = tipped ? -0.78 : 0,
    roll = tipped ? 0.37 : 0;
  for (const s of [-1, 1])
    sling(
      p,
      new Vector3(s * rad, 0.58, 0)
        .applyAxisAngle(new Vector3(1, 0, 0), angle)
        .applyAxisAngle(new Vector3(0, 0, 1), roll)
        .add(new Vector3(0, lift, 0)),
      tipped,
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
        { frost: 0.31 },
      );
    }
    glaze(p, 3.46, 3.78, 1.87, -2.55, 0, 73, { ry: -PI / 2, thick: 0.91 });
    for (let i = 0; i < 23; i++) {
      const z = (i - 11) * 0.107,
        x = 0.62 + 0.56 * hash(i),
        h = -3.48 - 0.61 * hash(i, 2);
      p.ice(
        tube(
          [
            [x, h, z],
            [x + 0.41, h - 0.54, z * 1.11],
            [x + 0.66, -5.35, z * 1.2],
            [x + 0.71, -6.31, z * 1.37],
          ],
          (t) => 0.034 + (0.064 + 0.044 * hash(i)) * t,
          7,
        ),
        0.79,
      );
    }
    fringe(p, [-1.05, -4.09, -0.74], [1.06, -3.31, -0.74], { max: 1.1, cover: 1, density: 22 });
    puddle(p, 1.34, 1.89, 0.7, -6.31, 0, 5);
  }
  p.merge(basket, 0, lift, 0, 0, angle, roll);
  p.place(b, at);
}
