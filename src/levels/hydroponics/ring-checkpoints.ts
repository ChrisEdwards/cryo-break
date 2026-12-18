import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import { ARCHIVE, ARCHIVE_CHECKPOINT } from './archive-layout';
import {
  DECK_EAST_CHECKPOINT, DECK_WEST_CHECKPOINT, JACKET_LANE, LANE_ARCHIVE_CHECKPOINT, LANE_COIL_CHECKPOINT, LANE_HALL_CHECKPOINT,
} from './jacket-layout';
import { HEADER, HEADER_Z } from './pump-layout';
import { GARDEN_STEP, HALL_FLOOR, TENDING_DECK, TOWER_HALL } from './tower-layout';

/** Each side a connecting room can be entered from, with the way the player was going. */
const ARRIVALS: { zone: string; pos: V3; yaw: number }[] = [
  { zone: TOWER_HALL, pos: [62.2, HALL_FLOOR, -99.4], yaw: -Math.PI / 2 },
  { zone: TOWER_HALL, pos: DECK_WEST_CHECKPOINT, yaw: 0.2 },
  { zone: TOWER_HALL, pos: DECK_EAST_CHECKPOINT, yaw: Math.PI / 2 },
  { zone: TOWER_HALL, pos: GARDEN_STEP, yaw: 0 },
  { zone: HEADER, pos: [148, TENDING_DECK, HEADER_Z], yaw: -Math.PI / 2 },
  { zone: HEADER, pos: [169, TENDING_DECK, -108.4], yaw: 1.2 },
  { zone: JACKET_LANE, pos: LANE_HALL_CHECKPOINT, yaw: Math.PI * 0.86 },
  { zone: JACKET_LANE, pos: LANE_ARCHIVE_CHECKPOINT, yaw: 0 },
  { zone: JACKET_LANE, pos: LANE_COIL_CHECKPOINT, yaw: 0.5 },
  { zone: ARCHIVE, pos: ARCHIVE_CHECKPOINT, yaw: Math.PI / 2 },
];

/** On entering one of these rooms, moves the checkpoint to the side the player came in by. */
export function arrivalCheckpoints(g: Game, allowed: () => boolean) {
  const arrivals = ARRIVALS.map((a) => ({ ...a, pos: new Vector3(...a.pos) }));
  let last: string | undefined;
  return () => {
    const zone = g.zone?.id;
    if (zone === last || g.player.dead) return;
    last = zone;
    const p = g.player.pos;
    const [nearest] = arrivals.filter((a) => a.zone === zone).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p));
    if (!nearest || !allowed()) return;
    g.checkpoint.pos.copy(nearest.pos);
    g.checkpoint.yaw = nearest.yaw;
  };
}
