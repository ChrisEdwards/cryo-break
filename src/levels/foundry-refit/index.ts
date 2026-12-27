import { titanSkin } from '../../render/titan';
import { Casting } from './script';
import type { LevelDef } from '../types';
import { build } from './build';

export const foundryRefit: LevelDef = {
  id: 'foundry-refit',
  number: 3,
  name: 'FOUNDRY',
  blurb: 'Checkerboard preview with the Foundry Titan.',
  status: 'blockout',
  heatReadout: 'unlocked',
  par: 510,
  secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 120, lanceAmmo: 6 },
  // Bake the loader before the tunnel turn, where the first scripted spawn would stall.
  preload: async () => titanSkin(),
  build,
  script: (g) => new Casting(g),
};
