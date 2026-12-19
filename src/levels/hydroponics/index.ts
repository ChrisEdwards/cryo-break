import type { LevelDef } from '../types';
import { buildHydroponics } from './build';
import { BYPASS } from './layout';
import { NURSERY_CLEAR, NURSERY_RELEASE } from './nursery';
import { hydroponicsScript } from './script';

export const hydroponics: LevelDef = {
  id: 'hydroponics', number: 2, name: 'HYDROPONICS',
  blurb: 'Escape the stranded Spire Lift, follow the ring around Deck 3’s drum to the garden in the middle, and climb the main out of it.',
  events: [BYPASS, NURSERY_RELEASE, NURSERY_CLEAR],
  heatReadout: 'briefing',
  continuesTo: 'foundry',
  status: 'blockout', par: 40, secrets: 4,
  coldLoadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 60, lanceAmmo: 0 },
  build: buildHydroponics,
  script: hydroponicsScript,
};
