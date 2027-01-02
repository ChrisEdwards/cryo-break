// Habitation's checkerboard past the yellow line: behind the walls, the terminal and the tube.
import { BoxGeometry, CylinderGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, ICE_WINDOW } from '../shared/blockout';
import { between, quads, railing, type Quad } from '../shared/blockout-round';
import * as L from './layout';
import { block, box, ceiling, COOL, floor, light, radialRail, rail, RED, slab, throat, walls, WARM, WORK, zone } from './shell';

const { facing } = L;
export function behind(b: LevelBuilder) {
  zone(b, 'walls', 'AIR INTAKE', L.walls, 18, 28, L.at(36, 50, 20), facing(L.P(36, 50), L.P(37, 62)), ['commons', 'fans', 'filters'], { amb: 1 }, () => {
    throat(b, L.jambs(31, L.serviceDoor), L.jambs(L.COMMONS.r, L.serviceDoor), 20, 20 + L.serviceDoor.h);
    walls(
      b,
      L.walls,
      17.7,
      28,
      [
        [L.jambs(31, L.serviceDoor), 20, 23.4],
        [[L.P(31, 65), L.P(53, 65)], 18, 28],
      ],
      'tank',
    );
    ceiling(b, L.walls, 28);
    floor(b, { r0: 30.9, r1: 53.1, a: 46, b: 55, y0: 20, role: 'drum' });
    floor(b, { r0: 30.9, r1: 53.1, a: 55, b: 62, y0: 20, y1: 18 });
    floor(b, { r0: 30.9, r1: 53.1, a: 62, b: 65, y0: 18 });
    block(b, 'amberCard', L.YELLOW_LINE, L.YELLOW_LINE + 0.35, 46.2, 52.5, 20, 20.012, false);
    block(b, 'main', 42, 44, 49, 54, 20, 28);
    for (const a of [49, 60]) light(b, 37, a, 28, WORK, 36);
    light(b, 48, 55, 28, COOL);
  });
  zone(
    b,
    'fans',
    'FAN CHAMBER',
    L.fans,
    18,
    28,
    L.chamberAt(38, -14, 18),
    facing(L.C(38, -14), L.C(38, 14)),
    ['walls', 'filters', 'commons'],
    { amb: 1 },
    () => {
      slab(b, L.fans, 18);
      ceiling(b, L.fans, 28);
      walls(
        b,
        L.fans,
        18,
        28,
        [
          [[L.P(53, 65), L.P(31, 65)], 18, 28],
          [L.fanGate, 18, 22],
        ],
        'tank',
      );
      for (const s of [-12, -4, 4, 12]) {
        const disc = (r: number, out: number) =>
          new CylinderGeometry(r, r, 0.3, 32)
            .rotateZ(Math.PI / 2)
            .rotateY(-L.rad(4))
            .translate(...L.chamberAt(out, s, 23.4));
        blockMesh(b, 'drum', disc(3.65, 49.8), false);
        blockMesh(b, 'main', disc(3.25, 49.55), false);
        // Stationary vanes: the three lit bars at the far end must be the only motion.
        for (let i = 0; i < 7; i++) {
          const blade = new BoxGeometry(0.15, 0.85, 2.34)
            .translate(0, 0, 1.92)
            .rotateX((i * Math.PI * 2) / 7)
            .rotateY(-L.rad(4))
            .translate(...L.chamberAt(49.34, s, 23.4));
          blockMesh(b, 'stair', blade, false);
        }
        blockMesh(b, 'interactive', disc(0.85, 49.15), false);
      }
      // Return trunks conceal the far flanks, leaving the charge and the distant
      // tram lights readable between them. A plinth gives a shot over each elbow.
      for (const [out, s] of [
        [43, -5],
        [35.5, 5],
      ]) {
        const foot = [L.C(out, s - 1), L.C(out + 2, s - 1), L.C(out + 2, s + 1), L.C(out, s + 1)];
        slab(b, foot, 20.9, 'main', 2.9);
        slab(b, foot, 28, 'tank', 3.5);
      }
      slab(b, [L.C(31.2, 16.9), L.C(35.2, 16.9), L.C(35.2, 17.3), L.C(31.2, 17.3)], 28, 'vault', 10);
      // Two transverse motor bases. A short slope faces the centre on each.
      for (const [side, s] of [
        [1, -6],
        [-1, 6],
      ]) {
        const edge = side === 1 ? 31 : 50,
          at = (d: number, z: number) => L.C(edge + side * d, s + z);
        slab(b, [at(0, -2), at(4, -2), at(4, 2), at(0, 2)], 20, 'stair', 2);
        const face = (d: number, z: number, y: number): V3 => L.chamberAt(edge + side * d, s + z, y);
        const a = face(4, -2, 20),
          c = face(4, 2, 20),
          d = face(8, 2, 18),
          e = face(8, -2, 18);
        const ramp: Quad[] = [
          [a, c, d, e],
          [a, e, face(4, -2, 18), a],
          [c, face(4, 2, 18), d, c],
        ];
        blockMesh(b, 'ramp', quads(side !== 1 ? ramp : ramp.map(([a, b, c, d]) => [d, c, b, a])));
      }
      for (const a of [74, 94, 114]) {
        light(b, 37, a, 28, COOL, 40);
        light(b, 46, a, 28, WORK);
      }
    },
  );
  zone(
    b,
    'filters',
    'FILTER CHANGE BAY',
    L.filters,
    18,
    33,
    L.at(41, 128, 18),
    facing(L.P(41, 128), L.P(43, 155)),
    ['fans', 'laundry', 'walls'],
    { amb: 1.2 },
    () => {
      walls(
        b,
        L.filters,
        18,
        33,
        [
          [[...L.fanGate].reverse() as [L.Point, L.Point], 18, 22],
          [L.cleanGate, 24, 28],
        ],
        'drum',
      );
      // Leave collinear door jambs out of the ceiling. Node and Chrome triangulated them differently.
      ceiling(b, L.sector(31, 51, 123, 171), 33);
      floor(b, { r0: 30.9, r1: 51.1, a: 123, b: 151, y0: 18 });
      floor(b, { r0: 31, r1: 38, a: 129, b: 151, y0: 18, y1: 24, over: 18 });
      floor(b, { r0: 30.9, r1: 51.1, a: 151, b: 171, y0: 24, thick: 6 });
      // Close the underside completely: no pocket beneath the top of the ramp.
      block(b, 'main', 31, 38, 143, 151, 18, 21.5);
      block(b, 'main', 31, 38, 147, 151, 21.5, 22.5);
      rail(b, 37.92, 140, 151, 18 + (6 * 11) / 22, 24);
      radialRail(b, 38, 50.8, 151.1, 24);
      // Spent filter stacks mask the low pin. Either shoulder of the rack
      // opens back onto the well, with the loading saddle overlooking both.
      block(b, 'main', 41.5, 45, 137, 141, 18, 23.4);
      for (const y of [19, 20.5, 22]) block(b, 'drum', 41.4, 45.1, 136.9, 141.1, y, y + 0.16, false);
      block(b, 'tank', 45.5, 49, 152, 155, 24, 29);
      // The cassette slides between these guides. Its crown becomes the crossing.
      for (const [lo, hi] of [
        [31, 40],
        [47, 51],
      ])
        block(b, 'main', lo, hi, 161.8, 165, 24, 33);
      for (const r of [38.5, 47.3]) block(b, 'interactive', r, r + 0.45, 161, 161.7, 18, 33);
      for (const a of [128, 144, 163]) for (const r of [35, 46]) light(b, r, a, 33, WORK, 52, 21);
    },
  );
  zone(
    b,
    'laundry',
    'CENTRAL LAUNDRY',
    L.laundry,
    24,
    35,
    L.at(43, 176, 24),
    facing(L.P(43, 176), L.P(39, 194)),
    ['filters', 'muster', 'terminal'],
    { amb: 1.15 },
    () => {
      walls(
        b,
        L.laundry,
        24,
        35,
        [
          [[...L.cleanGate].reverse() as [L.Point, L.Point], 24, 28],
          [L.musterGate, 28, 31.4],
        ],
        'lining',
      );
      ceiling(b, L.laundry, 35);
      floor(b, { r0: 30.9, r1: 51.1, a: 171, b: 196, y0: 24 });
      floor(b, { r0: 30.9, r1: 51.1, a: 196, b: 208, y0: 24, y1: 28 });
      floor(b, { r0: 30.9, r1: 51.1, a: 208, b: 218, y0: 28, role: 'path' });
      for (const [r, a] of [
        [36, 180],
        [45, 189],
        [46, 212],
      ]) {
        const y = a > 208 ? 28 : 24;
        blockMesh(b, 'drum', new CylinderGeometry(1.65, 1.65, 3.2, 18).translate(...L.at(r, a, y + 1.6)));
        block(b, 'cover', r - 2, r + 2, a + 2.7, a + 4.5, y, y + 1);
      }
      // Stagger the linen presses. The turnaround by the hull gives a clear
      // shot through the gap between the presses and the Attendant rail.
      block(b, 'main', 37, 39, 187, 190, 24, 28.5);
      block(b, 'main', 42.4, 46.5, 182, 183.5, 24, 28.5);
      // The trolley rail passes between the drum and the tables.
      blockMesh(b, 'main', between(L.at(31, 184, 28.85), L.at(51, 184, 28.85), 0.1, 8), false);
      for (let i = 1; i < L.laundryRail.length; i++) blockMesh(b, 'interactive', between(L.laundryRail[i - 1], L.laundryRail[i], 0.12, 8), false);
      for (const a of [177, 191, 203, 214]) for (const r of [35, 46]) light(b, r, a, 35, WARM, 36, 17);
    },
  );
  zone(b, 'muster', 'CREW MUSTER', L.muster, 28, 35, L.at(36, 226, 28), facing(L.P(36, 226), [0, 0]), ['laundry', 'terminal'], { amb: 1.1 }, () => {
    walls(
      b,
      L.muster,
      28,
      35,
      [
        [[...L.musterGate].reverse() as [L.Point, L.Point], 28, 31.4],
        [L.jambs(24, L.toTerminal), 28, 32],
      ],
      'vault',
    );
    slab(b, L.muster, 28, 'path');
    ceiling(b, L.muster, 35);
    for (const r of [41, 45, 49]) block(b, 'drum', r, r + 2, 219, 232, 28, 30.5);
    for (const r of [27, 36, 46]) light(b, r, 227, 35, COOL);
  });
}

