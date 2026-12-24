import { loadLeafSheet } from '../../render/foliage-living/sheet';
import { bakeGardenEnvironment } from '../../render/materials/garden-environment';
import { GARDEN_SKY } from './heart-layout';
import { orderIce } from '../../render/materials/ice-detail';
import { owe } from '../../render/painters';
import type { LevelDef } from '../types';
import { SECTIONS, buildHydroponics, hydroponicsSections } from './build';
import { COIL_OPEN } from './gallery-layout';
import { JACKET_OPEN } from './coil-layout';
import { BYPASS } from './layout';
import { NURSERY_CLEAR, NURSERY_RELEASE } from './nursery';
import { GALLERY_OPEN } from './pump-layout';
import { hydroponicsScript } from './script';
import { GARDEN_OPEN, TOWER_EXITS_OPEN } from './tower-layout';

export const hydroponics: LevelDef = {
  id: 'hydroponics', number: 2, name: 'HYDROPONICS',
  blurb: 'Deck 3, a frozen farm. Turn two valves, win the fight, climb the pipe.',
  events: [BYPASS, NURSERY_RELEASE, NURSERY_CLEAR, TOWER_EXITS_OPEN, GALLERY_OPEN, COIL_OPEN, JACKET_OPEN, GARDEN_OPEN],
  heatReadout: 'briefing', samples: 2,
  status: 'playable', par: 8 * 60, secrets: 4,
  coldLoadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 60, lanceAmmo: 0 },
  preload: (renderer, keep) => { orderIce(); owe(loadLeafSheet()); return bakeGardenEnvironment(GARDEN_SKY, renderer, keep); },
  build: buildHydroponics, buildBySections: { sections: SECTIONS, run: hydroponicsSections },
  script: hydroponicsScript,
};
