import type { LevelBuilder, Zone } from '../../game/level';
import { blockBox, blockIncline, registerBlockout } from '../shared/blockout';
import { GARDEN_AIRLOCK, GARDEN_DOOR, GARDEN_PORTAL, GARDEN_STEP, TENDING_DECK, TOWER_HALL } from './tower-layout';

/** The first metres behind the garden hatch, closed off until the Heart is built. The raised hatch hangs in a slot
 *  between the drum wall and the airlock's ceiling. */
export function buildGardenAirlock(b: LevelBuilder, air: Pick<Zone, 'fog' | 'fogDensity' | 'sky' | 'ground' | 'exposure' | 'amb' | 'cold'>) {
  registerBlockout(b);
  const { x, w, sill, top } = GARDEN_PORTAL, { zone, inner, cap } = GARDEN_AIRLOCK;
  b.data.zones.push({
    id: zone, name: 'GARDEN AIRLOCK', quiet: true, min: [x - w / 2 - 0.3, TENDING_DECK - 0.5, -83], max: [x + w / 2 + 0.3, top + 4.4, cap + 0.3],
    checkpoint: GARDEN_STEP, yaw: Math.PI, sees: [`${TOWER_HALL}@${GARDEN_DOOR}`], reverb: 'corridor', ...air,
  });
  b.claim(zone, () => shell(b));
}

function shell(b: LevelBuilder) {
  const { x, w, sill, top } = GARDEN_PORTAL, { inner, cap } = GARDEN_AIRLOCK;
  const x0 = x - w / 2, x1 = x + w / 2, slot = inner + 0.46, floor = TENDING_DECK;
  // The coaming runs through the drum wall, then drops back to deck height. The hatch's own frame covers its front.
  blockBox(b, 'floor', [x0, sill - 0.3, -83.29], [x1, sill, inner - 0.2], false);
  b.physics_box([x, sill - 0.15, (inner - 84.26) / 2], [w / 2, 0.15, (inner + 83.86) / 2]);
  blockBox(b, 'floor', [x0, floor - 0.3, inner - 0.2], [x1, floor, cap]);
  blockIncline(b, [x, floor, inner + 0.75], [x, sill, inner - 0.2], w);
  for (const [a, c] of [[x0 - 0.3, x0], [x1, x1 + 0.3]]) blockBox(b, 'wall', [a, floor - 0.3, inner], [c, top + 4.4, cap]);
  blockBox(b, 'ceiling', [x0, top, slot], [x1, top + 0.3, cap]);
  blockBox(b, 'wall', [x0, top + 0.3, slot], [x1, top + 4.4, slot + 0.2]);
  blockBox(b, 'seal', [x0 - 0.3, floor - 0.3, cap], [x1 + 0.3, top + 0.3, cap + 0.3]);
}
