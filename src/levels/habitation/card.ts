import type { LevelDef } from '../types';

export const habitationCard: Omit<LevelDef, 'build' | 'script'> = {
  id: 'habitation',
  number: 4,
  name: 'HABITATION',
  blurb: 'Where two thousand people lived. HALCYON says you may go home.',
  status: 'blockout',
  heatReadout: 'unlocked',
  par: 10 * 60,
  secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance', 'quench'], current: 'pulse', cells: 120, lanceAmmo: 6, coolant: 6 },
};