export function terminal(b: LevelBuilder) {
  const M = L.TERMINAL,
    drum = L.circle(M.skylight);
  zone(
    b,
    'terminal',
    'TRAM TERMINAL',
    L.terminal,
    M.floor,
    80,
    L.at(21.5, 227, 28),
    facing(L.P(21.5, 227), [0, 0]),
    ['muster', 'laundry'],
    { amb: 1.25, fogDensity: 0.005 },
    () => {
      const all = { a: 0, b: 360, step: 5 };
      floor(b, { ...all, r0: 4.8, r1: M.r + 0.1, y0: 28, thick: 0.6 });
      floor(b, { r0: M.in0, r1: 24.1, a: 250, b: 310, y0: 28, y1: 33, over: 28 });
      floor(b, { r0: M.in0, r1: 24.1, a: 310, b: 375, y0: 33, thick: 0.5, role: 'path' });
      // The upper stair cuts radially through the waiting balcony towards the car.
      const stair: Quad[] = [];
      for (let a = 345; a < 375; a += 3) stair.push([L.at(11, a, 37), L.at(19.5, a, 33), L.at(19.5, a + 3, 33), L.at(11, a + 3, 37)]);
      blockMesh(b, 'ramp', quads(stair));
      const underside: Quad[] = stair.map(([a, b, c, d]) => [d, c, b, a]);
      blockMesh(b, 'main', quads(underside).translate(0, -0.15, 0), false);
      floor(b, { ...all, r0: 4.9, r1: M.ring, y0: 37, thick: 0.5, role: 'stair' });
      ceiling(b, L.terminal, M.roof, [drum]);
      walls(b, L.terminal, 28, M.roof, [[L.jambs(M.r, L.toTerminal), 28, 32]], 'lining');
      rail(b, 19.57, 262, 310, 29, 33);
      rail(b, 19.57, 310, 345, 33);
      radialRail(b, 19.5, 23.8, 374.8, 33);
      for (const a of [345.2, 374.8]) railing(b, [L.at(11, a, 37), L.at(19.5, a, 33)], { parapet: 0 });
      rail(b, 10.93, 15, 345, 37);
      // The tube, clear glass from the floor up through the roof, and its doorway on the platform.
      const { doors } = L.TRAM,
        glass = (y0: number, y1: number, a: number, c: number) => {
          const g: Quad[] = [];
          for (const list of [L.bearings(a, c)])
            for (let i = 1; i < list.length; i++)
              g.push([L.at(M.tube, list[i - 1], y0), L.at(M.tube, list[i], y0), L.at(M.tube, list[i], y1), L.at(M.tube, list[i - 1], y1)]);
          blockMesh(b, ICE_WINDOW, quads(g.flatMap((f) => [f, [f[3], f[2], f[1], f[0]] as Quad])));
        };
      glass(28, 37, 0, 360);
      glass(37, 41, doors.b, doors.a + 360);
      glass(41, 80, 0, 360);
      for (const a of [doors.a, doors.b]) box(b, 'main', M.tube, a, 37, 0.4, 4.1, 0.5);
      for (let a = 15; a < 360; a += 45) {
        const [x, y, z] = L.at(10, a, 28);
        blockMesh(b, 'main', new CylinderGeometry(0.4, 0.4, 8.5, 12).translate(x, y + 4.25, z));
      }
      for (let a = 318; a < 375; a += 28) {
        const [x, y, z] = L.at(22.2, a, 28);
        blockMesh(b, 'main', new CylinderGeometry(0.4, 0.4, 4.5, 12).translate(x, y + 2.25, z));
      }
      // The drum in the roof: you watch the tram's lights come down it.
      walls(b, drum, M.roof, 80, [], 'vault');
      ceiling(b, drum, 80, [L.circle(M.tube - 0.2)]);
      // Ticket hall: benches, two kiosks, a luggage counter.
      for (const [r, a, c] of [
        [14, 150, 162],
        [14, 200, 212],
        [19.6, 100, 110],
        [14, 100, 112],
      ])
        block(b, 'cover', r, r + 1, a, c, 28, 29);
      for (const [r, a] of [
        [19, 130],
        [20, 80],
        [20, 195],
        [19.5, 356],
      ])
        box(b, 'cover', r, a, 28, 3, 2.6, 2.2);
      for (const a of [315, 333, 366]) block(b, 'cover', 23, 23.7, a, a + 5, 33, 34);
      for (let i = 1; i < L.GALLERY_RAIL.length; i++) blockMesh(b, 'interactive', between(L.GALLERY_RAIL[i - 1], L.GALLERY_RAIL[i], 0.07, 6), false);
      for (let a = 30; a < 360; a += 60) light(b, 19, a, M.roof, COOL, 44, 18);
      for (const a of [80, 200, 320]) b.lamp(L.at(15, a, 32), WARM, 20, 14);
      b.lamp([0, 40.4, 0], RED, 8, 9);
      b.gravLift(...L.TERMINAL_PADS[0]);
      b.data.triggers.push({ id: 'exit', min: [-3.2, M.board - 0.5, -3.2], max: [3.2, M.board + 3, 3.2], once: true });
    },
  );
}
/** Everything past the service door's wall, in the order it is walked. */
export function high(b: LevelBuilder) {
  behind(b);
  terminal(b);
}
