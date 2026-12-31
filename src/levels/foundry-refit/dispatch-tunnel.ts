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
import { LINING, stretchOf, tunnelStretches } from './tunnel-stretches';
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
    { amb: 0.42, sky: 0xd5dfff, ground: 0x797a81, fogDensity: 0.003 },
  );
  const floor = steelDeck(b, {
    name: 'dispatch-ramp',
    outline: plan(tunnel),
    levels: [-6, -3, 0],
  });
  let ramp = 0;
  const top: Quad[] = [],
    p = new Part();
  for (const [i, r] of tunnel.entries()) {
    const a = tunnel[i - 1],
      yaw = -Math.atan2(r.right[1] - r.left[1], r.right[0] - r.left[0]),
      w = Math.hypot(r.right[0] - r.left[0], r.right[1] - r.left[1]);
    if (a) {
      top.push([feet(a.left, a.y), feet(r.left, r.y), feet(r.right, r.y), feet(a.right, a.y)]);
      const lining = LINING[stretchOf(i)];
      for (const [lo, hi, h0, h1, paint] of [
        [1, 0, 4, 4, lining[0]],
        [0, 0, 4, 0, lining[1]],
        [1, 1, 0, 4, lining[2]],
      ] as const) {
        const f = new Faces();
        // Up the ramp the tile is laid in true 60 cm squares (1.2 of the paint's units), so patches can sit in its joints.
        const true60 = stretchOf(i) === 'climb' && lo === 1 && hi === 1, u0 = true60 ? ramp * 2 : i * 2, v1 = true60 ? 8 : 5;
        if (true60) ramp += Math.hypot(r.right[0] - a.right[0], r.right[1] - a.right[1]);
        const u1 = true60 ? ramp * 2 : u0 + 2;
        f.flat(point(a, lo, h0), point(r, lo, h0), point(r, hi, h1), point(a, hi, h1), [[u0, 0], [u1, 0], [u1, v1], [u0, v1]]);
        p.add(paint, f.build(), true60 ? { shade: 0.8 } : {});
      }
      const bay = i > loading.first - 1 && i <= loading.last + 1;
      const kind = stretchOf(i);
      if (!bay && kind !== 'lock') {
        // Kick plate and cap along both feet, a coping under the haunch, damp below it.
        for (const [t, flip] of [[0.012, 0], [0.988, 1]] as const) {
          const [u, v] = flip ? [a, r] : [r, a], f = new Faces(), uv: [V2, V2, V2, V2] = [[i, 0], [i, 1], [i + 1, 1], [i + 1, 0]];
          f.flat(point(v, t, 0), point(v, t, 0.44), point(u, t, 0.44), point(u, t, 0), uv);
          p.add('hullBlack', f.build(), { shade: 0.8 });
          for (const [h, k, paint] of [[0.44, 0.032, 'railSteel'], [3.18, 0.045, 'hullBlack']] as const) p.add(paint, tube([point(a, t, h), point(r, t, h)], k, 6), { frost: 0.1 });
        }
        const m = point(a, 0.006, 0).map((c, k) => (c + point(r, 0.006, 0)[k]) / 2);
        if (kind === 'pipes' || i % 3 === 0) p.decal({ kind: kind === 'pipes' && i % 3 ? 'leak' : 'rust', w: 0.9 + (i % 4) * 0.12, h: 1.9, seed: i, strength: 0.78 + (i % 3) * 0.1 }, m[0], m[1] + 2.16, m[2], yaw + PI / 2);
        if (kind === 'pipes') rime(p, point(a, 0.03, 0.03), point(r, 0.03, 0.03), { r: 0.05, seed: i + 40, needles: 1, cover: 0.62 });
      }
      if (kind === 'pipes' || bay && i % 3) rime(p, point(a, 0.975, 0.036), point(r, 0.975, 0.036), { r: 0.058, seed: i, needles: 1 });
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
    const kind = stretchOf(i), ringed = kind === 'bay' || kind === 'pipes';
    if (ringed) q.add('hullBlack', tube(path, 0.151, 8));
    if (ringed) for (const s of [-1, 1]) {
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
    if (kind === 'pipes') {
      // Flanged joints and brackets on the mains, a stay for the handrail.
      for (const [t, y, k] of [[0.932, 1.64, 0.125], [0.945, 1.24, 0.079], [0.931, 2.62, 0.134]]) {
        const x = (t - 0.5) * w;
        for (const dz of [0.24, 0.3]) q.add('castGrey', rod(k + 0.07, 0.045, 18).translate(0, -0.022, 0).rotateX(PI / 2).translate(x, y, dz));
        for (let j = 0; j < 8; j++) q.add('stainless', rod(0.013, 0.13, 6).translate(0, -0.065, 0).rotateX(PI / 2).translate(x + (k + 0.043) * Math.cos(j * 0.785), y + (k + 0.043) * Math.sin(j * 0.785), 0.27));
        q.add('steel', box(0.3, 0.05, 0.07).translate(x + 0.13, y - k - 0.025, -0.02));
      }
      q.add('steel', box(0.17, 0.035, 0.05).translate((0.056 - 0.5) * w - 0.09, 1.0, 0));
      if (i % 4 === 1) {
        const x = (0.932 - 0.5) * w - 0.24;
        // Body and bonnet under the wheel.
        q.add('castDark', ball(0.2, 18, 12).scale(1, 1, 1.15).translate(x + 0.24, 1.64, 0.55));
        q.add('castDark', rod(0.105, 0.17, 14).rotateZ(PI / 2).translate(x + 0.2, 1.64, 0.55));
        q.add('castGrey', rod(0.15, 0.03, 14).rotateZ(PI / 2).translate(x + 0.08, 1.64, 0.55));
        q.add('castGrey', rod(0.05, 0.16, 10).rotateZ(PI / 2).translate(x + 0.16, 1.64, 0.55));
        q.add('foundryOrange', tube(Array.from({ length: 19 }, (_, j): V3 => [x, 1.64 + 0.15 * Math.sin(j * PI / 9), 0.55 + 0.15 * Math.cos(j * PI / 9)]), 0.016, 6), { wear: 1 });
        for (const a of [0, PI / 3, -PI / 3]) q.add('foundryOrange', box(0.014, 0.29, 0.02).rotateX(a).translate(x, 1.64, 0.55));
      }
    }
    if ((kind === 'pipes' || kind === 'climb' || i === 22) && i % 3 === 1) {
      q.add('charcoal', box(1.12, 0.11, 0.26, 0.025).translate(0.53, 3.71, 0));
      const at = point(r, 0.5 + 0.53 / w, 3.64);
      const id = b.data.lamps.length;
      b.lamp(point(r, 0.5, 2.83), kind === 'climb' ? 0xffd9a8 : 0xe7efff, kind === 'climb' ? 17 : 12, 8);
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
          point(tunnel[23]!, t > 0.5 ? -0.04 : 1.04, y),
          ...tunnel.slice(23, 30).map((r) => point(r, 1 - t, y)),
          point(tunnel[29]!, t > 0.5 ? -0.04 : 1.04, y),
        ],
        r,
        10,
      ),
      { frost: 0.13 },
    );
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
  tunnelStretches(b, p);
  b.geo(floor, quads(top), { floor: true });
  p.place(b, [0, 0, 0], 0, { shadow: false });
  // The lining throws no shadow, so while the hall above isn't drawn its lamps would shine down through the roof. A plain skin outside
  // the lining stops them.
  const skin = new Faces(), uv: [V2, V2, V2, V2] = [[0, 0], [0, 1], [1, 1], [1, 0]];
  for (let i = 1; i < tunnel.length; i++) for (const back of [0.16, 0.2]) {
    const [a, r] = [tunnel[i - 1]!, tunnel[i]!], at = (q: Rib, side: 0 | 1, h: number) => point(q, side ? 1 + back / 4 : -back / 4, h ? 4 + back : 0);
    for (const quad of [[at(a, 0, 0), at(r, 0, 0), at(r, 0, 1), at(a, 0, 1)], [at(a, 1, 1), at(r, 1, 1), at(r, 1, 0), at(a, 1, 0)], [at(a, 0, 1), at(r, 0, 1), at(r, 1, 1), at(a, 1, 1)]] as [V3, V3, V3, V3][]) skin.flat(...(back < 0.2 ? quad : ([...quad].reverse() as [V3, V3, V3, V3])), uv);
  }
  new Part().add('black', skin.build(), { shadow: true }).place(b, [0, 0, 0]);
}
