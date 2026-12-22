// An edge that drips: the falling drops, and the rings they make in the water under them, from one list.
import type { LevelBuilder, V3 } from '../game/level';
import { makeRng } from './materials/noise';

export interface DripLineOptions { /** Metres between drips. */ gap?: number; seed?: number; /** Seconds between drops at one place, least and most. */ period?: [number, number]; strength?: number }

/** Drops along `from`..`to`, landing at height `floor`. Give the result to `StillWater` as `drips` if they land in it. */
export function dripLine(b: LevelBuilder, from: V3, to: V3, floor: number, { gap = 0.9, seed = 1, period = [0.9, 2.8], strength = 1 }: DripLineOptions = {}) {
  const random = makeRng(seed), n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / gap));
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.15 + 0.7 * random()) / n, [x, y, z] = from.map((v, k) => v + (to[k] - v) * t), every = period[0] + (period[1] - period[0]) * random(), phase = random();
    b.waterFlow({ kind: 'drip', from: [x, y, z], to: [x, floor + 0.02, z], width: 0.045, period: every, phase });
    return { x, z, period: every, phase, strength };
  });
}
