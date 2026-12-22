// The Tower Hall's floor: its plan (tower-floor-plan.ts) in the layered deck material, with a drain ring round each tower.
import { deckMaterial } from '../../render/materials/deck-material';
import { TENDING_DECK, TOWERS, towerFoot } from './tower-layout';
import { PLAN_LEVELS, towerFloorPlan, type Mat } from './tower-floor-plan';

export const TOWER_FLOOR = 'tower-deck-floor';
/** Tread plate round each tower's foot, a ring of drain plate, and a polished coping at the edge. */
export const APRON = 2.45;

export function towerFloorMaterial(mats: Mat[]) {
  const plan = towerFloorPlan(mats);
  const material = deckMaterial({ name: TOWER_FLOOR, plan, levels: PLAN_LEVELS, upper: TENDING_DECK - 0.3,
    rings: TOWERS.map(([x, z], i) => [x, z, towerFoot(i), APRON]) });
  material.userData.plan = plan;
  return material;
}
