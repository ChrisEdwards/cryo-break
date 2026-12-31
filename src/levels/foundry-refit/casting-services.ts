import { extract } from './extract';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, tube } from '../kit/shape';
import { foundryLamp } from '../kit/foundry-fittings';
import { COLD } from '../kit/fixtures';
import * as L from './layout';

// Capped tray above the two pressure lines. Both runs return into the wall beside the tall openings.
export function services(b: LevelBuilder) {
  for (const [id, a] of [['east', 336], ['west', 168]] as const)
    extract(b, 'cast', id, L.feet(L.hall(a, 5.6), 6.8), L.feet(L.hall(a, 0.5), 8.16));
  const route = new Part();
  for (const [a, c] of [
    [273.5, 287.5],
    [302.5, 422],
    [453, 610.5],
  ]) {
    const stations = L.span(a, c, Math.ceil((c - a) / 5));
    for (const [y, r] of [
      [9.15, 0.12],
      [9.51, 0.085],
    ]) {
      const line = stations.map((t) => L.feet(L.hall(t, 1.25), y));
      line.unshift(L.feet(L.hall(a), y));
      line.push(L.feet(L.hall(c), y));
      route.add(y < 9.4 ? 'steel' : 'railSteel', tube(line, r, 8), { shade: 0.74 });
    }
    for (let i = 1; i < stations.length; i++) {
      const [x, z] = L.hall(stations[i - 1], 1.26),
        [u, v] = L.hall(stations[i], 1.26);
      const length = Math.hypot(u - x, v - z);
      const rack = new Part();
      rack.add('hullBlack', box(length + 0.02, 0.25, 0.44, 0).translate(length / 2, 9.89, 0));
      rack.add('steel', box(length, 0.056, 0.46, 0).translate(length / 2, 10.04, 0));
      rack.add('steel', box(0.11, 0.11, 1.54, 0).translate(0, 8.94, -0.5));
      rack.add('hullBlack', box(0.12, 1.21, 0.1, 0).translate(0, 9.51, 0.21));
      if (i % 5 === 1) {
        rack.add('steel', box(0.78, 1.12, 0.42, 0.045).translate(0, 8.33, -0.12));
        rack.add('hullBlack', box(0.68, 0.91, 0.08, 0.02).translate(0, 8.33, 0.11));
        rack.add('steel', box(0.055, 0.23, 0.075, 0).translate(0.22, 8.34, 0.17));
        rack.merge(foundryLamp(COLD), 0, 9.53, 0.27);
        rack.wash(0xe3edff, 0.19, 1.4, 1.1, 0, 9.53, 0.51);
      }
      rack.place(b, [x, 0, z], -Math.atan2(v - z, u - x), { shadow: false });
    }
  }
  for (const a of [151, 214, 344]) {
    const [x, z] = L.hall(a, 0.66);
    const ladder = new Part();
    for (const s of [-1, 1])
      ladder.add(
        'steel',
        tube(
          [
            [s * 0.35, 6, 0],
            [s * 0.35, 8.91, 0],
            [s * 0.35, 8.94, 0.52],
          ],
          0.046,
          8,
        ),
      );
    for (let i = 0; i < 9; i++) ladder.add('railSteel', box(0.69, 0.043, 0.085, 0).translate(0, 6.27 + i * 0.31, 0));
    ladder.place(b, [x, 0, z], Math.atan2(-52 - x, -30 - z));
  }
  route.place(b, [0, 0, 0], 0, { shadow: false });
}
