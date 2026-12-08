import type { LevelDef } from '../types';
import { buildLevel1 } from './build';
import { WakeCycle } from './script';

export const wakeCycle: LevelDef = {
  id: 'wake-cycle',
  number: 1,
  name: 'WAKE CYCLE',
  status: 'playable',
  par: 6 * 60,
  secrets: 4,
  // you wake with nothing: the Arc-Wrench is on the maintenance station across the bay
  coldLoadout: { weapons: [], current: null, cells: 60, lanceAmmo: 0 },
  build: buildLevel1,
  script: (g) => new WakeCycle(g),
};
