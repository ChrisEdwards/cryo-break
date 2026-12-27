import type { LevelDef } from '../types';
import { build } from './build';

export const foundryRefit: LevelDef = {
  id: 'foundry-refit',
  number: 3,
  name: 'FOUNDRY',
  blurb: 'Checkerboard traversal preview.',
  status: 'blockout',
  heatReadout: 'unlocked',
  par: 510,
  secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 120, lanceAmmo: 6 },
  build,
  script: () => ({ objective: () => 'Explore the Foundry. Find the freight lift.' }),
};
