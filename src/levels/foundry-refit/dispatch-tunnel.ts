import { loadingBay } from './loading-bay';
import { steelDeck } from './deck-steel';
import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { Lamp } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, Faces } from '../kit/shape';

import { quads, type Quad } from '../shared/blockout-round';
import { rime } from '../kit/ice';
import { loading, tunnel, feet, plan, type Rib } from './layout';
const { PI } = Math;
const point = (r: Rib, t: number, h: number): V3 => [
  r.left[0] + (r.right[0] - r.left[0]) * t,
  r.y + h,
  r.left[1] + (r.right[1] - r.left[1]) * t,
];

// The breaker trips from the low end up. Each lens and its pooled lamp share the same power.
export class TripLight extends Mesh<BoxGeometry, MeshBasicMaterial> {
  lamp?: Lamp;
  private age = -1;
  constructor(
    readonly delay: number,
    readonly source: number,
  ) {
    super(new BoxGeometry(0.86, 0.051, 0.132), new MeshBasicMaterial({ color: 0xe3efff }));
    this.userData.noShadow = true;
  }
  tick(dt: number, feet: Vector3) {
    if (this.age < 0 && feet.y < -4 && feet.z > -76 && feet.x < -51) this.age = 0;
    if (this.age < 0) return;
    this.age += dt;
    const gain = Math.max(0, Math.min(1, 1 - (this.age - this.delay) * 12));
    this.material.color.setHex(0xe3efff).multiplyScalar(0.03 + gain * 2);
    if (this.lamp) this.lamp.gain = gain;
  }
}
export function dispatchTunnel(b: LevelBuilder) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'tunnel')!,
    { amb: 0.33, sky: 0xd5dfff, ground: 0x797a81, fogDensity: 0.003 },
  );
  const floor = steelDeck(b, {
    name: 'dispatch-ramp',
    outline: plan(tunnel),
    levels: [-6, -3, 0],
  });
  const top: Quad[] = [],
    p = new Part();
  for (const [i, r] of tunnel.entries()) {
    const a = tunnel[i - 1],
      yaw = -Math.atan2(r.right[1] - r.left[1], r.right[0] - r.left[0]),
      w = Math.hypot(r.right[0] - r.left[0], r.right[1] - r.left[1]);
    if (a) {
      top.push([feet(a.left, a.y), feet(r.left, r.y), feet(r.right, r.y), feet(a.right, a.y)]);
      for (const [lo, hi, h0, h1, paint] of [
        [1, 0, 4, 4, 'hullBlack'],
        [0, 0, 4, 0, 'hallCeramic'],
        [1, 1, 0, 4, 'steel'],
      ] as const) {
        const f = new Faces();
        f.flat(point(a, lo, h0), point(r, lo, h0), point(r, hi, h1), point(a, hi, h1), [
          [i * 2, 0],
          [(i + 1) * 2, 0],
          [(i + 1) * 2, 5],
          [i * 2, 5],
        ]);
        p.add(paint, f.build());
      }
      if (i % 3) rime(p, point(a, 0.975, 0.036), point(r, 0.975, 0.036), { r: 0.058, seed: i, needles: 1 });
    }
    const inBay = i >= loading.first && i <= loading.last;
    if (i === 0 || i === tunnel.length - 1 || (inBay && i % 2 === 1 && i !== loading.last)) continue;
    const q = new Part(),
      d = w / 2;
    const path: V3[] = [
      [-d + 0.1, 0, 0],
      [-d + 0.1, 3.36, 0],
      [-d + 0.22, 3.64, 0],
      [-d + 0.55, 3.88, 0],
      [d - 0.55, 3.88, 0],
      [d - 0.22, 3.64, 0],
      [d - 0.1, 3.36, 0],
      [d - 0.1, 0, 0],
    ];
    q.add('hullBlack', tube(path, 0.151, 8));
    for (const s of [-1, 1]) {
      q.add(
        'steel',
        tube(
          path.map(([x, y]) => [x, y, s * 0.132]),
          0.049,
          7,
        ),
      );
      q.add('castGrey', box(0.33, 0.39, 0.34).translate(s * (d - 0.16), 0.196, 0));
      q.add('rubber', rod(0.184, 0.58).translate(s * (d - 0.237), 2.84, 0));
      q.add(
        'railSteel',
        tube(
          Array.from({ length: 48 }, (_, j): V3 => [s * (d - 0.237) + 0.186 * Math.cos(j * 0.58), 2.85 + j * 0.012, 0.186 * Math.sin(j * 0.58)]),
          0.023,
          6,
        ),
      );
    }
    if (!inBay && i % 3 === 1) {
      q.add('charcoal', box(1.12, 0.11, 0.26, 0.025).translate(0.53, 3.71, 0));
      const at = point(r, 0.5 + 0.53 / w, 3.64);
      const id = b.data.lamps.length;
      b.lamp(point(r, 0.5, 2.83), i === 25 ? 0xffbd73 : 0xe7efff, 12, 8);
      if (i >= 22) {
        const lens = new TripLight((i - 22) * 0.235, id);
        lens.position.set(...at);
        lens.rotation.y = yaw;
        b.live(lens, at, (dt, pos) => lens.tick(dt, pos));
      } else q.lens(box(0.86, 0.051, 0.132).translate(0.53, 3.64, 0), 0xe7efff, 2.1);
    }
    p.merge(q, ...point(r, 0.5, 0), yaw);
  }
  for (const [t, y, r] of [
    [0.068, 1.64, 0.125],
    [0.055, 1.24, 0.079],
    [0.069, 2.62, 0.134],
    [0.944, 1.03, 0.054],
    [0.07, 0.043, 0.046],
  ])
    p.add(
      y === 1.64 ? 'railSteel' : 'steel',
      tube(
        tunnel.map((r) => point(r, 1 - t, y)),
        r,
        10,
      ),
      { frost: 0.13 },
    );
  // The Titan sole is 1.24 by 2 m, with a separate heel spur and three toe castings.
  for (const i of [19, 21, 23, 25, 27]) {
    const r = tunnel[i],
      q = new Part();
    q.add('castGrey', box(1.32, 0.135, 2.1, 0.06).translate(0, 3.91, -0.25));
    q.add('hullBlack', box(1.24, 0.083, 2, 0.037).translate(0, 3.825, -0.25));
    q.add('steel', box(0.6, 0.14, 0.6, 0.065).translate(0, 3.89, 0.95));
    for (const x of [-0.42, 0, 0.42]) q.add('castGrey', box(0.36, 0.16, 0.72, 0.074).translate(x, 3.878, -1.45));
    p.merge(q, ...point(r, i % 4 === 1 ? 0.69 : 0.31, 0), PI / 2);
  }
  const mouth = tunnel.at(-1)!;
  p.lens(
    box(2.42, 0.049, 0.086)
      .rotateY(-Math.atan2(mouth.right[1] - mouth.left[1], mouth.right[0] - mouth.left[0]))
      .translate(...point(mouth, 0.5, 3.92)),
    0xe3eaff,
    1.9,
  );
  b.lamp(point(mouth, 0.5, 3.18), 0xe3eaff, 1100, 20, { spot: { dir: [0.27, -0.12, 0.96], angle: 0.52, len: 18, beam: 0 } });

  loadingBay(b);
  b.geo(floor, quads(top));
  p.place(b, [0, 0, 0], 0, { shadow: false });
}
