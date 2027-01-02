import type { LevelDef } from '../types';
import { build } from './build';
import { habitationCard } from './card';
import { rideIn } from './ride';

export const habitation: LevelDef = { ...habitationCard, build, script(g) {
  let ride: ReturnType<typeof rideIn>;
  return {
    init() { ride = rideIn(g); },
    update(dt) { ride.update(dt); },
    onRespawn() { ride.skip(); },
    unlockTraversal() { ride.skip(); return () => {}; },
    dispose() { ride?.dispose(); },
  };
} };
