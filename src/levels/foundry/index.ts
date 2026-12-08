import type { LevelDef } from '../types';
import { buildFoundry } from './build';
import { Foundry } from './script';

export const foundry: LevelDef = {
  id: 'foundry',
  number: 2,
  name: 'FOUNDRY',
  status: 'blockout',
  par: 5 * 60,
  secrets: 0,
  // everything Level 1 hands you, with a fair amount of charge
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 120, lanceAmmo: 6 },
  build: buildFoundry,
  script: (g) => new Foundry(g),
};
