import type { LevelDef } from '../types';

export const foundryCard: Omit<LevelDef, 'build' | 'script'> = {
  id: 'foundry-refit',
  number: 3,
  name: 'FOUNDRY',
  blurb: 'Deck 6, eleven years cold. The way up runs through the casting hall, and something big got there first.',
  status: 'playable',
  heatReadout: 'unlocked',
  par: 8 * 60,
  secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 120, lanceAmmo: 6 },
};
