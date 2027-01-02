// Levels big enough to be built by a crew of workers (src/game/level-crew.ts). Their `build` must come out the same every
// time: no clock, no Math.random. For the workers and the build only: the page asks CREW_LEVELS (src/game/crew-staff.ts) by
// name, or everyone would download Level 3's refit with the title.
import type { LevelBuilder } from '../game/level';
import { build as buildFoundryRefit } from './foundry-refit/build';
import { build as buildHabitation } from './habitation/build';
import { buildHydroponics } from './hydroponics/build';
import { buildLevel1 } from './wake-cycle/build';

export const CREWED: Record<string, (b: LevelBuilder) => void> = { hydroponics: buildHydroponics, 'wake-cycle': buildLevel1, 'foundry-refit': buildFoundryRefit, habitation: buildHabitation };
