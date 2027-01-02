// Habitation as a checkerboard: every room from the freight lift to the tram, joined up (docs/level-4/blockout.md).
import type { LevelBuilder } from '../../game/level';
import { registerBlockout } from '../shared/blockout';
import { fights } from './crews';
import { high } from './high-build';
import * as L from './layout';
import { arrival, cold, commons, galley, hall, sports } from './low-build';
import { street } from './quiet-build';

export function build(b: LevelBuilder) {
  registerBlockout(b);
  b.data.start = [L.LIFT.x - 2, 0, L.LIFT.z + 0.5];
  b.data.startYaw = L.facing([L.LIFT.x - 2, L.LIFT.z + 0.5], [9.8, 43.7]);
  // The first zone that holds a point has it: the commons stands over the galley and the hall, so it comes before them.
  commons(b);
  street(b);
  arrival(b);
  cold(b);
  galley(b);
  hall(b);
  sports(b);
  high(b);
  fights(b);
}
