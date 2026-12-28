import { foundryDoorFrame } from '../kit/foundry-door';
import { shopFlood } from './shop-flood';
import { steelDeck } from './deck-steel';
import { StrippedLoaders } from './chassis';
export { StrippedLoaders } from './chassis';
import type { LevelBuilder } from '../../game/level';
import { patterns } from './patterns';
import { repairTrack } from './repair-track';
import { Part } from '../kit/paint';
import { box, Faces, rod, tube, plate } from '../kit/shape';
import { deck } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { castingCart } from './casting-cart';
import { quads } from '../shared/blockout-round';
import { lining } from './lining';
import * as L from './layout';
import type { strip } from './shell';
const { PI } = Math;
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
  for (const a of [181, 191, 197, 213, 229]) {
    const [x, z] = L.repair(a, 58 - L.widthAt(a) + 0.28);
    const rail = new Part();
    rail.add('hullBlack', box(1.6, 0.23, 0.36).translate(0, 0, -0.11));
    rail.lens(box(1.43, 0.059, 0.18).translate(0, -0.121, 0), 0xe4f1ff, 1.65);
    rail.lamp(0, -0.85, 1.9, 0xe0edff, a === 191 ? 90 : 38, 14);
    p.merge(rail, x, 1.89, z, PI / 2 - (a * PI) / 180);
  }
  const [a, c] = L.bayEntry,
    dx = c[0] - a[0],
    dz = c[1] - a[1];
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
      'castGrey',
      plate(L.recess, 0.06, { back: true })
        .rotateX(PI / 2)
        .translate(0, y, 0),
    );
  // The sight line stays open all the way through the curved slot.
  for (const [i, v] of L.slot.entries()) {
    const t = Math.atan2(v[1] + 58, v[0] + 50),
      r = Math.hypot(v[0] + 50, v[1] + 58) - 39;
    const beam = new Part();
    beam.add('steel', box(r, 0.16, 0.19).translate(-r / 2, 1.5, 0));
    beam.add('railSteel', box(r, 0.052, 0.27).translate(-r / 2, 1.4, 0));
    beam.add('castGrey', box(0.18, 3.65, 0.19).translate(-r, -0.36, 0));
    beam.add('steel', box(r, 0.12, 0.19).translate(-r / 2, -2.18, 0));
    if (i % 3 === 1 || i === L.slot.length - 1) {
      beam.add('hullBlack', box(1.12, 0.15, 0.39).translate(-1.35, 1.34, 0));
      beam.lens(box(0.98, 0.04, 0.28).translate(-1.35, 1.25, 0), 0xc7dafa, 1.36);
      beam.lamp(-1.37, 0.72, 0, 0xc9dbff, 49, 22);
    }
    beam.wash(0xb8d4ff, 0.09, 5.8, 6.4, -3.1, 1.649, 0, 0, PI / 2);
    beam.wash(0xc1d5ef, 0.062, 5.8, 6.4, -3.1, -2.192, 0, 0, -PI / 2);
    p.merge(beam, v[0], 0, v[1], -t);
  }
  for (const h of [1.32, -2.14])
    for (const inset of [1, 2, 3]) {
      p.add(
        'steel',
        tube(
          L.slot.map(([x, z]) => {
            const t = Math.atan2(z + 58, x + 50);
            return [x - inset * Math.cos(t), h, z - inset * Math.sin(t)];
          }),
          0.067,
          8,
        ),
      );
    }
  repairTrack(b);
  patterns(b);
  // Cross the loader line from the slot side, leaving a dark bay between work pools.
  for (const a of [164, 194, 206, 235]) {
    const wall = L.repair(a, 58 - L.widthAt(a) + 1.45);
    shopFlood(b, L.feet(wall, 7.9), L.feet(L.repair(a + 2, 56), 2.9), 580, 0.54, 17);
  }
  // One high key through the open cage, with a subdued bank for the dark side.
  for (const a of [166, 174, 182, 190, 198, 206, 214, 230]) {
    const at = L.repair(a + 2.3, 58.45);
    shopFlood(b, L.feet(at, a === 182 ? 10.8 : 11.2), L.feet(L.repair(a - 3, 53.5), -3), a === 182 ? 3240 : 2850, 0.36, 23);
    p.add('steel', box(0.23, 2.25, 0.23).translate(at[0], 11.84, at[1]));
    const [x, z] = L.repair(a, 61.3);
    p.add('railSteel', box(0.14, 2.46, 0.14).translate(x, 9.94, z));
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
    if (a >= 174 && a <= 214) {
      const radius = 58 + L.widthAt(a) - 1.36;
      const work = new Part();
      work.add('hullBlack', box(2, 0.32, 0.83, 0.048).translate(0.6, 0, 0));
      work.lens(box(0.68, 0.066, 0.72).translate(0, -0.176, 0), 0xe2edff, 1.7);
      work.lamp(-1.46, -1.2, 0, 0xe8efff, 86, 12);
      p.merge(work, ...L.feet(L.repair(a, radius), 8.41), (-a * PI) / 180);
    }
    p.lamp(x, 7.53, z, 0xfff6ea, 43, 15);
  }
  p.merge(castingCart(), ...L.feet(L.repair(235, 63.62), -3), (-235 * PI) / 180);
  shopFlood(b, L.feet(L.repair(234, 63.43), 5.65), L.feet(L.repair(235, 62.12), -3), 760, 0.49, 15);
  const frame = foundryDoorFrame(Math.hypot(dx, dz), 7, 'amber');
  for (const s of [-1, 1]) frame.lamp(s * (Math.hypot(dx, dz) / 2 - 0.38), 7.17, -1.34, 0xffb758, 19, 10);
  frame.place(b, [(a[0] + c[0]) / 2, -3, (a[1] + c[1]) / 2], -Math.atan2(dz, dx));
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
      [0.32, 0.32, 0.63, 0.63],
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
