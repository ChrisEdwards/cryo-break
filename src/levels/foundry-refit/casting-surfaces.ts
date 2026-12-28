import type { LevelBuilder, V3 } from '../../game/level';
import { quads } from '../shared/blockout-round';

import { hexBolt } from '../kit/panels';
import { Part } from '../kit/paint';
import { box, tube, Faces, turn } from '../kit/shape';
import type { strip } from './shell';
import * as L from './layout';

// Render the very same four corners (and diagonal) that Rapier takes on each curved ramp.
export function castingSurfaces(b: LevelBuilder, surfaces: ReturnType<typeof strip>[], rails: V3[][]) {
  const p = new Part();
  for (const { top, ramps, sides } of surfaces) {
    b.geo('casting-deck', quads([...top, ...ramps, ...sides]));
    for (const [a, c, d, e] of ramps) {
      const across = Math.hypot(a[0] - e[0], a[2] - e[2]);
      if (across < 1) continue;
      for (const t of [0.2, 0.65]) {
        const at = (u: V3, v: V3): V3 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t + 0.008, u[2] + (v[2] - u[2]) * t];
        p.add('steel', tube([at(a, c), at(e, d)], 0.017, 6));
      }
    }
  }
  for (const path of rails) {
    for (const y of [0.49, 1.04])
      p.add(
        y > 1 ? 'rubber' : 'railSteel',
        tube(
          path.map(([x, h, z]) => [x, h + y, z]),
          y > 1 ? 0.045 : 0.032,
          10,
        ),
      );
    for (const [x, y, z] of path) {
      p.add(
        'railSteel',
        tube(
          [
            [x, y, z],
            [x, y + 1.04, z],
          ],
          0.045,
          8,
        ),
      );
      for (const h of [0.49, 1.04])
        p.add(
          'steel',
          tube(
            [
              [x, y + h - 0.072, z],
              [x, y + h + 0.072, z],
            ],
            0.064,
            8,
          ),
        );
      p.add('steel', box(0.2, 0.064, 0.2, 0).translate(x, y + 0.032, z));
    }
    for (let i = 1; i < path.length; i++) {
      const [x, y, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][2] - z,
        len = Math.hypot(dx, dz);
      const part = new Part();
      part.add('foundryOrange', box(len, 0.023, 0.094, 0).translate(len / 2 - 0.1, 0.131, 0), { wear: 0.9 });
      part.add('hullBlack', box(len, 0.12, 0.09, 0).translate(len / 2 - 0.1, 0.07, 0));
      part.add('hullBlack', box(len, 0.35, 0.2).translate(len / 2 - 0.1, -0.18, 0));
      if (y === 6) {
        part.add('steel', box(0.18, 0.42, 4.84).translate(0, -0.42, -2.38));
        part.add(
          'hullBlack',
          tube(
            [
              [0, -0.5, -2.4],
              [0, -2.8, -4.76],
            ],
            0.13,
            8,
          ),
        );
      }
      part.place(b, [x + (0.1 * dx) / len, y, z + (0.1 * dz) / len], -Math.atan2(dz, dx));
    }
  }

  for (const side of ['left', 'right'] as const) {
    const lining = new Faces();
    const r = side === 'left' ? 9.33 : 13.47;
    const at = (i: number, y: number): V3 => {
      const [x, z] = L.pit[i][side],
        k = r / (side === 'left' ? 9.3 : 13.5);
      return [-52 + (x + 52) * k, y, -30 + (z + 30) * k];
    };
    for (let i = 1; i < L.pit.length; i++) {
      const a = side === 'left' ? i : i - 1,
        c = side === 'left' ? i - 1 : i;
      const l = L.pit[a].y - 0.04,
        h = L.pit[c].y - 0.04;
      lining.flat(at(a, l), at(c, h), at(c, -0.02), at(a, -0.02), [
        [i, l],
        [i + 0.8, h],
        [i + 0.8, 0],
        [i, 0],
      ]);
      if (i % 3 === 0 && l < -0.5) p.add('steel', tube([at(a, l), at(a, -0.04)], 0.052, 8));
    }
    p.add(side === 'left' ? 'hullBlack' : 'scorchedCeramic', lining.build(), { shade: side === 'left' ? 1.25 : 0.38 });
    if (side === 'left') {
      // The lower bearing race is visible only from inside the trench.
      p.add(
        'foundryOrange',
        turn(
          [
            [9.29, -0.29],
            [9.39, -0.28],
            [9.39, -0.12],
            [9.3, -0.11],
          ],
          96,
        ).translate(-52, 0, -30),
      );
      for (let i = 0; i < 100; i++) {
        const a = 2 * Math.PI * (i / 160 - 0.0625);
        p.add(
          'steel',
          box(0.19, 0.13, 0.17, 0)
            .translate(0, -0.35, 9.36)
            .rotateY(Math.PI / 2 - a),
        );
      }
      for (let a = 18; a <= 162; a += 12) {
        const seam = new Part();
        seam.add('steel', box(0.14, 2.95, 0.04, 0).translate(0, -1.5, 0));
        for (let j = 0; j < 7; j++) seam.add('railSteel', hexBolt(0.024).translate(0, -0.23 - 0.4 * j, 0.019));
        seam.place(b, L.feet(L.wheel(a, 9.35)), Math.PI / 2 - (a * Math.PI) / 180);
      }
      for (const y of [-2.38, -2.22]) {
        const run = L.angles(12, 168).map((a) => L.feet(L.wheel(a, 9.42), y));
        run.unshift(L.feet(L.wheel(12, 9.25), y));
        run.push(L.feet(L.wheel(168, 9.25), y));
        p.add('brass', tube(run, 0.04, 8));
      }
      for (let a = 16; a < 167; a += 8) {
        const clip = new Part();
        clip.add('hullBlack', box(0.105, 0.44, 0.15, 0.014));
        for (const y of [-0.16, 0.16]) clip.add('cutSteel', hexBolt(0.027).translate(0, y, 0.073));
        clip.place(b, L.feet(L.wheel(a, 9.4), -2.3), Math.PI / 2 - (a * Math.PI) / 180);
      }
    }
    if (side === 'left')
      for (const a of [36, 78, 120, 149]) {
        const panel = new Part();
        panel.add('hullBlack', box(1.23, 1.26, 0.16, 0.075));
        panel.add('steel', box(1.07, 1.09, 0.12, 0.056).translate(0, 0, 0.09));
        for (const x of [-0.49, 0.49])
          for (const y of [-0.4, 0, 0.4]) panel.add('railSteel', box(0.13, 0.19, 0.12).translate(x, y, 0.13), { frost: 0.22 });
        for (const x of [-0.43, 0, 0.43]) for (const y of [-0.47, 0.47]) panel.add('cutSteel', hexBolt(0.043).translate(x, y, 0.15));
        for (const y of [-0.33, 0.33])
          panel.add(
            'railSteel',
            tube(
              [
                [-0.51, y - 0.14, 0.18],
                [-0.51, y + 0.14, 0.18],
              ],
              0.055,
              10,
            ),
          );
        panel.add(
          'hullBlack',
          tube(
            [
              [0.31, -0.2, 0.13],
              [0.31, -0.16, 0.23],
              [0.31, 0.16, 0.23],
              [0.31, 0.2, 0.13],
            ],
            0.028,
            8,
          ),
        );
        panel.place(b, L.feet(L.wheel(a, 9.36), -1.4), Math.PI / 2 - (a * Math.PI) / 180);
      }
    const line = L.pit.map((r) => L.feet(r[side], -0.055));
    p.add('hullBlack', tube(line, 0.067, 8), { frost: 0.23 });
    const channel = L.pit.map((r) => L.feet(r[side], r.y + 0.15));
    p.add('steel', tube(channel, 0.085, 8));
  }

  p.place(b, [0, 0, 0]);
}
