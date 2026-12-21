import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { NURSERY_SILL, NURSERY_X, NURSERY_Z } from './layout';

// Metres from the isolation shutter's sill: x east, z south, y up from the north deck.
//
//   north deck (0), the pair ──────────────┐
//   ↑ gallery ramp   ↑ west ramp  ↑ east   ↓ freight lane (+0.58)
//   gallery (+0.72) → bay (−1.5) ──ramp    ↓
//   IN                                     OUT
export const NURSERY_FLOOR = NURSERY_SILL - 0.72;
export const nurseryPoint = (x: number, y: number, z: number): V3 => [NURSERY_X + x, NURSERY_FLOOR + y, NURSERY_Z + z];
export const onPlan = (points: Outline): Outline => points.map(([x, z]) => [NURSERY_X + x, NURSERY_Z + z]);

export const GALLERY = 0.72, BAY = -1.5, LANE = 0.58;
/** The wall line, clear of the intake to the west and the Tower Hall's passage to the east. */
export const NURSERY_PLAN: Outline = [
  [0, -11.5], [-4.6, -15.0], [-4.6, -24.2], [-1.6, -28.4], [16.2, -28.4], [21.8, -26.6], [24, -22.8],
  [24, -14.6], [19.25, -12.4], [19.25, 6], [2.4, 6], [0, 3.4],
];
/** The drained bay, with a slot at each side of the deck's peninsula for the ramps up. */
export const BAY_PLAN: Outline = [
  [4.6, 1.73], [11, 1.73], [11, 5.5], [15.2, 5.5], [15.2, -14], [10.2, -14], [10.2, -8.4], [7.4, -8.4], [7.4, -13], [4.6, -13],
];
export const GALLERY_PLAN: Outline = [[-0.1, -12], [4.6, -12], [4.6, 1.73], [11, 1.73], [11, 6.1], [2.4, 6.1], [-0.1, 3.4]];
export const LANE_PLAN: Outline = [[15.2, -9.5], [19.3, -9.5], [19.3, 6.1], [15.2, 6.1]];

export interface NurseryRamp { low: V3; high: V3; width: number }
export const RAMPS: Record<'entry' | 'east' | 'west' | 'gallery' | 'lane', NurseryRamp> = {
  entry: { low: nurseryPoint(11, BAY, 0), high: nurseryPoint(4.6, GALLERY, 0), width: 3.46 },
  east: { low: nurseryPoint(12.7, BAY, -8.4), high: nurseryPoint(12.7, 0, -14), width: 5 },
  west: { low: nurseryPoint(6, BAY, -8.4), high: nurseryPoint(6, 0, -13), width: 2.8 },
  gallery: { low: nurseryPoint(2.3, 0, -15.6), high: nurseryPoint(2.3, GALLERY, -12), width: 4.6 },
  lane: { low: nurseryPoint(17.25, 0, -13.4), high: nurseryPoint(17.25, LANE, -9.5), width: 4.1 },
};

/** One canister at the foot of the entry ramp, and one between the pair on the north deck. */
export const NURSERY_COOLANT = [nurseryPoint(13.3, BAY + 0.14, -1.5), nurseryPoint(20.9, 0.14, -20.9)];
export const NURSERY_CRAWLERS = [nurseryPoint(13.2, BAY + 0.03, 0.75), nurseryPoint(22.3, 0.03, -22.5), nurseryPoint(22.5, 0.03, -19.4)];
/** Pollinators asleep on the seed trays of the north deck's near bench, in two uneven rows. */
export const NURSERY_ROOST: V3[] = Array.from({ length: 10 }, (_, i) =>
  nurseryPoint(9.55 + (i % 5) * 0.72 + (i > 4 ? 0.31 : 0), 0.95, -19.6 + (i > 4 ? 0.36 : -0.3) + Math.sin(i * 7.3) * 0.12));
/** The chiller that hides the pair: x0, z0, x1, z1. */
export const CHILLER = [16.9, -22.4, 18.4, -16.2] as const;

const DOOR = nurseryPoint(1.6, GALLERY, 0), HEAD = nurseryPoint(4.1, GALLERY, 0), FOOT = nurseryPoint(11.5, BAY, 0);
const NORTH_WEST = nurseryPoint(2.2, 0, -16.6), WEST_TOP = nurseryPoint(6, 0, -13.5), WEST_OUT = nurseryPoint(6, 0, -16.6);
const EAST_TOP = nurseryPoint(12.7, 0, -14.5), EAST_OUT = nurseryPoint(12.7, 0, -16.6), LANE_FOOT = nurseryPoint(17.25, 0, -14.1);
const WEST_BAY = nurseryPoint(6, BAY, -7.4), MID_BAY = nurseryPoint(11.6, BAY, -6.9), AISLE = nurseryPoint(8, 0, -22.6);
const BEHIND = nurseryPoint(14.9, 0, -24.6), PAIR_NORTH = nurseryPoint(19.7, 0, -24.2), PAIR_SOUTH = nurseryPoint(20.2, 0, -16.4);
/** Where a crawler can run. */
export const NURSERY_ROUTES: V3[][] = [
  [DOOR, HEAD, FOOT, nurseryPoint(12.6, BAY, 2.6)],
  [FOOT, MID_BAY, nurseryPoint(12.7, BAY, -7.9), EAST_TOP, EAST_OUT],
  [MID_BAY, WEST_BAY, nurseryPoint(6, BAY, -7.95), WEST_TOP, WEST_OUT],
  [DOOR, nurseryPoint(2.3, GALLERY, -11.6), nurseryPoint(2.3, 0, -16), NORTH_WEST, WEST_OUT, EAST_OUT, LANE_FOOT, nurseryPoint(17.25, LANE, -9.1), nurseryPoint(17.25, LANE, 4)],
  [LANE_FOOT, PAIR_SOUTH, nurseryPoint(19.5, 0, -20.6), PAIR_NORTH, BEHIND, nurseryPoint(14.9, 0, -17), EAST_OUT],
  [NORTH_WEST, nurseryPoint(1.8, 0, -22.6), AISLE, BEHIND],
  [AISLE, nurseryPoint(8, 0, -16.6)],
];
