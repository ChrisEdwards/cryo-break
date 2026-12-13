import type { LevelDef } from '../types';
import { buildFoundry } from './build';
import { Foundry } from './script';

export const foundry: LevelDef = {
  id: 'foundry',
  number: 2,
  name: 'FOUNDRY',
  blurb: 'Deck 6, eleven years cold. Light the arc furnace and survive what answers.',
  status: 'playable',
  heatReadout: 'unlocked',
  par: 5 * 60,
  secrets: 4,
  // everything Level 1 hands you, with a fair amount of charge
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 120, lanceAmmo: 6 },
  // set pieces the script fires: the furnace lights, the Titan falls
  events: ['furnace_lit', 'titan_dead'],
  build: buildFoundry,
  script: (g) => new Foundry(g),
};
