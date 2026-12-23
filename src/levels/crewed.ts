// Levels big enough to be built by a crew of workers (src/game/level-crew.ts). Their `build` must come out the same every
// time: no clock, no Math.random.
import type { LevelBuilder } from '../game/level';
import { buildHydroponics } from './hydroponics/build';
import { buildLevel1 } from './wake-cycle/build';

export const CREWED: Record<string, (b: LevelBuilder) => void> = { hydroponics: buildHydroponics, 'wake-cycle': buildLevel1 };
