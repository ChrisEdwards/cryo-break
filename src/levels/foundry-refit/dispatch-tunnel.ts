import { loadingBay } from './loading-bay';
import { steelDeck } from './deck-steel';
import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { Lamp } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { ball, box, rod, tube, Faces, type V2 } from '../kit/shape';

import { quads, type Quad } from '../shared/blockout-round';
import { rime } from '../kit/ice';
import { loading, tunnel, feet, plan, type Rib } from './layout';
const { PI } = Math;
const point = (r: Rib, t: number, h: number): V3 => [
  r.left[0] + (r.right[0] - r.left[0]) * t,
  r.y + h,
  r.left[1] + (r.right[1] - r.left[1]) * t,
];

/** Ribs the loader has put a foot down on. Each sags under its own dent. */
const TROD = [19, 21, 23, 25, 27];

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
      const bay = i > loading.first - 1 && i <= loading.last + 1;
      if (!bay) {
        // Kick plate and cap along both feet, a coping under the haunch, damp below it.
        for (const [t, flip] of [[0.012, 0], [0.988, 1]] as const) {
          const [u, v] = flip ? [a, r] : [r, a], f = new Faces(), uv: [V2, V2, V2, V2] = [[i, 0], [i, 1], [i + 1, 1], [i + 1, 0]];
          f.flat(point(v, t, 0), point(v, t, 0.44), point(u, t, 0.44), point(u, t, 0), uv);
          p.add('hullBlack', f.build(), { shade: 0.8 });
          for (const [h, k, paint] of [[0.44, 0.032, 'railSteel'], [3.18, 0.045, 'hullBlack']] as const) p.add(paint, tube([point(a, t, h), point(r, t, h)], k, 6), { frost: 0.1 });
        }
        const m = point(a, 0.006, 0).map((c, k) => (c + point(r, 0.006, 0)[k]) / 2);
        p.decal({ kind: i % 3 ? 'leak' : 'rust', w: 0.9 + (i % 4) * 0.12, h: 1.9, seed: i, strength: 0.78 + (i % 3) * 0.1 }, m[0], m[1] + 2.16, m[2], yaw + PI / 2);
        if (i % 3 !== 1) rime(p, point(a, 0.03, 0.03), point(r, 0.03, 0.03), { r: 0.05, seed: i + 40, needles: 1, cover: 0.62 });
      }
      if (i % 3) rime(p, point(a, 0.975, 0.036), point(r, 0.975, 0.036), { r: 0.058, seed: i, needles: 1 });
    }
    // Tread bars up the climb, at a tug's wheel pitch.
    if (a && r.y > a.y) for (let k = 0; k < 4; k++) {
      const at = (t: number): V3 => { const u = point(a, t, 0.02), v = point(r, t, 0.02), g = (k + 0.5) / 4; return [u[0] + (v[0] - u[0]) * g, u[1] + (v[1] - u[1]) * g, u[2] + (v[2] - u[2]) * g]; };
      p.add('railSteel', tube([at(0.09), at(0.3), at(0.5), at(0.7), at(0.91)], 0.032, 6), { shade: 0.6, wear: 1 });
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
      ...(TROD.includes(i) ? [-0.8, -0.35, 0.15, 0.7].map((x, k): V3 => [x + (i % 4 === 1 ? 0.4 : -0.4), 3.88 - [0.1, 0.2, 0.19, 0.08][k], 0]) : []),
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
    if (!inBay && i > 1 && i < tunnel.length - 3) {
      // Flanged joints and brackets on the mains, a stay for the handrail.
      for (const [t, y, k] of [[0.932, 1.64, 0.125], [0.945, 1.24, 0.079], [0.931, 2.62, 0.134]]) {
        const x = (t - 0.5) * w;
        for (const dz of [0.24, 0.3]) q.add('castGrey', rod(k + 0.07, 0.045, 18).translate(0, -0.022, 0).rotateX(PI / 2).translate(x, y, dz));
        for (let j = 0; j < 8; j++) q.add('stainless', rod(0.013, 0.13, 6).translate(0, -0.065, 0).rotateX(PI / 2).translate(x + (k + 0.043) * Math.cos(j * 0.785), y + (k + 0.043) * Math.sin(j * 0.785), 0.27));
        q.add('steel', box(0.3, 0.05, 0.07).translate(x + 0.13, y - k - 0.025, -0.02));
      }
      q.add('steel', box(0.17, 0.035, 0.05).translate((0.056 - 0.5) * w - 0.09, 1.0, 0));
      if (i % 4 === 2) {
        const x = (0.932 - 0.5) * w - 0.24;
        q.add('castGrey', rod(0.05, 0.16, 10).rotateZ(PI / 2).translate(x + 0.16, 1.64, 0.55));
        q.add('foundryOrange', tube(Array.from({ length: 19 }, (_, j): V3 => [x, 1.64 + 0.15 * Math.sin(j * PI / 9), 0.55 + 0.15 * Math.cos(j * PI / 9)]), 0.016, 6), { wear: 1 });
        for (const a of [0, PI / 3, -PI / 3]) q.add('foundryOrange', box(0.014, 0.29, 0.02).rotateX(a).translate(x, 1.64, 0.55));
      }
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
        // Each run turns into the wall short of the doorways: nothing stops in the air.
        [
          point(tunnel[1], t > 0.5 ? -0.04 : 1.04, y),
          ...tunnel.slice(1, -2).map((r) => point(r, 1 - t, y)),
          point(tunnel.at(-3)!, t > 0.5 ? -0.04 : 1.04, y),
        ],
        r,
        10,
      ),
      { frost: 0.13 },
    );
  // Its foot from underneath: the sole is 1.24 by 2 m, with three toe castings and a heel spur. The plate has dished round
  // them and torn at the seam, and the bay's light comes through.
  for (const i of TROD) {
    const r = tunnel[i],
      q = new Part();
    q.add('hullBlack', ball(1, 26, 10).scale(1.02, 0.23, 1.5).translate(0, 4.02, -0.2), { shade: 0.75 });
    for (const [x, z, sx, sz] of [[-0.44, -0.98, 0.19, 0.4], [0, -1.1, 0.2, 0.43], [0.44, -0.98, 0.19, 0.4], [0, 0.82, 0.3, 0.27], [0, -0.14, 0.52, 0.5]])
      q.add('hullBlack', ball(1, 16, 8).scale(sx, 0.13, sz).translate(x, 3.83 + (Math.abs(x) + Math.abs(z + 0.2)) * 0.055, z), { shade: 1.05, wear: 1 });
    // A pulled lip round the dish, bright where the paint flaked.
    q.add('railSteel', tube(Array.from({ length: 33 }, (_, k): V3 => [Math.cos(k * PI / 16) * (1.0 + 0.03 * Math.sin(k * 2.3)), 3.965, -0.2 + Math.sin(k * PI / 16) * (1.47 + 0.04 * Math.sin(k * 1.7))]), 0.021, 5), { shade: 0.7 });
    for (const [s, z0, n] of [[-1, -0.75, 3], [1, 0.25, 2]])
      for (let k = 0; k < n; k++) q.lens(box(0.028 + 0.02 * (k % 2), 0.02, 0.2).rotateY(s * (0.1 + 0.05 * (k % 3))).translate(s * (1.1 + 0.03 * (k % 2)), 3.955, z0 + k * 0.21), 0xc9d6ea, 0.62);
    p.merge(q, ...point(r, i % 4 === 1 ? 0.62 : 0.38, 0), PI / 2 - Math.atan2(r.right[1] - r.left[1], r.right[0] - r.left[0]) - PI / 2);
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
  b.geo(floor, quads(top), { floor: true });
  p.place(b, [0, 0, 0], 0, { shadow: false });
}
