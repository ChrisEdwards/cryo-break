import { orderIce } from '../../render/materials/ice-detail';
import type { LevelDef } from '../types';
import { buildLevel1 } from './build';
import { WakeCycle } from './script';

export const wakeCycle: LevelDef = {
  id: 'wake-cycle',
  number: 1,
  name: 'WAKE CYCLE',
  blurb: 'Cryobay, Deck 2. Break out of your pod, find the keycards, reach the Spire Lift.',
  status: 'playable', teachesCryo: true,
  heatReadout: 'off', samples: 2,
  par: 6 * 60,
  secrets: 4,
  // you wake with nothing: the Arc-Wrench is on the maintenance station across the bay
  coldLoadout: { weapons: [], current: null, cells: 60, lanceAmmo: 0 },
  events: ['crane_docked', 'corridor_release', 'crane_drive'],
  preload: async () => orderIce(),
  build: buildLevel1,
  script: (g) => new WakeCycle(g),
};
