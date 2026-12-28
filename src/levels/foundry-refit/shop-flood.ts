import type { LevelBuilder, V3 } from '../../game/level';
import { foundryFlood } from '../kit/foundry-fittings';
import { box } from '../kit/shape';

// The yoke and shadow projector share one aim. The lens is forward of the shelf.
export function shopFlood(b: LevelBuilder, from: V3, target: V3, power: number, angle: number, reach: number) {
  const [x, y, z] = from,
    dx = target[0] - x,
    dy = target[1] - y,
    dz = target[2] - z;
  const length = Math.hypot(dx, dy, dz);
  const dir: V3 = [dx / length, dy / length, dz / length];
  const head = foundryFlood(Math.asin(-dir[1]));
  head.add('hullBlack', box(0.71, 0.13, 1.86, 0.016).translate(0, -0.54, -0.78));
  head.add('railSteel', box(0.21, 0.26, 1.33, 0.014).translate(0, -0.72, -0.93));
  head.place(b, from, Math.atan2(dx, dz), { shadow: false });
  b.lamp([x + dir[0] * 0.52, y + dir[1] * 0.52, z + dir[2] * 0.52], 0xe2edff, power, reach, { spot: { dir, angle, len: reach, beam: 0 } });
}
