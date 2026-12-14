import type { LevelDef } from '../types';
import { buildHydroponics } from './build';
import { BYPASS } from './layout';
import { hydroponicsScript } from './script';

export const hydroponics: LevelDef = {
  id: 'hydroponics', number: 2, name: 'HYDROPONICS',
  blurb: 'Escape the stranded Spire Lift and open a manual route through Deck 3 quarantine.',
  events: [BYPASS, 'nursery-isolation-released'],
  status: 'blockout', par: 40, secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 60, lanceAmmo: 0 },
  build: buildHydroponics,
  script: hydroponicsScript,
};
