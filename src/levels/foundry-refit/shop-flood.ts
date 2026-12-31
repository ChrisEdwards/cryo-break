import { glint } from '../kit/glints';
import type { LevelBuilder, V3 } from '../../game/level';
import { foundryFlood } from '../kit/foundry-fittings';
import { box } from '../kit/shape';

// The yoke and shadow projector share one aim. The lens is forward of the shelf.
export function shopFlood(b: LevelBuilder, from: V3, target: V3, power: number, angle: number, reach: number, roof: number, beam = 0) {
  const [x, y, z] = from,
    dx = target[0] - x,
    dy = target[1] - y,
    dz = target[2] - z;
  const length = Math.hypot(dx, dy, dz);
  const dir: V3 = [dx / length, dy / length, dz / length];
  const head = foundryFlood(Math.asin(-dir[1]));
  head.add('hullBlack', box(0.71, 0.13, 1.86, 0.016).translate(0, -0.54, -0.78));
  head.add('railSteel', box(0.21, 0.26, 1.33, 0.014).translate(0, -0.72, -0.93));
  // Two droppers land on the back of the shelf, clear of the tilting head.
  for (const side of [-1, 1]) {
    head.add('railSteel', box(0.09, roof - y + 0.57, 0.11).translate(side * 0.24, (roof - y - 0.47) / 2, -0.56));
    head.add('steel', box(0.26, 0.15, 0.35).translate(side * 0.24, roof - y - 0.07, -0.56));
  }
  if (beam) glint(head, [-0.26, 0, 0.18], [0.26, 0, 0.18], 0xe4eeff, 255);
  head.place(b, from, Math.atan2(dx, dz), { shadow: false });
  if (power) b.lamp([x + dir[0] * 0.52, y + dir[1] * 0.52, z + dir[2] * 0.52], 0xe2edff, power, reach, { spot: { dir, angle, len: reach, beam } });
}
