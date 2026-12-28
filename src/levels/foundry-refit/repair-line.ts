import { foundryDoorFrame } from '../kit/foundry-door';
import { shopFlood } from './shop-flood';
import { steelDeck } from './deck-steel';
import { StrippedLoaders, stations } from './chassis';
export { StrippedLoaders } from './chassis';
import type { LevelBuilder } from '../../game/level';
import { repairTrack } from './repair-track';
import { Part } from '../kit/paint';
import { box, Faces, rod, tube, turn, plate } from '../kit/shape';
import { deck } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { foundryLamp } from '../kit/foundry-fittings';
import { quads } from '../shared/blockout-round';
import { lining } from './lining';
import * as L from './layout';
import type { strip } from './shell';
const { PI } = Math;
function pattern(i: number) {
  const p = new Part();
  p.add('hullBlack', box(2, 0.87, 3, 0.074).translate(0, 0.46, 0));
  for (let k = 0; k < 5; k++) p.add(k % 2 ? 'leather' : 'brass', box(1.99, 0.13, 0.57).translate(0, 0.957, (k - 2) * 0.59));
  if (i % 3 === 1) {
    p.add(
      'brass',
      turn(
        [
          [0.32, 0],
          [1.1, 0],
          [1.1, 0.38],
          [0.32, 0.38],
          [0.32, 0],
        ],
        36,
      )
        .rotateZ(PI / 2)
        .translate(0, 2.17, 0),
    );
    for (let k = 0; k < 22; k++)
      p.add(
        'leather',
        box(0.47, 0.19, 0.18)
          .translate(0, 1.14, 0)
          .rotateX((k * PI) / 11)
          .translate(-0.2, 2.17, 0),
      );
  } else
    for (const z of [-0.77, 0.77]) {
      const path = Array.from({ length: 12 }, (_, k): L.Point => [0.82 * Math.cos(k * 0.15) - 0.31, 1 + 2.26 * Math.sin(k * 0.15)]);
      for (let j = 0; j < 5; j++)
        p.add(
          j % 2 ? 'brass' : 'leather',
          tube(
            path.map(([x, y]) => [x, y, z + (j - 2) * 0.132]),
            0.194,
            8,
          ),
          { shade: 0.95 + j * 0.06 },
        );
      for (const k of [1, 6, 9])
        p.add(
          'hullBlack',
          box(0.46, 0.078, 1)
            .rotateZ(k * 0.087)
            .translate(path[k][0], path[k][1], z),
        );
    }
  return p;
}

