// The service girder round the hall, 10 m up, over every door. You can land on it off the crane, so it bears: the
// girder's top flange, the cable tray in front of it, and the hall's frames where they stand up through both.
import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { collidersOnly, Part } from '../kit/paint';
import { runs } from '../kit/run';
import { box } from '../kit/shape';
import { strip } from './shell';
import * as L from './layout';

/** Metres in from the hall's outline, and heights: what `castingLining` and `services` draw. */
export const RIM = { girder: { from: 0.1, to: 1.08, top: 9.885, foot: 8.98 }, tray: { from: 1.03, to: 1.49, top: 10.068, foot: 9.77 } } as const;
/** Degrees. It stops at the lift's gate, the loader's door and the crane's stairs, which are all taller. */
export const rimArcs = {
  girder: [[272, 289], [301, 423.7], [450.8, 612]],
  tray: [[273.5, 287.5], [302.5, 422], [453, 610.5]],
} as const;

/** `skip`: the wall's edges the machine bays stand in, where there is no girder. */
export function castingRim(b: LevelBuilder, skip: number[], frames: number[]) {
  collidersOnly(b, () => {
    for (const part of ['girder', 'tray'] as const) {
      const { from, to, top, foot } = RIM[part];
      for (const [a, c] of rimArcs[part])
        strip(b, L.angles(a, c).map((t) => ({ left: L.hall(t, from), right: L.hall(t, to), y: top })), foot, 'floor', true);
    }
  });
  // Across the bays the tray hung clear of the wall by a body's width. Plate it over, on bearers off the tray.
  for (const run of runs(L.shell, { skip: L.shell.map((_, i) => i).filter((i) => !skip.includes(i) || (i >= 12 && i < 19)) })) {
    const p = new Part(), w = run.length;
    p.add('dispatchSteel', box(w + 0.03, 0.03, 0.93, 0).translate(w / 2, RIM.girder.top - 0.015, 0.465), { wear: 1.6, shade: 0.9 });
    for (const x of [0.25, 0.5, 0.75]) p.add('steelDark', box(0.09, 0.12, 0.9, 0).translate(w * x, RIM.girder.top - 0.092, 0.45));
    p.place(b, run.matrix, 0, { shadow: false });
  }
  // From the girder up only: on the floor the fight keeps its smooth wall.
  const [low, high] = [RIM.girder.foot, 24.5];
  for (const a of frames) {
    const [x, z] = L.hall(a, 0.68), yaw = -Math.atan2(z + 30, x + 52) - Math.PI / 2;
    b.physics.addStaticBox(new Vector3(x, (low + high) / 2, z), new Vector3(0.276, (high - low) / 2, 0.46), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw));
  }
}
