import { Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, tube } from '../kit/shape';
import { feet, repair, store } from './layout';

export function laneLadders(b: LevelBuilder) {
  const p = new Part();
  // Centres of the four-degree wall facets, between the travelling hooks.
  const landings = [176, 192, 208];
  for (const a of landings) {
    const yaw = -Math.PI / 2 - (a * Math.PI) / 180;
    const here = repair(a, 59 * Math.cos(Math.PI / 90) - 0.15);
    b.ladder(feet(here, -3), feet(here, 3), yaw);
    const q = new Part();
    for (const side of [-1, 1]) {
      q.add('foundryOrange', box(0.137, 6.41, 0.15, 0.018).translate(side * 0.52, 0.18, -0.037), { wear: 0.65 });
      q.add(
        'railSteel',
        tube(
          [
            [side * 0.52, 3.27, 0],
            [side * 0.52, 3.83, 0],
            [side * 0.62, 4, -0.17],
            [side * 0.89, 4, -0.21],
          ],
          0.049,
          8,
        ),
      );
    }
    q.add('hullBlack', box(0.96, 0.21, 0.18, 0.022).translate(1.21, 2.68, -0.05));
    q.lens(box(0.78, 0.096, 0.042).translate(1.21, 2.68, 0.056), 0xffe6bd, 2.4);
    q.lamp(1.21, 2.24, 1.36, 0xffe6c6, 23, 7);
    p.merge(q, ...feet(here), yaw);
  }
  for (let i = 1; i < store.length; i++) {
    const u = store[i - 1],
      v = store[i];
    if (u.y !== 3 || v.y !== 3) continue;
    const [x, z] = u.left,
      dx = v.left[0] - x,
      dz = v.left[1] - z;
    const w = Math.hypot(dx, dz),
      yaw = -Math.atan2(dz, dx);
    const a = Math.round(180 + (Math.atan2(-z - 58 - dz / 2, -x - 50 - dx / 2) * 180) / Math.PI);
    const sections = landings.includes(a)
      ? [
          [0, w / 2 - 0.89],
          [w / 2 + 0.89, w],
        ]
      : [[0, w]];
    const q = new Part();
    for (const [lo, hi] of sections) {
      const foot = (d: number) => new Vector3(x + (d * dx) / w + (dz / w) * 0.1, 3, z + (d * dz) / w - (dx / w) * 0.1);
      b.physics.addRail(foot(lo), foot(hi), 1.02);
      for (const h of [3.5, 4])
        q.add(
          'railSteel',
          tube(
            [
              [lo, h, -0.1],
              [hi, h, -0.1],
            ],
            0.046,
            8,
          ),
        );
      q.add('foundryOrange', box(hi - lo, 0.14, 0.063).translate((lo + hi) / 2, 3.07, -0.1));
      for (const at of [lo + 0.06, hi - 0.06]) q.add('steel', box(0.08, 1.04, 0.084).translate(at, 3.51, -0.1));
    }
    p.merge(q, x, 0, z, yaw);
  }
  p.place(b, [0, 0, 0]);
}
