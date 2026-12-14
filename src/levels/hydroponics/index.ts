import type { LevelDef } from '../types';
import { buildHydroponics } from './build';
import { hydroponicsScript } from './script';

export const hydroponics: LevelDef = {
  id: 'hydroponics', number: 2, name: 'HYDROPONICS',
  blurb: 'Escape the stranded Spire Lift and climb to Deck 3 maintenance.',
  status: 'blockout', par: 40, secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 60, lanceAmmo: 0 },
  build: buildHydroponics,
  script: hydroponicsScript,
};
