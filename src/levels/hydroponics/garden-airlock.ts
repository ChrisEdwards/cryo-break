import type { LevelBuilder, Zone } from '../../game/level';
import { blockBox, blockIncline, registerBlockout } from '../shared/blockout';
import { AIRLOCK_SOUTH, CORRIDOR, HEART_PASSAGE, PASSAGE_FROM } from './heart-layout';
import { GARDEN_AIRLOCK, GARDEN_DOOR, GARDEN_PORTAL, GARDEN_STEP, TENDING_DECK, TOWER_HALL } from './tower-layout';

/** Behind the garden hatch: straight in, then a hard left into the passage, so the hall never sees the garden. The raised
 *  hatch hangs in a slot between the drum wall and the airlock's ceiling. */
export function buildGardenAirlock(b: LevelBuilder, air: Pick<Zone, 'fog' | 'fogDensity' | 'sky' | 'ground' | 'exposure' | 'amb' | 'cold'>) {
  registerBlockout(b);
  const { x, w, top } = GARDEN_PORTAL, { zone } = GARDEN_AIRLOCK;
  b.data.zones.push({
    id: zone, name: 'GARDEN AIRLOCK', quiet: true, min: [x - w / 2 - 0.3, TENDING_DECK - 0.5, -83], max: [PASSAGE_FROM, top + 4.4, AIRLOCK_SOUTH + 0.3],
    checkpoint: GARDEN_STEP, yaw: Math.PI, sees: [`${TOWER_HALL}@${GARDEN_DOOR}`, HEART_PASSAGE], reverb: 'corridor', ...air,
  });
  b.claim(zone, () => shell(b));
}

function shell(b: LevelBuilder) {
  const { x, w, sill, top } = GARDEN_PORTAL, { inner } = GARDEN_AIRLOCK;
  const x0 = x - w / 2, x1 = x + w / 2, slot = inner + 0.46, floor = TENDING_DECK, south = AIRLOCK_SOUTH, { north, roof } = CORRIDOR;
  // The coaming runs through the drum wall, then drops back to deck height. The hatch's own frame covers its front.
  blockBox(b, 'floor', [x0, sill - 0.3, -83.29], [x1, sill, inner - 0.2], false);
  b.physics_box([x, sill - 0.15, (inner - 84.26) / 2], [w / 2, 0.15, (inner + 83.86) / 2]);
  blockBox(b, 'floor', [x0, floor - 0.3, inner - 0.2], [x1, floor, south]);
  blockIncline(b, [x, floor, inner + 0.75], [x, sill, inner - 0.2], w);
  blockBox(b, 'wall', [x0 - 0.3, floor - 0.3, inner], [x0, top + 4.4, south + 0.3]);
  blockBox(b, 'wall', [x1, floor - 0.3, inner], [x1 + 0.3, top + 4.4, north]);
  blockBox(b, 'wall', [x1, roof, north], [x1 + 0.3, top + 0.3, south]);
  blockBox(b, 'wall', [x0, floor - 0.3, south], [PASSAGE_FROM, top + 0.3, south + 0.3]);
  blockBox(b, 'ceiling', [x0, top, slot], [x1, top + 0.3, south]);
  blockBox(b, 'wall', [x0, top + 0.3, slot], [x1, top + 4.4, slot + 0.2]);
  // The passage's first few metres, as far as anything in the hall can see.
  blockBox(b, 'floor', [x1, floor - 0.3, north], [PASSAGE_FROM, floor, south]);
  blockBox(b, 'wall', [x1 + 0.3, floor - 0.3, north - 0.3], [PASSAGE_FROM, roof + 0.3, north]);
  blockBox(b, 'ceiling', [x1 + 0.3, roof, north], [PASSAGE_FROM, roof + 0.3, south]);
}
