import { extract } from './extract';
import { Quaternion, Vector3 } from 'three';
import { foundryFlood } from '../kit/foundry-fittings';
import { glint } from '../kit/glints';
import { laneLadders } from './lane-ladders';
import { loadTest } from './load-test';
import { DoubleSide, MeshBasicMaterial, PlaneGeometry } from 'three';
import { foundryDoorFrame } from '../kit/foundry-door';
import { shopFlood } from './shop-flood';
import { steelDeck } from './deck-steel';
import { StrippedLoaders } from './chassis';
export { StrippedLoaders } from './chassis';
import type { LevelBuilder } from '../../game/level';
import { patterns } from './patterns';
import { repairStations } from './repair-stations';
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
import { glazing, storeBehind } from './loft-front';
const { PI } = Math;
export function repairLine(b: LevelBuilder, gaps: Opening[], surfaces: ReturnType<typeof strip>[], entry: L.Point[], end: L.Point[]) {
  lining(b, 'repair', L.repairOutline, -3, 13, gaps, 'scorched', 0.4);
  const floor = steelDeck(b, {
    name: 'service-deck',
    outline: L.repairOutline,
    levels: [-3, 0, 3],
    wet: { film: 0.75, rough: 0.24 },
  });
  for (const s of surfaces) {
    b.geo(floor, quads([...s.top, ...s.ramps]), { floor: true });
    // Keep the collision strip's end caps and outside, replacing only the exposed fascia.
    const sides =
      s === surfaces[1]
        ? s.sides.filter((face) => !face.every(([x, , z]) => L.store.some(({ left }) => left[0] === x && left[1] === z)))
        : s.sides;
    b.geo(floor, quads(sides));
  }
  fascia(b);
  laneLadders(b);
  for (const [id, a, r, y] of [['line', 186, 53, 6.6], ['store', 202, 61, 9]] as const)
    extract(b, 'repair', id, L.feet(L.repair(a, r), y), L.feet(L.repair(a, r), 12.8));
  deck(b, floor, entry, 0);
  deck(b, floor, end, -3);
  deck(b, floor, L.loft, 3);
  const p = new Part();
  for (const a of [181, 187, 197, 213, 229]) {
    const [x, z] = L.repair(a, 58 - L.widthAt(a) + 0.28);
    const rail = new Part();
    rail.add('hullBlack', box(1.6, 0.23, 0.36).translate(0, 0, -0.11));
    rail.lens(box(1.43, 0.059, 0.18).translate(0, -0.121, 0), 0xe4f1ff, 1.65);
    rail.lamp(0, -0.85, 1.9, 0xe0edff, a === 187 ? 32 : 21, 14);
    p.merge(rail, x, 1.89, z, PI / 2 - (a * PI) / 180);
  }
  const [a, c] = L.bayEntry,
    dx = c[0] - a[0],
    dz = c[1] - a[1];
  const glass = b.derive(
    'repair-window',
    'glass',
    () =>
      new MeshBasicMaterial({
        color: 0x101419,

        transparent: true,
        opacity: 0.31,
        side: DoubleSide,
        depthWrite: false,
      }),
  );
  for (const [i, v] of L.slot.slice(1).entries()) {
    const [x, z] = L.slot[i],
      dx = v[0] - x,
      dz = v[1] - z,
      w = Math.hypot(dx, dz);
    const yaw = -Math.atan2(dz, dx);
    const q = new Part();
    for (const y of [-2.12, 1.48]) {
      q.add('steel', box(w + 0.04, 0.26, 0.56, 0.026).translate(w / 2, y, 0));
      q.add('railSteel', box(w + 0.03, 0.046, 0.64).translate(w / 2, y + 0.079, 0));
      q.add('rubber', box(w + 0.01, 0.11, 0.14).translate(w / 2, y - Math.sign(y) * 0.16, 0));
    }
    q.add('hullBlack', box(0.16, 3.55, 0.22).translate(0, -0.32, 0));
    q.add('railSteel', box(0.035, 3.5, 0.27).translate(0, -0.32, 0));
    b.geo(
      glass,
      new PlaneGeometry(w, 3.4)
        .translate(w / 2, -0.32, 0)
        .rotateY(yaw)
        .translate(x, 0, z),
      { castShadow: false },
    );
    for (const side of [-1, 1])
      q.decal({ kind: 'frost', w: 0.63, h: 0.25, seed: 3, strength: 0.46 }, w / 2 + side * (w / 2 - 0.37), -1.94, 0.014);
    q.merge(glazing(i, w), 0, 0, 0);
    if (i === 3) {
      q.add('hullBlack', box(2.8, 0.58, 0.23).translate(w / 2, 1.85, 0.18));
      q.lens(box(2.61, 0.43, 0.025).translate(w / 2, 1.85, 0.31), 0xffb13a, 0.35);
      q.decal({ kind: 'stencil', text: 'LOAD TEST', size: 0.285, color: 0x121213, worn: 0 }, w / 2, 1.85, 0.34);
      q.decal({ kind: 'warning', title: 'STAND CLEAR', w: 1.32, h: 0.19 }, w / 2, -2.12, 0.32);
    }
    p.merge(q, v[0], 0, v[1], yaw + PI);
  }
  storeBehind(p);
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
    beam.add('hullBlack', box(0.18, 3.65, 0.23).translate(-r, -0.36, 0));
    beam.add('steel', box(r, 0.12, 0.19).translate(-r / 2, -2.18, 0));
    if (i === L.slot.length - 3) {
      beam.add('hullBlack', box(1.12, 0.15, 0.39).translate(-1.35, 1.34, 0));
      beam.lens(box(0.98, 0.04, 0.28).translate(-1.35, 1.25, 0), 0xc7dafa, 0.84);
      beam.lamp(-1.37, 0.72, 0, 0xc9dbff, 20, 16);
    }
    beam.wash(0xb8d4ff, 0.047, 5.8, 6.4, -3.1, 1.649, 0, 0, PI / 2);
    beam.wash(0xc1d5ef, 0.028, 5.8, 6.4, -3.1, -2.192, 0, 0, -PI / 2);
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
  loadTest(b);
  repairTrack(b);
  repairStations(b);
  patterns(b);
  for (const a of [163, 178, 196, 212, 229]) {
    const r = 58 + L.widthAt(a) - 1.35;
    shopFlood(b, L.feet(L.repair(a, r), 8.3), L.feet(L.repair(a - 2, 52), -3), a === 163 ? 3100 : 4700, 0.32, 24, 13, 0.002);
    const bank = new Part();
    bank.add('steel', box(1.73, 0.17, 1.69).translate(0, -0.56, -0.69));
    bank.add('hullBlack', box(1.84, 1.61, 0.48).translate(0, -0.36, -1.26));
    bank.lamp(0, -0.61, 0.37, 0xe3efff, a === 163 ? 53 : 82, 10);
    p.merge(bank, ...L.feet(L.repair(a, r), 8.3), -PI / 2 - (a * PI) / 180);
  }
  // The upper deck masks the high floods from below. Aim a second bank
  // off the fascia to cut across the traffic lane beneath the chains.
  for (const a of [172, 184, 200, 212, 224]) {
    const y = a === 224 ? -1.32 : 2.29;
    const seat = new Part();
    seat.add('hullBlack', box(0.78, 1.12, 0.28).translate(0, -0.21, -0.53));
    seat.add('steel', box(0.73, 0.14, 0.81).translate(0, -0.54, -0.26));
    seat.merge(foundryFlood(0.64));
    glint(seat, [-0.22, 0, 0.16], [0.22, 0, 0.16], 0xe2edff, 63);
    p.merge(seat, ...L.feet(L.repair(a, 58.48), y), -PI / 2 - (a * PI) / 180);
    const t = (a * PI) / 180;
    b.lamp(L.feet(L.repair(a, 58.13), y - 0.26), 0xe8f2ff, a === 224 ? 210 : 1350, 15, {
      spot: { dir: [-Math.cos(t) * 0.802, -0.597, -Math.sin(t) * 0.802], angle: 0.35, len: 12, beam: 0.011 },
    });
  }
  // Cross the loader line from the slot side, leaving a dark bay between work pools.
  for (const a of [164, 235]) {
    const wall = L.repair(a, 58 - L.widthAt(a) + 1.45);
    shopFlood(b, L.feet(wall, 7.9), L.feet(L.repair(a + 2, 56), 2.9), 580, 0.54, 17, 13);
  }
  // One high key through the open cage, with a subdued bank for the dark side.
  for (const a of [166, 174, 182, 190, 198, 206, 214, 230]) {
    const at = L.repair(a + 2.3, 58.45);
    if ([166, 182, 198, 214].includes(a))
      shopFlood(b, L.feet(at, a === 182 ? 10.8 : 11.2), L.feet(L.repair(a - 3, 53.5), -3), a === 182 ? 3240 : 2850, 0.36, 23, 13);
    const [x, z] = L.repair(a, 61.3);
    p.add('railSteel', box(0.14, 4.27, 0.14).translate(x, 10.88, z));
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
      0.62,
    );
    if (a >= 174 && a <= 214) {
      const radius = 58 + L.widthAt(a) - 1.36;
      const work = new Part();
      work.add('hullBlack', box(2, 0.32, 0.83, 0.048).translate(0.6, 0, 0));
      work.lens(box(0.68, 0.066, 0.72).translate(0, -0.176, 0), 0xe2edff, 1.7);
      work.lamp(-1.46, -1.2, 0, 0xe8efff, 62, 12);
      p.merge(work, ...L.feet(L.repair(a, radius), 8.41), (-a * PI) / 180);
    }
    p.lamp(x, 7.53, z, 0xfff6ea, 21, 15);
  }
  const cartRotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (-235 * PI) / 180);
  b.physics.addStaticBox(new Vector3(...L.feet(L.repair(235, 63.62), -2.55)), new Vector3(0.85, 0.45, 1.3), cartRotation);
  b.physics.addStaticBox(new Vector3(...L.feet(L.repair(235, 63.62), -1.82)), new Vector3(0.51, 0.28, 0.98), cartRotation);
  p.merge(castingCart(), ...L.feet(L.repair(235, 63.62), -3), (-235 * PI) / 180);
  shopFlood(b, L.feet(L.repair(234, 63.43), 5.65), L.feet(L.repair(235, 62.12), -3), 760, 0.49, 15, 13);
  shopFlood(b, L.feet(L.repair(232, 57), 6.3), [-74.3, -1.4, -109], 330, 0.38, 14, 13, 0.003);
  const frame = foundryDoorFrame(Math.hypot(dx, dz), 7, 'amber');
  for (const s of [-1, 1]) frame.lamp(s * (Math.hypot(dx, dz) / 2 - 0.38), 6.2, -2.15, 0xffce79, 16, 10);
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
      [0.17, 0.17, 0.51, 0.51],
    );
    const h = a.y - bottom;
    if (h > 0.42) {
      const post = new Part();
      post.add('steel', box(0.24, h - 0.16, 0.088, 0.008).translate(0, (a.y + bottom) / 2, 0.025));
      for (let y = bottom + 0.32; y < a.y - 0.23; y += 0.87)
        post.add(
          'railSteel',
          rod(0.057, 0.042, 10)
            .rotateX(PI / 2)
            .translate(0, y, 0.072),
        );
      for (const side of [-1, 1])
        post.add('cutSteel', box(0.026, h - 0.2, 0.044, 0.007).translate(side * 0.102, (a.y + bottom) / 2, 0.077), {
          wear: 0.95,
        });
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
