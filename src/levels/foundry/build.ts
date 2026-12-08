// Level 2 — FOUNDRY: the station's furnace deck, cold for eleven years. Each zone is built in its own file; this
// assembles them. Coordinates live in ./layout.ts; the set pieces (car, furnace, Titan, strike) are in ./script.ts.
import type { LevelBuilder } from '../../game/level';
import { buildHoist } from './hoist';
import { buildGallery } from './gallery';
import { buildQuench } from './quench';
import { buildCasting } from './casting';
import { buildRepair } from './repair';
import { buildHall } from './hall';

export function buildFoundry(b: LevelBuilder) {
  buildHoist(b);
  buildGallery(b);
  buildCasting(b);
  buildRepair(b);
  buildQuench(b);
  buildHall(b); // after the quench channel: its zone boxes must win where they overlap the hall's
}