export function repairLine(b: LevelBuilder, gaps: Opening[], surfaces: ReturnType<typeof strip>[], entry: L.Point[], end: L.Point[]) {
  lining(b, 'repair', L.repairOutline, -3, 13, gaps, 'scorched', 0.4);
  const floor = steelDeck(b, {
    name: 'service-deck',
    outline: L.repairOutline,
    levels: [-3, 0, 3],
  });
  for (const s of surfaces) {
    b.geo(floor, quads([...s.top, ...s.ramps]));
    // Keep the collision strip's end caps and outside, replacing only the exposed fascia.
    const sides =
      s === surfaces[1]
        ? s.sides.filter((face) => !face.every(([x, , z]) => L.store.some(({ left }) => left[0] === x && left[1] === z)))
        : s.sides;
    b.geo(floor, quads(sides));
  }
  fascia(b);
  deck(b, floor, entry, 0);
  deck(b, floor, end, -3);
  deck(b, floor, L.loft, 3);
  const p = new Part();
  for (const a of [181, 197, 213, 229]) {
    const [x, z] = L.repair(a, 58 - L.widthAt(a) + 0.28);
    const rail = new Part();
    rail.add('hullBlack', box(1.6, 0.23, 0.36).translate(0, 0, -0.11));
    rail.lens(box(1.43, 0.059, 0.18).translate(0, -0.121, 0), 0xe4f1ff, 1.65);
    rail.lamp(0, -0.85, 1.9, 0xe0edff, 66, 12);
    p.merge(rail, x, 1.89, z, PI / 2 - (a * PI) / 180);
  }
  const [a, c] = L.bayEntry,
    dx = c[0] - a[0],
    dz = c[1] - a[1];
  foundryDoorFrame(Math.hypot(dx, dz), 7, 'amber').place(b, [(a[0] + c[0]) / 2, -3, (a[1] + c[1]) / 2], -Math.atan2(dz, dx));
  // Open observation slot, closed on the three blind sides only.
  for (const y of [-2.23, 1.63])
    p.add(
      'hullBlack',
      tube(
        L.slot.map((v) => L.feet(v, y)),
        0.105,
        8,
      ),
    );
  for (const r of runs(L.recess).slice(-3))
    p.add(
      'hullBlack',
      box(r.length + 0.45, 4, 0.12)
        .translate(r.length / 2, -0.3, 0)
        .applyMatrix4(r.matrix),
    );
  for (const y of [-2.26, 1.66])
    p.add(
      'charcoal',
      plate(L.recess, 0.06)
        .rotateX(PI / 2)
        .translate(0, y, 0),
    );
  repairTrack(b);
  for (const [i, a] of stations.entries()) {
    const [x, z] = L.repair(a, 58 + L.widthAt(a) - 1.6);
    p.merge(pattern(i), x, 3, z, (-a * PI) / 180);
  }
  // Cross the loader line from the slot side, leaving a dark bay between work pools.
  for (const a of [163, 174, 190, 206, 222, 237]) {
    const wall = L.repair(a, 58 - L.widthAt(a) + 1.45);
    shopFlood(b, L.feet(wall, 7.9), L.feet(L.repair(a + 1, 55), -2.8), 1250, 0.48, 23);
  }
  // One high key through the open cage, with a subdued bank for the dark side.
  for (const a of [174, 190, 206, 222]) {
    const at = L.repair(a + 1.9, 56);
    shopFlood(b, L.feet(at, 10.88), L.feet(L.repair(a - 3, 54), -3), 2900, 0.43, 19);
    const [x, z] = L.repair(a, 58.6);
    p.add(
      'steel',
      box(0.61, 0.23, 1.74)
        .rotateY((-a * PI) / 180)
        .translate(x, 8.72, z),
    );
    p.lens(
      box(0.32, 0.051, 1.53)
        .rotateY((-a * PI) / 180)
        .translate(x, 8.59, z),
      0xe7edff,
      1.24,
    );
    p.lamp(x, 7.53, z, 0xfff6ea, 165, 19);
  }
  for (const r of runs(L.loft).slice(3, 8)) {
    const q = new Part();
    for (let j = 0; j < 5; j++) {
      q.add('steel', box(r.length - 0.18, 0.081, 0.46).translate(r.length / 2, 3.38 + j * 0.61, 0.31));
      for (let k = 0.48; k < r.length - 0.24; k += 0.54) {
        const y = 3.43 + j * 0.61;
        q.add(
          (k + j) % 2 > 1 ? 'leather' : 'brass',
          turn(
            [
              [0.058, 0],
              [0.19, 0],
              [0.19, 0.09],
              [0.116, 0.1],
              [0.116, 0.29],
              [0.058, 0.29],
              [0.058, 0],
            ],
            12,
          ).translate(k, y, 0.31),
        );
      }
    }
    q.place(b, r.matrix);
  }
  const [x, , z] = L.amberCard;
  p.merge(foundryLamp(), x, 5.91, z - 1);
  p.lamp(x, 5.5, z, 0xffa64e, 65, 12);
  p.merge(foundryLamp(), -77.5, 3, -107);
  p.place(b, [0, 0, 0]);
  b.live(new StrippedLoaders(), L.feet(L.repair(190, 56), 6));
}

// Each web follows the two actual ramp heights. The flange runs through the
// slope breaks without a step or a lip above the walking surface.
function fascia(b: LevelBuilder) {
  const p = new Part(),
    panels = new Faces();
  for (let i = 1; i < L.store.length; i++) {
    const a = L.store[i - 1],
      c = L.store[i],
      [x, z] = a.left,
      [u, v] = c.left;
    const w = Math.hypot(u - x, v - z),
      yaw = -Math.atan2(v - z, u - x);
    const bottom = -3.08;
    panels.flat(
      [x, bottom, z],
      [u, bottom, v],
      [u, c.y, v],
      [x, a.y, z],
      [
        [0, 0],
        [w, 0],
        [w, c.y - bottom],
        [0, a.y - bottom],
      ],
      [0.19, 0.19, 0.48, 0.48],
    );
    const h = a.y - bottom;
    if (h > 0.42) {
      const post = new Part();
      post.add('steel', box(0.15, h - 0.16, 0.072, 0.008).translate(0, (a.y + bottom) / 2, 0.025));
      for (let y = bottom + 0.32; y < a.y - 0.23; y += 0.87)
        post.add(
          'railSteel',
          rod(0.043, 0.024, 8)
            .rotateX(PI / 2)
            .translate(0, y, 0.06),
        );
      p.merge(post, x, 0, z, yaw);
    }
    const fall = c.y - a.y;
    p.add(
      'railSteel',
      box(Math.hypot(w, fall) + 0.02, 0.14, 0.13, 0.012)
        .rotateZ(Math.atan2(fall, w))
        .rotateY(yaw)
        .translate((x + u) / 2, (a.y + c.y) / 2 - 0.09, (z + v) / 2),
    );
  }
  p.add('castGrey', panels.build(), { wear: 0.81 });
  p.place(b, [0, 0, 0]);
}
